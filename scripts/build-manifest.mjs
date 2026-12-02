// Reads sdv-raw-assets/ (unpacked game files) and writes public/data/manifest.json
// plus the sprite sheets the site needs into public/sdv/.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const RAW = 'sdv-raw-assets';
const OUT = 'public';
if (!existsSync(RAW)) throw new Error(`Missing ${RAW}/ - unpack the game with StardewXnbHack first.`);

const read = (p) => JSON.parse(readFileSync(join(RAW, p), 'utf8').replace(/^\uFEFF/, ''));
const strCache = {};
const loc = (s) => {
  const m = /^\[LocalizedText Strings\\([^:]+):([^\]]+)\]$/.exec(s ?? '');
  if (!m) return s ?? '';
  strCache[m[1]] ??= read(`Strings/${m[1]}.json`);
  return strCache[m[1]][m[2]] ?? m[2];
};
const NAMED = { white: '#ffffff', black: '#000000', red: '#ff0000', blue: '#0000ff', green: '#008000', yellow: '#ffff00', gray: '#808080', grey: '#808080' };
const hex = (s = 'White') => {
  const p = String(s).trim().split(/\s+/).map(Number);
  if (p.length >= 3 && p.every(Number.isFinite)) return '#' + p.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('');
  return NAMED[String(s).toLowerCase()] ?? '#ffffff';
};

const vanillaTex = (t) => !t || /Farmer\/(shirts|pants)$/i.test(t);
const clothes = (file, kind) =>
  Object.entries(read(file))
    .filter(([, c]) => vanillaTex(c.Texture))
    .map(([id, c]) => ({ id, ref: `(${kind})${id}`, name: loc(c.DisplayName) || c.Name, price: c.Price ?? 0, sprite: c.SpriteIndex, dyeable: !!c.CanBeDyed, color: hex(c.DefaultColor) }));

const shirts = clothes('Data/Shirts.json', 'S');
const pants = clothes('Data/Pants.json', 'P');

// Hats: Name/Desc/ShowHair/SkipOffset/Tags/DisplayName[/SpriteIndex]
const hats = Object.entries(read('Data/hats.json')).map(([id, s]) => {
  const f = s.split('/');
  return { id, ref: `(H)${id}`, name: f[5] || f[0], sprite: Number(f[6] ?? id) };
});
// Boots: Name/Desc/Price/Defense/Immunity/ColorIndex/DisplayName (icon = item id in springobjects)
const boots = Object.entries(read('Data/Boots.json')).map(([id, s]) => {
  const f = s.split('/');
  return { id, ref: `(B)${id}`, name: f[6] || f[0], price: Number(f[2]), icon: Number(id) };
});

// Object tags, used to resolve tailoring recipe ingredients
const objs = read('Data/Objects.json');
const CAT = { '-75': 'vegetable', '-79': 'fruits', '-80': 'flowers', '-4': 'fish', '-81': 'greens', '-74': 'seeds', '-26': 'artisan_goods', '-2': 'gem', '-12': 'minerals', '-6': 'milk', '-5': 'egg', '-7': 'cooking' };
const tags = new Map(
  Object.entries(objs).map(([id, o]) => [
    id,
    new Set([
      ...(o.ContextTags ?? []).map((t) => t.toLowerCase()),
      'item_' + String(o.Name).toLowerCase().replace(/ /g, '_').replace(/'/g, ''),
      `id_o_${id}`,
      ...(CAT[o.Category] ? ['category_' + CAT[o.Category]] : []),
    ]),
  ]),
);
const matching = (need) =>
  Object.keys(objs)
    .filter((id) => need.every((t) => tags.get(id).has(t.toLowerCase())))
    .sort((a, b) => (objs[a].Price ?? 0) - (objs[b].Price ?? 0));

const clothId = Object.keys(objs).find((id) => objs[id].Name === 'Cloth') ?? null;
const recipes = {};
for (const r of read('Data/TailoringRecipes.json')) {
  const hit = matching(r.SecondItemTags);
  const opt = { secondTags: r.SecondItemTags, candidates: hit.slice(0, 6), total: hit.length, consumes: !!r.SpendRightItem };
  for (const out of r.CraftedItemIds ?? [r.CraftedItemId, r.CraftedItemIdFeminine]) if (out) (recipes[out] ??= []).push(opt);
}

// What makes Cloth (the Loom rule)
let loom = null;
for (const m of Object.values(read('Data/Machines.json'))) {
  for (const rule of m.OutputRules ?? []) {
    const t = rule.Triggers?.[0];
    if (clothId && t?.RequiredItemId && new RegExp(`"(\\(O\\))?${clothId}"`).test(JSON.stringify(rule.OutputItem ?? '')))
      loom = { input: String(t.RequiredItemId).replace('(O)', ''), count: t.RequiredCount ?? 1 };
  }
}

const byName = (n) => Object.keys(objs).find((id) => objs[id].Name === n);
const dyeExamples = ['Cherry', 'Chanterelle', 'Corn', 'Fireworks (Green)', 'Blueberry', 'Fireworks (Purple)'].map(byName).filter(Boolean);

const used = new Set([clothId, loom?.input, ...dyeExamples, ...Object.values(recipes).flat().flatMap((o) => o.candidates)].filter(Boolean));
const objects = Object.fromEntries([...used].map((id) => [id, { name: loc(objs[id].DisplayName) || objs[id].Name, price: objs[id].Price ?? 0, sprite: objs[id].Texture ? -1 : objs[id].SpriteIndex }]));

mkdirSync(join(OUT, 'data'), { recursive: true });
mkdirSync(join(OUT, 'sdv'), { recursive: true });
writeFileSync(join(OUT, 'data/manifest.json'), JSON.stringify({ shirts, pants, hats, boots, objects, clothId, loom, recipes, dyeExamples }));
for (const f of ['Characters/Farmer/farmer_base', 'Characters/Farmer/farmer_girl_base', 'Characters/Farmer/hairstyles', 'Characters/Farmer/hats', 'Characters/Farmer/pants', 'Characters/Farmer/shirts', 'Maps/springobjects'])
  copyFileSync(join(RAW, f + '.png'), join(OUT, 'sdv', f.split('/').pop() + '.png'));

console.log(`manifest: ${shirts.length} shirts, ${pants.length} pants, ${hats.length} hats, ${boots.length} boots, ${Object.keys(recipes).length} craftable outputs; cloth=${clothId}; loom=${JSON.stringify(loom)}`);
