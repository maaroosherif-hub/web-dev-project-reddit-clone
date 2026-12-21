# Deployment: Docker and Kubernetes

The app can run in 3 ways. You only need the first one to work on features.

| Way | Command | Address | Used for |
|---|---|---|---|
| Normal dev | `npm run dev` (client and server) | localhost:5173 | writing code |
| Docker Compose | `docker compose up --build` | localhost:8080 | running everything with one command |
| Kubernetes (kind) | see below | localhost:8081 | load balancing, self-healing, autoscaling |
| Kubernetes on AWS (EKS) | see "Live on AWS (EKS)" | a public AWS address | real cluster (waits on the EC2 limit) |
| Kubernetes on AWS Lightsail (k3s) | see "Live on AWS Lightsail (k3s)" | http://<static IP> | ready, blocked the same way on a new account |
| kind + Cloudflare tunnel | see "Live from kind with a Cloudflare tunnel" | https://<random>.trycloudflare.com | the live site for the discussion |

Nothing here changes how the app works on your laptop. These are extra files only.

You need **Docker Desktop**. For Kubernetes you also need **kind** and **kubectl** (`brew install kind kubectl`).

## Files

```
server/Dockerfile            image for the API (Node)
server/.dockerignore         keeps node_modules and .env out of the image
client/Dockerfile            builds the React app, then serves it with nginx (2 stages)
client/nginx.conf.template   nginx settings: serve the site, send /api to the server
docker-compose.yml           runs server + client together

k8s/base/                         the app's objects, the same in every cluster (kustomize "base")
  kustomization.yaml              lists the files below
  namespace.yaml                  the "reddit" namespace (a folder for our objects)
  server-config.yaml              ConfigMap: normal settings (PORT, NODE_ENV, CLIENT_URL)
  server-deployment.yaml          server: 3 pods, probes, resources, rolling updates
  server-service.yaml             one fixed address for the server pods (server:5000)
  client.yaml                     website: 2 pods + Service (client:80)
  ingress.yaml                    front door: /api → server, everything else → website
  server-hpa.yaml                 autoscaler: 3 to 8 server pods depending on CPU
k8s/overlays/kind/                local cluster: the base as it is
k8s/overlays/aws/                 EKS: images from ECR, a load balancer instead of the Ingress,
                                  1 server pod, autoscaler on the website pods (client-hpa.yaml)
k8s/aws/eks-cluster.yaml          the EKS cluster for eksctl (2 nodes, no NAT gateway)

k8s/kind-cluster.yaml             the local cluster: 1 control plane + 2 workers
k8s/server-secrets.example.yaml   template of the Secret (no real values)
k8s/ingress-controller-patch.yaml runs ingress-nginx on the node that has port 8081
k8s/metrics-server-patch.yaml     makes metrics-server work on kind (local only)
```

**Kustomize** is built into kubectl (`kubectl apply -k <folder>`). The base holds what every
cluster shares; an overlay only lists what is different for one cluster (other image names,
another front door, fewer pods). One set of files, two clusters, no copy-paste.

## How a request travels

```
Browser → localhost:8081
  → kind sends it to port 80 of the control-plane node
    → ingress-nginx checks the rules in k8s/base/ingress.yaml
        /api/...      → Service "server" → one of the server pods → MongoDB Atlas
        /socket.io/...→ Service "server" (the chat's live connection, a WebSocket)
        anything else → Service "client" → one of the website pods (nginx + React)
```

## Docker Compose

`server/.env` must exist (the same file you use for `npm run dev`).

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f server
docker compose down
```

The client waits until the server's health check passes before it starts.

## Kubernetes with kind

### 1. Create the cluster

```bash
kind create cluster --config k8s/kind-cluster.yaml
kubectl get nodes
```

### 2. Build the images and copy them into the cluster

kind can't see the images on your Mac, so `kind load` copies them into every node.
Use a new tag (v2, v3...) every time the code changes.

```bash
docker build -t reddit-server:v2 ./server
docker build -t reddit-client:v1 ./client
kind load docker-image reddit-server:v2 reddit-client:v1 --name reddit
```

### 3. Settings and secrets

The Secret is made straight from `server/.env`, so the password is never written in a file in git.
Only the sensitive values are taken from it (database, login secret, Cloudinary key).

```bash
kubectl apply -f k8s/base/namespace.yaml
kubectl create secret generic server-secrets -n reddit \
  --from-env-file=<(grep -E '^(MONGODB_URI|JWT_SECRET|CLOUDINARY_URL|OPENAI_API_KEY)=' server/.env)
```

When a new secret is added to `.env`, add it to the `grep`, delete the Secret
(`kubectl delete secret server-secrets -n reddit`), create it again, and run
`kubectl rollout restart deployment/server -n reddit`.

Don't run `kubectl get secret ... -o yaml` in front of people: the values are only base64, not encrypted.

### 4. Ingress controller and metrics-server (once per cluster)

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.15.1/deploy/static/provider/kind/deploy.yaml
kubectl patch deployment ingress-nginx-controller -n ingress-nginx --patch-file k8s/ingress-controller-patch.yaml
kubectl wait -n ingress-nginx --for=condition=ready pod -l app.kubernetes.io/component=controller --timeout=180s

kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/download/v0.9.2/components.yaml
kubectl patch deployment metrics-server -n kube-system --patch-file k8s/metrics-server-patch.yaml
```

Note: ingress-nginx was retired in March 2026 (no more updates). Its replacement is the Gateway API.
We use Ingress because it is simpler and still very common.

### 5. Deploy the app

```bash
kubectl apply -k k8s/overlays/kind
kubectl rollout status deployment/server -n reddit
kubectl rollout status deployment/client -n reddit
```

Open http://localhost:8081

## Demos

**Load balancing.** `/api/health` returns the name of the pod that answered:

```bash
kubectl run curl -n reddit --rm -i --restart=Never -q --image=curlimages/curl -- \
  sh -c 'for i in $(seq 30); do curl -s server:5000/api/health; echo; done' | sort | uniq -c
```

**Self-healing.** Delete a pod and a new one replaces it. Kill the process and the container restarts:

```bash
kubectl delete pod -n reddit <server-pod-name>
kubectl exec -n reddit <server-pod-name> -- kill 1
kubectl get pods -n reddit
```

**Rolling update and rollback.** A broken image never replaces the working pods
(`maxUnavailable: 0` + readiness probe):

```bash
kubectl set image deployment/server server=reddit-server:v99 -n reddit
kubectl get pods -n reddit -l app=server
kubectl rollout undo deployment/server -n reddit
kubectl rollout history deployment/server -n reddit
```

After a quick `undo`, fix the file and `kubectl apply` it, so the files in git stay the truth.

**Autoscaling.** Start 4 bots, watch the server go from 3 to 8 pods, then stop them:

```bash
kubectl get hpa -n reddit --watch
kubectl create deployment load -n reddit --image=curlimages/curl --replicas=4 -- \
  sh -c 'while true; do curl -s server:5000/api/health > /dev/null; done'
kubectl delete deployment load -n reddit
```

**Chat with several server pods.** The chat's live connection stays open to ONE pod.
When someone sends a message, the pod that saved it pushes it only to the people connected
to that same pod. With 3 pods, the other person is often on another pod: the message is
saved, but it only shows when they open or reload the chat (no live update, no badge).

- For the chat demo, run one server pod (the HPA would scale it back up, so lower it too):

```bash
kubectl patch hpa server -n reddit -p '{"spec":{"minReplicas":1}}'
kubectl scale deployment/server -n reddit --replicas=1
```

  Put it back after the demo with `kubectl apply -k k8s/overlays/kind`.
- The real fix is a socket.io "adapter" that lets the pods pass events to each other
  (the usual one uses Redis). It's a new library and a new pod, so it needs the group's OK first.

## Release a new version

```bash
docker build -t reddit-server:v3 ./server
kind load docker-image reddit-server:v3 --name reddit
# change the image in k8s/base/server-deployment.yaml to reddit-server:v3, then:
kubectl apply -k k8s/overlays/kind
kubectl rollout status deployment/server -n reddit
```

## Useful commands

```bash
kubectl get all,ingress,hpa -n reddit
kubectl logs -n reddit deployment/server
kubectl describe pod -n reddit <pod-name>
kubectl top pods -n reddit
```

## Clean up

```bash
kind delete cluster --name reddit
```

## Live on AWS (EKS)

The same app on a real Kubernetes cluster in AWS, reachable from anywhere. Nothing in the repo
has to change to deploy: the commands fill in your account id and image tag when they run.

```
Browser → AWS load balancer (public address, made by the "client" Service, type LoadBalancer)
  → one of the website pods (nginx)
      /api/...       → Service "server" → the server pod → MongoDB Atlas
      /socket.io/... → Service "server" (chat and notifications, WebSocket)
      anything else  → the React files
```

The website's nginx already passes `/api` and `/socket.io` on (client/nginx.conf.template), exactly like
in Docker Compose, so AWS only needs a plain load balancer in front of it: no Ingress controller,
no extra IAM setup. The load balancer passes the connection through as TCP, so WebSockets just work.

### Cost (it bills by the hour, so delete everything when you're done)

| What | Price |
|---|---|
| EKS cluster | $0.10 per hour |
| 2 × t3.medium nodes | see the EC2 on-demand pricing page for your region |
| Classic Load Balancer | about $0.025 per hour + data |
| Public IPv4 addresses (nodes and load balancer) | $0.005 per hour each |

Roughly $0.25–0.30 per hour in total, so about $12–15 for 2 days. Credits cover it, but set the alarm anyway.

### 0. Budget alarm first

AWS console → **Billing and Cost Management → Budgets → Create budget → Customize (advanced) →
Cost budget** → Monthly, amount e.g. $30 → add an alert at 80% of **Actual** cost → your email.

### 1. Tools and login (once)

```bash
aws --version   # already installed on your Mac; if not: brew install awscli
brew tap aws/tap
brew install aws/tap/eksctl
aws configure
```

`aws configure` asks for an access key of an **IAM user** (not the root account) with admin rights,
and a region: `eu-central-1` (Frankfurt, the one in `k8s/aws/eks-cluster.yaml`).
Delete that access key when the project is over.

Save two values for the next steps (run these in every new terminal):

```bash
export REGION=eu-central-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export REGISTRY=$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com
```

### 2. Create the cluster (about 15–20 minutes)

```bash
eksctl create cluster -f k8s/aws/eks-cluster.yaml
kubectl get nodes
```

eksctl creates the network, the cluster and 2 nodes, and points `kubectl` at the new cluster.
It also installs metrics-server, which the autoscaler needs.
To go back to the local cluster later: `kubectl config use-context kind-reddit`.

### 3. Image registry (ECR) and images

The nodes may pull from ECR in the same account by default (eksctl gives them that permission),
so no password is stored in the cluster.

```bash
aws ecr create-repository --repository-name reddit-server --region $REGION
aws ecr create-repository --repository-name reddit-client --region $REGION
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $REGISTRY
```

Build and push. The tag is the git commit, so every version has its own name:

```bash
export TAG=$(git rev-parse --short HEAD)
docker build --platform linux/amd64 -t $REGISTRY/reddit-server:$TAG ./server
docker build --platform linux/amd64 -t $REGISTRY/reddit-client:$TAG ./client
docker push $REGISTRY/reddit-server:$TAG
docker push $REGISTRY/reddit-client:$TAG
```

### 4. Secret from server/.env

Same as kind. The values never go into a file in git.

```bash
kubectl apply -f k8s/base/namespace.yaml
kubectl create secret generic server-secrets -n reddit \
  --from-env-file=<(grep -E '^(MONGODB_URI|JWT_SECRET|CLOUDINARY_URL|OPENAI_API_KEY)=' server/.env)
```

Atlas → Network Access must allow the nodes. If it already allows `0.0.0.0/0`, nothing to do.

### 5. Deploy

The aws overlay has `ACCOUNT_ID`, `REGION` and `IMAGE_TAG` as placeholders; `sed` fills them in on the way to kubectl:

```bash
kubectl kustomize k8s/overlays/aws \
  | sed "s/ACCOUNT_ID/$ACCOUNT_ID/g; s/REGION/$REGION/g; s/IMAGE_TAG/$TAG/g" \
  | kubectl apply -f -
kubectl rollout status deployment/server -n reddit
kubectl rollout status deployment/client -n reddit
```

### 6. Open the site

```bash
kubectl get service client -n reddit
```

Wait until `EXTERNAL-IP` shows a name like `xxxx.eu-central-1.elb.amazonaws.com` (a few minutes, then
DNS needs another 1–3 minutes). Open `http://<that name>`.

Optional, for neatness: tell the server its public address (CORS), then restart it:

```bash
export SITE=http://$(kubectl get service client -n reddit -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
kubectl patch configmap server-config -n reddit -p "{\"data\":{\"CLIENT_URL\":\"$SITE\"}}"
kubectl rollout restart deployment/server -n reddit
```

It's plain HTTP (no certificate). That's fine for a 2-day demo; don't reuse real passwords on it.

### What's different from kind, and why

- **1 server pod, autoscaler on the website.** With several server pods, a live chat message or
  notification only reaches people connected to the same pod (see "Chat with several server pods").
  So the live site runs 1 server pod and autoscales the website pods (2 to 4) instead.
  The real fix is the socket.io Redis adapter + a Redis pod; then the server can scale again.
- **Load balancer instead of Ingress.** One AWS load balancer straight to the website's nginx,
  which already knows where `/api` and `/socket.io` go.
- **Login limit and IP addresses.** The load balancer passes TCP through, so the server sees the
  load balancer's address, not the visitor's. The "5 wrong passwords" limit then counts per username
  for everyone together. Acceptable for a demo; a real site would turn on proxy protocol.

### Release a new version

```bash
export TAG=$(git rev-parse --short HEAD)
docker build --platform linux/amd64 -t $REGISTRY/reddit-server:$TAG ./server
docker push $REGISTRY/reddit-server:$TAG
# same two lines for the client if it changed, then step 5 again
```

### Demos on the live cluster

```bash
kubectl get pods,svc,hpa -n reddit -o wide        # pods spread over the 2 nodes
kubectl delete pod -n reddit -l app=client --wait=false   # self-healing: new pods appear
kubectl top pods -n reddit                        # metrics-server
```

### Tear down (do all of it)

Delete the app first, so Kubernetes removes the load balancer it created; then the cluster:

```bash
kubectl delete namespace reddit
eksctl delete cluster -f k8s/aws/eks-cluster.yaml --wait
aws ecr delete-repository --repository-name reddit-server --force --region $REGION
aws ecr delete-repository --repository-name reddit-client --force --region $REGION
```

Then check nothing is left (each should print an empty list):

```bash
aws elb describe-load-balancers --region $REGION --query 'LoadBalancerDescriptions[].LoadBalancerName'
aws ec2 describe-instances --region $REGION --filters Name=instance-state-name,Values=running --query 'Reservations[].Instances[].InstanceId'
aws ec2 describe-volumes --region $REGION --filters Name=status,Values=available --query 'Volumes[].VolumeId'
aws ec2 describe-addresses --region $REGION --query 'Addresses[].PublicIp'
```

Also look at **CloudFormation** in the console: the `eksctl-reddit-*` stacks should be gone.
If `eksctl delete` fails, it's usually a leftover load balancer or security group: delete it in the
EC2 console and run the delete again.

## Live on AWS Lightsail (k3s)

For when the account allows it. A brand new AWS account starts with an EC2 limit of 0 vCPUs
("Running On-Demand Standard instances"), so the EKS node groups above could not start a single
server ("You've reached your quota for maximum Fleet Requests"). Raising it needs a support case,
which can take a day. **Lightsail** is AWS's simple server service and has its own limits, so it
works right away. On it we run **k3s**: a small but complete Kubernetes (same kubectl, pods,
Services, autoscaler). The manifests are the same `k8s/overlays/aws`, nothing in the repo changes.

```
Browser → http://<static IP> (port 80)
  → k3s ServiceLB (serves the "client" Service, type LoadBalancer, on the server's own IP)
  → one of the website pods (nginx) → /api and /socket.io → Service "server" → MongoDB Atlas
```

One server (`medium_3_0`: 2 vCPU, 4 GB, $24/month, about **$1.60 for 2 days**). The static IP is
free while it's attached. ECR storage for the images is a few cents.

Run everything from the repo root, in **one terminal** (the exports only live in that terminal).

### 1. Exports

```bash
export REGION=eu-central-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export REGISTRY=$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com
export TAG=$(git rev-parse --short HEAD)
export MYIP=$(curl -s https://checkip.amazonaws.com)
echo $REGISTRY $TAG $MYIP
```

### 2. Server, static IP and firewall

```bash
aws lightsail create-instances --region $REGION --instance-names reddit-k3s \
  --availability-zone ${REGION}a --blueprint-id ubuntu_24_04 --bundle-id medium_3_0
aws lightsail allocate-static-ip --region $REGION --static-ip-name reddit-ip
aws lightsail attach-static-ip --region $REGION --static-ip-name reddit-ip --instance-name reddit-k3s
export IP=$(aws lightsail get-static-ip --region $REGION --static-ip-name reddit-ip --query staticIp.ipAddress --output text)
echo $IP
```

Open 80 for everyone, 6443 (the Kubernetes API) only for your own IP, keep 22 for SSH:

```bash
aws lightsail put-instance-public-ports --region $REGION --instance-name reddit-k3s --port-infos \
  fromPort=22,toPort=22,protocol=tcp \
  fromPort=80,toPort=80,protocol=tcp \
  "fromPort=6443,toPort=6443,protocol=tcp,cidrs=$MYIP/32"
```

If your home IP changes, run that command again with the new `MYIP`.

### 3. Install k3s

The SSH key is Lightsail's default key for the region:

```bash
aws lightsail download-default-key-pair --region $REGION --query privateKeyBase64 --output text > ~/.ssh/lightsail-$REGION.pem
chmod 600 ~/.ssh/lightsail-$REGION.pem
ssh -i ~/.ssh/lightsail-$REGION.pem -o StrictHostKeyChecking=accept-new ubuntu@$IP \
  "curl -sfL https://get.k3s.io | sh -s - --write-kubeconfig-mode 644 --tls-san $IP --disable traefik"
```

- `--tls-san $IP`: the API certificate also accepts the public IP, so kubectl works from the Mac.
- `--disable traefik`: k3s ships its own Ingress (Traefik) which would take port 80. We don't use
  an Ingress here, our website Service takes port 80 itself.

Copy the kubeconfig to the Mac, pointing at the public IP. A separate file, so the kind/EKS
contexts in `~/.kube/config` stay untouched:

```bash
ssh -i ~/.ssh/lightsail-$REGION.pem ubuntu@$IP cat /etc/rancher/k3s/k3s.yaml | sed "s/127.0.0.1/$IP/" > ~/.kube/k3s-reddit.yaml
export KUBECONFIG=~/.kube/k3s-reddit.yaml
kubectl get nodes        # 1 node, Ready
```

### 4. Images

Same as EKS step 3: build with the commit as tag and push to ECR (create the repositories once).

```bash
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $REGISTRY
docker build --platform linux/amd64 -t $REGISTRY/reddit-server:$TAG ./server
docker build --platform linux/amd64 -t $REGISTRY/reddit-client:$TAG ./client
docker push $REGISTRY/reddit-server:$TAG
docker push $REGISTRY/reddit-client:$TAG
```

### 5. Secrets

The app secret from `server/.env`, plus a pull secret for ECR. EKS nodes pull from ECR with
their IAM role; a Lightsail server has none, so k3s needs the ECR login as a secret:

```bash
kubectl apply -f k8s/base/namespace.yaml
kubectl create secret generic server-secrets -n reddit \
  --from-env-file=<(grep -E '^(MONGODB_URI|JWT_SECRET|CLOUDINARY_URL|OPENAI_API_KEY)=' server/.env)
kubectl create secret docker-registry ecr -n reddit --docker-server=$REGISTRY \
  --docker-username=AWS --docker-password=$(aws ecr get-login-password --region $REGION)
kubectl patch serviceaccount default -n reddit -p '{"imagePullSecrets":[{"name":"ecr"}]}'
```

The ECR password lasts **12 hours**. That's fine: the pods use `imagePullPolicy: IfNotPresent`,
so once pulled the images stay on the server. For a new release later, recreate the `ecr` secret
first (`kubectl delete secret ecr -n reddit`, then the create line again).

Atlas → Network Access must allow `$IP` (or `0.0.0.0/0`).

### 6. Deploy and open

Exactly the EKS command:

```bash
kubectl kustomize k8s/overlays/aws \
  | sed "s/ACCOUNT_ID/$ACCOUNT_ID/g; s/REGION/$REGION/g; s/IMAGE_TAG/$TAG/g" \
  | kubectl apply -f -
kubectl rollout status deployment/server -n reddit
kubectl rollout status deployment/client -n reddit
kubectl patch configmap server-config -n reddit -p "{\"data\":{\"CLIENT_URL\":\"http://$IP\"}}"
kubectl rollout restart deployment/server -n reddit
```

Check it:

```bash
kubectl get pods,svc,hpa -n reddit     # client Service EXTERNAL-IP = the server's IP
curl -sI http://$IP | head -1          # HTTP/1.1 200 OK
```

Open `http://<IP>` in the browser. The demos from the EKS section work the same here
(`kubectl delete pod`, `kubectl top pods`: k3s ships metrics-server).

### Tear down

```bash
aws lightsail delete-instance --region $REGION --instance-name reddit-k3s
aws lightsail release-static-ip --region $REGION --static-ip-name reddit-ip
aws ecr delete-repository --repository-name reddit-server --force --region $REGION
aws ecr delete-repository --repository-name reddit-client --force --region $REGION
```

A static IP that is **not attached** to a server is billed, so release it too. Then check
`aws lightsail get-instances --region $REGION` and `aws lightsail get-static-ips --region $REGION`
are empty.

## Live from kind with a Cloudflare tunnel

What actually runs live for the discussion. Our AWS account is new, and AWS gives a new account
0 servers until a person reviews it: EC2 ("Running On-Demand Standard instances" = 0 vCPUs, so the
EKS nodes never started) and Lightsail ("maximum limit of Lightsail Instances: 0"). We asked for an
increase (support case), but it can take a day.

So the cluster is the kind cluster on the laptop (same manifests, 3 nodes, Ingress, autoscaler),
and a Cloudflare quick tunnel gives it a public https address. No account and no open ports:
cloudflared on the laptop opens an outgoing connection to Cloudflare, and visitors come in through it.

```
Browser → https://<random>.trycloudflare.com (Cloudflare)
  → cloudflared on the laptop → localhost:8081 → kind → ingress-nginx
      /api, /socket.io → Service "server" → the server pod → MongoDB Atlas
      anything else    → Service "client" → a website pod (nginx)
```

It works with no code changes because the website calls `/api` and `/socket.io` on its own
address (`VITE_API_URL` is empty in the image), and the Ingress has no host rule.

### Steps

1. The kind cluster as in "Kubernetes with kind" above (steps 1 to 5), with `OPENAI_API_KEY` in the secret.
2. One server pod, so live chat and notifications reach everyone (see "Chat with several server pods").
   `maxReplicas` matters too: a restart uses CPU, and the autoscaler would add pods again.

```bash
kubectl patch hpa server -n reddit -p '{"spec":{"minReplicas":1,"maxReplicas":1}}'
kubectl scale deployment/server -n reddit --replicas=1
```

3. cloudflared (Cloudflare's release file; Homebrew builds it from source on an Intel Mac):

```bash
cd /tmp && curl -sLO https://github.com/cloudflare/cloudflared/releases/download/2026.12.2/cloudflared-darwin-amd64.tgz
tar -xzf cloudflared-darwin-amd64.tgz && sudo install -m 0755 cloudflared /usr/local/bin/cloudflared && cd -
```

4. Start the tunnel in its own terminal tab and leave it open. It prints the public address:

```bash
cloudflared tunnel --url http://localhost:8081
```

5. Tell the server its public address (CORS and the password reset link), in another tab:

```bash
export SITE=https://<the printed name>.trycloudflare.com
kubectl patch configmap server-config -n reddit -p "{\"data\":{\"CLIENT_URL\":\"$SITE\"}}"
kubectl rollout restart deployment/server -n reddit
```

6. Keep the laptop awake (charger in, lid open) and Docker Desktop running:

```bash
caffeinate -dimsu
```

### Good to know

- The address changes every time cloudflared restarts: do step 5 again and share the new link.
- It is only up while the laptop is on. For something permanent, use EKS or Lightsail once AWS
  raises the limits; the steps above are ready and the manifests are the same.
- For the autoscaling demo, `kubectl apply -k k8s/overlays/kind` brings back the normal HPA (3 to 8).
  Run the patch in step 2 again afterwards.
- To stop: Ctrl+C in the cloudflared tab, then `kind delete cluster --name reddit`.

## Problems we hit

- **Port 5000 already in use on a Mac**: AirPlay Receiver uses it. Run the server locally with `PORT=5001`, or turn AirPlay Receiver off. Inside Docker and Kubernetes the server still uses 5000.
- **`querySrv ECONNREFUSED` / `ETIMEOUT` when connecting to Atlas**: some networks block the DNS lookup that `mongodb+srv://` needs. Use the long `mongodb://host1,host2,host3/...` connection string from Atlas (Connect → Drivers → older driver version) in `server/.env`.
- **`404 Not Found` from nginx right after `kubectl apply`**: the Ingress controller hadn't read the new rules yet. Wait a few seconds.
- **`Metrics API not available`**: metrics-server needs about a minute after it starts.
- **HPA shows `<unknown>`**: the pods have no CPU `requests`, or metrics-server isn't ready yet.
- **Pod stuck in `ErrImagePull`**: the image tag doesn't exist in the cluster. Run `kind load docker-image` for it.
- **Chat message didn't show live with 3 pods**: the two users were connected to different pods. See "Chat with several server pods" above.
- **Containers took 10+ seconds to stop**: Node as PID 1 ignored SIGTERM. Fixed in `server/src/server.js`.
