import { esc } from './product-card';
import { BOX_H, BOX_W, type SizedDims } from './box-svg';
import { CARTON_LOGO } from './carton-logo';
import { inchesOf, unit } from './units';

/**
 * The box as a flat board: cut and creased, not folded yet (owner's choice 30 Dec 2026, third picture on the product page), seen from outside.
 * Cartons: glue tab + four walls with their flaps. Mailers: the die-cut that lib/carton3d.ts folds up. Drawn to scale from the inside size.
 */
type Pt = [number, number];
const n1 = (n: number) => (Math.round(n * 10) / 10).toString();
const poly = (pts: Pt[]) => `M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}Z`;

interface Flat {
  /** Cut pieces, joined at the creases. */
  parts: Pt[][];
  creases: [Pt, Pt][];
  w: number;
  h: number;
  /** Where the sizes go: the size line runs from a to b; `side` = which side of it the number is. */
  dims: { axis: 0 | 1 | 2; a: Pt; b: Pt; at: 'left' | 'below' | 'on' }[];
  logo?: { x: number; y: number; w: number; h: number };
}

function carton(L: number, W: number, H: number): Flat {
  const tab = Math.min(35, L * 0.2);
  const f = W / 2; // the long flaps meet in the middle
  const slot = Math.min(6, W * 0.08) / 2;
  const parts: Pt[][] = [[[tab, f], [tab, f + H], [0, f + H - Math.min(tab, H * 0.2)], [0, f + Math.min(tab, H * 0.2)]]];
  const creases: [Pt, Pt][] = [];
  let x = tab;
  const ws = [L, W, L, W];
  ws.forEach((w, i) => {
    parts.push([[x, f], [x + w, f], [x + w, f + H], [x, f + H]]);
    const a = x + (i ? slot : 0);
    const b = x + w - (i < 3 ? slot : 0);
    parts.push([[a, 0], [b, 0], [b, f], [a, f]], [[a, f + H], [b, f + H], [b, 2 * f + H], [a, 2 * f + H]]);
    creases.push([[x, f], [x, f + H]]);
    x += w;
  });
  creases.push([[tab, f], [x, f]], [[tab, f + H], [x, f + H]]);
  return {
    parts,
    creases,
    w: x,
    h: 2 * f + H,
    dims: [
      { axis: 0, a: [tab, 2 * f + H], b: [tab + L, 2 * f + H], at: 'below' },
      { axis: 1, a: [tab + L, 2 * f + H], b: [tab + L + W, 2 * f + H], at: 'below' },
      { axis: 2, a: [0, f], b: [0, f + H], at: 'left' },
    ],
    logo: { x: tab, y: f, w: L, h: H },
  };
}

function mailer(L: number, W: number, H: number): Flat {
  const deep = H * 0.94;
  const flap = Math.min(deep, W * 0.42); // the lid's flaps, as on the 3D box
  const side = 2 * H; // side walls roll over: two boards
  const lock = Math.min(12, H * 0.3); // tabs that lock the rolled walls into the base
  const x0 = side + lock;
  const x1 = x0 + L;
  const s = Math.min(6, L * 0.02); // the lid is a little narrower than the base
  const yLid = flap;
  const yBack = yLid + W;
  const yBase = yBack + H;
  const yFront = yBase + W;
  const yEnd = yFront + H;
  const corner = Math.min(W * 0.45, side * 0.9); // flaps on the front and back walls, held inside the rolled sides
  const r = flap * 0.35;
  const parts: Pt[][] = [
    [[x0 + s * 2, yLid], [x0 + s * 2 + 2, r], [x0 + s * 2 + r * 0.35, r * 0.35], [x0 + s * 2 + r, 0], [x1 - s * 2 - r, 0], [x1 - s * 2 - r * 0.35, r * 0.35], [x1 - s * 2 - 2, r], [x1 - s * 2, yLid]],
    [[x0 + s, yLid], [x1 - s, yLid], [x1 - s, yBack], [x0 + s, yBack]],
    [[x0, yBack], [x1, yBack], [x1, yEnd], [x0, yEnd]],
  ];
  const mirror = (pts: Pt[]) => pts.map(([x, y]): Pt => [x0 + x1 - x, y]);
  const both = (pts: Pt[]) => parts.push(pts, mirror(pts));
  // lid side flaps, slanted towards the front of the lid
  both([[x0 + s, yBack - 3], [x0 + s - flap + r * 0.4, yBack - W * 0.07], [x0 + s - flap, yBack - W * 0.07 - r * 0.6], [x0 + s - flap, yLid + W * 0.3 + r], [x0 + s - flap + r, yLid + W * 0.3], [x0 + s, yLid + 4]]);
  // rolled side walls with their lock tabs
  both([[x0, yBase + 2], [x0 - side, yBase + 4], [x0 - side, yFront - 4], [x0, yFront - 2]]);
  for (const c of [0.27, 0.73]) both([[x0 - side, yBase + W * c - W * 0.09], [x0 - side - lock, yBase + W * c - W * 0.07], [x0 - side - lock, yBase + W * c + W * 0.07], [x0 - side, yBase + W * c + W * 0.09]]);
  // corner flaps
  const gap = Math.min(5, H * 0.08);
  both([[x0, yBack + gap], [x0 - corner, yBack + gap + H * 0.12], [x0 - corner, yBase - gap - 2], [x0, yBase - gap]]);
  both([[x0, yFront + gap], [x0 - corner, yFront + gap + 2], [x0 - corner, yEnd - gap - H * 0.12], [x0, yEnd - gap]]);
  const creases: [Pt, Pt][] = [
    [[x0 + s * 2, yLid], [x1 - s * 2, yLid]],
    [[x0 + s, yBack], [x1 - s, yBack]],
    [[x0, yBase], [x1, yBase]],
    [[x0, yFront], [x1, yFront]],
    [[x0 + s, yLid + 4], [x0 + s, yBack - 3]],
    [[x1 - s, yLid + 4], [x1 - s, yBack - 3]],
  ];
  for (const m of [false, true]) {
    const at = (x: number) => (m ? x0 + x1 - x : x);
    creases.push([[at(x0), yBack + gap], [at(x0), yEnd - gap]], [[at(x0 - H), yBase + 3], [at(x0 - H), yFront - 3]]);
  }
  return {
    parts,
    creases,
    w: x1 + side + lock,
    h: yEnd,
    dims: [
      { axis: 0, a: [x0, yEnd], b: [x1, yEnd], at: 'below' },
      { axis: 1, a: [0, yBase], b: [0, yFront], at: 'left' },
      { axis: 2, a: [x1, yFront], b: [x1, yEnd], at: 'on' },
    ],
  };
}

/** Contents of a 360 × 290 SVG (inside `.box3d`, white boxes in `.box3d--white`). `small` = the little picture below: no sizes. */
export function flatBoxInner(d: SizedDims, isMailer: boolean, small = false): string {
  const f = (isMailer ? mailer : carton)(d.length, d.width, d.height);
  const left = small ? 14 : 58;
  const right = small ? 14 : 22;
  const top = small ? 14 : 22;
  const bottom = small ? 14 : 44;
  const k = Math.min((BOX_W - left - right) / f.w, (BOX_H - top - bottom) / f.h);
  const ox = left + (BOX_W - left - right - f.w * k) / 2;
  const oy = top + (BOX_H - top - bottom - f.h * k) / 2;
  const at = ([x, y]: Pt): Pt => [ox + x * k, oy + y * k];
  const board = f.parts.map((p) => poly(p.map(at))).join('');
  const [l, w, h] = unit() === 'in' ? inchesOf(d) : [d.length, d.width, d.height];
  const mark = unit() === 'in' ? '″' : '';
  const text = (i: 0 | 1 | 2) => `${'LWH'[i]} ${[l, w, h][i].toLocaleString('en-IN', { maximumFractionDigits: 2 })}${mark}`;
  const line = (a: Pt, b: Pt) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}"/>`;
  const dot = (p: Pt) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="2.2"/>`;
  const dims = small
    ? ''
    : f.dims
        .map((m) => {
          const [a, b] = [at(m.a), at(m.b)];
          const off: Pt = m.at === 'left' ? [-11, 0] : m.at === 'below' ? [0, 11] : [11, 0];
          const p: Pt = [a[0] + off[0], a[1] + off[1]];
          const q: Pt = [b[0] + off[0], b[1] + off[1]];
          const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
          const anchor = m.at === 'below' ? 'middle' : m.at === 'left' ? 'end' : 'start';
          const tx = m.at === 'below' ? mid[0] : m.at === 'left' ? mid[0] - 7 : mid[0] + 7;
          return `<g class="bx-dim">${line(p, q)}${dot(p)}${dot(q)}<text class="bx-label" x="${n1(tx)}" y="${n1(m.at === 'below' ? mid[1] + 15 : mid[1])}" text-anchor="${anchor}" dominant-baseline="central">${esc(text(m.axis))}</text></g>`;
        })
        .join('');
  let logo = '';
  if (f.logo && !small) {
    const [x, y] = at([f.logo.x, f.logo.y]);
    const lw = f.logo.w * k * 0.56;
    const lh = Math.min(f.logo.h * k * 0.5, lw * 0.5);
    logo = `<image class="bx-flat__logo" href="${CARTON_LOGO}" x="${n1(x + (f.logo.w * k - lw) / 2)}" y="${n1(y + (f.logo.h * k - lh) / 2)}" width="${n1(lw)}" height="${n1(lh)}"/>`;
  }
  return `<path class="bx-flat__shadow" d="${board}" transform="translate(2.5 4)"/><path class="bx-flat__edge" d="${board}" transform="translate(0 1.4)"/><path class="bx-flat" d="${board}"/><g class="bx-flat__crease">${f.creases.map(([a, b]) => line(at(a), at(b))).join('')}</g>${logo}${dims}`;
}
