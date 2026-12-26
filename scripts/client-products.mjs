// Client's price list ("Website Stock items.xlsx", Dec 2026) → src/data/client-products.json.
//   node scripts/client-products.mjs
// Prices are per box before GST. Brown 5%, white 18%, as in the sheet. All boards 150 GSM; BF is not in the sheet (0 = not shown).
import { writeFileSync } from 'node:fs';

/** Boxes per pack (owner's choice 26 Dec 2026); every pack costs boxes x the sheet's price (no pack discount). */
const PACKS = [50, 100];
const GST = { brown: 5, white: 18 };

// [kind, title, inches, [L, W, H] mm, { ply: [brown, white] }]
const e = (inch, mm, p) => ['ecommerce', `${inch.join('×')} inch e-commerce box`, inch, mm, p];
const m = (inch, mm, p) => ['mailer', `${inch.join('×')} inch mailer box`, inch, mm, p];
const LIST = [
  e([4, 4, 4], [100, 100, 100], { 3: [4.5, 5.5] }),
  e([5, 5, 5], [125, 125, 125], { 3: [6.5, 7.5] }),
  e([7, 4, 3.5], [180, 100, 90], { 3: [5.5, 6.5] }),
  e([8, 6, 4], [200, 155, 100], { 3: [8.5, 9.8], 5: [10.5, 11.5] }),
  e([10, 6, 6], [255, 155, 155], { 3: [10.5, 12.5], 5: [15.5, 17] }),
  e([12, 8, 4], [305, 200, 100], { 3: [14, 16.5], 5: [19.5, 21.5] }),
  m([5, 5, 2], [125, 125, 50], { 3: [14, 24] }),
  m([6, 4, 2], [155, 100, 50], { 3: [16, 26] }),
  m([7, 7, 2], [180, 180, 50], { 3: [30, 35] }),
  // the sheet's mm for the two bottle boxes repeat the mailer sizes: these are worked out from its inches (to confirm)
  ['bottle', '1 litre oil bottle courier box', [4, 4, 12], [100, 100, 305], { 3: [9, 10.5], 5: [11, 12] }],
  ['bottle', '500 ml oil bottle courier box', [4, 4, 9], [100, 100, 230], { 3: [7.5, 8.5], 5: [9.5, 10.5] }],
  ['frame', 'A3 photo frame box', [15, 1.25, 21.5], [370, 30, 545], { 3: [31, 33] }],
  ['frame', 'A4 photo frame box', [10.5, 1.25, 15.25], [270, 30, 390], { 3: [19.5, 22.5] }],
  ['produce', '5 kg fruit & vegetable export box', [16, 11.5, 5.5], [405, 290, 140], { 5: [39, 42] }],
  ['produce', '8 kg fruit & vegetable export box', [16, 12.5, 7], [405, 320, 175], { 5: [49, 53] }],
  ['produce', '10 kg fruit & vegetable export box', [18, 12.5, 8], [460, 320, 200], { 5: [50, 54] }],
  ['produce', 'Drumstick export box', [29, 9.5, 6], [740, 240, 150], { 5: [52, 55] }],
  ['dates', 'Dates box', [10.25, 4.25, 13.5], [260, 110, 345], { 3: [39.5, 42.5] }],
];

/** Marked out of stock (owner's choice 26 Dec 2026) until the client confirms the size / name: switch off in the admin, Products. */
const OUT = new Set(['1 litre oil bottle courier box', '500 ml oil bottle courier box', 'A3 photo frame box', 'Dates box']);

const slug = (s) => s.toLowerCase().replace(/×/g, 'x').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const products = [];
for (const [kind, title, inch, [length, width, height], plies] of LIST) {
  for (const [plyText, prices] of Object.entries(plies)) {
    const ply = Number(plyText);
    ['brown', 'white'].forEach((colour, i) => {
      const name = `${title}, ${colour}, ${ply} ply`;
      products.push({
        id: `preview-${slug(name)}`, slug: slug(name), name, description: '', ply,
        spec: { length, width, height, ply, perLayer: false, layers: Array.from({ length: 9 }, (_, n) => ({ gsm: n ? 0 : 150, bf: 0, price: 0 })), kind, colour, inch, ...(OUT.has(title) ? { soldOut: true } : {}) },
        packs: PACKS.map((qty) => ({ qty, price: Math.round(prices[i] * qty * 100) / 100 })),
        hsn: '48191010', tax_pct: GST[colour], stock_qty: null, active: true, sort: 100 + products.length,
      });
    });
  }
}
if (new Set(products.map((p) => p.slug)).size !== products.length) throw new Error('two products share a slug');
writeFileSync(new URL('../src/data/client-products.json', import.meta.url), JSON.stringify({ _note: 'Client price list, as first put in the database (later changes are made in the admin). Made by scripts/client-products.mjs. To confirm with the client: mm of the two oil boxes, A3 length (370 or 381), dates / saree name.', products }, null, 1) + '\n');
console.log(`${products.length} versions of ${LIST.length} boxes`);
