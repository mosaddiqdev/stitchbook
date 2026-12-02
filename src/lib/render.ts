import type { Manifest, Outfit } from './types';

export type Sheets = Record<string, HTMLImageElement>;
const NAMES = ['farmer_base', 'farmer_girl_base', 'hairstyles', 'hats', 'pants', 'shirts', 'springobjects'];

export async function loadSheets(base: string): Promise<Sheets> {
  const out: Sheets = {};
  await Promise.all(NAMES.map((n) => new Promise<void>((res, rej) => {
    const i = new Image();
    i.onload = () => { out[n] = i; res(); };
    i.onerror = () => rej(new Error(`Missing sprite sheet "${n}". Run: npm run data`));
    i.src = `${base}sdv/${n}.png`;
  })));
  return out;
}

// CALIBRATION: layer offsets inside the 16x32 farmer frame. If a layer looks misplaced, change it here.
export const OFFSET = { shirt: { x: 4, y: 14 }, hat: { x: -2, y: -4 } };
export const STAGE = { w: 24, h: 40, ox: 4, oy: 8 };

function tint(img: HTMLImageElement, sx: number, sy: number, w: number, h: number, color: string) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  return c;
}

const shirtCell = (i: number) => ({ sx: (i % 16) * 8, sy: Math.floor(i / 16) * 32 });
const pantsCell = (i: number) => ({ sx: (i % 10) * 192, sy: Math.floor(i / 10) * 688 });
const hairCell = (i: number) => ({ sx: (i % 8) * 16, sy: Math.floor(i / 8) * 96 });
const hatCell = (S: Sheets, i: number) => { const cols = Math.floor(S.hats.width / 20); return { sx: (i % cols) * 20, sy: Math.floor(i / cols) * 80 }; };

export function drawOutfit(ctx: CanvasRenderingContext2D, S: Sheets, m: Manifest, o: Outfit) {
  const { ox, oy } = STAGE;
  ctx.clearRect(0, 0, STAGE.w, STAGE.h);
  const put = (src: CanvasImageSource, x: number, y: number) => ctx.drawImage(src, ox + x, oy + y);
  put(tint(S[o.gender === 'm' ? 'farmer_base' : 'farmer_girl_base'], 0, 0, 16, 32, '#fff'), 0, 0);

  const pants = m.pants.find((p) => p.ref === o.pants);
  if (pants) { const { sx, sy } = pantsCell(pants.sprite); put(tint(S.pants, sx, sy, 16, 32, pants.dyeable ? o.pantsColor : '#fff'), 0, 0); }

  const shirt = m.shirts.find((s) => s.ref === o.shirt);
  if (shirt) {
    const { sx, sy } = shirtCell(shirt.sprite);
    put(tint(S.shirts, sx, sy, 8, 8, '#fff'), OFFSET.shirt.x, OFFSET.shirt.y);
    if (shirt.dyeable) put(tint(S.shirts, sx + 128, sy, 8, 8, o.shirtColor), OFFSET.shirt.x, OFFSET.shirt.y);
  }
  { const { sx, sy } = hairCell(o.hair); put(tint(S.hairstyles, sx, sy, 16, 32, o.hairColor), 0, 0); }
  const hat = m.hats.find((h) => h.ref === o.hat);
  if (hat) { const { sx, sy } = hatCell(S, hat.sprite); put(tint(S.hats, sx, sy, 20, 20, '#fff'), OFFSET.hat.x, OFFSET.hat.y); }
}

export type Kind = 'hat' | 'shirt' | 'pants' | 'boots' | 'hair';
export function drawThumb(cv: HTMLCanvasElement, S: Sheets, m: Manifest, kind: Kind, id: string) {
  const draw = (img: HTMLImageElement, sx: number, sy: number, w: number, h: number, color = '#fff', mask?: [number, string]) => {
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);
    g.drawImage(tint(img, sx, sy, w, h, color), 0, 0);
    if (mask) g.drawImage(tint(img, sx + mask[0], sy, w, h, mask[1]), 0, 0);
  };
  if (kind === 'hat') { const h = m.hats.find((x) => x.ref === id); if (h) { const c = hatCell(S, h.sprite); draw(S.hats, c.sx, c.sy, 20, 20); } }
  if (kind === 'shirt') { const s = m.shirts.find((x) => x.ref === id); if (s) { const c = shirtCell(s.sprite); draw(S.shirts, c.sx, c.sy, 8, 8, '#fff', s.dyeable ? [128, s.color] : undefined); } }
  if (kind === 'pants') { const p = m.pants.find((x) => x.ref === id); if (p) { const c = pantsCell(p.sprite); draw(S.pants, c.sx, c.sy + 14, 16, 16, p.dyeable ? p.color : '#fff'); } }
  if (kind === 'boots') { const b = m.boots.find((x) => x.ref === id); if (b) draw(S.springobjects, (b.icon % 24) * 16, Math.floor(b.icon / 24) * 16, 16, 16); }
  if (kind === 'hair') { const c = hairCell(Number(id)); draw(S.hairstyles, c.sx, c.sy, 16, 20, '#6b3e26'); }
}
