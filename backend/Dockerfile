FROM node:20-alpine

WORKDIR /app

# Copy workspace manifests and root lockfile
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/
COPY ai-service/package.json ./ai-service/
COPY document-service/package.json ./document-service/
COPY frontend/package.json ./frontend/
RUN npm ci --omit=dev --workspace=health-copilot-backend --workspace=health-copilot-ai-service --workspace=health-copilot-document-service --include-workspace-root

# Copy backend and shared in-process services
COPY backend ./backend
COPY ai-service ./ai-service
COPY document-service ./document-service

WORKDIR /app/backend

EXPOSE 5001

ENV NODE_ENV=production
ENV PORT=5001

CMD ["node", "src/server.js"]
