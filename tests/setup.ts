import { migrate, getPool, closePool } from '../src/db';
import { closeRedis } from '../src/cache';

beforeAll(async () => {
  await migrate();
});

afterAll(async () => {
  await getPool().query('TRUNCATE orders, inventory RESTART IDENTITY CASCADE');
  await closeRedis();
  await closePool();
});
