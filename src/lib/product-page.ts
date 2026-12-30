import { calcBox, layerName } from '@honeypackers/box-core/calc';
import { clampPitch, defaultView, type View } from '@honeypackers/box-core/box3d';
import { deliveryCharge, findZone } from '@honeypackers/box-core/pricing';
import { colourLabel, colourOf, pickVariant, pieceWord, tapeColourLabel, tapeTypeLabel, type ProductGroup } from '@honeypackers/box-core/product-groups';
import type { BoxColour, Product } from '@honeypackers/box-core/types';
import { BOX_H, BOX_W, boxLabel, boxSvgInner, cartonData, fitted } from './box-svg';
import { flatBoxInner } from './flat-box';
import { boxOpener } from './box-open';
import { liveCarton } from './carton-live';
import { lookOf } from './catalog';
import { hasSize, lengthsText, nameIn, sizeText } from './units';
import { esc, productTile, rs, stockText } from './product-card';
import { tapeSvg } from './tape-svg';
import { similarBoxes } from './find-box';
import { icon } from './icons';

/** Product page body (same HTML at build time and in the browser). */
export function productPageHtml(g: ProductGroup, p: Product): string {
  const dims = { length: p.spec.length, width: p.spec.width, height: p.spec.height, inch: p.spec.inch };
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/shop/">Shop</a> › <span data-crumb>${esc(nameIn(g.name, p.spec))}</span></nav>
  <div class="pdp">
    <div class="pdp__media box3d${p.spec.colour === 'white' ? ' box3d--white' : ''}">
      ${
        p.spec.tape
          ? tapeSvg(p.spec.tape, `role="img" aria-label="${esc(g.name)}"`)
          : `<div class="pics" data-pics>
        <div class="pics__one"><svg viewBox="0 0 ${BOX_W} ${BOX_H}" role="img" tabindex="0" aria-label="${esc(boxLabel(dims))}" data-box>${boxSvgInner(dims, defaultView)}</svg></div>
        <div class="pics__one pics__one--flat" data-flat inert>${flatSvg(p)}</div>
      </div>`
      }
      <div class="box3d__caption"><span data-size>${captionText(p)}</span>${p.spec.tape ? '' : '<span data-pic-hint>Drag to turn</span>'}</div>
      ${p.spec.tape ? '' : `<div class="pics__bar" role="group" aria-label="Pictures of the box">
        <button type="button" class="pics__nav pics__nav--prev" data-pic-step="-1" aria-label="Previous picture" disabled>${icon.arrow(18)}</button>
        <div class="pics__thumbs">${thumbsHtml(p, 0)}</div>
        <button type="button" class="pics__nav" data-pic-step="1" aria-label="Next picture">${icon.arrow(18)}</button>
      </div>`}
    </div>
    <div data-info>${infoHtml(g, p)}</div>
  </div>`;
}

/** The board before folding. */
const flatSvg = (p: Product) =>
  `<svg viewBox="0 0 ${BOX_W} ${BOX_H}" role="img" aria-label="The box as a flat board, cut and creased, before folding">${flatBoxInner(p.spec, !!lookOf(p).mailer)}</svg>`;

/** Product pictures (owner's choice 30 Dec 2026): open, closed, flat. The first two are the same live 3D box. */
const PICS = ['Open', 'Closed', 'Flat'];
const thumbsHtml = (p: Product, now: number) =>
  PICS.map((name, i) => {
    const vb = `viewBox="0 0 ${BOX_W} ${BOX_H}" aria-hidden="true"`;
    const svg = i === 2 ? `<svg ${vb}>${flatBoxInner(p.spec, !!lookOf(p).mailer, true)}</svg>` : `<svg ${vb} data-carton="${cartonData(p.spec, defaultView, lookOf(p), i === 0)}">${boxSvgInner(p.spec, defaultView, false)}</svg>`;
    return `<button type="button" data-pic="${i}" aria-pressed="${i === now}">${svg}<span>${name}</span></button>`;
  }).join('');

const captionText = (p: Product) => (p.spec.tape ? p.spec.tape.type === 'dispenser' ? `Holds tape up to ${p.spec.tape.width} mm wide` : `${sizeText(p.spec)} per roll` : `${sizeText(p.spec)} (inside L × W × H)`);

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
  const tape = p.spec.tape;
  const one = pieceWord(p);
  const st = stockText(p);
  const layers = tape ? [] : p.spec.perLayer ? p.spec.layers.slice(0, p.ply) : [p.spec.layers[0]];
  const board = layers.every((l) => l && l.gsm === layers[0]?.gsm && l.bf === layers[0]?.bf)
    ? `${layers[0]?.gsm} GSM${layers[0]?.bf ? ` · ${layers[0].bf} BF` : ''}, all layers`
    : layers.map((l, i) => `${layerName(i, p.ply)}: ${l.gsm}${l.bf ? `/${l.bf}` : ''}`).join(', ');
  const first = p.packs[0];
  const packs = p.packs
    .map(
      (k, i) => `<label class="pack"><input type="radio" name="pack" value="${k.qty}" ${i === 0 ? 'checked' : ''} />
        <span><strong>${k.qty.toLocaleString('en-IN')} ${pieceWord(p, k.qty)}</strong><br><span class="small muted">${rs(k.price / k.qty)} per ${one}</span></span>
        <span class="pack__price">${rs(k.price)}<small>per pack</small></span></label>`,
    )
    .join('');
  const ask = `/contact/?details=${encodeURIComponent(`Bulk price for: ${nameIn(g.name, p.spec)}${hasSize(g.name) ? '' : ` (${sizeText(p.spec)})`}${p.spec.colour ? `, ${colourLabel(colourOf(p)).toLowerCase()}` : ''}, ${tape ? tapeTypeLabel(tape.type).toLowerCase() : `${p.ply} ply`}.\nQuantity: …\nPrinting: plain / your logo`)}`;
  const custom = `/custom-box/?l=${p.spec.length}&w=${p.spec.width}&h=${p.spec.height}`;
  return `<span class="tag">${tape ? tapeTypeLabel(tape.type) : `${p.ply} ply corrugated`}</span>
      <div class="pdp__top"><h1 class="pdp__title">${esc(nameIn(g.name, p.spec))}</h1>
        <button type="button" class="pdp__specs" data-specs-open>${tape ? 'Details' : 'Box specs'}</button></div>
      <p class="${st.cls}" style="margin:0">${esc(st.text)}</p>
      <p class="pdp__price" data-price>${first ? rs(first.price / first.qty) : ''} <small>per ${one} + GST</small></p>
      <p class="small muted" data-pack-line style="margin:0">${first ? `${rs(first.price)} for a pack of ${first.qty}` : ''}</p>
      ${optionsHtml(g, p)}
      <div class="packs" role="radiogroup" aria-label="Pack size">${packs}</div>
      <div class="pdp__buy">
        <div class="qty"><button type="button" data-q="-1" aria-label="One pack less">${icon.minus(16)}</button><input type="number" inputmode="numeric" min="1" max="1000" value="1" aria-label="Number of packs" data-count /><button type="button" data-q="1" aria-label="One pack more">${icon.plus(16)}</button></div>
        <button class="btn btn--ghost" type="button" data-add ${st.out ? 'disabled' : ''}>${st.out ? 'Out of stock' : 'Add to cart'}</button>
        <button class="btn btn--primary btn--buynow" type="button" data-buy ${st.out ? 'disabled' : ''}>Buy now</button>
      </div>
      <p class="small muted" data-total-line style="margin:8px 0 0"></p>
      ${st.out ? `<p class="small" style="margin:8px 0 0">This ${one} can’t be ordered right now. <a href="${esc(ask)}">Ask us about it</a>.</p>` : ''}
      <p class="pdp__ask">Bulk or custom? <a href="${esc(ask)}">Bulk price</a>${tape ? '' : ` <a href="${custom}&p=one">Print your logo</a> <a href="${custom}">Change the size</a>`}</p>
      <details class="pdp__deliv">
        <summary>${icon.truck(18)} Check delivery ${icon.chevron(18)}</summary>
        <div class="field">
          <input class="input" inputmode="numeric" maxlength="6" placeholder="Pincode" aria-label="Pincode" data-pin autocomplete="postal-code" />
        </div>
      </details>
      <p class="small pdp__result" data-deliv></p>
      ${specsHtml(p, board)}`;
}

/** "Box specs" (owner's choice 30 Dec 2026, like upack.in): everything technical opens over the page, the page itself shows only what is needed to order. */
function specsHtml(p: Product, board: string): string {
  const tape = p.spec.tape;
  const r = calcBox(p.spec);
  const row = (k: string, v: string) => `<tr><th>${k}</th><td>${v}</td></tr>`;
  const gst = row('HSN · GST', `${esc(p.hsn)} · ${p.taxPct}%`);
  const about = p.description ? `<p>${esc(p.description)}</p>` : '';
  const weight = r.weight >= 1000 ? `${(r.weight / 1000).toFixed(2)} kg` : `${Math.round(r.weight)} g`;
  const size = tape
    ? row(tape.type === 'dispenser' ? 'Tape width, up to' : 'Width', `${tape.width} mm`) +
      (tape.type === 'dispenser' ? '' : row('Length', `${tape.metres} m per roll`)) +
      (tape.type === 'packing' ? row('Colour', tapeColourLabel(tape.colour)) : '') +
      row(`Weight per ${pieceWord(p)}`, weight) +
      gst
    : row('Inside size (L × W × H)', sizeText(p.spec)) +
      row('Weight per box', weight) +
      p.packs.map((k) => row(`Weight of ${k.qty.toLocaleString('en-IN')} boxes`, `${((r.weight * k.qty) / 1000).toFixed(1)} kg`)).join('') +
      row('Board sheet', `${lengthsText([r.cutSize, r.deckleSize])}${r.sheets > 1 ? ' (2 sheets)' : ''}`);
  const strength = tape
    ? ''
    : row('Ply', `${p.ply} ply`) +
      row('Board', esc(board)) +
      (r.bs > 0 ? row('Bursting strength (BS)', `${r.bs} kg/cm²`) : '') +
      (p.spec.colour ? row('Colour', `${colourLabel(colourOf(p))}${p.spec.colour === 'white' ? ' outside, brown inside' : ''}`) : '') +
      gst;
  const tab = (id: string, label: string, on: boolean) => `<button type="button" role="tab" id="tab-${id}" aria-controls="specs-${id}" aria-selected="${on}" ${on ? '' : 'tabindex="-1"'} data-tab="${id}">${label}</button>`;
  return `<dialog class="sheet" data-specs aria-labelledby="specs-title">
        <div class="sheet__head"><div><h2 id="specs-title">${tape ? 'Details' : 'Box specifications'}</h2><p class="small muted">${esc(nameIn(p.name, p.spec))}</p></div>
          <button class="icon-btn" type="button" data-specs-close aria-label="Close">${icon.close()}</button></div>
        ${tape ? '' : `<div class="sheet__tabs" role="tablist">${tab('size', 'Size & weight', true)}${tab('board', 'Board strength', false)}</div>`}
        <div class="sheet__body" id="specs-size" ${tape ? '' : 'role="tabpanel" aria-labelledby="tab-size"'}><table class="specs">${size}</table>${about}</div>
        ${tape ? '' : `<div class="sheet__body" id="specs-board" role="tabpanel" aria-labelledby="tab-board" hidden><table class="specs">${strength}</table></div>`}
      </dialog>`;
}

/** "Similar boxes" under a product. */
export function similarHtml(groups: ProductGroup[], g: ProductGroup, href: (x: ProductGroup) => string): string {
  const list = similarBoxes(groups, g);
  return list.length ? `<h2>${g.variants[0].spec.tape ? 'Other tapes' : 'Similar boxes'}</h2><div class="tiles">${list.map((x) => productTile(x, href(x))).join('')}</div>` : '';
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
    $('[data-price]').innerHTML = `${rs(k.price / k.qty)} <small>per ${pieceWord(p)} + GST</small>`;
    $('[data-pack-line]').textContent = `${rs(k.price)} for a pack of ${k.qty}`;
    $('[data-total-line]').textContent = `${n} pack${n > 1 ? 's' : ''} = ${(k.qty * n).toLocaleString('en-IN')} ${pieceWord(p, k.qty * n)} · ${rs(k.price * n)} + GST`;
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
    const delivOpen = $<HTMLDetailsElement>('.pdp__deliv').open;
    const pinText = $<HTMLInputElement>('[data-pin]').value;
    $('[data-info]').innerHTML = infoHtml(g, p);
    const same = root.querySelector<HTMLInputElement>(`input[name=pack][value="${packQty}"]`);
    if (same) same.checked = true;
    countInput().value = String(n);
    $<HTMLInputElement>('[data-pin]').value = pinText;
    $<HTMLDetailsElement>('.pdp__deliv').open = delivOpen;
    $('[data-crumb]').textContent = nameIn(g.name, p.spec);
    $('[data-size]').textContent = captionText(p);
    if (!p.spec.tape) {
      draw();
      $('[data-flat]').innerHTML = flatSvg(p);
      $('.pics__thumbs').innerHTML = thumbsHtml(p, pic);
    }
    update();
  };
  window.addEventListener('unit-change', redraw);

  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.matches('input[name=pack]')) update();
    if (t.matches('input[name=colour]')) choose(pickVariant(g, p, { colour: t.value as BoxColour }), 'colour');
    if (t.matches('input[name=ply]')) choose(pickVariant(g, p, { ply: Number(t.value) }), 'ply');
  });
  const showTab = (tab: HTMLElement) =>
    root.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => {
      const on = b === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      root.querySelector<HTMLElement>(`#specs-${b.dataset.tab}`)!.hidden = !on;
    });
  root.addEventListener('keydown', (e) => {
    const now = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]');
    if (!now || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const other = [...root.querySelectorAll<HTMLElement>('[data-tab]')].find((b) => b !== now)!;
    showTab(other);
    other.focus();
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
    const specs = root.querySelector<HTMLDialogElement>('[data-specs]')!;
    if (t.closest('[data-specs-open]')) specs.showModal();
    if (t.closest('[data-specs-close]') || t === specs) specs.close(); // the cross, or a click beside the sheet
    const tab = t.closest<HTMLElement>('[data-tab]');
    if (tab) showTab(tab);
    if (t.closest('[data-add]')) deps.add(p.id, pack().qty, count(), false);
    if (t.closest('[data-buy]')) deps.add(p.id, pack().qty, count(), true);
  });
  const pinInput = $<HTMLInputElement>('[data-pin]');
  try {
    pinInput.value = localStorage.getItem('hp-pincode') || '';
  } catch {
    /* ignore */
  }

  if (p.spec.tape) return update(); // a drawn roll: nothing to turn
  // turn the 3D box
  const svg = $<SVGSVGElement>('[data-box]');
  const dims = { length: p.spec.length, width: p.spec.width, height: p.spec.height, inch: p.spec.inch };
  let view: View = { ...defaultView };
  let drag: { x: number; y: number } | null = null;
  const draw = () => {
    const fit = live.set(dims, view, {}, lookOf(p), opener.t);
    svg.innerHTML = fitted(boxSvgInner(dims, view, true, {}, live.on), fit);
  };
  // three pictures: open, closed (the 3D box opens and closes), flat (slides in)
  let pic = 0;
  const showPic = (i: number) => {
    pic = Math.min(PICS.length - 1, Math.max(0, i));
    const flat = pic === 2;
    $('[data-pics]').classList.toggle('pics--flat', flat);
    $('[data-flat]').inert = !flat;
    (svg.parentElement as HTMLElement).inert = flat;
    $('[data-pic-hint]').textContent = flat ? 'Before folding' : 'Drag to turn';
    root.querySelectorAll('[data-pic]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === pic)));
    $<HTMLButtonElement>('[data-pic-step="-1"]').disabled = pic === 0;
    $<HTMLButtonElement>('[data-pic-step="1"]').disabled = pic === PICS.length - 1;
    if (!flat) opener.set(pic === 0);
  };
  const opener = boxOpener(svg, null, () => draw(), (open) => showPic(open ? 0 : 1));
  $('.pdp__media').addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const thumb = t.closest<HTMLElement>('[data-pic]');
    const step = t.closest<HTMLElement>('[data-pic-step]');
    if (thumb) showPic(Number(thumb.dataset.pic));
    if (step) showPic(pic + Number(step.dataset.picStep));
  });
  // swipe the flat picture away (on the 3D box a drag turns it)
  let swipe = 0;
  $('[data-flat]').addEventListener('pointerdown', (e) => (swipe = e.clientX));
  $('[data-flat]').addEventListener('pointerup', (e) => e.clientX - swipe > 40 && showPic(1));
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
    description: p.description || p.spec.tape ? p.description || `${tapeTypeLabel(p.spec.tape!.type)}, ${sizeText(p.spec, '×')}` : `${[...new Set(g.variants.map((v) => v.ply))].join(' / ')} ply corrugated box, ${sizeText(p.spec, '×')} inside`,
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
