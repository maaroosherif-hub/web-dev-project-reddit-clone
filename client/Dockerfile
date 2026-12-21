# ---------- Stage 1: build the React app ----------
FROM node:24-alpine AS build
WORKDIR /app

# Same caching trick as the server: packages first, code after.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Empty = call the API on the same address as the website (nginx passes it on).
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- Stage 2: serve the built files with nginx ----------
# Only the finished files are copied over. Node, node_modules and the source
# stay behind in stage 1, so this image is tiny.
FROM nginx:1.29-alpine

# nginx fills in ${API_HOST} from this template when the container starts.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV API_HOST=server:5000

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
