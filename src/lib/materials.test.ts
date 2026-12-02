import { describe, expect, it } from 'vitest';
import { billFor } from './materials';
import type { Manifest, Outfit } from './types';

const m: Manifest = {
  shirts: [{ id: '1', ref: '(S)1', name: 'Test Shirt', price: 50, sprite: 1, dyeable: true, color: '#ffffff' }],
  pants: [], hats: [], boots: [{ id: '504', ref: '(B)504', name: 'Sneakers', price: 50, icon: 504 }],
  objects: {}, clothId: '428', loom: { input: '440', count: 1 }, dyeExamples: [],
  recipes: { '(S)1': [{ secondTags: ['item_fiber'], candidates: ['771'], total: 1, consumes: true }] },
};
const base: Outfit = { gender: 'm', hair: 0, hairColor: '#000', hat: null, shirt: '(S)1', shirtColor: '#ffffff', pants: null, pantsColor: '#fff', boots: null };

describe('billFor', () => {
  it('needs cloth and wool for a tailorable shirt', () => {
    const b = billFor(m, base);
    expect(b.cloth).toBe(1);
    expect(b.wool).toEqual({ id: '440', qty: 1 });
    expect(b.dyed).toBe(false);
  });
  it('flags dye only when a dyeable piece changes color', () => {
    expect(billFor(m, { ...base, shirtColor: '#ff0000' }).dyed).toBe(true);
  });
  it('does not count boots as tailorable', () => {
    const b = billFor(m, { ...base, shirt: null, boots: '(B)504' });
    expect(b.cloth).toBe(0);
    expect(b.pieces[0].options).toEqual([]);
  });
});
