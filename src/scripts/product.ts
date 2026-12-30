import { findInGroups, groupProducts } from '@honeypackers/box-core/product-groups';
import { nameIn } from '../lib/units';
import { catalog, groupHref, priceList } from '../lib/catalog';
import { addPacks, wireTiles } from '../lib/add-to-cart';
import { addToCart, readCart, writeCart } from '../lib/products';
import { initProductPage, productPageHtml, similarHtml } from '../lib/product-page';

/** Product page in the browser: loads the live product by slug, renders and wires it. */
export async function initProduct(root: HTMLElement, slug: string) {
  const { products, source } = await catalog();
  const groups = groupProducts(products);
  const v = new URLSearchParams(location.search).get('v');
  const found = (v && findInGroups(groups, v)) || findInGroups(groups, slug);
  if (!found) {
    root.innerHTML = `<div class="card" style="margin-top:24px"><h1 style="font-size:1.4rem">This box is not sold online right now</h1><p><a href="/shop/">See all boxes</a> or <a href="/custom-box/">price any size</a>.</p></div>`;
    return;
  }
  const { group, product } = found;
  root.innerHTML = productPageHtml(group, product);
  const title = () => (document.title = `${nameIn(group.name, product.spec)} | ${document.title.split(' | ').pop()}`);
  title();
  window.addEventListener('unit-change', title);
  // similar boxes, with live prices (the ones built into the page are from the last deploy)
  const similar = document.querySelector<HTMLElement>('[data-similar]');
  if (similar) {
    const built = new Set(location.pathname.startsWith('/products/') ? groups.map((g) => g.slug) : []);
    const paint = () => (similar.innerHTML = similarHtml(groups, group, (g) => groupHref(g, built)));
    paint();
    wireTiles(similar);
    window.addEventListener('unit-change', paint);
  }
  root.querySelector('[data-sample-note]')?.remove();
  if (source === 'sample') root.insertAdjacentHTML('afterbegin', '<p class="notice" style="margin-top:16px">These are <strong>sample products and prices</strong> while our shop is being set up.</p>');
  initProductPage(root, group, product, {
    onVersion: (p) => {
      const u = new URL(location.href);
      u.searchParams.set(u.pathname.startsWith('/products/') ? 'v' : 'p', p.slug);
      history.replaceState(null, '', u);
    },
    zones: async () => ({ zones: (await priceList()).shop.zones, ready: true }),
    add: (id, packQty, count, thenCheckout) => {
      if (thenCheckout) {
        writeCart(addToCart(readCart(), { productId: id, packQty, count }));
        location.href = '/checkout/';
      } else addPacks(id, packQty, count);
    },
  });
}
