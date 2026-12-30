import { useEffect, useMemo, useRef, useState } from "react";
import {
  AXIS_NAMES,
  defaultView,
  dimensionLines,
  project,
} from "@honeypackers/box-core/box3d";
import { inchesOf, sizeText, unit as shownUnit } from "@honeypackers/box-core/units";
import { num } from "./lib/format";
import type { LiveCarton } from "./lib/carton3d";

const W = 360;
const H = 290;
const CX = W / 2;
const CY = H / 2;
const RADIUS = 96;

const SAMPLE = { length: 300, width: 200, height: 150 };

// Faces are tints of the theme's brown, lit from the upper left, so they follow light / dark mode.
const faceFill = (shade: number) =>
  `color-mix(in oklab, color-mix(in oklab, var(--primary) 52%, white) ${Math.round(
    shade * 100
  )}%, color-mix(in oklab, var(--primary) 78%, black))`;

const hasWebgl = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

/**
 * A still picture of the box with its length, width and height drawn outside it. It changes with the size; it does not
 * turn (owner, 30 Dec 2026: staff need the calculation, a plain picture is enough).
 * The box itself is the realistic carton (lib/carton3d.ts, three.js, same as honeypackers.in): a canvas behind this SVG,
 * which then draws only the size lines. Until three.js has loaded nothing is drawn (so the flat box never flashes first);
 * without WebGL, or if it does not load within 5 s, the flat SVG box is drawn instead.
 */
export function Box3D({
  length,
  width,
  height,
  inch,
}: {
  length: number;
  width: number;
  height: number;
  /** The size as sold in inches, when it has one. */
  inch?: [number, number, number];
}) {
  const view = defaultView;
  const empty = !(length > 0 && width > 0 && height > 0);
  const dims = empty ? SAMPLE : { length, width, height };
  const svgRef = useRef<SVGSVGElement>(null);
  const live = useRef<LiveCarton | null>(null);
  const [gl, setGl] = useState<"wait" | "on" | "off">(() =>
    hasWebgl() ? "wait" : "off"
  );

  useEffect(() => {
    if (gl === "off") return;
    let gone = false;
    const timer = setTimeout(
      () => !live.current && !gone && setGl("off"),
      5000
    );
    import("./lib/carton3d")
      .then((m) => {
        if (gone || !svgRef.current) return;
        // Honey Packers' logo printed on the carton (public/carton-logo.webp)
        m.setCartonLogo(`${import.meta.env.BASE_URL}carton-logo.webp`);
        const l = m.mountLive(svgRef.current);
        if (!l) return setGl("off");
        live.current = l;
        setGl("on");
      })
      .catch(() => !gone && setGl("off"));
    return () => {
      gone = true;
      clearTimeout(timer);
      live.current?.dispose();
      live.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gl !== "on" || !live.current) return;
    live.current.set(dims, view);
    const cv =
      svgRef.current?.parentElement?.querySelector<HTMLCanvasElement>(".bx-gl");
    if (cv) cv.style.opacity = empty ? "0.4" : "1";
  }, [gl, dims.length, dims.width, dims.height, view, empty]); // eslint-disable-line react-hooks/exhaustive-deps

  const scene = useMemo(() => {
    const pr = project(dims, view, RADIUS, CX, CY);
    return { pr, dim: dimensionLines(pr, { x: CX, y: CY }, 15) };
  }, [dims.length, dims.width, dims.height, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const { pr, dim } = scene;
  const size = { length, width, height, inch };
  const inches = shownUnit() === "in";
  const [l0, w0, h0] = inches ? inchesOf(size) : [length, width, height];
  const values = [l0, h0, w0];
  const faces = pr.faces.filter((f) => f.visible);
  const hidden = pr.edges.filter((e) => e.hidden);
  const outline = (idx: number[]) =>
    idx
      .map((i) => `${pr.pts[i].x.toFixed(1)},${pr.pts[i].y.toFixed(1)}`)
      .join(" ");

  return (
    <div className="card overflow-hidden">
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className={`block w-full select-none ${
            empty && gl === "off" ? "opacity-40" : ""
          }`}
          role="img"
          aria-label={
            empty
              ? "Box picture. Enter length, width and height."
              : `Picture of a box ${sizeText(size, " by ")}`
          }
        >
          {gl === "off" && (
            <>
              <ellipse
                cx={CX}
                cy={CY + RADIUS * 0.92}
                rx={RADIUS * 1.05}
                ry={RADIUS * 0.17}
                style={{ fill: "var(--foreground)", opacity: 0.08 }}
              />

              {hidden.map((e, i) => (
                <line
                  key={i}
                  x1={pr.pts[e.a].x}
                  y1={pr.pts[e.a].y}
                  x2={pr.pts[e.b].x}
                  y2={pr.pts[e.b].y}
                  strokeDasharray="3 4"
                  style={{
                    stroke: "var(--muted-foreground)",
                    opacity: 0.5,
                    strokeWidth: 1,
                  }}
                />
              ))}

              {faces.map((f) => (
                <polygon
                  key={f.axis * 2 + f.side}
                  points={outline(f.idx)}
                  strokeLinejoin="round"
                  style={{
                    fill: faceFill(f.shade),
                    stroke: "color-mix(in oklab, var(--primary) 45%, black)",
                    strokeWidth: 1.4,
                  }}
                />
              ))}

              {/* where the top / bottom flaps meet */}
              {faces
                .filter((f) => f.axis === 1)
                .map((f) => {
                  const [a, b, c, d] = f.idx.map((i) => pr.pts[i]);
                  // the seam runs along the length: join the midpoints of the two width-wise sides (a-b and d-c)
                  const m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
                  const m2 = { x: (d.x + c.x) / 2, y: (d.y + c.y) / 2 };
                  return (
                    <line
                      key={f.side}
                      x1={m1.x}
                      y1={m1.y}
                      x2={m2.x}
                      y2={m2.y}
                      style={{
                        stroke:
                          "color-mix(in oklab, var(--primary) 45%, black)",
                        strokeWidth: 1,
                        opacity: 0.7,
                      }}
                    />
                  );
                })}
            </>
          )}

          {!empty &&
            gl !== "wait" &&
            dim.map((l) =>
              l ? (
                <g
                  key={l.axis}
                  style={{
                    stroke: "var(--foreground)",
                    strokeWidth: 1,
                    opacity: 0.85,
                  }}
                >
                  <line
                    x1={l.p1.x}
                    y1={l.p1.y}
                    x2={l.q1.x}
                    y2={l.q1.y}
                    strokeDasharray="2 2"
                  />
                  <line
                    x1={l.p2.x}
                    y1={l.p2.y}
                    x2={l.q2.x}
                    y2={l.q2.y}
                    strokeDasharray="2 2"
                  />
                  <line x1={l.q1.x} y1={l.q1.y} x2={l.q2.x} y2={l.q2.y} />
                  <circle
                    cx={l.q1.x}
                    cy={l.q1.y}
                    r={2.2}
                    style={{ fill: "var(--foreground)", stroke: "none" }}
                  />
                  <circle
                    cx={l.q2.x}
                    cy={l.q2.y}
                    r={2.2}
                    style={{ fill: "var(--foreground)", stroke: "none" }}
                  />
                  <text
                    x={l.label.x}
                    y={l.label.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    style={{
                      fill: "var(--foreground)",
                      stroke: "var(--card)",
                      strokeWidth: 4,
                      paintOrder: "stroke",
                      strokeLinejoin: "round",
                      fontSize: 12.5,
                      fontWeight: 700,
                      opacity: 1,
                    }}
                  >
                    {AXIS_NAMES[l.axis]} {num(values[l.axis])}
                    {inches ? "″" : ""}
                  </text>
                </g>
              ) : null
            )}
        </svg>
        {empty && (
          <p className="pointer-events-none absolute inset-x-0 z-10 top-1/2 -translate-y-1/2 px-8 text-center text-[13.5px] font-medium text-muted-foreground">
            Enter length, width and height to see the box.
          </p>
        )}
      </div>
      <div className="tnum flex items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5 text-[12.5px] text-muted-foreground">
        <span>
          <b className="text-foreground">
            {empty ? "—" : sizeText(size)}
          </b>{" "}
          (L × W × H, inside)
        </span>
      </div>
    </div>
  );
}
