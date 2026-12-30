import type { TapeSpec } from '@honeypackers/box-core/types';
import { BOX_H, BOX_W } from './box-svg';

/** A drawn roll of tape (colours in brand.css .tape); a wider tape is drawn taller. */
export function tapeSvg(t: TapeSpec, attrs = 'aria-hidden="true"'): string {
  if (t.type === 'dispenser') return dispenserSvg(attrs);
  const cx = BOX_W / 2;
  const rx = 104;
  const ry = 44;
  const h = Math.max(34, Math.min(104, t.width * 1.35));
  const top = BOX_H / 2 - h / 2 + 4;
  const ring = (y: number, x: number, r: number) => `M${cx - x} ${y}a${x} ${r} 0 1 0 ${x * 2} 0a${x} ${r} 0 1 0 ${-x * 2} 0Z`;
  const stripe = t.type === 'printed' ? `<path class="tape__print" d="M${cx - rx} ${top + h * 0.38}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${h * 0.24}a${rx} ${ry} 0 0 1 ${-rx * 2} 0Z"/>` : '';
  return `<svg viewBox="0 0 ${BOX_W} ${BOX_H}" ${attrs} class="tape tape--${t.type === 'paper' ? 'paper' : t.colour}">
    <ellipse class="tape__shadow" cx="${cx + 8}" cy="${top + h + 6}" rx="${rx + 8}" ry="${ry}"/>
    <path class="tape__side" d="M${cx - rx} ${top}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}Z"/>${stripe}
    <path class="tape__top" fill-rule="evenodd" d="${ring(top, rx, ry)}${ring(top, 74, 31)}"/>
    <path class="tape__core" fill-rule="evenodd" d="${ring(top, 74, 31)}${ring(top, 65, 27)}"/>
    <ellipse class="tape__hole" cx="${cx}" cy="${top}" rx="65" ry="27"/>
  </svg>`;
}

/** A hand-held dispenser seen from the side: roll, frame, cutter and handle. */
const dispenserSvg = (attrs: string) => `<svg viewBox="0 0 ${BOX_W} ${BOX_H}" ${attrs} class="tape tape--brown">
    <g transform="translate(${BOX_W / 2 - 180} ${BOX_H / 2 - 145})">
    <ellipse class="tape__shadow" cx="180" cy="254" rx="104" ry="12"/>
    <path class="tape__handle" d="M192 150l26 88a14 14 0 0 0 28-6l-22-88Z"/>
    <path class="tape__frame" d="M150 118L268 92l10 16L238 160l-70 6Z"/>
    <circle class="tape__side" cx="150" cy="118" r="72"/><circle class="tape__core" cx="150" cy="118" r="46"/><circle class="tape__frame" cx="150" cy="118" r="38"/><circle class="tape__hub" cx="150" cy="118" r="9"/>
    <path class="tape__strip" d="M168 48L276 88"/><path class="tape__blade" d="M264 84l22 4-6 26-10-4Z"/>
    </g>
  </svg>`;
