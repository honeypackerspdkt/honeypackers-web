import type { Product } from '@honeypackers/box-core/types';
import { isSold, type ProductGroup } from '@honeypackers/box-core/product-groups';
import type { WebShop } from '@honeypackers/box-core/pricing';
import { liveConfig, loadPriceList } from './price-list';
import { loadProducts } from './products';

/** Products and the price list, loaded once per page and shared by the header cart, shop, product page and checkout. */
let products: Promise<{ products: Product[]; source: 'live' | 'sample' }> | null = null;
let prices: Promise<{ shop: WebShop; source: 'live' | 'sample' }> | null = null;
export const priceList = () => (prices ??= loadPriceList(liveConfig()));
/** What is on sale: kinds of tape switched off in the admin are left out. */
export const catalog = () =>
  (products ??= Promise.all([loadProducts(liveConfig()), priceList()]).then(([r, { shop }]) => ({ ...r, products: r.products.filter((p) => isSold(p, shop.rules)) })));

/** How a product's 3D box is drawn. */
export const lookOf = (p: Product) => ({ colour: p.spec.colour, mailer: p.spec.kind === 'mailer' });

/** Where a product's page is: a page made at build time, or the page that loads any product by slug. */
export const groupHref = (g: ProductGroup, built: Set<string>, version?: Product) => {
  const v = version && version !== g.variants[0] ? version : null;
  if (built.has(g.slug)) return `/products/${g.slug}/${v ? `?v=${encodeURIComponent(v.slug)}` : ''}`;
  return `/product/?p=${encodeURIComponent((v ?? g.variants[0]).slug || (v ?? g.variants[0]).id)}`;
};

/** Lowest price per box across a product's packs (for "from ₹x / box"). */
export const fromPrice = (p: Product) => Math.min(...p.packs.map((k) => k.price / k.qty));
