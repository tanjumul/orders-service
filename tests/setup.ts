import { migrate, getPool, closePool } from '../src/db';
import { closeRedis } from '../src/cache';
const worker = process.env.JEST_WORKER_ID ?? '1';
process.env.PG_SCHEMA = `test_w${worker}`;
process.env.REDIS_PREFIX = `test:w${worker}:`; 

beforeAll(async () => {
  await getPool().query(`CREATE SCHEMA IF NOT EXISTS ${process.env.PG_SCHEMA}`);
  await migrate();
  await getPool().query('TRUNCATE orders, inventory RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await getPool().query('TRUNCATE orders, inventory RESTART IDENTITY CASCADE');
  await closeRedis();
  await closePool();
});
