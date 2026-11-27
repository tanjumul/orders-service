import { createOrder, countPending, setStock, getStock, OutOfStockError } from '../src/orders';

describe('orders', () => {
  beforeAll(async () => {
    await setStock('SKU-100', 10);
  });

  it('creates a pending order and reserves stock', async () => {
    const order = await createOrder('cust-1', 'SKU-100', 3);
    expect(order.status).toBe('pending');
    expect(await getStock('SKU-100')).toBe(7);
  });

  it('counts exactly one pending order in the system', async () => {
    expect(await countPending()).toBe(1);
  });

  it('rejects orders larger than stock', async () => {
    await expect(createOrder('cust-1', 'SKU-100', 50)).rejects.toBeInstanceOf(OutOfStockError);
  });
});
