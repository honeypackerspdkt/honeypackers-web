import { addToCart, readCart, writeCart } from './products';

/** Adds packs to the cart and opens the mini cart. */
export function addPacks(productId: string, packQty: number, count = 1) {
  writeCart(addToCart(readCart(), { productId, packQty, count: Math.max(1, Math.min(1000, Math.floor(count))) }));
  window.dispatchEvent(new CustomEvent('open-cart'));
}

/** "Add" and "Buy now" buttons on product tiles inside `container` (works for tiles re-rendered later). Buy now puts the
 *  pack in the cart and goes straight to checkout (sign in → address → pay). */
export function wireTiles(container: HTMLElement) {
  container.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-add],[data-buy]');
    if (!btn || btn.disabled) return;
    const tile = btn.closest<HTMLElement>('[data-product]')!;
    const qty = Number(tile.querySelector<HTMLSelectElement>('[data-pack]')?.value);
    if (btn.hasAttribute('data-buy')) {
      writeCart(addToCart(readCart(), { productId: tile.dataset.product!, packQty: qty, count: 1 }));
      location.href = '/checkout/';
      return;
    }
    addPacks(tile.dataset.product!, qty);
  });
}
