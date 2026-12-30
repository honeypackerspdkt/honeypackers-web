/**
 * Opens and closes a live 3D box (owner's choice 30 Dec 2026): shown open first, like upack.in; a click on the box, Enter / Space on it
 * or its button closes it (with tape) and opens it again. Dragging still turns it.
 */
export interface BoxOpener {
  /** 0 closed … 1 open, now (moves during the animation). */
  readonly t: number;
  set(open: boolean): void;
}

export function boxOpener(svg: SVGSVGElement, btn: HTMLButtonElement | null, redraw: () => void, onChange?: (open: boolean) => void): BoxOpener {
  let open = true;
  let t = 1;
  let frame = 0;
  const label = () => btn && (btn.textContent = open ? 'Close the box' : 'Open the box');
  const toggle = () => {
    open = !open;
    label();
    onChange?.(open);
    cancelAnimationFrame(frame);
    const to = open ? 1 : 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void ((t = to), redraw());
    const from = t;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, now - t0) / 900);
      t = from + (to - from) * k;
      redraw();
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  label();
  btn?.addEventListener('click', toggle);
  // a click, not the end of a drag
  let down: { x: number; y: number } | null = null;
  svg.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  svg.addEventListener('pointerup', (e) => {
    if (down && !btn?.hidden && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) toggle();
    down = null;
  });
  svg.addEventListener('keydown', (e) => {
    if (btn?.hidden || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    toggle();
  });
  return {
    get t() {
      return t;
    },
    set: (to) => void (to !== open && toggle()),
  };
}
