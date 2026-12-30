# 1. Pin an explicit slim Linux + Node runtime (never floating :latest)
FROM node:22-slim

# 2. Install OpenSSL + CA certificates required by Prisma's Linux query engine
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# 3. Set working directory inside the container
WORKDIR /app

# 4. Copy ONLY dependency manifests first to maximize Docker layer caching
COPY package*.json ./
RUN npm ci

# 5. Copy Prisma schema/config and generate the Prisma Client for Linux
COPY prisma ./prisma
COPY prisma.config.* ./
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

# 6. Copy the rest of your application source (filtered by .dockerignore)
COPY . .

# 7. Stamp immutable commit metadata passed in at build time
ARG BUILD_SHA=local
RUN printf '{"commit":"%s"}\n' "$BUILD_SHA" > build-info.json \
  && chown -R node:node /app

# 8. Drop root privileges before running the app
USER node

CMD ["node", "index.js"]