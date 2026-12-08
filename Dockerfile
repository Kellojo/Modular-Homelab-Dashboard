FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
# Settings saved on the /settings page (SQLite); mount a volume here to keep them.
ENV DATA_DIR=/app/data
COPY --from=builder /app/build build/
COPY --from=builder /app/node_modules node_modules/
COPY package.json dashboard.yaml ./
RUN mkdir -p /app/data && chown node:node /app/data
VOLUME /app/data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
USER node
CMD ["node", "build"]
