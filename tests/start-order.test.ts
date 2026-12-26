import { beforeEach, describe, expect, it, vi } from 'vitest';

const callFn = vi.hoisted(() => vi.fn());
vi.mock('../src/lib/pay', () => ({ callFn }));
import { forgetUnpaid, startOrder } from '../src/lib/start-order';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
const cart = { lines: [{ productId: 'a', packQty: 50, count: 1 }], pincode: '622001' };
const buy = (body: unknown = cart, total = '₹409.50') => startOrder('checkout-cart', 't', body, total);
const fns = () => callFn.mock.calls.map((c) => c[0]);
let n = 0;
let refuse = 0;

beforeEach(() => {
  store.clear();
  callFn.mockReset();
  n = 0;
  refuse = 0;
  callFn.mockImplementation(async (fn: string, _t: string, body: { orderId?: string }) => {
    if (fn === 'pay-order' && refuse) throw Object.assign(new Error('refused'), { status: refuse });
    return { orderId: fn === 'pay-order' ? body.orderId : `o${++n}` };
  });
});

describe('startOrder', () => {
  it('reopens the same order on a second press', async () => {
    expect((await buy()).orderId).toBe('o1');
    expect((await buy()).orderId).toBe('o1');
    expect(fns()).toEqual(['checkout-cart', 'pay-order']);
  });
  it('makes a new order when the boxes, pincode or total changed, or after payment', async () => {
    await buy();
    expect((await buy({ ...cart, pincode: '600001' })).orderId).toBe('o2');
    expect((await buy({ ...cart, pincode: '600001' }, '₹1')).orderId).toBe('o3');
    forgetUnpaid();
    expect((await buy({ ...cart, pincode: '600001' }, '₹1')).orderId).toBe('o4');
  });
  it.each([404, 410])('makes a new order when the old one is gone (%i)', async (s) => {
    await buy();
    refuse = s;
    expect((await buy()).orderId).toBe('o2');
  });
  it('stops when the order is already placed, and orders again only on the next press', async () => {
    await buy();
    refuse = 409;
    await expect(buy()).rejects.toThrow('refused');
    expect((await buy()).orderId).toBe('o2');
  });
  it('keeps the order when the server cannot be reached', async () => {
    await buy();
    refuse = 500;
    await expect(buy()).rejects.toThrow();
    refuse = 0;
    expect((await buy()).orderId).toBe('o1');
  });
});
