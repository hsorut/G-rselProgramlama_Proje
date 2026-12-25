FROM node:24-bookworm-slim

WORKDIR /app

COPY AtolyeV2/package.json AtolyeV2/package-lock.json ./
RUN npm ci

COPY AtolyeV2/ ./
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4173
ENV ATOLYE_DATA=/data

RUN mkdir -p /data/documents
EXPOSE 4173

CMD ["node", "server.js", "serve"]
