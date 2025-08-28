# Multi-stage build for API (Node 20 Alpine)
FROM node:20-alpine AS base
WORKDIR /app

# Install OS deps
RUN apk add --no-cache curl

# Copy manifests
COPY package.json package-lock.json* ./

# Install all deps including dev (tsx)
RUN npm ci --include=dev

# Copy source
COPY . .

# Expose API port
ENV API_PORT=3001
EXPOSE 3001

# Runtime env defaults (override in hosting)
ENV NODE_ENV=production \
    CORS_ORIGIN=http://localhost:5173

# Start the API directly via tsx on TS sources
CMD ["npm","run","dev:server"]


