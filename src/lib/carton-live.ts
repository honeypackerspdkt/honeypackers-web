import type { CartonLook, Fit } from './carton3d';
import type { BoxSide, Dims, View } from '@honeypackers/box-core/box3d';
import { CARTON_LOGO } from './carton-logo';

/**
 * The live 3D carton behind a draggable box picture (product page, custom box). three.js loads in the background;
 * until then (or without WebGL) the drawn SVG box shows. Once `on`, the SVG should draw only the size lines
 * (boxSvgInner(..., bare = true)) and every redraw passes the same dims / view / artwork to `set`.
 */
export interface LiveHandle {
  on: boolean;
  set(d: Dims, view: View, art?: Partial<Record<BoxSide, string>>, look?: CartonLook, open?: number): Fit | void;
}

export function liveCarton(svg: SVGSVGElement, redraw: () => void): LiveHandle {
  const h: LiveHandle = { on: false, set: () => {} };
  import('./carton3d')
    .then((m) => {
      m.setCartonLogo(CARTON_LOGO);
      const live = m.mountLive(svg);
      if (!live) return;
      h.set = live.set;
      h.on = true;
      redraw();
    })
    .catch((e) => console.warn('[carton] keeping the drawn box', e))
    .finally(() => svg.setAttribute('data-carton-ready', '')); // the drawn box is hidden until now (html.gl-wait)
  return h;
}
