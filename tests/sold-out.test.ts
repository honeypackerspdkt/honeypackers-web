import { describe, expect, it } from 'vitest';
import { priceCart } from '@honeypackers/box-core/pricing';
import { groupProducts } from '@honeypackers/box-core/product-groups';
import list from '../src/data/client-products.json';
import { productJsonLd, productPageHtml } from '../src/lib/product-page';
import { productTile } from '../src/lib/product-card';
import { productFromRow } from '../src/lib/products';

const all = (list.products as Record<string, unknown>[]).map(productFromRow);
const out = all.filter((p) => p.spec.soldOut);

describe('boxes marked out of stock', () => {
  it('are the oil bottle, A3 and dates boxes', () => {
    expect([...new Set(out.map((p) => p.name.split(',')[0]))]).toEqual(['1 litre oil bottle courier box', '500 ml oil bottle courier box', 'A3 photo frame box', 'Dates box']);
  });
  it('cannot be priced, so neither the site nor the server takes an order; the others can', () => {
    for (const p of all) {
      const c = priceCart([{ productId: p.id, packQty: 50, count: 1 }], all);
      expect([p.name, c.lines.length, c.problems.length]).toEqual([p.name, p.spec.soldOut ? 0 : 1, p.spec.soldOut ? 1 : 0]);
    }
  });
  it('say so on the tile, the page and in search data', () => {
    const groups = groupProducts(all);
    const dates = groups.find((g) => g.name === 'Dates box')!;
    const cube = groups.find((g) => g.name.startsWith('4×4×4'))!;
    expect(productTile(dates, '/x/')).toContain('Out of stock');
    expect(productTile(cube, '/x/')).not.toContain('Out of stock');
    expect(productPageHtml(dates, dates.variants[0])).toMatch(/data-add disabled/);
    expect(productPageHtml(dates, dates.variants[0])).toMatch(/data-buy disabled/);
    expect(productPageHtml(cube, cube.variants[0])).not.toMatch(/data-(add|buy) disabled/);
    expect(JSON.stringify(productJsonLd(dates, 'u', 'b'))).toContain('schema.org/OutOfStock');
  });
});
