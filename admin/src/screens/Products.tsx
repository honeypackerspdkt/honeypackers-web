import { nameIn, sizeSearch, sizeText } from '@honeypackers/box-core/units';
import { SizeInput, withSide } from '../unit';
import { useMemo, useState } from 'react';
import { Package, Plus, Sparkles, Trash2 } from 'lucide-react';
import { calcBox, emptyLayers } from '@honeypackers/box-core/calc';
import { gradeLabel, priceCustomBox, productSlug, specForGrade } from '@honeypackers/box-core/pricing';
import { BOX_KINDS, boxKind, colourLabel, colourOf, isTape, pieceWord, TAPE_COLOURS, TAPE_KIND, TAPE_TYPES, tapeName, tapeTypeLabel, variantName } from '@honeypackers/box-core/product-groups';
import type { BoxSpec, BoxColour, ProductPack, TapeSpec, TapeType } from '@honeypackers/box-core/types';
import { useStore, usePerms } from '../store';
import { useNav } from '../nav';
import { money, num } from '../lib/format';
import { Confirm, Empty, Field, Header, List, NumInput, Page, Row, SearchBox, Section, Segmented, Toggle } from '../ui';
import { AlertBox, Chips, ListPage, NoMatch, StatCards, Tile, TileGrid, Toolbar, useLayout } from '../list-page';
import { perBoxPrice } from '../lib/box-stock';

const packsLabel = (packs: ProductPack[], cur: string) => packs.map((k) => `${k.qty} for ${money(k.price, cur)}`).join(' · ') || 'No packs yet';

/** Board choice that leaves the product's own paper as it is. */
const KEEP = 'keep';

/** More → Products: standard boxes and packing tape sold in packs on honeypackers.in. */
export function ProductsList() {
  const { data, updateWeb, toast } = useStore();
  const nav = useNav();
  const cur = data.settings.currency;
  const [q, setQ] = useState('');
  const [ply, setPly] = useState<string>('all');
  const [layout, setLayout] = useLayout('products', 'tiles');
  const all = [...data.products].sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  const boxes = all.filter((p) => !isTape(p));
  const tapes = all.length - boxes.length;
  const plies = [...new Set(boxes.map((p) => p.ply))].sort((a, b) => a - b);
  const s = q.trim().toLowerCase();
  const list = all.filter((p) => (ply === 'all' || (isTape(p) ? 'tape' : String(p.ply)) === ply) && (!s || [p.name, sizeSearch(p.spec), p.description, p.slug, boxKind(p.spec.kind)?.label, p.spec.colour].some((x) => x?.toLowerCase().includes(s))));
  const hidden = all.filter((p) => !p.active);
  const noPrice = all.filter((p) => p.active && !p.packs.some((k) => k.price > 0));
  const add = { label: 'Add product', onClick: () => nav.push({ name: 'product' }) };
  const size = (p: (typeof all)[number]) => sizeText(p.spec, '×');

  const off = data.web.rules.tapeOff ?? [];
  const setTape = (t: TapeType, on: boolean) => {
    updateWeb({ ...data.web, rules: { ...data.web.rules, tapeOff: on ? off.filter((x) => x !== t) : [...off, t] } });
    toast(`${tapeTypeLabel(t)} ${on ? 'is on the website' : 'is off the website'}`);
  };

  return (
    <ListPage title="Products" subtitle="Boxes and tape sold in packs online" back add={all.length > 0 && add}>
      {all.length === 0 ? (
        <div className="card">
          <Empty
            icon={<Package size={28} />}
            title="No products yet"
            text="Add the box sizes you keep in stock or make often. Buyers pick a pack size on the website and pay online."
            action={
              <button className="btn-primary" onClick={add.onClick}>
                <Plus size={18} /> Add product
              </button>
            }
          />
        </div>
      ) : (
        <>
          <StatCards
            items={[
              { label: 'On the website', value: String(all.length - hidden.length), tone: 'primary' },
              { label: 'Hidden', value: String(hidden.length) },
              { label: 'Kept in stock', value: String(all.filter((p) => p.stockQty != null).length) },
            ]}
          />
          <AlertBox title="Not for sale yet" lines={noPrice.map((p) => <><b>{nameIn(p.name, p.spec)}</b>: add a pack price</>)} />
          <Toolbar search={<SearchBox value={q} onChange={setQ} placeholder="Search size or name…" />} layout={layout} onLayout={setLayout}>
            <Chips value={ply} onChange={setPly} options={[{ value: 'all', label: 'All', count: all.length }, ...plies.map((x) => ({ value: String(x), label: `${x} ply`, count: boxes.filter((p) => p.ply === x).length })), ...(tapes ? [{ value: 'tape', label: 'Tape', count: tapes }] : [])]} />
          </Toolbar>
          {list.length === 0 ? (
            <NoMatch text="No products match." />
          ) : layout === 'tiles' ? (
            <TileGrid>
              {list.map((p) => {
                const per = perBoxPrice(p);
                return (
                  <Tile
                    key={p.id}
                    onClick={() => nav.push({ name: 'product', id: p.id })}
                    badge={size(p)}
                    flag={!p.active ? 'Hidden' : p.spec.soldOut ? 'Out of stock' : p.stockQty != null ? (p.stockQty > 0 ? 'In stock' : 'Out') : undefined}
                    flagTone={!p.active ? 'muted' : p.spec.soldOut || (p.stockQty != null && p.stockQty <= 0) ? 'bad' : 'good'}
                    big={per > 0 ? money(per, cur) : '—'}
                    unit={`/ ${pieceWord(p)}`}
                    left={p.spec.tape ? tapeTypeLabel(p.spec.tape.type) : `${p.ply} ply${p.spec.colour ? ` · ${colourLabel(colourOf(p))}` : ''}`}
                    right={p.stockQty != null ? `${num(Math.max(0, p.stockQty), 0)} pcs` : 'made to order'}
                    caption={packsLabel(p.packs, cur)}
                    dim={!p.active}
                  />
                );
              })}
            </TileGrid>
          ) : (
            <List>
              {list.map((p) => (
                <Row
                  key={p.id}
                  onClick={() => nav.push({ name: 'product', id: p.id })}
                  icon={<Package size={20} className={p.active ? 'text-primary' : 'text-muted-foreground'} />}
                  title={<span className={p.active ? '' : 'text-muted-foreground'}>{nameIn(p.name, p.spec)}{!p.active && ' (hidden)'}</span>}
                  sub={`${packsLabel(p.packs, cur)}${p.stockQty != null ? ` · ${p.stockQty} in stock` : ''}`}
                />
              ))}
            </List>
          )}
          <Section title="Tape on the website">
            <div className="card space-y-2 p-4">
              {TAPE_TYPES.map((t) => {
                const n = all.filter((p) => p.active && p.spec.tape?.type === t.id).length;
                return <Toggle key={t.id} checked={!off.includes(t.id)} onChange={(on) => setTape(t.id, on)} label={t.label} desc={off.includes(t.id) ? 'Not shown and cannot be ordered' : n ? `${n} product${n === 1 ? '' : 's'}` : 'No products yet: the website offers “ask for a price”'} />;
              })}
            </div>
          </Section>
        </>
      )}
    </ListPage>
  );
}

const newTape: TapeSpec = { type: 'packing', width: 0, metres: 0, grams: 0, colour: 'brown' };

export function ProductEdit({ id }: { id?: string }) {
  const { data, upsertProduct, deleteProduct, toast } = useStore();
  const p = usePerms();
  const nav = useNav();
  const cur = data.settings.currency;
  const rules = data.web.rules;
  const existing = id ? data.products.find((x) => x.id === id) : undefined;

  const [what, setWhat] = useState<'box' | 'tape'>(existing?.spec.tape ? 'tape' : 'box');
  const [tape, setTape] = useState<TapeSpec>(existing?.spec.tape ?? newTape);
  const [hsn, setHsn] = useState(existing?.spec.tape ? existing.hsn : '');
  const isRoll = what === 'tape';
  const isDispenser = isRoll && tape.type === 'dispenser';
  const one = isRoll ? (isDispenser ? 'piece' : 'roll') : 'box';
  const [size, setSize] = useState<Pick<BoxSpec, 'length' | 'width' | 'height' | 'inch'>>({ length: existing?.spec.length || 0, width: existing?.spec.width || 0, height: existing?.spec.height || 0, inch: existing?.spec.inch });
  const matched = rules.grades.find((g) => existing && g.ply === existing.ply && g.layers.every((l, i) => existing.spec.layers[i]?.gsm === l.gsm && existing.spec.layers[i]?.bf === l.bf))?.id;
  // a board that is not one of the price-list grades stays as it is until another grade is chosen
  const startGrade = matched ?? (existing ? KEEP : rules.grades[0]?.id ?? '');
  const [gradeId, setGradeId] = useState(startGrade);
  const [kind, setKind] = useState(existing?.spec.kind || '');
  const [colour, setColour] = useState<BoxColour>(existing ? colourOf(existing) : 'brown');
  const [taxPct, setTaxPct] = useState(existing?.taxPct ?? data.settings.defaults.taxPct);
  const [name, setName] = useState(existing?.name || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [packs, setPacks] = useState<ProductPack[]>(existing?.packs.length ? existing.packs : [{ qty: 25, price: 0 }, { qty: 100, price: 0 }]);
  // the count itself changes only through Box stock (made / sold / correction); here: keep stock or not
  const [stock, setStock] = useState<number | null>(existing?.stockQty ?? null);
  const [stockMin, setStockMin] = useState<number | null>(existing?.stockMin ?? null);
  const [madeDays, setMadeDays] = useState(existing?.madeDays || 7);
  const [soldOut, setSoldOut] = useState(!!existing?.spec.soldOut);
  const [active, setActive] = useState(existing?.active ?? true);
  const [confirmDel, setConfirmDel] = useState(false);

  const grade = rules.grades.find((g) => g.id === gradeId);
  const sizeOk = size.length > 0 && size.width > 0 && size.height > 0;
  const ply = gradeId === KEEP ? existing?.ply : grade?.ply;
  const boxSpec = useMemo(() => (gradeId === KEEP && existing && sizeOk ? { ...existing.spec, ...size } : grade && sizeOk ? specForGrade(size, grade, rules.paper) ?? specForGrade(size, grade, grade.layers.map((l) => ({ ...l, pricePerKg: 1 }))) : null), [gradeId, existing, grade, size, sizeOk, rules.paper]);
  const tapeOk = tape.width > 0 && (tape.metres > 0 || isDispenser) && tape.grams > 0 && /^\d{4,8}$/.test(hsn.trim());
  const tapeSpec: BoxSpec | null = tapeOk ? { length: 0, width: 0, height: 0, ply: 3, perLayer: false, layers: emptyLayers(), tape: isDispenser ? { ...tape, metres: 0 } : tape } : null;
  const spec = isRoll ? tapeSpec : boxSpec;
  const result = spec && !isRoll ? calcBox(spec) : null;
  const sizeWords = sizeText(size, '×');
  const autoName = isRoll ? (tape.width > 0 && (tape.metres > 0 || isDispenser) ? tapeName(tape) : '') : !ply || !sizeOk ? '' : kind ? variantName(`${boxKind(kind)?.one ?? 'Box'} ${sizeWords}`, colour, ply) : `${colour === 'white' ? 'White ' : ''}${ply} ply box ${sizeWords}`;

  if (!p.ownerSettings) return <Header title="Products" back />;

  /** Web price list price for this pack size (paper + conversion + margin), as a starting point. */
  const suggest = (qty: number) => {
    const r = priceCustomBox({ ...size, gradeId, qty, colours: 0 }, rules);
    return r.ok ? Math.round(r.unitPrice * qty) : null;
  };
  const setPack = (i: number, patch: Partial<ProductPack>) => setPacks((xs) => xs.map((k, j) => (j === i ? { ...k, ...patch } : k)));
  const validPacks = packs.filter((k) => k.qty > 0 && k.price > 0);
  const canSave = !!spec && validPacks.length > 0;

  const save = () => {
    const savedPly = isRoll ? 3 : ply; // the database wants a ply for every product; tape has none and never shows it
    if (!spec || !savedPly) return;
    const finalName = name.trim() || autoName;
    upsertProduct({
      id: existing?.id,
      slug: existing?.slug || productSlug(finalName),
      name: finalName,
      description: description.trim(),
      ply: savedPly,
      // Paper prices stay private: products are public on the website.
      spec: isRoll ? { ...spec, kind: TAPE_KIND.id, soldOut: soldOut || undefined } : { ...spec, layers: spec.layers.map((l) => ({ ...l, price: 0 })), kind: kind || undefined, colour: kind || colour === 'white' ? colour : undefined, inch: size.inch, soldOut: soldOut || undefined },
      packs: [...validPacks].sort((a, b) => a.qty - b.qty),
      hsn: isRoll ? hsn.trim() : existing?.hsn || data.settings.defaultHsn || '48191010',
      taxPct,
      stockQty: stock == null ? null : Math.max(0, Math.floor(existing?.stockQty ?? 0)),
      stockMin: stock == null || stockMin == null ? null : Math.max(0, Math.floor(stockMin)),
      madeDays: Math.max(1, Math.floor(madeDays || 7)),
      photos: existing?.photos || [],
      active,
      sort: existing?.sort ?? data.products.length,
    });
    toast('Product saved');
    nav.back();
  };

  return (
    <>
      <Header title={existing ? nameIn(existing.name, existing.spec) : 'New product'} back />
      <Page>
        {!existing && (
          <div className="mb-4">
            <Segmented<'box' | 'tape'>
              value={what}
              onChange={(w) => (setWhat(w), setTaxPct(w === 'tape' ? 18 : data.settings.defaults.taxPct))}
              options={[
                { value: 'box', label: 'Box' },
                { value: 'tape', label: 'Tape' },
              ]}
            />
          </div>
        )}
        {!isRoll && !rules.grades.length ? (
          <div className="card p-4 text-[14px]">
            <p className="font-semibold">Add a board grade first</p>
            <p className="mt-1 text-muted-foreground">Products use the board grades from your web price list (More → Web price list).</p>
            <button className="btn-primary mt-3" onClick={() => nav.push({ name: 'webPrices' })}>
              Open web price list
            </button>
          </div>
        ) : (
          <>
            <Section title={isRoll ? 'Tape' : 'Box'}>
              <div className="card space-y-4 p-4">
                {isRoll ? (
                  <>
                    <Field label="Kind">
                      <select className="input" value={tape.type} onChange={(e) => setTape({ ...tape, type: e.target.value as TapeType })}>
                        {TAPE_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label={isDispenser ? 'For tape up to' : 'Width'}>
                        <NumInput aria-label="Tape width" value={tape.width} onValue={(width) => setTape({ ...tape, width })} suffix="mm" />
                      </Field>
                      {!isDispenser && <Field label="Length on a roll">
                        <NumInput aria-label="Tape length" value={tape.metres} onValue={(metres) => setTape({ ...tape, metres })} suffix="m" />
                      </Field>}
                      {tape.type === 'packing' && <Field label="Colour">
                        <select className="input" value={tape.colour} onChange={(e) => setTape({ ...tape, colour: e.target.value as TapeSpec['colour'] })}>
                          {TAPE_COLOURS.map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </Field>}
                      <Field label={`Weight of one ${one}`}>
                        <NumInput aria-label="Roll weight" value={tape.grams} onValue={(grams) => setTape({ ...tape, grams })} suffix="g" />
                      </Field>
                    </div>
                    <p className="text-[12.5px] text-muted-foreground">The weight is used for the delivery charge.</p>
                    <Field label="HSN code" hint="4 to 8 digits, printed on the invoice. Ask your accountant.">
                      <input className="input" inputMode="numeric" value={hsn} maxLength={8} onChange={(e) => setHsn(e.target.value.replace(/\D/g, ''))} />
                    </Field>
                  </>
                ) : (
                  <>
                <div className="grid grid-cols-3 gap-3">
                  {(['length', 'width', 'height'] as const).map((k, i) => (
                    <Field key={k} label={k === 'length' ? 'Length' : k === 'width' ? 'Width' : 'Height'}>
                      <SizeInput value={size[k]} inch={size.inch?.[i]} onValue={(mm, inch) => setSize(withSide(size, k, mm, inch))} />
                    </Field>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Box type">
                    <select className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
                      <option value="">No type</option>
                      {BOX_KINDS.map((k) => (
                        <option key={k.id} value={k.id}>{k.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Colour">
                    <select className="input" value={colour} onChange={(e) => setColour(e.target.value as BoxColour)}>
                      <option value="brown">Brown</option>
                      <option value="white">White</option>
                    </select>
                  </Field>
                </div>
                {kind && <p className="text-[12.5px] text-muted-foreground">Products with the same type and size share one page on the website, where the customer picks colour and ply. The page takes its title from the name before the first comma.</p>}
                <Field label="Board grade">
                  <select className="input" value={gradeId} onChange={(e) => setGradeId(e.target.value)}>
                    {existing && !matched && <option value={KEEP}>{`Keep: ${existing.ply} ply · ${num(existing.spec.layers[0]?.gsm || 0, 0)} GSM${existing.spec.layers[0]?.bf ? ` · ${num(existing.spec.layers[0].bf, 0)} BF` : ''}`}</option>}
                    {rules.grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label || gradeLabel(g)}
                      </option>
                    ))}
                  </select>
                </Field>
                {result && <p className="text-[13px] text-muted-foreground">{result.bs > 0 ? `BS ${num(result.bs)} kg/cm² · ` : ''}{num(result.weight)} g per box</p>}
                  </>
                )}
                <Field label="Name on the website" hint={autoName ? `Empty = "${autoName}"` : undefined}>
                  <input className="input" value={name} placeholder={autoName} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Description (optional)">
                  <textarea className="input min-h-20 py-2.5" value={description} maxLength={600} placeholder={isRoll ? 'e.g. strength, what it suits' : 'What it suits, e.g. garments, shoes, e-commerce shipping'} onChange={(e) => setDescription(e.target.value)} />
                </Field>
              </div>
            </Section>

            <Section title="Packs and prices (before GST)">
              <div className="card p-4">
                <div className="space-y-2">
                  {packs.map((k, i) => {
                    const s = isRoll ? null : suggest(k.qty);
                    return (
                      <div key={i}>
                        <div className="grid grid-cols-[1fr_1.3fr_2.5rem] gap-2">
                          <NumInput aria-label={`${pieceWord({ spec: { tape: isRoll ? tape : undefined } as BoxSpec }, 2)} per pack`} value={k.qty} onValue={(qty) => setPack(i, { qty: Math.floor(qty) })} suffix="pcs" />
                          <NumInput aria-label="Pack price" value={k.price} onValue={(price) => setPack(i, { price })} suffix={cur} />
                          <button aria-label="Remove pack" className="grid h-12 w-10 place-items-center rounded-xl text-muted-foreground active:bg-muted" onClick={() => setPacks((xs) => xs.filter((_, j) => j !== i))}>
                            <Trash2 size={18} />
                          </button>
                        </div>
                        {s != null && k.qty > 0 && (
                          <button className="mt-1 flex items-center gap-1 text-[12.5px] font-semibold text-primary" onClick={() => setPack(i, { price: s })}>
                            <Sparkles size={13} /> Web price list: {money(s, cur)} ({money(s / k.qty, cur)} a box) — use it
                          </button>
                        )}
                        {k.qty > 0 && k.price > 0 && <p className="mt-0.5 text-[12px] text-muted-foreground">{money(k.price / k.qty, cur)} a {one}</p>}
                      </div>
                    );
                  })}
                </div>
                <button className="btn-ghost mt-3 w-full" onClick={() => setPacks((xs) => [...xs, { qty: 0, price: 0 }])}>
                  <Plus size={18} /> Add pack size
                </button>
              </div>
            </Section>

            <Section title="GST">
              <div className="card p-4">
                <Field label={`GST on this ${one}`}>
                  <select className="input" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))}>
                    {[...new Set([0, 5, 18, 40, taxPct])].sort((a, b) => a - b).map((r) => (
                      <option key={r} value={r}>{r}%</option>
                    ))}
                  </select>
                </Field>
              </div>
            </Section>

            <Section title="On the website">
              <div className="card space-y-3 p-4">
                <Toggle checked={active} onChange={setActive} label="Show on the website" />
                <Toggle checked={soldOut} onChange={setSoldOut} label="Out of stock" desc={soldOut ? 'Shown on the website, but nobody can order it' : `Turn on to stop orders for this ${one} and keep it on the website`} />
                <Toggle checked={stock != null} onChange={(on) => setStock(on ? (existing?.stockQty ?? 0) : null)} label="Keep ready-made stock" desc={stock == null ? 'Made to order: every order is made fresh' : 'Website orders take boxes from stock; when it runs out they are made to order'} />
                {stock != null && (
                  <>
                    <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5 text-[14px]">
                      <span>In stock: <b className="tnum">{existing?.stockQty ?? 0}</b> pcs</span>
                      {existing && (
                        <button type="button" className="font-semibold text-primary" onClick={() => nav.push({ name: 'boxStock' })}>
                          Box stock →
                        </button>
                      )}
                    </div>
                    <Field label="Low-stock alert at" hint="Empty = no alert">
                      <NumInput value={stockMin ?? 0} onValue={(v) => setStockMin(v > 0 ? Math.floor(v) : null)} suffix="pcs" />
                    </Field>
                  </>
                )}
                <Field label="Made to order in" hint="Shown on the website when there is no stock">
                  <NumInput value={madeDays} onValue={(v) => setMadeDays(Math.max(1, Math.floor(v)))} suffix="days" />
                </Field>
              </div>
            </Section>

            <button className="btn-primary w-full" disabled={!canSave} onClick={save}>
              Save
            </button>
            {!canSave && <p className="mt-2 text-center text-[12.5px] text-muted-foreground">{isRoll ? 'Enter the width, length, weight, HSN code and at least one pack with a price.' : 'Enter the size and at least one pack with a price.'}</p>}
            {existing && (
              <button className="btn-danger mt-3 w-full" onClick={() => setConfirmDel(true)}>
                <Trash2 size={18} /> Delete product
              </button>
            )}
          </>
        )}
      </Page>
      <Confirm
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title="Delete product?"
        text={`${existing?.name} will be removed from the website. Orders already placed keep their lines.`}
        onConfirm={() => {
          deleteProduct(existing!.id);
          toast('Product deleted');
          nav.back();
        }}
      />
    </>
  );
}
