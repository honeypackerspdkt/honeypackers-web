import { THEME_BUCKET, cleanTheme, themePath, type SiteTheme } from '@honeypackers/box-core/site-theme';
import { getClient, myProfile } from './supabase-api';

/** The website's colours: a small public file only the owner may change (storage policy "admin writes media"). */
async function where() {
  const me = await myProfile();
  if (!me) throw new Error('Sign in again to change the website colours');
  return { files: getClient().storage.from(THEME_BUCKET), path: themePath(me.orgId) };
}

/** The saved colours, or null while none are saved. */
export async function loadSiteTheme(): Promise<SiteTheme | null> {
  const { files, path } = await where();
  const url = files.getPublicUrl(path).data.publicUrl;
  const r = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
  if (r.status === 400 || r.status === 404) return null; // nothing saved yet
  if (!r.ok) throw new Error(`the server answered ${r.status}`);
  return cleanTheme(await r.json());
}

export async function saveSiteTheme(theme: SiteTheme): Promise<void> {
  const { files, path } = await where();
  const { error } = await files.upload(path, new Blob([JSON.stringify(theme)], { type: 'application/json' }), { upsert: true, cacheControl: '60', contentType: 'application/json' });
  if (error) throw new Error(/row-level|unauthori/i.test(error.message) ? 'Only the owner can change the website colours' : error.message);
}
