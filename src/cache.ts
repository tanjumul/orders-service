import Redis from 'ioredis';

let client: Redis | undefined;

export function getRedis(): Redis {
  if (!client) {
    client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      keyPrefix: process.env.REDIS_PREFIX ?? '',
      maxRetriesPerRequest: 1,
    });
  }
  return client;
}

export async function cachePendingCount(customerId: string, count: number): Promise<void> {
  await getRedis().set(`orders:pending:${customerId}`, String(count), 'EX', 300);
}

export async function getCachedPendingCount(customerId: string): Promise<number | null> {
  const v = await getRedis().get(`orders:pending:${customerId}`);
  return v === null ? null : Number(v);
}

export async function closeRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = undefined;
  }
}
