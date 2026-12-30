import { calcBox } from '@honeypackers/box-core/calc';
import { defaultView } from '@honeypackers/box-core/box3d';
import { colourLabel, colourOf, pieceWord, tapeTypeLabel, type ProductGroup } from '@honeypackers/box-core/product-groups';
import type { Product } from '@honeypackers/box-core/types';
import { BOX_H, BOX_W, boxSvgInner, cartonData } from './box-svg';
import { hasSize, nameIn, sizeText } from './units';
import { fromPrice, lookOf } from './catalog';
import { tapeSvg } from './tape-svg';

/** Shop tile for a product (built at build time and again in the browser with live data). */
const inr = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const rs = (n: number) => `₹${inr.format(n)}`;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function stockText(p: Product): { text: string; cls: string; out: boolean } {
  if (p.spec.soldOut) return { text: 'Out of stock', cls: 'stock-low', out: true };
  if (p.stockQty == null) return { text: 'Made to order', cls: 'muted', out: false };
  // owner's choice: no stock left still sells, made to order (unless marked out of stock, above)
  if (p.stockQty <= 0) return { text: `Out of stock: made to order in about ${p.madeDays || 7} days`, cls: 'stock-low', out: false };
  if (p.stockQty < (p.packs[0]?.qty || 0) * 3) return { text: `Only ${p.stockQty.toLocaleString('en-IN')} in stock, more made to order`, cls: 'stock-low', out: false };
  return { text: `${p.stockQty.toLocaleString('en-IN')} in stock, ready to ship`, cls: 'stock-ok', out: false };
}

/** One tile per box; a box sold in several versions (colour, ply) links to its page to choose. `versions`: the ones to price
 *  (shop filter). `buy`: also a Buy now button (straight to checkout), used in the home page's sliding row. */
export function productTile(g: ProductGroup, href: string, show: { buy?: boolean; versions?: Product[] } = {}): string {
  const versions = show.versions?.length ? show.versions : g.variants;
  const p = versions[0];
  const many = g.variants.length > 1;
  const colours = [...new Set(g.variants.map(colourOf))].map(colourLabel);
  const plies = [...new Set(g.variants.map((v) => v.ply))].sort((a, b) => a - b);
  const r = calcBox(p.spec);
  const st = stockText(p);
  const allOut = g.variants.every((v) => v.spec.soldOut);
  // the size shows once (owner's choice 26 Dec 2026): in the name, or here when the name has none ("A3 photo frame box")
  const name = nameIn(g.name, p.spec);
  const tape = p.spec.tape;
  const facts = tape ? [sizeText(p.spec, ' × ')] : [hasSize(name) ? '' : sizeText(p.spec, '×'), many ? colours.join(' / ') : r.bs > 0 ? `BS ${r.bs}` : ''].filter(Boolean);
  const opts = p.packs.map((k) => `<option value="${k.qty}">${k.qty.toLocaleString('en-IN')} ${pieceWord(p, k.qty)} · ${rs(k.price)}</option>`).join('');
  return `<article class="tile" data-product="${esc(p.id)}">
    <a class="tile__media" href="${href}" aria-label="${esc(name)}">
      ${tape ? tapeSvg(tape) : `<svg viewBox="0 0 ${BOX_W} ${BOX_H}" aria-hidden="true" class="box3d${p.spec.colour === 'white' ? ' box3d--white' : ''}" data-carton="${cartonData({ length: p.spec.length, width: p.spec.width, height: p.spec.height }, defaultView, lookOf(p))}">${boxSvgInner({ length: p.spec.length, width: p.spec.width, height: p.spec.height }, defaultView, false)}</svg>`}
      <span class="tile__tag">${tape ? tapeTypeLabel(tape.type) : `${plies.join(' / ')} ply`}</span>
      ${allOut || (!many && st.cls === 'stock-low') ? `<span class="tile__tag tile__tag--stock">${allOut ? 'Out of stock' : esc(st.text)}</span>` : ''}
    </a>
    <div class="tile__body">
      <a class="tile__name" href="${href}">${esc(name)}</a>
      <span class="tile__spec">${facts.join(' · ')}</span>
      <span class="tile__price">from ${rs(Math.min(...versions.map(fromPrice)))} <small>/ ${pieceWord(p)}</small></span>
      ${many ? `<a class="btn ${allOut ? 'btn--ghost' : 'btn--primary'} btn--sm tile__now" href="${href}">${allOut ? 'View box' : 'Choose options'}</a>` : `<div class="tile__buy">
        <select data-pack aria-label="Pack size">${opts}</select>
        <button class="btn btn--primary btn--sm" type="button" data-add ${st.out ? 'disabled' : ''}>${st.out ? 'Out of stock' : 'Add'}</button>
      </div>`}
      ${show.buy && !many && !st.out ? '<button class="btn btn--ghost btn--sm tile__now" type="button" data-buy>Buy now</button>' : ''}
    </div>
  </article>`;
}
