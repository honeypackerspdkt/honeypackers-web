import { Group, PerspectiveCamera, Scene } from 'three';
import { buildCarton, canvasTexture, cartonLogo, lightScene, logoArt, makeRenderer, palette, printLayer, setCartonLogo, shadowFloor, webglOk } from '../lib/carton3d';
import { CARTON_LOGO } from '../lib/carton-logo';

/**
 * The home page carton (hero, and the copy that follows you down the page) as a real 3D object, using the site's
 * shared carton (lib/carton3d.ts) with the Honey Packers logo printed on the front and back (handling marks on the short
 * sides in the hero). Owner's choice for a more realistic box (11 Nov 2026).
 * The CSS carton (.cbox) stays in the page: home.ts keeps animating its custom properties (--ry --rx --rz --zoom --lid)
 * and this scene copies them every frame, so the scroll story is unchanged. The CSS carton is hidden once the
 * 3D one has drawn; without WebGL nothing changes.
 */
export async function mountHero3d(stage: HTMLElement, cssBox: HTMLElement, opts: { print?: boolean } = {}): Promise<void> {
  if (!webglOk()) return;
  await document.fonts?.ready;
  setCartonLogo(CARTON_LOGO);
  const logo = await cartonLogo();

  const print = opts.print ?? true;
  // size: the CSS carton's --bw / --bh / --bd (the box calculator changes them inline as you type)
  const cs = getComputedStyle(cssBox);
  const start = { W: parseFloat(cs.getPropertyValue('--bw')) || 340, H: parseFloat(cs.getPropertyValue('--bh')) || 250, D: parseFloat(cs.getPropertyValue('--bd')) || 250 };
  const sizeOf = () => ({
    W: parseFloat(cssBox.style.getPropertyValue('--bw')) || start.W,
    H: parseFloat(cssBox.style.getPropertyValue('--bh')) || start.H,
    D: parseFloat(cssBox.style.getPropertyValue('--bd')) || start.D,
  });
  const p = palette();
  const PX = 3; // print pixels per unit

  const sidePrint = (D: number, H: number, seed: number) =>
    printLayer(D * PX, H * PX, (c) => {
      const s = H * PX;
      c.fillStyle = p.ink;
      c.font = `800 ${s * 0.12}px ${p.font}`;
      c.textBaseline = 'top';
      c.fillText('↑↑', D * PX * 0.74, s * 0.08);
      c.font = `700 ${s * 0.04}px ${p.font}`;
      c.fillText('THIS SIDE UP', D * PX * 0.66, s * 0.22);
      c.fillText('KEEP DRY', D * PX * 0.66, s * 0.27);
    }, seed, 0.8);

  const root = new Group();
  let carton: ReturnType<typeof buildCarton> | null = null;
  let H = start.H;
  const build = ({ W, H: h, D }: { W: number; H: number; D: number }) => {
    if (carton) {
      root.remove(carton.group);
      carton.dispose();
    }
    H = h;
    carton = buildCarton(W, H, D, { tape: true });
    carton.setArt({
      ...(logo ? logoArt(logo, W, H) : {}),
      ...(print ? { right: canvasTexture(sidePrint(D, H, 22)), left: canvasTexture(sidePrint(D, H, 23)) } : {}),
    });
    root.add(carton.group);
    floor.position.y = -H * 0.78;
  };

  // ───── scene ─────
  let size = Math.round(Math.max(stage.offsetWidth, stage.offsetHeight) * 1.5);
  const canvas = document.createElement('canvas');
  canvas.className = 'hx__gl';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', left: '50%', top: '50%', width: `${size}px`, height: `${size}px`, transform: 'translate(-50%, -50%)', pointerEvents: 'none' });
  const renderer = makeRenderer(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(size, size, false);

  const scene = new Scene();
  lightScene(scene, renderer, 620);
  const floor = shadowFloor(-H * 0.78, 2400);
  scene.add(floor, root);
  build(start);

  // same perspective as the CSS stage, in CSS pixels
  const persp = parseFloat(getComputedStyle(stage).perspective) || 1400;
  const camera = new PerspectiveCamera((2 * Math.atan(size / 2 / persp) * 180) / Math.PI, 1, 10, 6000);
  camera.position.set(0, 0, persp);

  // ───── follow the CSS carton's animation ─────
  const deg = (v: string, d: number) => ((parseFloat(v) || d) * Math.PI) / 180;
  let last = '';
  let visible = true;
  const draw = () => {
    const st = cssBox.style;
    const sz = sizeOf();
    const key = `${sz.W}|${sz.H}|${sz.D}|${size}|${st.getPropertyValue('--ry')}|${st.getPropertyValue('--rx')}|${st.getPropertyValue('--rz')}|${st.getPropertyValue('--zoom')}|${st.getPropertyValue('--lid')}`;
    if (key !== last) {
      if (!last.startsWith(`${sz.W}|${sz.H}|${sz.D}|`)) build(sz);
      last = key;
      // CSS: rotateX(rx) rotateY(ry) rotateZ(rz), y down → three (y up): Rx(-rx) · Ry(ry) · Rz(-rz)
      root.rotation.set(-deg(st.getPropertyValue('--rx'), -19), deg(st.getPropertyValue('--ry'), -32), -deg(st.getPropertyValue('--rz'), 0), 'XYZ');
      root.scale.setScalar(parseFloat(st.getPropertyValue('--zoom')) || 1);
      // --lid runs 3° (closed) → 71° (open)
      carton!.setOpen(((parseFloat(st.getPropertyValue('--lid')) || 3) - 3) / 68);
      renderer.render(scene, camera);
    }
    if (visible) requestAnimationFrame(draw);
  };

  // the box calculator's stage changes width with the page
  new ResizeObserver(() => {
    const s = Math.round(Math.max(stage.offsetWidth, stage.offsetHeight) * 1.5);
    if (!s || s === size) return;
    size = s;
    Object.assign(canvas.style, { width: `${size}px`, height: `${size}px` });
    renderer.setSize(size, size, false);
    camera.fov = (2 * Math.atan(size / 2 / persp) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  }).observe(stage);

  stage.append(canvas);
  renderer.render(scene, camera);
  draw();
  cssBox.style.visibility = 'hidden';
  stage.classList.add('hx__stage--gl');

  // pause while off screen
  const watch = stage.closest<HTMLElement>('[data-hx]') ?? stage;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) requestAnimationFrame(draw);
    }).observe(watch);
  }
}
