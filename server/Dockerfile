FROM node:22-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN pnpm install --frozen-lockfile
RUN DATABASE_URL="postgresql://sweety:sweety@db:5432/sweety_db" DIRECT_URL="postgresql://sweety:sweety@db:5432/sweety_db" pnpm exec prisma generate
COPY src ./src
COPY generated ./generated
EXPOSE 5000
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node src/server.js"]
