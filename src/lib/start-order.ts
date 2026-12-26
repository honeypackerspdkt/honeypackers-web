import { callFn, type CheckoutStart } from './pay';

/**
 * Makes an order and gets it ready to pay. The order is remembered until it is paid, so closing the payment window and
 * pressing Pay again for the same boxes reopens that order instead of making a second one.
 */
const KEY = 'hp-unpaid';
const DAY = 24 * 60 * 60 * 1000;
interface Unpaid {
  key: string;
  orderId: string;
  at: number;
}

const read = (): Unpaid | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as Unpaid | null;
    return v && v.orderId && Date.now() - v.at < DAY ? v : null;
  } catch {
    return null;
  }
};
const write = (v: Unpaid) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage blocked: the next press makes a new order, as before */
  }
};
export const forgetUnpaid = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

/** Same order = same function, same request and same total shown (a price change makes a new order). */
async function orderKey(...parts: unknown[]): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(parts)));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function startOrder(fn: 'checkout-cart' | 'checkout-custom', token: string, body: unknown, total: string): Promise<CheckoutStart> {
  const key = await orderKey(fn, body, total);
  const made = read();
  if (made?.key === key) {
    try {
      return await callFn<CheckoutStart>('pay-order', token, { orderId: made.orderId, resume: true });
    } catch (e) {
      const status = (e as { status?: number }).status;
      // 409 already placed: say so, and let the next press order again. 404 / 410 gone or cancelled: make a new one now.
      if (status === 409 || status === 404 || status === 410) forgetUnpaid();
      if (status !== 404 && status !== 410) throw e;
    }
  }
  const start = await callFn<CheckoutStart>(fn, token, body);
  write({ key, orderId: start.orderId, at: Date.now() });
  return start;
}
