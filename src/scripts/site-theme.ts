import { themeCss } from '../../packages/box-core/src/site-theme';
import { loadTheme } from '../lib/site-theme';

/** Fetches the owner's colours; they show at once and are remembered, so the next page starts with them (Base.astro). */
export async function initSiteTheme() {
  if (window !== window.top) return; // the admin's preview sets the colours itself
  const { ok, theme } = await loadTheme();
  const el = document.getElementById('site-theme');
  if (!ok || !el) return;
  const css = themeCss(theme);
  if (el.textContent !== css) el.textContent = css;
  try {
    localStorage.setItem('hp-theme', css);
  } catch { /* private window */ }
  const bar = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim();
  if (bar) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
}
