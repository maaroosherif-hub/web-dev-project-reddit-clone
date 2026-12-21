# Deployment: Docker and Kubernetes

The app can run in 3 ways. You only need the first one to work on features.

| Way | Command | Address | Used for |
|---|---|---|---|
| Normal dev | `npm run dev` (client and server) | localhost:5173 | writing code |
| Docker Compose | `docker compose up --build` | localhost:8080 | running everything with one command |
| Kubernetes (kind) | see below | localhost:8081 | load balancing, self-healing, autoscaling |

Nothing here changes how the app works on your laptop. These are extra files only.

You need **Docker Desktop**. For Kubernetes you also need **kind** and **kubectl** (`brew install kind kubectl`).

## Files

```
server/Dockerfile            image for the API (Node)
server/.dockerignore         keeps node_modules and .env out of the image
client/Dockerfile            builds the React app, then serves it with nginx (2 stages)
client/nginx.conf.template   nginx settings: serve the site, send /api to the server
docker-compose.yml           runs server + client together

k8s/kind-cluster.yaml             the local cluster: 1 control plane + 2 workers
k8s/namespace.yaml                the "reddit" namespace (a folder for our objects)
k8s/server-config.yaml            ConfigMap: normal settings (PORT, NODE_ENV, CLIENT_URL)
k8s/server-secrets.example.yaml   template of the Secret (no real values)
k8s/server-deployment.yaml        server: 3 pods, probes, resources, rolling updates
k8s/server-service.yaml           one fixed address for the server pods (server:5000)
k8s/client.yaml                   website: 2 pods + Service (client:80)
k8s/ingress.yaml                  front door: /api → server, everything else → website
k8s/ingress-controller-patch.yaml runs ingress-nginx on the node that has port 8081
k8s/server-hpa.yaml               autoscaler: 3 to 8 server pods depending on CPU
k8s/metrics-server-patch.yaml     makes metrics-server work on kind (local only)
```

## How a request travels

```
Browser → localhost:8081
  → kind sends it to port 80 of the control-plane node
    → ingress-nginx checks the rules in k8s/ingress.yaml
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
Only the sensitive values are taken from it (database, login secret, Cloudinary key, dev user).

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/server-config.yaml
kubectl create secret generic server-secrets -n reddit \
  --from-env-file=<(grep -E '^(MONGODB_URI|JWT_SECRET|CLOUDINARY_URL|DEV_USER_ID)=' server/.env)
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
kubectl apply -f k8s/server-deployment.yaml -f k8s/server-service.yaml \
  -f k8s/client.yaml -f k8s/ingress.yaml -f k8s/server-hpa.yaml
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

  Put it back after the demo with `kubectl apply -f k8s/server-hpa.yaml`.
- The real fix is a socket.io "adapter" that lets the pods pass events to each other
  (the usual one uses Redis). It's a new library and a new pod, so it needs the group's OK first.

## Release a new version

```bash
docker build -t reddit-server:v3 ./server
kind load docker-image reddit-server:v3 --name reddit
# change the image in k8s/server-deployment.yaml to reddit-server:v3, then:
kubectl apply -f k8s/server-deployment.yaml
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

## Problems we hit

- **Port 5000 already in use on a Mac**: AirPlay Receiver uses it. Run the server locally with `PORT=5001`, or turn AirPlay Receiver off. Inside Docker and Kubernetes the server still uses 5000.
- **`querySrv ECONNREFUSED` / `ETIMEOUT` when connecting to Atlas**: some networks block the DNS lookup that `mongodb+srv://` needs. Use the long `mongodb://host1,host2,host3/...` connection string from Atlas (Connect → Drivers → older driver version) in `server/.env`.
- **`404 Not Found` from nginx right after `kubectl apply`**: the Ingress controller hadn't read the new rules yet. Wait a few seconds.
- **`Metrics API not available`**: metrics-server needs about a minute after it starts.
- **HPA shows `<unknown>`**: the pods have no CPU `requests`, or metrics-server isn't ready yet.
- **Pod stuck in `ErrImagePull`**: the image tag doesn't exist in the cluster. Run `kind load docker-image` for it.
- **Chat message didn't show live with 3 pods**: the two users were connected to different pods. See "Chat with several server pods" above.
- **Containers took 10+ seconds to stop**: Node as PID 1 ignored SIGTERM. Fixed in `server/src/server.js`.
