import { THEME_BUCKET, cleanTheme, themeCss, themePath, type SiteTheme } from '../../packages/box-core/src/site-theme';

/** The colours the owner chose in the admin (App settings → Website colours), or null when none are saved / not reachable. */
export async function loadTheme(fetcher: typeof fetch = fetch): Promise<{ ok: boolean; theme: SiteTheme | null }> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
  const org = import.meta.env.PUBLIC_SHOP_ORG_ID as string | undefined;
  if (!url || !org) return { ok: false, theme: null };
  try {
    // the minute in the address keeps an old copy from being served for long
    const r = await fetcher(`${url.replace(/\/+$/, '')}/storage/v1/object/public/${THEME_BUCKET}/${themePath(encodeURIComponent(org))}?m=${Math.floor(Date.now() / 60000)}`, { signal: AbortSignal.timeout(6000) });
    // storage answers 400 / 404 while nothing is saved
    if (r.status === 400 || r.status === 404) return { ok: true, theme: null };
    if (!r.ok) return { ok: false, theme: null };
    return { ok: true, theme: cleanTheme(await r.json()) };
  } catch {
    return { ok: false, theme: null };
  }
}

let baked: Promise<string> | null = null;
/** Styles built into the pages, so a first visit already has the colours saved before the last deploy. */
export const bakedThemeCss = () => (baked ??= loadTheme().then((r) => themeCss(r.theme)));
