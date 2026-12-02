export interface Garment { id: string; ref: string; name: string; price: number; sprite: number; dyeable: boolean; color: string }
export interface Hat { id: string; ref: string; name: string; sprite: number }
export interface Boot { id: string; ref: string; name: string; price: number; icon: number }
export interface Obj { name: string; price: number; sprite: number }
export interface Option { secondTags: string[]; candidates: string[]; total: number; consumes: boolean }
export interface Manifest {
  shirts: Garment[]; pants: Garment[]; hats: Hat[]; boots: Boot[];
  objects: Record<string, Obj>;
  clothId: string | null;
  loom: { input: string; count: number } | null;
  recipes: Record<string, Option[]>;
  dyeExamples: string[];
}
export interface Outfit {
  gender: 'm' | 'f'; hair: number; hairColor: string;
  hat: string | null; shirt: string | null; shirtColor: string;
  pants: string | null; pantsColor: string; boots: string | null;
}
