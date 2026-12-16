FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG PRISMA_SCHEMA=prisma/schema.postgresql.prisma
RUN npx prisma generate --schema=${PRISMA_SCHEMA}
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts

RUN mkdir -p /app/storage/uploads /app/storage/backups && chown -R nextjs:nodejs /app/storage /app/prisma
USER nextjs

EXPOSE 3000
ENV PORT=3000
CMD ["npm", "run", "start"]
