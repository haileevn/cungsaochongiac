# Stage 1: Build React + Vite frontend
FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
# Force devDependencies installation even when Coolify injects NODE_ENV=production at build time
RUN npm ci --include=dev

COPY index.html vite.config.js ./
COPY src ./src
RUN npm run build

# Stage 2: Production runtime (minimal, non-root, built-in node:sqlite)
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3005 \
    TZ=Asia/Ho_Chi_Minh \
    DATA_DIR=/app/data

# Install tzdata for accurate Asia/Ho_Chi_Minh timestamps & lunar calendar
RUN apk add --no-cache tzdata

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server ./server
COPY --from=builder /app/dist ./dist

# Ensure persistent data directory exists and is owned by non-root user
RUN mkdir -p /app/data/backups && chown -R node:node /app

USER node

EXPOSE 3005

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3005/api/health || exit 1

CMD ["node", "server/index.js"]
