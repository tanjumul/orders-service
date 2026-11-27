import { createOrder, cancelOrder, setStock, getStock, countPending } from '../src/orders';

describe('inventory', () => {
  beforeAll(async () => {
    await setStock('SKU-100', 5);
  });

  it('restores stock when an order is cancelled', async () => {
    const order = await createOrder('cust-2', 'SKU-100', 2);
    expect(await getStock('SKU-100')).toBe(3);
    await cancelOrder(order.id);
    expect(await getStock('SKU-100')).toBe(5);
  });

  it('has no pending orders after cancellation', async () => {
    expect(await countPending()).toBe(0);
  });
});
