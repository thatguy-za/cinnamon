FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
# Native modules ship prebuilt binaries, so no install scripts or compiler are needed.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-bookworm-slim
# For the Telegram bot: ffmpeg reads videos, yt-dlp downloads them.
ARG TARGETARCH
RUN apt-get update \
	&& apt-get install -y --no-install-recommends ffmpeg ca-certificates curl \
	&& case "$TARGETARCH" in arm64) suffix=_aarch64 ;; *) suffix= ;; esac \
	&& curl -fsSL -o /usr/local/bin/yt-dlp "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux$suffix" \
	&& chmod 755 /usr/local/bin/yt-dlp \
	&& rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data PORT=3000 BODY_SIZE_LIMIT=40M
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
RUN mkdir /data && chown node:node /data
COPY --chmod=755 docker-entrypoint.sh /usr/local/bin/cinnamon-entrypoint
VOLUME /data
EXPOSE 3000
HEALTHCHECK CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/login',{redirect:'manual'}).then(r=>process.exit(r.status<500?0:1),()=>process.exit(1))"
ENTRYPOINT ["cinnamon-entrypoint"]
CMD ["node", "build"]
