import { isTape, type ProductGroup } from '@honeypackers/box-core/product-groups';
import type { Dims } from '@honeypackers/box-core/box3d';

/** How far a box is from the size asked for, in mm (a box may be turned: length and width swap). */
export const sizeGap = (box: Dims, want: Dims) =>
  Math.min(Math.abs(box.length - want.length) + Math.abs(box.width - want.width), Math.abs(box.length - want.width) + Math.abs(box.width - want.length)) + Math.abs(box.height - want.height);

/** A sheet's "4 inch" is 100 mm, not 101.6: up to this much per side still counts as the same size. */
const SAME = 6;
export const isSameSize = (box: Dims, want: Dims) =>
  Math.abs(box.height - want.height) <= SAME &&
  ((Math.abs(box.length - want.length) <= SAME && Math.abs(box.width - want.width) <= SAME) || (Math.abs(box.length - want.width) <= SAME && Math.abs(box.width - want.length) <= SAME));

const boxes = (groups: ProductGroup[]) => groups.filter((g) => !isTape(g.variants[0]));

const dims = (g: ProductGroup): Dims => g.variants[0].spec;

/** The ready boxes closest to a size, nearest first. */
export const closestBoxes = (groups: ProductGroup[], want: Dims, n = 4) => boxes(groups).sort((a, b) => sizeGap(dims(a), want) - sizeGap(dims(b), want)).slice(0, n);

/** "You may also need" on a product page: boxes that can be ordered, same type first, then the closest sizes. */
export const similarBoxes = (groups: ProductGroup[], g: ProductGroup, n = 4) =>
  (isTape(g.variants[0]) ? groups.filter((x) => isTape(x.variants[0])) : boxes(groups))
    .filter((x) => x.slug !== g.slug && !x.variants.every((v) => v.spec.soldOut))
    .sort((a, b) => Number(b.kind === g.kind) - Number(a.kind === g.kind) || sizeGap(dims(a), dims(g)) - sizeGap(dims(b), dims(g)))
    .slice(0, n);
