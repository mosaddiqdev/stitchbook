import { useEffect, useMemo, useRef, useState } from 'react';
import type { Manifest, Outfit } from './lib/types';
import { billFor } from './lib/materials';
import { drawOutfit, drawThumb, loadSheets, STAGE, type Kind, type Sheets } from './lib/render';
import { useOutfit } from './store';

const BASE = import.meta.env.BASE_URL;
const TABS: Kind[] = ['hat', 'shirt', 'pants', 'boots', 'hair'];

function Thumb({ S, m, kind, id }: { S: Sheets; m: Manifest; kind: Kind; id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawThumb(ref.current, S, m, kind, id); }, [S, m, kind, id]);
  return <canvas ref={ref} className="thumb" />;
}

export default function App() {
  const o = useOutfit();
  const [m, setM] = useState<Manifest>();
  const [S, setS] = useState<Sheets>();
  const [err, setErr] = useState<string>();
  const [tab, setTab] = useState<Kind>('shirt');
  const stage = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    Promise.all([fetch(`${BASE}data/manifest.json`).then((r) => r.json()), loadSheets(BASE)])
      .then(([man, sheets]) => { setM(man); setS(sheets); })
      .catch((e) => setErr(String(e.message ?? e)));
  }, []);

  useEffect(() => {
    const c = stage.current;
    if (!c || !S || !m) return;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawOutfit(ctx, S, m, o as Outfit);
  }, [S, m, o]);

  const bill = useMemo(() => (m ? billFor(m, o as Outfit) : null), [m, o]);
  if (err) return <p className="error">{err}</p>;
  if (!m || !S || !bill) return <p className="loading">Opening the wardrobe…</p>;

  const name = (id: string) => m.objects[id]?.name ?? id;
  const hairCount = Math.floor(S.hairstyles.height / 96) * 8;
  const items: { id: string; label: string }[] =
    tab === 'hat' ? m.hats.map((x) => ({ id: x.ref, label: x.name }))
    : tab === 'shirt' ? m.shirts.map((x) => ({ id: x.ref, label: x.name }))
    : tab === 'pants' ? m.pants.map((x) => ({ id: x.ref, label: x.name }))
    : tab === 'boots' ? m.boots.map((x) => ({ id: x.ref, label: x.name }))
    : Array.from({ length: hairCount }, (_, i) => ({ id: String(i), label: `Hairstyle ${i + 1}` }));

  const selected = tab === 'hair' ? String(o.hair) : o[tab];
  const pick = (id: string) => {
    if (tab === 'hair') return o.patch({ hair: Number(id) });
    const next = selected === id ? null : id;
    if (tab === 'shirt') o.patch({ shirt: next, shirtColor: m.shirts.find((s) => s.ref === id)?.color ?? '#ffffff' });
    else if (tab === 'pants') o.patch({ pants: next, pantsColor: m.pants.find((p) => p.ref === id)?.color ?? '#ffebcb' });
    else o.patch({ [tab]: next } as Partial<Outfit>);
  };

  return (
    <main className="app">
      <header>
        <h1>Stitchbook</h1>
        <p>An unofficial outfit planner for Stardew Valley</p>
      </header>

      <section className="stage-card">
        <canvas ref={stage} width={STAGE.w} height={STAGE.h} className="stage" />
        <div className="row">
          {(['m', 'f'] as const).map((g) => (
            <button key={g} className={o.gender === g ? 'on' : ''} onClick={() => o.patch({ gender: g })}>{g === 'm' ? 'Male' : 'Female'}</button>
          ))}
        </div>
        <label>Hair <input type="color" value={o.hairColor} onChange={(e) => o.patch({ hairColor: e.target.value })} /></label>
        {m.shirts.find((s) => s.ref === o.shirt)?.dyeable && <label>Shirt <input type="color" value={o.shirtColor} onChange={(e) => o.patch({ shirtColor: e.target.value })} /></label>}
        {m.pants.find((p) => p.ref === o.pants)?.dyeable && <label>Pants <input type="color" value={o.pantsColor} onChange={(e) => o.patch({ pantsColor: e.target.value })} /></label>}
      </section>

      <section className="picker">
        <nav>{TABS.map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</nav>
        {tab === 'boots' && <p className="hint">Boots appear in your materials list. Showing them on the farmer is not built yet.</p>}
        <div className="grid">
          {items.map((it) => (
            <button key={it.id} title={it.label} className={`slot ${selected === it.id ? 'on' : ''}`} onClick={() => pick(it.id)}>
              <Thumb S={S} m={m} kind={tab} id={it.id} />
            </button>
          ))}
        </div>
      </section>

      <section className="bill">
        <h2>Materials</h2>
        {bill.pieces.length === 0 && <p className="hint">Pick something to see what it takes.</p>}
        {bill.pieces.map((p) => (
          <div key={p.slot} className="piece">
            <h3>{p.slot}: {p.name}</h3>
            {p.options.length === 0 ? (
              <p>Not tailorable. {p.price ? `Shop price around ${p.price}g.` : 'Find or buy it in the world.'}</p>
            ) : p.options.map((opt, i) => (
              <p key={i}>Sewing machine: <b>Cloth</b> + {opt.candidates.length ? opt.candidates.map(name).join(' / ') : opt.secondTags.join(', ')}{opt.total > opt.candidates.length ? ` (+${opt.total - opt.candidates.length} more)` : ''}{opt.consumes ? '' : ' (not consumed)'}</p>
            ))}
          </div>
        ))}
        {bill.cloth > 0 && <p className="total">Cloth ×{bill.cloth}{bill.wool && <> → Loom: {name(bill.wool.id)} ×{bill.wool.qty}</>}</p>}
        {bill.dyed && <p className="total">Dye (Emily’s dye pots): one item per pot — red, orange, yellow, green, blue, purple (e.g. {m.dyeExamples.map(name).join(', ')}). One set dyes every worn piece.</p>}
      </section>

      <footer>Fan project, not affiliated with or endorsed by ConcernedApe. Stardew Valley assets belong to their owner.</footer>
    </main>
  );
}
