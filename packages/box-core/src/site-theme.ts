/**
 * Colours of the website, chosen by the owner in the admin (App settings → Website colours) and used by every page of
 * the site. A theme is three colours; all tints, text and button colours are worked out here, and are darkened where
 * needed so text always reads well (WCAG AA, 4.5:1). Stored as JSON in public-media/<org_id>/site/theme.json.
 */
export interface SiteTheme {
  /** A ready-made set (SITE_THEMES id), 'original' (the logo colours of brand.css) or 'custom'. */
  id: string;
  /** Main colour: headings, links, Add buttons. */
  main: string;
  /** Buy now buttons and highlights. */
  button: string;
  /** Banner and background tint. */
  tint: string;
  /** Pastel look: the top strip and the strong banners are light too. */
  soft: boolean;
}
export interface NamedTheme extends SiteTheme {
  name: string;
  group: 'pastel' | 'classic';
}

const t = (group: NamedTheme['group'], id: string, name: string, main: string, button: string, tint: string): NamedTheme => ({ id, name, group, main, button, tint, soft: group === 'pastel' });

export const ORIGINAL: NamedTheme = t('classic', 'original', 'Logo brown and peach (first design)', '#8a3404', '#f98104', '#fdd5a8');
export const SITE_THEMES: NamedTheme[] = [
  t('pastel', 'sky', 'Sky blue and apricot', '#2f4f6f', '#ffc28a', '#cfe4f5'),
  t('pastel', 'mint', 'Mint and butter', '#2c5f52', '#ffd77f', '#cbeadc'),
  t('pastel', 'lavender', 'Lavender and peach', '#4f4577', '#ffc9a3', '#dfd8f5'),
  t('pastel', 'rose', 'Blush rose and cream', '#7a3b4e', '#ffcf9e', '#f8d9e0'),
  t('pastel', 'butter', 'Butter yellow and honey', '#5f4a1e', '#f9c95c', '#fbecc0'),
  t('pastel', 'sage', 'Sage and wheat', '#435440', '#f3c98f', '#d9e4ce'),
  t('pastel', 'aqua', 'Aqua and coral', '#1f5c66', '#ffb9a0', '#c8e9ec'),
  t('pastel', 'periwinkle', 'Periwinkle and lemon', '#3d4a80', '#ffe08a', '#d7def9'),
  t('classic', 'navy', 'Navy and logo orange', '#17375e', '#f98104', '#cfdded'),
  t('classic', 'forest', 'Forest green and honey', '#1f5a3d', '#f4ac1c', '#cbe0cd'),
  t('classic', 'charcoal', 'Charcoal and logo orange', '#2b2c30', '#f98104', '#dcdad6'),
  t('classic', 'brown', 'Logo brown on clean white', '#7a2e06', '#f98104', '#e4ddd3'),
  ORIGINAL,
];

type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const hex = (c: number[]) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
/** `a` with `share` (0–1) of it kept, the rest `b`. */
const mix = (a: string, b: string, share: number) => {
  const x = rgb(a), y = rgb(b);
  return hex(x.map((v, i) => v * share + y[i] * (1 - share)));
};
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** `c` darkened until it reads as text on `bg`. */
const readableOn = (c: string, bg: string) => {
  for (let i = 0; i < 60 && contrast(c, bg) < 4.5; i++) c = mix(c, '#000000', 0.94);
  return c;
};
/** `bg` lightened until even black-ish text can read on it (only very dark tints change). */
const lightEnough = (bg: string) => {
  for (let i = 0; i < 60 && lum(bg) < 0.45; i++) bg = mix(bg, '#ffffff', 0.9);
  return bg;
};

export function hexColour(v: unknown): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(typeof v === 'string' ? v.trim() : '');
  if (!m) return null;
  return `#${(m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase()}`;
}

/** A saved theme made safe to use: a known set, or three valid colours. Anything else is null. */
export function cleanTheme(v: unknown): SiteTheme | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const known = SITE_THEMES.find((x) => x.id === o.id);
  if (known) return { id: known.id, main: known.main, button: known.button, tint: known.tint, soft: known.soft };
  const main = hexColour(o.main), button = hexColour(o.button), tint = hexColour(o.tint);
  return main && button && tint ? { id: 'custom', main, button, tint, soft: o.soft === true } : null;
}

export function themeVars(theme: SiteTheme): Record<string, string> {
  const W = '#ffffff';
  const tint = lightEnough(theme.tint);
  const main = readableOn(readableOn(theme.main, W), tint);
  const t50 = mix(tint, W, 0.24);
  const onButton = ['#1b1206', W].find((c) => contrast(c, theme.button) >= 4.5) ?? '#000000'; // black or white always reads
  const vars: Record<string, string> = {
    '--brand': main,
    '--orange': theme.button,
    '--orange-ink': readableOn(theme.button, t50),
    '--orange-50': t50,
    '--orange-100': mix(tint, W, 0.6),
    '--lavender': mix(tint, W, 0.6),
    '--lavender-50': mix(tint, W, 0.12),
    '--lavender-100': t50,
    '--tint-1': mix(tint, W, 0.55),
    '--tint-2': tint,
    '--cta': theme.button,
    '--cta-ink': onButton,
    '--badge-bg': theme.soft ? tint : main,
    '--badge-ink': theme.soft ? main : W,
  };
  if (theme.soft) {
    const block = lightEnough(mix(theme.button, W, 0.6));
    Object.assign(vars, { '--bar': tint, '--bar-ink': main, '--bar-mark': main, '--block': block, '--block-ink': readableOn(main, block) });
  }
  return vars;
}

/** The stylesheet text for the site's <style id="site-theme">; '' for the original colours. */
export function themeCss(theme: SiteTheme | null): string {
  if (!theme || theme.id === 'original') return '';
  return `:root:root:root{${Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`).join(';')}}`;
}

/** Where the choice is stored: public to read, only the owner may write (storage policies "admin writes media"). */
export const THEME_BUCKET = 'public-media';
export const themePath = (orgId: string) => `${orgId}/site/theme.json`;
