import { getPool } from './db';
import { cachePendingCount } from './cache';

export interface Order {
  id: number;
  customer_id: string;
  sku: string;
  qty: number;
  status: string;
}

export class OutOfStockError extends Error {}

export async function setStock(sku: string, onHand: number): Promise<void> {
  await getPool().query(
    `INSERT INTO inventory (sku, on_hand) VALUES ($1, $2)
     ON CONFLICT (sku) DO UPDATE SET on_hand = EXCLUDED.on_hand`,
    [sku, onHand],
  );
}

export async function getStock(sku: string): Promise<number> {
  const r = await getPool().query('SELECT on_hand FROM inventory WHERE sku = $1', [sku]);
  return r.rows[0]?.on_hand ?? 0;
}

export async function createOrder(customerId: string, sku: string, qty: number): Promise<Order> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const upd = await client.query(
      'UPDATE inventory SET on_hand = on_hand - $2 WHERE sku = $1 AND on_hand >= $2',
      [sku, qty],
    );
    if (upd.rowCount === 0) throw new OutOfStockError(`insufficient stock for ${sku}`);
    const ins = await client.query(
      'INSERT INTO orders (customer_id, sku, qty) VALUES ($1, $2, $3) RETURNING *',
      [customerId, sku, qty],
    );
    await client.query('COMMIT');
    const order = ins.rows[0] as Order;
    await cachePendingCount(customerId, await countPending(customerId));
    return order;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function countPending(customerId?: string): Promise<number> {
  const r = customerId
    ? await getPool().query(
        "SELECT count(*)::int AS n FROM orders WHERE status = 'pending' AND customer_id = $1",
        [customerId],
      )
    : await getPool().query("SELECT count(*)::int AS n FROM orders WHERE status = 'pending'");
  return r.rows[0].n;
}

export async function cancelOrder(id: number): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const r = await client.query(
      "UPDATE orders SET status = 'cancelled' WHERE id = $1 AND status = 'pending' RETURNING sku, qty",
      [id],
    );
    if (r.rowCount) {
      await client.query('UPDATE inventory SET on_hand = on_hand + $2 WHERE sku = $1', [
        r.rows[0].sku,
        r.rows[0].qty,
      ]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
