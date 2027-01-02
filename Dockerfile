FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS web
WORKDIR /src/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
# Pemeriksa terjemahan saat build juga membaca pesan dari server
COPY server/src /src/server/src
RUN npm run build

FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
# npm dan kawan-kawannya hanya dipakai saat memasang. Dibuang supaya celah di dalamnya tidak ikut ke produksi
RUN npm ci --omit=dev && rm -rf /root/.npm /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn* /usr/local/bin/yarn*
COPY server/src ./src
COPY server/migrations ./migrations
COPY --from=web /src/web/dist /app/web/dist
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node -e "fetch('http://localhost:'+(process.env.PORT||8787)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "src/main.ts"]
