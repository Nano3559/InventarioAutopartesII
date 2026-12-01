# Build from the repository root: docker build -f backend/Dockerfile .
FROM node:20-bookworm-slim AS backend-build
WORKDIR /app/backend
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json ./
COPY backend/prisma ./prisma
RUN npm ci && npx prisma generate
COPY backend/src ./src
COPY backend/tsconfig.json ./tsconfig.json
RUN npm run build

FROM python:3.11-slim-bookworm AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 openssl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=backend-build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY ml/demand/requirements-runtime.txt /app/ml/demand/requirements-runtime.txt
RUN python -m pip install --no-cache-dir -r /app/ml/demand/requirements-runtime.txt
COPY --from=backend-build /app/backend /app/backend
COPY ml/demand/*.py /app/ml/demand/
COPY ml/demand/v2 /app/ml/demand/v2
COPY ml/demand/versions /app/ml/demand/versions
COPY ml/demand/data /app/ml/demand/data
COPY ml/demand/reports /app/ml/demand/reports
COPY ml/demand/models /app/ml/demand/models
RUN useradd --create-home --uid 10001 repuesto \
    && mkdir -p /app/ml/demand/tmp /app/backend/uploads \
    && chown -R repuesto:repuesto /app/ml/demand/tmp /app/backend/uploads
ENV NODE_ENV=production \
    DEMAND_PYTHON=/usr/local/bin/python \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
WORKDIR /app/backend
USER repuesto
EXPOSE 3000
# Preserve the existing deployment migration policy. Smoke tests override CMD.
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && exec node dist/server.js"]
