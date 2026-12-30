import type { BoxSpec } from './types';

/**
 * The mm / inch switch of the website header and the admin (owner's choice 26 Dec 2026): every size follows it, inch to start with.
 * Sizes are always kept and priced in mm; this only changes what is shown (and what the custom size page takes in).
 * Remembered in localStorage `hp-unit`; pages redraw on the window event `unit-change`.
 */
export type Unit = 'in' | 'mm';
type Size = Pick<BoxSpec, 'length' | 'width' | 'height' | 'inch' | 'tape'>;

const KEY = 'hp-unit';
let now: Unit | null = null;

export function unit(): Unit {
  if (now) return now;
  if (typeof window === 'undefined') return 'in';
  try {
    now = localStorage.getItem(KEY) === 'mm' ? 'mm' : 'in';
  } catch {
    now = 'in';
  }
  return now;
}

export function setUnit(u: Unit) {
  now = u;
  try {
    localStorage.setItem(KEY, u);
  } catch {
    /* private mode: lasts until the page closes */
  }
  window.dispatchEvent(new CustomEvent('unit-change'));
}

const MM = 25.4;
export const toInch = (mm: number) => Math.round((mm / MM) * 10) / 10;
export const toMm = (inch: number) => Math.round(inch * MM);

/** L, W, H in inches: the box's own inch size when it has one ("8 × 6 × 4"), else worked out from mm. */
export const inchesOf = (s: Size): [number, number, number] => s.inch ?? [toInch(s.length), toInch(s.width), toInch(s.height)];

const parts = (s: Size, u: Unit) => (u === 'in' ? inchesOf(s) : [s.length, s.width, s.height]);
const word = (u: Unit) => (u === 'in' ? 'inch' : 'mm');

/** "8 × 6 × 4 inch" or "200 × 155 × 100 mm". Tape is sold as "48 mm × 65 m" in both units. */
export const sizeText = (s: Size, sep = ' × ', u: Unit = unit()) => (s.tape ? (s.tape.type === 'dispenser' ? `for ${s.tape.width} mm tape` : `${s.tape.width} mm${sep}${s.tape.metres} m`) : `${parts(s, u).join(sep)} ${word(u)}`);

/** One or more lengths in mm that have no inch size of their own: "760 × 275 mm" → "29.9 × 10.8 inch". */
export const lengthsText = (mm: number[], u: Unit = unit()) => `${mm.map((v) => (u === 'in' ? toInch(v) : v)).join(' × ')} ${word(u)}`;

const IN_NAME = /\d+(?:\.\d+)?(?:\s*[×x]\s*\d+(?:\.\d+)?){2}\s*(?:mm|inch)/i;
export const hasSize = (name: string) => IN_NAME.test(name);
const bare = (t: string) => t.toLowerCase().replace(/\s/g, '').replace(/x/g, '×');
/** A product or order-line name with its size in the chosen unit. A size that is not the box's own (typed by hand) is left alone. */
export const nameIn = (name: string, s?: Size | null, u: Unit = unit()) => (s ? name.replace(IN_NAME, (t) => (['in', 'mm'] as const).some((k) => bare(t) === bare(sizeText(s, '×', k))) ? sizeText(s, '×', u) : t) : name);
/** "8×6×4 inch · 3-ply" */
export const specText = (s: BoxSpec, u: Unit = unit()) => s.tape ? sizeText(s, '×', u) : `${sizeText(s, '×', u)} · ${s.ply}-ply`;
/** Everything a search for a size may be typed as. */
export const sizeSearch = (s: Size) => `${sizeText(s, '×', 'in')} ${sizeText(s, 'x', 'in')} ${sizeText(s, '×', 'mm')} ${sizeText(s, 'x', 'mm')}`;

/** Single lengths inside a sentence: "at least 50 mm" → "at least 2 inch". */
export const mmInText = (text: string, u: Unit = unit()) => (u === 'in' ? text.replace(/(\d+(?:\.\d+)?) mm\b/g, (_, v) => `${toInch(Number(v))} inch`) : text);
