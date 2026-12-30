import { describe, expect, it } from 'vitest';
import { calcBox, emptyLayers } from '@honeypackers/box-core/calc';
import { deliveryCharge, normalizeWebShop, priceCart } from '@honeypackers/box-core/pricing';
import { groupProducts, isSold, SHOP_KINDS, tapeName, tapeTypesOn } from '@honeypackers/box-core/product-groups';
import type { Product } from '@honeypackers/box-core/types';
import { nameIn, sizeText } from '@honeypackers/box-core/units';
import list from '../src/data/client-products.json';
import { closestBoxes, isSameSize, similarBoxes } from '../src/lib/find-box';
import { productJsonLd, productPageHtml, similarHtml } from '../src/lib/product-page';
import { productTile } from '../src/lib/product-card';
import { productFromRow } from '../src/lib/products';
import { reorderLink } from '../src/lib/account';
import { barLinks, productMenu, slideMenu } from '../src/site';

const boxes = (list.products as Record<string, unknown>[]).map(productFromRow);
const tape: Product = { ...boxes[0], id: 'tape-1', slug: 'brown-tape', name: 'Brown packing tape 48 mm × 65 m', description: '', taxPct: 18, hsn: '3919', stockQty: null, packs: [{ qty: 6, price: 300 }], spec: { length: 0, width: 0, height: 0, ply: 3, perLayer: false, layers: emptyLayers(), kind: 'tape', tape: { type: 'packing', width: 48, metres: 65, grams: 200, colour: 'brown' } } };
const groups = groupProducts([...boxes, tape]);

describe('find a box by size', () => {
  it('finds the box sold as 8 × 6 × 4 inch, also with length and width swapped', () => {
    for (const want of [{ length: 203, width: 152, height: 102 }, { length: 152, width: 203, height: 102 }]) {
      const best = closestBoxes(groups, want)[0].variants[0].spec;
      expect(best.inch).toEqual([8, 6, 4]);
      expect(isSameSize(best, want)).toBe(true);
    }
  });
  it('says when no box is that size and never offers tape', () => {
    const want = { length: 1, width: 1, height: 1 };
    const near = closestBoxes(groups, want, 99);
    expect(near.some((g) => isSameSize(g.variants[0].spec, want))).toBe(false);
    expect(near.some((g) => g.kind === 'tape')).toBe(false);
  });
});

describe('similar boxes', () => {
  it('leaves out the box itself, tape and boxes marked out of stock; same type first', () => {
    const cube = groups.find((g) => g.name.startsWith('4×4×4'))!;
    const s = similarBoxes(groups, cube);
    expect(s).toHaveLength(4);
    expect(s.every((g) => g.kind === cube.kind && g.slug !== cube.slug)).toBe(true);
    const all = similarBoxes(groups, cube, 99);
    expect(all.some((g) => g.kind === 'tape' || g.variants.every((v) => v.spec.soldOut))).toBe(false);
  });
});

describe('tape', () => {
  it('is priced by the roll, and its own weight sets the delivery charge', () => {
    expect(calcBox(tape.spec)).toMatchObject({ weight: 200, bs: 0 });
    const c = priceCart([{ productId: 'tape-1', packQty: 6, count: 2 }], [tape]);
    expect([c.goods, c.weightKg, c.lines[0].boxes]).toEqual([600, 2.4, 12]);
    expect(deliveryCharge({ name: 'x', prefixes: [], mode: 'courier', flat: 0, perKg: 10 } as never, c.weightKg, c.goods)).not.toBeNaN();
  });
  it('shows its width and length in both units, never as a box', () => {
    expect([sizeText(tape.spec, ' × ', 'in'), sizeText(tape.spec, ' × ', 'mm')]).toEqual(['48 mm × 65 m', '48 mm × 65 m']);
    expect(nameIn(tape.name, tape.spec, 'in')).toBe(tape.name);
    const g = groups.find((x) => x.kind === 'tape')!;
    const html = productTile(g, '/x/') + productPageHtml(g, tape) + similarHtml(groups, g, () => '/x/') + JSON.stringify(productJsonLd(g, '/x/', 'HP'));
    expect(html).toContain('48 mm');
    expect(html).toContain('6 rolls');
    expect(html).not.toMatch(/ply|per box|Inside size|boxes<|custom-box|NaN|undefined/);
    expect(reorderLink({ id: '1', description: tape.name, qty: 1, rate: 1, spec: tape.spec })).toBeNull();
  });
});

describe('kinds of tape', () => {
  it('can be switched off by the owner, and are all on to start with', () => {
    const shop = (tapeOff?: unknown) => normalizeWebShop({ rules: { tapeOff } }).rules;
    expect(tapeTypesOn(shop()).map((t) => t.id)).toEqual(['packing', 'paper', 'printed', 'dispenser']);
    expect(tapeTypesOn(shop(['packing', 'masking'])).map((t) => t.id)).toEqual(['paper', 'printed', 'dispenser']);
    expect([isSold(tape, shop()), isSold(tape, shop(['packing'])), isSold(boxes[0], shop(['packing']))]).toEqual([true, false, true]);
  });
  it('a dispenser is sold by the piece and has no length', () => {
    const d: Product = { ...tape, id: 'd', slug: 'd', name: 'x', packs: [{ qty: 1, price: 200 }], spec: { ...tape.spec, tape: { type: 'dispenser', width: 48, metres: 0, grams: 300, colour: 'brown' } } };
    d.name = tapeName(d.spec.tape!);
    const g = groupProducts([d])[0];
    const html = productTile(g, '/x/') + productPageHtml(g, d);
    expect(html).toContain('Tape dispenser for 48 mm tape');
    expect(html).toContain('1 piece');
    expect(html).not.toMatch(/\b0 m\b|roll|undefined/);
  });
});

describe('menu', () => {
  it('ends with every category and Tape; the home slides keep to strength and type', () => {
    expect(productMenu.at(-1)!.items.map((i) => i.href)).toEqual(SHOP_KINDS.map((k) => `/shop/?kind=${k.id}`));
    expect(productMenu.at(-1)!.items.at(-1)!.label).toBe('Tape');
    expect(slideMenu.flatMap((g) => g.items)).toHaveLength(6);
    expect(barLinks.every((l) => /\?\w+=\w+/.test(l.href))).toBe(true);
  });
});
