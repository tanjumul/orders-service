import Redis from 'ioredis';
import { migrate, getPool, closePool } from '../src/db';
import { closeRedis, getRedis } from '../src/cache';

const workerId = process.env.JEST_WORKER_ID ?? '';
if (!/^\d+$/.test(workerId)) {
  throw new Error(`JEST_WORKER_ID must be numeric, got ${workerId || 'undefined'}`);
}

const schema = `test_w${workerId}`;
const redisPrefix = `test:w${workerId}:`;

process.env.PG_SCHEMA = schema;
process.env.REDIS_PREFIX = redisPrefix;

const READY_TIMEOUT_MS = 15_000;
const RETRY_MS = 250;

jest.setTimeout(30_000);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(label: string, probe: () => Promise<unknown>): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let lastError: unknown;

  for (;;) {
    try {
      await probe();
      return;
    } catch (error) {
      lastError = error;
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      await sleep(Math.min(RETRY_MS, remaining));
    }
  }

  const reason = lastError instanceof Error ? lastError.message : String(lastError ?? 'timed out');
  throw new Error(`Timed out after 15s waiting for ${label}: ${reason}`);
}

async function resetWorkerTables(): Promise<void> {
  await getPool().query(`TRUNCATE ${schema}.orders, ${schema}.inventory RESTART IDENTITY CASCADE`);
}

async function resetWorkerRedisKeys(): Promise<void> {
  const raw = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: 1,
  });
  try {
    let cursor = '0';
    do {
      const [next, keys] = await raw.scan(cursor, 'MATCH', `${redisPrefix}*`, 'COUNT', 200);
      cursor = next;
      if (keys.length > 0) {
        await raw.del(...keys);
      }
    } while (cursor !== '0');
  } finally {
    await raw.quit();
  }
}

beforeAll(async () => {
  await waitFor('Postgres', async () => {
    try {
      await getPool().query('SELECT 1');
    } catch (error) {
      await closePool();
      throw error;
    }
  });

  await waitFor('Redis', async () => {
    try {
      const reply = await getRedis().ping();
      if (reply !== 'PONG') throw new Error(`unexpected PING reply: ${reply}`);
    } catch (error) {
      await closeRedis();
      throw error;
    }
  });

  await getPool().query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
  await migrate();
  await resetWorkerTables();
  await resetWorkerRedisKeys();
});

afterAll(async () => {
  await closeRedis();
  await closePool();
});
