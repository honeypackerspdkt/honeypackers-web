import { productSlug } from './pricing';
import type { BoxColour, Ply, Product } from './types';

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

export const boxKind = (id?: string) => BOX_KINDS.find((k) => k.id === id);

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
    if (!kind) {
      groups.push({ slug: p.slug, name: p.name, variants: [p] });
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
