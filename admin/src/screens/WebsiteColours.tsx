import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Globe, Loader2, RotateCcw } from 'lucide-react';
import { ORIGINAL, SITE_THEMES, cleanTheme, hexColour, themeCss, themeVars, type NamedTheme, type SiteTheme } from '@honeypackers/box-core/site-theme';
import { loadSiteTheme, saveSiteTheme } from '../lib/cloud/site-theme-api';
import { useStore } from '../store';
import { Segmented, Toggle } from '../ui';

const PAGES = [
  { value: '/', label: 'Home' },
  { value: '/shop/', label: 'Shop' },
  { value: '/custom-box/', label: 'Custom size' },
];
const same = (a: SiteTheme, b: SiteTheme) => JSON.stringify(cleanTheme(a)) === JSON.stringify(cleanTheme(b));

/** App settings → Website colours: ready-made sets or the owner's own three colours, tried live on the real website. */
export function WebsiteColours() {
  const { toast } = useStore();
  const [saved, setSaved] = useState<SiteTheme | null>(null);
  const [draft, setDraft] = useState<SiteTheme>(ORIGINAL);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError('');
    loadSiteTheme()
      .then((t) => {
        const cur = t ?? ORIGINAL;
        setSaved(cur);
        setDraft(cur);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load the website colours'));
  }, []);
  useEffect(load, [load]);

  const save = async () => {
    const clean = cleanTheme(draft);
    if (!clean) return;
    setBusy(true);
    try {
      await saveSiteTheme(clean);
      setSaved(clean);
      toast('Saved. The website shows these colours within a minute.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save the colours');
    } finally {
      setBusy(false);
    }
  };

  if (error)
    return (
      <div className="card space-y-3 p-4 text-[14px]">
        <p>The website colours could not be loaded: {error}</p>
        <button type="button" className="btn-ghost" onClick={load}>
          Try again
        </button>
      </div>
    );
  if (!saved)
    return (
      <p className="flex items-center gap-2 p-4 text-muted-foreground">
        <Loader2 size={18} className="animate-spin" /> Loading the website colours…
      </p>
    );

  const changed = !same(draft, saved);
  const own = (patch: Partial<SiteTheme>) => setDraft((d) => ({ id: 'custom', main: d.main, button: d.button, tint: d.tint, soft: d.soft, ...patch }));

  return (
    <div className="mb-6 space-y-5">
      <p className="px-1 text-[13px] leading-snug text-muted-foreground">Colours of honeypackers.in. Tap a set to try it in the preview; visitors see it only after you save.</p>

      <Swatches title="Pastel" list={SITE_THEMES.filter((x) => x.group === 'pastel')} draft={draft} saved={saved} onPick={setDraft} />
      <Swatches title="Classic" list={SITE_THEMES.filter((x) => x.group === 'classic')} draft={draft} saved={saved} onPick={setDraft} />

      <section>
        <h3 className="label">Your own colours</h3>
        <div className="card space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <ColourInput label="Main" hint="Headings and Add" value={draft.main} onChange={(main) => own({ main })} />
            <ColourInput label="Buttons" hint="Buy now" value={draft.button} onChange={(button) => own({ button })} />
            <ColourInput label="Background tint" hint="Banners" value={draft.tint} onChange={(tint) => own({ tint })} />
          </div>
          <Toggle checked={draft.soft} onChange={(soft) => own({ soft })} label="Pastel look" desc="The top strip and strong banners are light too." />
          <p className="text-[12.5px] text-muted-foreground">Text is darkened by itself when a colour is too light to read.</p>
        </div>
      </section>

      <Preview theme={draft} />

      <div className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-lift lg:bottom-6">
        <span className="min-w-0 flex-1 text-[14px] font-semibold">{changed ? 'Not on the website yet' : 'On the website now'}</span>
        {changed && (
          <button type="button" className="btn-ghost !px-4 !py-2" onClick={() => setDraft(saved)}>
            <RotateCcw size={16} /> Undo
          </button>
        )}
        <button type="button" className="btn-primary !px-5 !py-2" disabled={!changed || busy} onClick={save}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Globe size={16} />} Save to website
        </button>
      </div>
    </div>
  );
}

function Swatches({ title, list, draft, saved, onPick }: { title: string; list: NamedTheme[]; draft: SiteTheme; saved: SiteTheme; onPick: (t: SiteTheme) => void }) {
  return (
    <section>
      <h3 className="label">{title}</h3>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-label={`${title} colours`}>
        {list.map((x) => {
          const v = themeVars(x);
          const on = draft.id === x.id;
          return (
            <button key={x.id} type="button" aria-pressed={on} onClick={() => onPick(x)} className={`flex flex-col items-stretch justify-start overflow-hidden rounded-2xl border bg-card text-left transition ${on ? 'border-primary ring-2 ring-primary' : 'border-border active:bg-muted'}`}>
              <span aria-hidden className="block h-2.5 shrink-0" style={{ background: v['--bar'] || v['--brand'] }} />
              <span aria-hidden className="flex items-center justify-between px-3 py-3" style={{ background: v['--tint-2'] }}>
                <span className="text-[17px] font-extrabold" style={{ color: v['--brand'] }}>Boxes</span>
                <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: v['--cta'], color: v['--cta-ink'] }}>Buy</span>
              </span>
              <span className="block px-3 py-2 text-[13px] font-semibold leading-tight">
                {x.name}
                {saved.id === x.id && (
                  <span className="mt-1 flex items-center gap-1 text-[12px] text-good">
                    <Check size={13} /> On the website
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ColourInput({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    if (hexColour(text) !== value) setText(value);
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} colour`} value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-14 shrink-0 cursor-pointer rounded-xl border border-border bg-card p-1" />
        <input
          className="input min-w-0 flex-1"
          aria-label={`${label} colour code`}
          value={text}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            const h = hexColour(e.target.value);
            if (h && e.target.value.replace('#', '').length === 6) onChange(h);
          }}
          onBlur={() => {
            const h = hexColour(text);
            setText(h ?? value);
            if (h && h !== value) onChange(h);
          }}
        />
      </div>
      <span className="mt-1 block text-[12px] text-muted-foreground">{hint}</span>
    </div>
  );
}

/** The real website (same address as the admin) in a frame, with the draft colours put in. */
function Preview({ theme }: { theme: SiteTheme }) {
  const [size, setSize] = useState<'phone' | 'computer'>('phone');
  const [page, setPage] = useState('/');
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const css = themeCss(theme);

  const paint = useCallback(() => {
    try {
      const el = frame.current?.contentDocument?.getElementById('site-theme');
      if (el) el.textContent = css;
    } catch {
      /* the frame left the website */
    }
  }, [css]);
  useEffect(paint, [paint]);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const w = size === 'phone' ? 390 : 1280;
  const h = size === 'phone' ? 720 : 860;
  const scale = width ? Math.min(1, width / w) : 1;
  return (
    <section>
      <h3 className="label">Preview on your website</h3>
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Segmented value={size} onChange={setSize} options={[{ value: 'phone', label: 'Phone' }, { value: 'computer', label: 'Computer' }]} />
        <Segmented value={page} onChange={setPage} options={PAGES} />
      </div>
      <div ref={box} className="overflow-hidden" style={{ height: h * scale }}>
        <iframe
          ref={frame}
          title="Website preview"
          src={page}
          onLoad={paint}
          className="origin-top-left rounded-2xl border border-border bg-white"
          style={{ width: w, height: h, transform: `translateX(${Math.max(0, (width - w * scale) / 2)}px) scale(${scale})` }}
        />
      </div>
    </section>
  );
}
