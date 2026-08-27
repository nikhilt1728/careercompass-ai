FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
COPY worker/package.json worker/package.json
RUN npm ci --omit=dev
COPY server server
COPY worker worker
RUN mkdir -p /app/.data/private-uploads && chown -R node:node /app/.data
USER node
CMD ["node", "worker/src/worker.js"]
