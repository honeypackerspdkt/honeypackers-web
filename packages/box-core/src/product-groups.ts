import { productSlug } from './pricing';
import type { BoxColour, Ply, Product, TapeColour, TapeSpec, TapeType } from './types';

/**
 * Website products that are the same box in brown / white and 3 / 5 ply. Each version is its own product (own price, stock,
 * GST); versions with the same box type (spec.kind) and size share one tile and one page where the buyer picks colour and ply.
 */
export const BOX_KINDS = [
  { id: 'ecommerce', label: 'E-commerce', one: 'E-commerce box' },
  { id: 'mailer', label: 'Mailer', one: 'Mailer box' },
  { id: 'bottle', label: 'Bottle courier', one: 'Bottle courier box' },
  { id: 'frame', label: 'Photo frame', one: 'Photo frame box' },
  { id: 'produce', label: 'Fruit & vegetable', one: 'Fruit & vegetable export box' },
  { id: 'dates', label: 'Dates', one: 'Dates box' },
] as const;

/** Packing tape: its own category; a product is one kind of roll (spec.tape), sold in packs of rolls. */
export const TAPE_KIND = { id: 'tape', label: 'Tape', one: 'Tape' } as const;
/** Every category of the shop, in menu order. */
export const SHOP_KINDS = [...BOX_KINDS, TAPE_KIND] as const;

export const boxKind = (id?: string) => SHOP_KINDS.find((k) => k.id === id);

export const TAPE_COLOURS: { id: TapeColour; label: string }[] = [
  { id: 'brown', label: 'Brown' },
  { id: 'clear', label: 'Clear' },
  { id: 'white', label: 'White' },
];
/** Kinds of tape (owner's choice 30 Dec 2026, no masking tape). Each can be switched off in the admin: More → Products. */
export const TAPE_TYPES: { id: TapeType; label: string }[] = [
  { id: 'packing', label: 'Packing tape' },
  { id: 'paper', label: 'Paper tape' },
  { id: 'printed', label: 'Custom printed tape' },
  { id: 'dispenser', label: 'Tape dispenser' },
];
export const tapeTypeLabel = (t?: TapeType) => TAPE_TYPES.find((x) => x.id === t)?.label ?? 'Tape';
/** The kinds the owner sells now. */
export const tapeTypesOn = (rules: { tapeOff?: TapeType[] }) => TAPE_TYPES.filter((t) => !rules.tapeOff?.includes(t.id));
/** Boxes always; tape only while its kind is switched on. */
export const isSold = (p: Pick<Product, 'spec'>, rules: { tapeOff?: TapeType[] }) => !p.spec.tape || !rules.tapeOff?.includes(p.spec.tape.type);
/** "Brown packing tape 48 mm × 65 m", "Tape dispenser for 48 mm tape" */
export const tapeName = (t: TapeSpec) =>
  t.type === 'dispenser' ? `Tape dispenser for ${t.width} mm tape` : `${t.type === 'packing' ? `${tapeColourLabel(t.colour)} packing tape` : tapeTypeLabel(t.type)} ${t.width} mm × ${t.metres} m`;
export const tapeColourLabel = (c?: TapeColour) => TAPE_COLOURS.find((x) => x.id === c)?.label ?? 'Brown';
type Sold = Pick<Product, 'spec'>;
export const isTape = (p: Sold) => !!p.spec.tape;
/** What one piece is called: "box" / "boxes", "roll" / "rolls", "piece" / "pieces" (dispenser). */
export const pieceWord = (p: Sold, n = 1) => (p.spec.tape?.type === 'dispenser' ? (n === 1 ? 'piece' : 'pieces') : isTape(p) ? (n === 1 ? 'roll' : 'rolls') : n === 1 ? 'box' : 'boxes');

export const colourOf = (p: Pick<Product, 'spec'>): BoxColour => (p.spec.colour === 'white' ? 'white' : 'brown');
export const colourLabel = (c: BoxColour) => (c === 'white' ? 'White' : 'Brown');

/** "4×4×4 inch e-commerce box, white, 3 ply" → the part before the version. */
const titleOf = (name: string) => name.split(',')[0].trim();

/** Name of one version: "<title>, white, 3 ply". */
export const variantName = (title: string, colour: BoxColour, ply: Ply) => `${titleOf(title)}, ${colour}, ${ply} ply`;

export interface ProductGroup {
  /** Page address: /products/<slug>/ */
  slug: string;
  name: string;
  kind?: string;
  /** At least one; brown before white, then 3 ply before 5 ply. */
  variants: Product[];
}

/** Products → one entry per box, in the products' order. Products without a box type stay on their own. */
export function groupProducts(products: Product[]): ProductGroup[] {
  const groups: ProductGroup[] = [];
  const open = new Map<string, ProductGroup[]>();
  for (const p of products) {
    const kind = p.spec.kind;
    if (!kind || p.spec.tape) {
      groups.push({ slug: p.slug, name: p.name, ...(kind ? { kind } : {}), variants: [p] });
      continue;
    }
    const key = [kind, p.spec.length, p.spec.width, p.spec.height].join('|');
    const same = open.get(key) || [];
    // two products with the same colour and ply can't share a page: the second gets its own
    const g = same.find((x) => !x.variants.some((v) => v.ply === p.ply && colourOf(v) === colourOf(p)));
    if (g) g.variants.push(p);
    else {
      const made: ProductGroup = { slug: '', name: '', kind, variants: [p] };
      groups.push(made);
      open.set(key, [...same, made]);
    }
  }
  const used = new Set(groups.map((g) => g.slug).filter(Boolean));
  for (const g of groups) {
    if (g.slug) continue;
    g.variants.sort((a, b) => Number(colourOf(a) === 'white') - Number(colourOf(b) === 'white') || a.ply - b.ply);
    const first = g.variants[0];
    if (g.variants.length === 1) {
      g.name = first.name;
      g.slug = first.slug;
    } else {
      g.name = titleOf(first.name);
      g.slug = productSlug(g.name);
    }
    for (let base = g.slug, n = 2; used.has(g.slug); n++) g.slug = `${base}-${n}`;
    used.add(g.slug);
  }
  return groups;
}

/** The group and version a page address means: the group's own slug, or the slug / id of any version. */
export function findInGroups(groups: ProductGroup[], ref: string): { group: ProductGroup; product: Product } | null {
  for (const group of groups) {
    const product = group.variants.find((v) => v.slug === ref || v.id === ref);
    if (product) return { group, product };
  }
  const group = groups.find((g) => g.slug === ref);
  return group ? { group, product: group.variants[0] } : null;
}

/** The version for a choice, keeping the other option when it exists in it (white only in 3 ply → 3 ply). */
export function pickVariant(g: ProductGroup, now: Product, want: { colour?: BoxColour; ply?: number }): Product {
  const colour = want.colour ?? colourOf(now);
  const ply = want.ply ?? now.ply;
  return (
    g.variants.find((v) => colourOf(v) === colour && v.ply === ply) ||
    g.variants.find((v) => (want.colour ? colourOf(v) === colour : v.ply === ply)) ||
    now
  );
}
