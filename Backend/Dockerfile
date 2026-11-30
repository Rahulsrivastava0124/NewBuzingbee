# syntax=docker/dockerfile:1
# Cache mounts below keep the npm download cache (and Next.js build cache)
# between builds, so rebuilds skip re-downloading packages. Needs BuildKit
# (the default builder since Docker 23).
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund

COPY . .

# Run as the unprivileged user that ships with the image
USER node
EXPOSE 3000
CMD ["node", "index.js"]
