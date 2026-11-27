import { Pool } from 'pg';

let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    const schema = process.env.PG_SCHEMA ?? 'public';
    pool = new Pool({
      connectionString:
        process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/orders_test',
      options: `-c search_path=${schema}`,
    });
  }
  return pool;
}

export async function migrate(): Promise<void> {
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS inventory (
      sku TEXT PRIMARY KEY,
      on_hand INT NOT NULL CHECK (on_hand >= 0)
    )`);
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      customer_id TEXT NOT NULL,
      sku TEXT NOT NULL REFERENCES inventory(sku),
      qty INT NOT NULL CHECK (qty > 0),
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
