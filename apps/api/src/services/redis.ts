import Redis from "ioredis";
import { env } from "../config/env";

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true
});

export async function cacheMarketOdds(
  marketId: string,
  yesProbabilityBps: number,
  noProbabilityBps: number
): Promise<void> {
  await redis.hset(`market:${marketId}:odds`, {
    yesProbabilityBps: yesProbabilityBps.toString(),
    noProbabilityBps: noProbabilityBps.toString(),
    updatedAt: Date.now().toString()
  });
}

