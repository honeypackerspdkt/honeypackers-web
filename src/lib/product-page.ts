import { calcBox, layerName } from '@honeypackers/box-core/calc';
import { clampPitch, defaultView, type View } from '@honeypackers/box-core/box3d';
import { deliveryCharge, findZone } from '@honeypackers/box-core/pricing';
import { colourLabel, colourOf, pickVariant, type ProductGroup } from '@honeypackers/box-core/product-groups';
import type { BoxColour, Product } from '@honeypackers/box-core/types';
import { BOX_H, BOX_W, boxLabel, boxSvgInner } from './box-svg';
import { liveCarton } from './carton-live';
import { lookOf } from './catalog';
import { lengthsText, nameIn, sizeText } from './units';
import { esc, rs, stockText } from './product-card';
import { icon } from './icons';

/** Product page body (same HTML at build time and in the browser). */
export function productPageHtml(g: ProductGroup, p: Product): string {
  const dims = { length: p.spec.length, width: p.spec.width, height: p.spec.height, inch: p.spec.inch };
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/shop/">Shop</a> › <span data-crumb>${esc(nameIn(g.name, p.spec))}</span></nav>
  <div class="pdp">
    <div class="pdp__media box3d${p.spec.colour === 'white' ? ' box3d--white' : ''}">
      <svg viewBox="0 0 ${BOX_W} ${BOX_H}" role="img" tabindex="0" aria-label="${esc(boxLabel(dims))}" data-box>${boxSvgInner(dims, defaultView)}</svg>
      <div class="box3d__caption"><span data-size>${sizeText(p.spec)} (inside L × W × H)</span><span>Drag to turn</span></div>
    </div>
    <div data-info>${infoHtml(g, p)}</div>
  </div>`;
}

/** Colour and ply choices (only what the box is sold in). */
function optionsHtml(g: ProductGroup, p: Product): string {
  const row = (name: string, label: string, all: { value: string; text: string }[], now: string) =>
    all.length < 2
      ? ''
      : `<fieldset class="opt"><legend>${label}</legend><div class="chips">${all
          .map((o) => `<label><input type="radio" name="${name}" value="${o.value}" ${o.value === now ? 'checked' : ''} /><span>${name === 'colour' ? `<i class="opt__dot opt__dot--${o.value}"></i>` : ''}${o.text}</span></label>`)
          .join('')}</div></fieldset>`;
  const colours = [...new Set(g.variants.map(colourOf))].map((c) => ({ value: c, text: colourLabel(c) }));
  const plies = [...new Set(g.variants.map((v) => v.ply))].sort((a, b) => a - b).map((n) => ({ value: String(n), text: `${n} ply` }));
  return row('colour', 'Colour', colours, colourOf(p)) + row('ply', 'Strength', plies, String(p.ply));
}

/** Everything that depends on the chosen version: price, packs, stock, specifications. */
function infoHtml(g: ProductGroup, p: Product): string {
  const r = calcBox(p.spec);
  const st = stockText(p);
  const layers = p.spec.perLayer ? p.spec.layers.slice(0, p.ply) : [p.spec.layers[0]];
  const board = layers.every((l) => l && l.gsm === layers[0]?.gsm && l.bf === layers[0]?.bf)
    ? `${layers[0]?.gsm} GSM${layers[0]?.bf ? ` · ${layers[0].bf} BF` : ''}, all layers`
    : layers.map((l, i) => `${layerName(i, p.ply)}: ${l.gsm}${l.bf ? `/${l.bf}` : ''}`).join(', ');
  const first = p.packs[0];
  const packs = p.packs
    .map(
      (k, i) => `<label class="pack"><input type="radio" name="pack" value="${k.qty}" ${i === 0 ? 'checked' : ''} />
        <span><strong>${k.qty.toLocaleString('en-IN')} boxes</strong><br><span class="small muted">${rs(k.price / k.qty)} per box</span></span>
        <span class="pack__price">${rs(k.price)}<small>per pack</small></span></label>`,
    )
    .join('');
  const custom = `/custom-box/?l=${p.spec.length}&w=${p.spec.width}&h=${p.spec.height}`;
  return `<span class="tag">${p.ply} ply corrugated</span>
      <h1 class="pdp__title">${esc(nameIn(g.name, p.spec))}</h1>
      <p class="${st.cls}" style="margin:0">${esc(st.text)}</p>
      <p class="pdp__price" data-price>${first ? rs(first.price / first.qty) : ''} <small>per box + GST</small></p>
      <p class="small muted" data-pack-line style="margin:0">${first ? `${rs(first.price)} for a pack of ${first.qty}` : ''}</p>
      ${optionsHtml(g, p)}
      <div class="packs" role="radiogroup" aria-label="Pack size">${packs}</div>
      <div class="pdp__buy">
        <div class="qty"><button type="button" data-q="-1" aria-label="One pack less">${icon.minus(16)}</button><input type="number" inputmode="numeric" min="1" max="1000" value="1" aria-label="Number of packs" data-count /><button type="button" data-q="1" aria-label="One pack more">${icon.plus(16)}</button></div>
        <button class="btn btn--ghost" type="button" data-add ${st.out ? 'disabled' : ''}>${st.out ? 'Out of stock' : 'Add to cart'}</button>
        <button class="btn btn--primary btn--buynow" type="button" data-buy ${st.out ? 'disabled' : ''}>Buy now</button>
      </div>
      <p class="small muted" data-total-line style="margin:8px 0 0"></p>
      ${st.out ? '<p class="small" style="margin:8px 0 0">This box can’t be ordered right now. <a href="/contact/">Ask us about it</a>.</p>' : ''}
      <div class="card" style="margin-top:18px;padding:16px">
        <label class="field"><span>${icon.truck(18)} Check delivery</span>
          <span class="deliv"><input class="input" inputmode="numeric" maxlength="6" placeholder="Pincode" data-pin autocomplete="postal-code" /></span>
        </label>
        <p class="small" data-deliv style="margin:8px 0 0"></p>
      </div>
      <h2 style="font-size:1.15rem;margin:24px 0 6px">Specifications</h2>
      <table class="specs">
        <tr><th>Inside size (L × W × H)</th><td>${sizeText(p.spec)}</td></tr>
        <tr><th>Ply</th><td>${p.ply} ply</td></tr>
        <tr><th>Board</th><td>${esc(board)}</td></tr>
        ${p.spec.colour ? `<tr><th>Colour</th><td>${colourLabel(colourOf(p))}${p.spec.colour === 'white' ? ' outside, brown inside' : ''}</td></tr>` : ''}
        ${r.bs > 0 ? `<tr><th>Bursting strength (BS)</th><td>${r.bs} kg/cm²</td></tr>` : ''}
        <tr><th>Weight per box</th><td>${Math.round(r.weight)} g</td></tr>
        <tr><th>Board sheet</th><td>${lengthsText([r.cutSize, r.deckleSize])}${r.sheets > 1 ? ' (2 sheets)' : ''}</td></tr>
        <tr><th>HSN · GST</th><td>${esc(p.hsn)} · ${p.taxPct}%</td></tr>
      </table>
      ${p.description ? `<p style="margin-top:16px">${esc(p.description)}</p>` : ''}
      <p class="small" style="margin-top:16px">Need printing with your logo, or a slightly different size? <a href="${custom}">Price a custom box</a>.</p>`;
}

export interface ProductPageDeps {
  zones?: () => Promise<{ zones: import('@honeypackers/box-core/pricing').DeliveryZone[]; ready: boolean }>;
  add: (productId: string, packQty: number, count: number, thenCheckout: boolean) => void;
  /** The buyer picked another version (colour / ply). */
  onVersion?: (p: Product) => void;
}

/** Makes a rendered product page interactive. */
export function initProductPage(root: HTMLElement, g: ProductGroup, start: Product, deps: ProductPageDeps) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  let p = start;
  const countInput = () => $<HTMLInputElement>('[data-count]');
  const pack = () => p.packs.find((k) => String(k.qty) === root.querySelector<HTMLInputElement>('input[name=pack]:checked')?.value) || p.packs[0];
  const count = () => Math.max(1, Math.min(1000, Math.floor(Number(countInput().value) || 1)));

  const update = () => {
    const k = pack();
    if (!k) return;
    const n = count();
    $('[data-price]').innerHTML = `${rs(k.price / k.qty)} <small>per box + GST</small>`;
    $('[data-pack-line]').textContent = `${rs(k.price)} for a pack of ${k.qty}`;
    $('[data-total-line]').textContent = `${n} pack${n > 1 ? 's' : ''} = ${(k.qty * n).toLocaleString('en-IN')} boxes · ${rs(k.price * n)} + GST`;
    void checkDelivery();
  };

  const checkDelivery = async () => {
    const out = $('[data-deliv]');
    const pin = $<HTMLInputElement>('[data-pin]').value.replace(/\D/g, '');
    if (pin.length !== 6 || !deps.zones) return void (out.textContent = '');
    try {
      localStorage.setItem('hp-pincode', pin);
    } catch {
      /* ignore */
    }
    const { zones } = await deps.zones();
    const z = findZone(zones, pin);
    const k = pack();
    if (!z) return void (out.innerHTML = 'We don’t deliver to this pincode online yet. <a href="/contact/">Send an enquiry</a>.');
    const charge = deliveryCharge(z, (calcBox(p.spec).weight / 1000) * k.qty * count(), k.price * count());
    out.innerHTML =
      charge == null
        ? `Courier to ${esc(z.name)}: priced by enquiry for now.`
        : `<span class="stock-ok">Delivers to ${esc(z.name)}</span> in about ${z.days} day${z.days === 1 ? '' : 's'} · ${charge === 0 ? 'free delivery' : `delivery ${rs(charge)}`}${z.mode === 'pickup' ? ' (collect from our factory)' : ''}`;
  };

  /** Shows another version in place, keeping the pack size (when it has it), the number of packs and the pincode. */
  const choose = (next: Product, focus: string) => {
    if (next === p) return;
    p = next;
    redraw();
    root.querySelector<HTMLInputElement>(`input[name=${focus}]:checked`)?.focus();
    $('.pdp__media').classList.toggle('box3d--white', p.spec.colour === 'white');
    deps.onVersion?.(p);
  };
  const redraw = () => {
    const packQty = pack()?.qty;
    const n = count();
    const pinText = $<HTMLInputElement>('[data-pin]').value;
    $('[data-info]').innerHTML = infoHtml(g, p);
    const same = root.querySelector<HTMLInputElement>(`input[name=pack][value="${packQty}"]`);
    if (same) same.checked = true;
    countInput().value = String(n);
    $<HTMLInputElement>('[data-pin]').value = pinText;
    $('[data-crumb]').textContent = nameIn(g.name, p.spec);
    $('[data-size]').textContent = `${sizeText(p.spec)} (inside L × W × H)`;
    draw();
    update();
  };
  window.addEventListener('unit-change', redraw);

  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.matches('input[name=pack]')) update();
    if (t.matches('input[name=colour]')) choose(pickVariant(g, p, { colour: t.value as BoxColour }), 'colour');
    if (t.matches('input[name=ply]')) choose(pickVariant(g, p, { ply: Number(t.value) }), 'ply');
  });
  root.addEventListener('input', (e) => {
    const t = e.target as HTMLElement;
    if (t.matches('[data-count]')) update();
    if (t.matches('[data-pin]')) void checkDelivery();
  });
  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const step = t.closest<HTMLElement>('[data-q]');
    if (step) {
      countInput().value = String(Math.max(1, Math.min(1000, count() + Number(step.dataset.q))));
      update();
    }
    if (t.closest('[data-add]')) deps.add(p.id, pack().qty, count(), false);
    if (t.closest('[data-buy]')) deps.add(p.id, pack().qty, count(), true);
  });
  const pinInput = $<HTMLInputElement>('[data-pin]');
  try {
    pinInput.value = localStorage.getItem('hp-pincode') || '';
  } catch {
    /* ignore */
  }

  // turn the 3D box
  const svg = $<SVGSVGElement>('[data-box]');
  const dims = { length: p.spec.length, width: p.spec.width, height: p.spec.height, inch: p.spec.inch };
  let view: View = { ...defaultView };
  let drag: { x: number; y: number } | null = null;
  const draw = () => {
    svg.innerHTML = boxSvgInner(dims, view, true, {}, live.on);
    live.set(dims, view, {}, lookOf(p));
  };
  const live = liveCarton(svg, draw);
  svg.addEventListener('pointerdown', (e) => (svg.setPointerCapture(e.pointerId), (drag = { x: e.clientX, y: e.clientY })));
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    view = { yaw: view.yaw + (e.clientX - drag.x) * 0.012, pitch: clampPitch(view.pitch + (e.clientY - drag.y) * 0.012) };
    drag = { x: e.clientX, y: e.clientY };
    draw();
  });
  svg.addEventListener('pointerup', () => (drag = null));
  svg.addEventListener('pointercancel', () => (drag = null));
  svg.addEventListener('keydown', (e) => {
    const d = ({ ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] } as Record<string, [number, number]>)[e.key];
    if (!d) return;
    e.preventDefault();
    view = { yaw: view.yaw + d[0], pitch: clampPitch(view.pitch + d[1]) };
    draw();
  });
  update();
}

/** schema.org Product with an offer range, for search results. */
export function productJsonLd(g: ProductGroup, url: string, brandName: string) {
  const p = g.variants[0];
  const packs = g.variants.flatMap((v) => v.packs);
  const per = packs.map((k) => k.price);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: g.name,
    description: p.description || `${[...new Set(g.variants.map((v) => v.ply))].join(' / ')} ply corrugated box, ${sizeText(p.spec, '×')} inside`,
    sku: g.slug,
    brand: { '@type': 'Brand', name: brandName },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: Math.min(...per).toFixed(2),
      highPrice: Math.max(...per).toFixed(2),
      offerCount: packs.length,
      availability: g.variants.every((v) => v.spec.soldOut) ? 'https://schema.org/OutOfStock' : g.variants.every((v) => v.stockQty != null && v.stockQty <= 0) ? 'https://schema.org/BackOrder' : 'https://schema.org/InStock',
      url,
    },
  };
}
