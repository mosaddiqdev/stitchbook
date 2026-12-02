import type { Manifest, Option, Outfit } from './types';

export interface Piece { slot: string; name: string; price: number; options: Option[] }
export interface Bill {
  pieces: Piece[];
  cloth: number;
  wool: { id: string; qty: number } | null;
  dyed: boolean;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function billFor(m: Manifest, o: Outfit): Bill {
  const pieces: Piece[] = [];
  const hat = m.hats.find((h) => h.ref === o.hat);
  const shirt = m.shirts.find((s) => s.ref === o.shirt);
  const pants = m.pants.find((p) => p.ref === o.pants);
  const boots = m.boots.find((b) => b.ref === o.boots);
  if (hat) pieces.push({ slot: 'Hat', name: hat.name, price: 0, options: m.recipes[hat.ref] ?? [] });
  if (shirt) pieces.push({ slot: 'Shirt', name: shirt.name, price: shirt.price, options: m.recipes[shirt.ref] ?? [] });
  if (pants) pieces.push({ slot: 'Pants', name: pants.name, price: pants.price, options: m.recipes[pants.ref] ?? [] });
  if (boots) pieces.push({ slot: 'Boots', name: boots.name, price: boots.price, options: [] });

  const cloth = pieces.filter((p) => p.options.length > 0).length;
  const wool = m.loom && cloth > 0 ? { id: m.loom.input, qty: cloth * m.loom.count } : null;
  const dyed = (!!shirt?.dyeable && !same(o.shirtColor, shirt.color)) || (!!pants?.dyeable && !same(o.pantsColor, pants.color));
  return { pieces, cloth, wool, dyed };
}
