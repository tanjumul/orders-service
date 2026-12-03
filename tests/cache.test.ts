import { createOrder, setStock } from '../src/orders';
import { getCachedPendingCount, getRedis } from '../src/cache';

describe('pending-count cache', () => {
  beforeAll(async () => {
    await getRedis().del('orders:pending:cust-3'); 
    await setStock('SKU-200', 20);
  });

  it('caches the pending count after an order is placed', async () => {
    await createOrder('cust-3', 'SKU-200', 1);
    expect(await getCachedPendingCount('cust-3')).toBe(1);
  });

  it('returns null for customers with no cached count', async () => {
    expect(await getCachedPendingCount('cust-unknown')).toBeNull();
  });
});
