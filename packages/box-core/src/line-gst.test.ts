import { describe, expect, it } from 'vitest';
import { emptyLayers, orderTotals } from './calc';
import { defaultCompany } from './company';
import { shareByRate } from './gst';
import { buildInvoiceModel } from './invoice';
import { cartTotals, checkoutTotals, priceCart } from './pricing';
import { colourOf, findInGroups, groupProducts, pickVariant, variantName } from './product-groups';
import type { BoxColour, Order, Ply, Product } from './types';

const product = (id: string, colour: BoxColour | undefined, ply: Ply, over: Partial<Product> = {}, size = 100, kind: string | undefined = 'ecommerce'): Product => ({
  id, slug: `s-${id}`, name: variantName(`${size} e-commerce box`, colour ?? 'brown', ply), description: '', ply,
  spec: { length: size, width: size, height: size, ply, perLayer: false, layers: emptyLayers(), ...(kind ? { kind } : {}), ...(colour ? { colour } : {}) },
  packs: [{ qty: 25, price: 100 }], hsn: '48191010', taxPct: colour === 'white' ? 18 : 5, stockQty: null, photos: [], active: true, sort: 0, createdAt: '', updatedAt: '', ...over,
});

const order = (items: Order['items'], over: Partial<Order> = {}): Order => ({ id: 'o', number: 'ORD-1', customerId: 'c', date: '2026-12-25', dueDate: '', status: 'confirmed', items, discount: 0, taxPct: 5, payments: [], notes: '', createdAt: '', updatedAt: '', ...over });

describe('GST per line', () => {
  it('shares delivery over the rates and never loses a paisa', () => {
    expect(shareByRate(100, [{ rate: 18, amount: 200 }, { rate: 5, amount: 100 }])).toEqual([{ rate: 5, amount: 33.33 }, { rate: 18, amount: 66.67 }]);
    expect(shareByRate(0.01, [{ rate: 18, amount: 200 }, { rate: 5, amount: 100 }]).reduce((n, r) => n + r.amount, 0)).toBe(0.01);
    expect(shareByRate(0, [{ rate: 5, amount: 100 }])).toEqual([]);
  });

  it('totals a mixed cart, and matches the old maths for one rate', () => {
    const products = [product('b', 'brown', 3), product('w', 'white', 3)];
    const one = priceCart([{ productId: 'b', packQty: 25, count: 3 }], products);
    const t1 = cartTotals(one.lines, 100);
    expect(t1.total).toBe(checkoutTotals(300, 100, 5).total);
    const mixed = priceCart([{ productId: 'b', packQty: 25, count: 1 }, { productId: 'w', packQty: 25, count: 2 }], products);
    // 5% of 133.33 = 6.67, 18% of 266.67 = 48.00
    expect(cartTotals(mixed.lines, 100)).toMatchObject({ goods: 300, delivery: 100, taxable: 400, tax: 54.67, total: 454.67, taxes: [{ rate: 5, taxable: 133.33, tax: 6.67 }, { rate: 18, taxable: 266.67, tax: 48 }] });
  });

  it('gives the order and the invoice the same total as the checkout', () => {
    const items = [
      { id: '1', description: 'Brown', qty: 1, rate: 100, hsn: '48191010', taxPct: 5 },
      { id: '2', description: 'White', qty: 2, rate: 100, hsn: '48191010', taxPct: 18 },
      { id: '3', description: 'Delivery', qty: 1, rate: 33.33, taxPct: 5 },
      { id: '4', description: 'Delivery', qty: 1, rate: 66.67, taxPct: 18 },
    ];
    const o = order(items);
    expect(orderTotals(o).total).toBeCloseTo(454.67, 2);
    const m = buildInvoiceModel(o, undefined, { ...defaultCompany, defaultHsn: '48191010' }, '1');
    expect(m.total).toBe(454.67);
    expect(m.items.map((i) => i.gstRate)).toEqual([5, 18, 5, 18]);
    expect(m.rates.map((r) => [r.rate, r.cgst + r.sgst])).toEqual([[5, 6.67], [18, 48]]);
    expect(m.groups.map((g) => [g.rate, g.taxable])).toEqual([[5, 133.33], [18, 266.67]]);
  });

  it('keeps old orders (no line rate) and discounts as before', () => {
    const t = orderTotals(order([{ id: '1', description: '', qty: 10, rate: 100 }], { discount: 100, taxPct: 18 }));
    expect(t).toMatchObject({ subtotal: 1000, afterDiscount: 900, tax: 162, total: 1062, taxes: [{ rate: 18, taxable: 900, tax: 162 }] });
    const mixed = orderTotals(order([{ id: '1', description: '', qty: 1, rate: 500 }, { id: '2', description: '', qty: 1, rate: 500, taxPct: 18 }], { discount: 100 }));
    expect(mixed.tax).toBeCloseTo(22.5 + 81, 6);
  });
});

describe('one page per box', () => {
  const list = [product('w5', 'white', 5), product('b3', 'brown', 3), product('w3', 'white', 3), product('plain', undefined, 3, { name: 'Old box' }, 100, ''), product('b3-big', 'brown', 3, {}, 200)];
  const groups = groupProducts(list);

  it('groups by box type and size, brown and 3 ply first; products without a type stay alone', () => {
    expect(groups.map((g) => [g.name, g.slug, g.variants.map((v) => v.id)])).toEqual([
      ['100 e-commerce box', '100-e-commerce-box', ['b3', 'w3', 'w5']],
      ['Old box', 's-plain', ['plain']],
      ['200 e-commerce box, brown, 3 ply', 's-b3-big', ['b3-big']],
    ]);
  });

  it('gives a repeated version its own page address', () => {
    const g = groupProducts([product('a', 'brown', 3), product('b', 'white', 3), product('c', 'brown', 3), product('d', 'white', 3)]);
    expect(g.map((x) => x.slug)).toEqual(['100-e-commerce-box', '100-e-commerce-box-2']);
  });

  it('finds a box by group or version address', () => {
    expect(findInGroups(groups, '100-e-commerce-box')!.product.id).toBe('b3');
    expect(findInGroups(groups, 's-w5')!.product.id).toBe('w5');
    expect(findInGroups(groups, 'nope')).toBeNull();
  });

  it('changes one option and keeps the other when it can', () => {
    const [g] = groups;
    const w5 = g.variants[2];
    expect(pickVariant(g, w5, { ply: 3 }).id).toBe('w3');
    expect(pickVariant(g, w5, { colour: 'brown' }).id).toBe('b3'); // no brown 5 ply here
    expect(colourOf(groups[1].variants[0])).toBe('brown');
  });
});
