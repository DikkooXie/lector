FROM node:22-alpine

WORKDIR /app
COPY src ./src

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8788 \
    DB_PATH=/app/data/lector.db

VOLUME ["/app/data"]
EXPOSE 8788

CMD ["node", "--no-warnings=ExperimentalWarning", "src/index.mjs"]
