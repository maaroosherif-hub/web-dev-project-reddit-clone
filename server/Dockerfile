# Base image: a small Linux (alpine) with Node 24 already installed.
FROM node:24-alpine

# Every command below runs inside /app in the container.
WORKDIR /app

# Copy only the package files first. As long as they don't change,
# Docker reuses the cached install below and rebuilds take seconds.
COPY package.json package-lock.json ./

# Clean install from the lock file, without dev-only packages.
RUN npm ci --omit=dev

# Now the code. It changes often, so it comes after the install.
COPY src ./src

# Production mode (this also hides the /dev test page).
ENV NODE_ENV=production

# The port the app listens on inside the container.
EXPOSE 5000

# Run as the "node" user that the image provides, not as root.
USER node

# What runs when the container starts (same as "npm start").
CMD ["node", "src/server.js"]
