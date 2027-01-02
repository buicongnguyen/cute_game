/**
 * The cottage grows with its keeper: seven pieces of furniture have levels (1 to 5), the house keeps a few small secrets
 * of the people who lived here, and in a new game some pieces still wait under a dust sheet.
 * Pure rules, shared by the page, actions.ts ('houseUpgrade', 'houseFind', 'houseClean': the server runs the same code)
 * and the tests. What it looks like, the card and every word of the finds come after Start (features/cottage.ts).
 *
 * Level 1 is exactly what house-activities.ts says, for everybody and for every old save. A level only makes a rest a
 * little stronger, longer or sooner ready; it never makes a creature stronger and is never sold for anything but what the
 * garden and the wilds give. A dust sheet hides no function: using a covered piece simply uncovers it (useActivity).
 */
import * as Game from './model.ts';
import type { SaveState } from './model.ts';
import type { Inventory } from './content.ts';
import type { Activity, ActivityId, DecorPlacement, HouseState } from './house-activities.ts';
import { hasMaterials, useMaterials } from './pantry.ts';
import { guardianSettled } from './warmth.ts';

export const PIECES = ['sofa', 'fire', 'tea', 'easel', 'bed', 'bath', 'sink'] as const;
export type Piece = typeof PIECES[number];
export const isPiece = (id: unknown): id is Piece => (PIECES as readonly unknown[]).includes(id);
export const MAX_PIECE_LEVEL = 5;
/** Levels 2 to 5: [the buff's strength (the easel: the share of a level bar), its seconds, minutes until it is ready again]. */
const STEPS: Record<Piece, ReadonlyArray<readonly [number, number, number]>> = {
  sofa: [[3, 120, 3], [4, 120, 3], [4, 150, 3], [5, 150, 2.5]],
  fire: [[15, 180, 4], [18, 180, 4], [18, 210, 4], [20, 240, 3.5]],
  tea: [[.15, 180, 5], [.17, 180, 5], [.17, 210, 5], [.2, 240, 4]],
  easel: [[.03, 0, 7], [.035, 0, 7], [.035, 0, 6.5], [.04, 0, 6.5]],
  bed: [[.25, 330, 15], [.27, 330, 15], [.27, 360, 14], [.3, 390, 12]],
  bath: [[.2, 180, 5], [.22, 180, 5], [.22, 210, 5], [.25, 240, 4]],
  sink: [[.1, 180, 3], [.12, 180, 3], [.12, 210, 3], [.15, 240, 3]],
};
/** What each step costs beside energy: things of the home garden and the home wilds. The last one wants a star shard too (the four guardians have them). */
const ENERGY = [80, 200, 400, 750];
const MATERIALS: Record<Piece, readonly [first: string, second: string]> = {
  sofa: ['leather', 'bone'], fire: ['bone', 'sap'], tea: ['mint', 'honey'], easel: ['radish', 'sap'], bed: ['leather', 'sap'], bath: ['mint', 'bone'], sink: ['bone', 'leather'],
};
/** Nothing else in the game has these covers: everything a player is ever sent to (bed, stove, benches, wardrobe, mirror, globe) stays bare. */
export const DUSTY: readonly Piece[] = ['sofa', 'tea', 'easel', 'bath', 'sink'];

const houseOf = (s: SaveState): HouseState => s.house ?? {};
export function pieceLevel(s: SaveState, id: string): number { const v = isPiece(id) ? houseOf(s).levels?.[id] : undefined; return v === undefined || !Number.isSafeInteger(v) ? 1 : Math.max(1, Math.min(MAX_PIECE_LEVEL, v)); }
/** The activity as it is at a level; level 1 (and anything without levels) is the plan's own object. */
export function atLevel<T extends Activity>(a: T, level: number): T {
  const step = isPiece(a.id) && level > 1 ? STEPS[a.id][Math.min(MAX_PIECE_LEVEL, level) - 2] : undefined; if (!step) return a;
  const key = Object.keys(a.buff ?? {}).find(k => k !== 'time');
  return { ...a, cooldownMin: step[2], ...(key ? { buff: { [key]: step[0], time: step[1] } } : { xpShare: step[0] }) };
}
export function pieceCost(id: Piece, level: number): { energy: number; materials: Inventory } {
  const l = Math.max(1, Math.min(MAX_PIECE_LEVEL - 1, level)), [first, second] = MATERIALS[id], materials: Inventory = { [first]: 2 * l };
  if (l >= 3) materials[second] = l - 2;
  if (l === MAX_PIECE_LEVEL - 1) materials.starshard = 1;
  return { energy: ENERGY[l - 1], materials };
}
export function canUpgradePiece(s: SaveState, id: string) {
  if (!isPiece(id) || s.planet !== 'home' || pieceLevel(s, id) >= MAX_PIECE_LEVEL) return false;
  const cost = pieceCost(id, pieceLevel(s, id)); return s.energy >= cost.energy && hasMaterials(s, cost.materials);
}
export function upgradePiece(s: SaveState, id: string): { id: Piece; level: number } | null {
  if (!isPiece(id) || !canUpgradePiece(s, id)) return null;
  const level = pieceLevel(s, id), cost = pieceCost(id, level); if (!useMaterials(s, cost.materials)) return null;
  s.energy -= cost.energy; cleanPiece(s, id); ((s.house ??= {}).levels ??= {})[id] = level + 1;
  return { id, level: level + 1 };
}

// ---- dust sheets (new games only) ----
export const dusty = (s: SaveState, id: string) => !!houseOf(s).dust?.includes(id as Piece);
/** Takes the sheet off. No pay, so a save that puts one back gains nothing. */
export function cleanPiece(s: SaveState, id: string): { id: Piece } | null {
  if (s.planet !== 'home' || !dusty(s, id)) return null;
  const left = s.house!.dust!.filter(d => d !== id); if (left.length) s.house!.dust = left; else delete s.house!.dust;
  return { id: id as Piece };
}

// ---- secrets ----
/** `at`: the piece it is found at. Waits until: that piece has `level`, `boss` was beaten (a guardian, or planet:type), every piece has level `all`, the find `after` was made. */
export interface Secret { id: string; at: ActivityId; level?: number; boss?: string; all?: number; after?: string; energy: number; items?: Inventory }
/** An id never changes and is never used again: saves keep it. */
export const SECRETS: readonly Secret[] = [
  { id: 'key', at: 'sofa', level: 2, energy: 60 },
  { id: 'tin', at: 'tea', level: 2, energy: 40, items: { honey: 1 } },
  { id: 'letter', at: 'easel', level: 3, energy: 120 },
  { id: 'duckling', at: 'bath', level: 3, energy: 120 },
  { id: 'scarf', at: 'fire', boss: 'treant', energy: 80, items: { leather: 2 } },
  { id: 'cows', at: 'bed', boss: 'bear', energy: 100, items: { honey: 1 } },
  { id: 'wrappers', at: 'sink', boss: 'candy:cake', energy: 120, items: { sugar: 2 } },
  { id: 'drawer', at: 'diary', all: 3, after: 'key', energy: 300, items: { starshard: 2 } },
];
export const found = (s: SaveState, id: string) => !!houseOf(s).finds?.includes(id);
/** The secret still to be found at a piece, whether it is ready or not. */
export const secretAt = (s: SaveState, at: string) => SECRETS.find(x => x.at === at && !found(s, x.id));
export function secretReady(s: SaveState, x: Secret): boolean {
  return !found(s, x.id) && !dusty(s, x.at) && (!x.level || pieceLevel(s, x.at) >= x.level) && (!x.boss || !!s.bosses?.includes(x.boss) || guardianSettled(s, x.boss))
    && (!x.all || PIECES.every(p => pieceLevel(s, p) >= x.all!)) && (!x.after || found(s, x.after));
}
export function findSecret(s: SaveState, id: string): { id: string; energy: number; items: Inventory } | null {
  const x = SECRETS.find(q => q.id === id); if (!x || s.planet !== 'home' || !secretReady(s, x)) return null;
  // To the bag, or the chest when the bag is full: a find is never lost and never refused for want of room.
  for (const [item, n] of Object.entries(x.items ?? {})) Game.stowItem(s, item, n);
  s.energy += x.energy; ((s.house ??= {}).finds ??= []).push(x.id);
  return { id: x.id, energy: x.energy, items: x.items ?? {} };
}

/** The part of parseHouse for this file: a level outside 2 to 5, an unknown piece or find is dropped, never rounded up to something. */
export function parseCare(v: Record<string, unknown>, out: HouseState) {
  const levels = v.levels && typeof v.levels === 'object' ? v.levels as Record<string, unknown> : {};
  for (const id of PIECES) { const l = Object.hasOwn(levels, id) ? levels[id] : 0; if (Number.isSafeInteger(l) && (l as number) > 1 && (l as number) <= MAX_PIECE_LEVEL) (out.levels ??= {})[id] = l as number; }
  if (Array.isArray(v.finds)) { const finds = SECRETS.filter(x => (v.finds as unknown[]).includes(x.id)).map(x => x.id); if (finds.length) out.finds = finds; }
  if (Array.isArray(v.dust)) { const dust = DUSTY.filter(d => (v.dust as unknown[]).includes(d)); if (dust.length) out.dust = dust; }
}

/** How the lazy half dresses the room: extra kit pieces, colours by kit and material name ('*': all of it), and which live bits (fire, kettle, stove, bath) rest. */
export interface CottageLook { sig: string; list: DecorPlacement[]; paints: Record<string, Record<string, string>>; still: readonly string[] }
/**
 * Where the house (start code) and features/cottage.ts (after Start) meet, as `radio` does in audio-settings.ts.
 * Until that file has come, the rooms look and work as they did before levels.
 */
export const cottage: {
  /** The thing within reach, while the player may use it (own house, no dialog); null otherwise. house-life.ts writes it. */
  near: ActivityId | null;
  look?(s: SaveState): CottageLook;
  /** The prompt's words and tap while a piece is covered. */
  verb?(id: ActivityId): string | null; use?(id: ActivityId): boolean;
  /** The finds, for the bookshelf's collection log (HTML). */
  finds?(): string;
} = { near: null };
