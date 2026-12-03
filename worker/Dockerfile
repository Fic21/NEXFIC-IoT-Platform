
FROM node:22-alpine

WORKDIR /app

COPY web/package*.json ./

RUN npm install

COPY web/src ./web/src
COPY worker ./worker

ENV NODE_ENV=production

CMD ["npx", "tsx", "worker/src/index.ts"]
