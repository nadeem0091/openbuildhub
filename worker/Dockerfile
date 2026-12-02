# OpenBuild Hub scanner worker. Runs as a normal user; uploaded files are only read.
FROM node:22-bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends osslsigncode ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
USER node
ENV NODE_ENV=production
CMD ["node", "src/index.mjs"]
