import { prisma } from "@/lib/prisma";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function consumeRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
  blockSeconds?: number;
}): Promise<RateLimitResult> {
  const now = new Date();
  const windowMs = options.windowSeconds * 1000;
  const blockMs = (options.blockSeconds ?? options.windowSeconds) * 1000;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.rateLimitBucket.findUnique({
      where: { bucketKey: options.key },
    });

    if (!existing || existing.expiresAt <= now) {
      const expiresAt = new Date(now.getTime() + windowMs);
      await tx.rateLimitBucket.upsert({
        where: { bucketKey: options.key },
        update: {
          count: 1,
          windowStart: now,
          expiresAt,
          blockedUntil: null,
        },
        create: {
          bucketKey: options.key,
          count: 1,
          windowStart: now,
          expiresAt,
          blockedUntil: null,
        },
      });
      return {
        allowed: true,
        remaining: Math.max(options.limit - 1, 0),
        retryAfterSeconds: 0,
      };
    }

    if (existing.blockedUntil && existing.blockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(Math.ceil((existing.blockedUntil.getTime() - now.getTime()) / 1000), 1),
      };
    }

    const nextCount = existing.count + 1;
    if (nextCount > options.limit) {
      const blockedUntil = new Date(now.getTime() + blockMs);
      await tx.rateLimitBucket.update({
        where: { id: existing.id },
        data: {
          count: nextCount,
          blockedUntil,
          expiresAt: blockedUntil > existing.expiresAt ? blockedUntil : existing.expiresAt,
        },
      });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(Math.ceil(blockMs / 1000), 1),
      };
    }

    await tx.rateLimitBucket.update({
      where: { id: existing.id },
      data: { count: nextCount },
    });

    return {
      allowed: true,
      remaining: Math.max(options.limit - nextCount, 0),
      retryAfterSeconds: 0,
    };
  });
}

export async function clearRateLimit(key: string): Promise<void> {
  await prisma.rateLimitBucket.deleteMany({ where: { bucketKey: key } });
}
