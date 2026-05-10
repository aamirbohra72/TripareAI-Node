import Redis from 'ioredis';
import { config } from '../config';
import { logger } from '../logger';
import type { MergedHotelOffer } from '../domain/types';

let client: Redis | null = null;

export function getRedis(): Redis {
  if (!client) {
    client = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
    });
    client.on('error', (err) => {
      logger.error({ err }, 'Redis connection error');
    });
  }
  return client;
}

export async function closeRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
  }
}

function cityKey(city: string): string {
  return city.trim().toLowerCase();
}

export async function saveMergedOffers(
  city: string,
  offers: MergedHotelOffer[],
): Promise<void> {
  const r = getRedis();
  const ck = cityKey(city);
  const jsonKey = `hotel:merged:${ck}`;
  const zkey = `hotel:merged:${ck}:price`;

  const pipe = r.pipeline();
  pipe.set(jsonKey, JSON.stringify(offers), 'EX', config.REDIS_CACHE_TTL_SECONDS);
  pipe.del(zkey);
  for (const o of offers) {
    const member = JSON.stringify(o);
    pipe.zadd(zkey, o.price, member);
  }
  pipe.expire(zkey, config.REDIS_CACHE_TTL_SECONDS);
  const result = await pipe.exec();
  if (!result) {
    throw new Error('Redis pipeline returned no result');
  }
  const failed = result.find(([err]) => err);
  if (failed?.[0]) {
    throw failed[0];
  }
  logger.debug(
    {
      redisUrl: config.REDIS_URL,
      city: ck,
      jsonKey,
      zkey,
      offerCount: offers.length,
    },
    'Merged offers saved to Redis',
  );
}

/**
 * Price filtering using Redis sorted set scores (requirement: filter inside Redis).
 */
export async function filterOffersByPriceRange(
  city: string,
  minPrice: number,
  maxPrice: number,
): Promise<MergedHotelOffer[]> {
  const r = getRedis();
  const zkey = `hotel:merged:${cityKey(city)}:price`;
  const raw = await r.zrangebyscore(zkey, minPrice, maxPrice);
  logger.debug(
    { redisUrl: config.REDIS_URL, zkey, minPrice, maxPrice, hitCount: raw.length },
    'Filtered offers from Redis',
  );
  return raw.map((row) => JSON.parse(row) as MergedHotelOffer);
}

export async function pingRedis(): Promise<boolean> {
  try {
    const r = getRedis();
    const pong = await r.ping();
    return pong === 'PONG';
  } catch {
    return false;
  }
}
