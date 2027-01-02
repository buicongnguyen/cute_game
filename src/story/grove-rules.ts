/**
 * The places that grow in the lands the player has won (groves.ts shows them): every big one that is calm gives a seed for a
 * spot of its own land. Planting costs nothing, then the tree eats crops, fish and food, and with each size the flowers round
 * it reach further, it bears more of that land's own materials, and the big one holds a boss longer when it is called
 * (call-rules.ts). One note of the story record keeps a place ('grove:forest:2'): the old note is replaced, never added to,
 * and nothing is ever lost by staying away.
 */
import type { PlanetId } from '../content.ts';
import type { SaveState } from '../model.ts';
import { guardianSettled, type Region, type WarmSave } from '../warmth.ts';

export type GroveId = Region | Exclude<PlanetId, 'home'>;
/** `boss`: who gives the seed, by creature type. */
export const GROVES: Readonly<Record<GroveId, { planet: PlanetId; boss: string }>> = {
  forest: { planet: 'home', boss: 'treant' }, canyon: { planet: 'home', boss: 'bear' }, swamp: { planet: 'home', boss: 'croc' }, meadow: { planet: 'home', boss: 'mushking' },
  toy: { planet: 'toy', boss: 'robot' }, candy: { planet: 'candy', boss: 'cake' }, jungle: { planet: 'jungle', boss: 'gorilla' }, ice: { planet: 'ice', boss: 'yeti' },
  ocean: { planet: 'ocean', boss: 'leviathan' }, lava: { planet: 'lava', boss: 'golem' }, cloud: { planet: 'cloud', boss: 'phoenix' }, shadow: { planet: 'shadow', boss: 'shadowlord' },
};
export const GROWN = 3;
const mark = (id: GroveId) => `grove:${id}:`;
/** 0: nothing planted yet; 1 sapling, 2 tree, 3 grown. */
export function groveSize(s: Pick<SaveState, 'tale'>, id: GroveId): number {
  const note = s.tale?.notes.find(n => n.startsWith(mark(id))), n = Number(note?.slice(mark(id).length)); return n >= 1 && n <= GROWN ? Math.floor(n) : 0;
}
/** Writes the size into the record, in the place of the old one. */
export function setGrove(s: Pick<SaveState, 'tale'>, id: GroveId, n: number) { note(s, mark(id), n); }
/** One note with this beginning, in front: a full record drops its last notes. */
function note(s: Pick<SaveState, 'tale'>, start: string, value: number) { if (s.tale) s.tale.notes = [start + value, ...s.tale.notes.filter(x => !x.startsWith(start))]; }

export const GROVE_IDS = Object.keys(GROVES) as GroveId[];
/**
 * Permanent: where each place is, [x, z]. At home 10 to 13 m from where the guardian rests, off its road and clear of whatever
 * stands there (tests/groves.test.ts looks); on a planet in sight of the landing place, which creatures never enter.
 */
export const GROVE_SPOTS: Readonly<Record<GroveId, readonly [x: number, z: number]>> = {
  forest: [-90, 18], canyon: [112.5, -64], swamp: [18.5, -115.5], meadow: [-22.5, 93.5],
  toy: [-6, -8], candy: [-6, -8], jungle: [-6, -8], ice: [-6, -8], ocean: [-6, -8], lava: [-5, -7], cloud: [-8, -4.5], shadow: [-6, -8],
};
/** What each tree bears: something that land, or its big one, is known for. */
export const BEARS: Readonly<Record<GroveId, string>> = {
  forest: 'sap', canyon: 'spine', swamp: 'leather', meadow: 'spore', toy: 'gear', candy: 'sugar', jungle: 'vine', ice: 'icecrystal', ocean: 'coral', lava: 'magma', cloud: 'feather', shadow: 'shadow',
};
/** Metres the flowers reach, food the next size costs, and EXP for reaching a size; each by size. */
export const GROVE_REACH = [0, 2.5, 4, 5.5] as const, GROVE_FOOD = [0, 6, 20] as const, GROVE_XP = [0, 5, 10, 30] as const;
/** Minutes until the tree bears again. */
export const BEAR_MIN = 15;
const minute = (now: number) => Math.floor(now / 60_000);

/** Its big one is calm, so its seed is there to plant. */
export const groveWon = (s: WarmSave, id: GroveId) => GROVES[id].planet === 'home' ? guardianSettled(s, GROVES[id].boss) : !!s.bosses?.includes(`${GROVES[id].planet}:${GROVES[id].boss}`);
/** Plants the seed, for nothing and once. */
export function plantGrove(s: WarmSave & Pick<SaveState, 'tale'>, id: GroveId) { if (!s.tale || !groveWon(s, id) || groveSize(s, id)) return false; setGrove(s, id, 1); return true; }
/** Food this size still has to eat; 0 when there is nothing to feed. */
export const groveNeed = (s: Pick<SaveState, 'tale'>, id: GroveId): number => { const n = groveSize(s, id); return n && n < GROWN ? GROVE_FOOD[n as 1] : 0; };

interface Edible { type: string; sell?: number; heal?: number; cooked?: boolean }
export interface GroveFood { id: string; count: number; value: number }
/** What the trees eat: raw crops, fish and food, the cheapest first, worth what it is worth on the player's own land (land/grow.ts). Meals somebody cooked and potions stay in the bag. */
export function larder(items: Readonly<Record<string, Edible>>, count: (id: string) => number): GroveFood[] {
  const sell = (id: string) => items[id].sell ?? 0;
  return Object.keys(items).filter(id => { const i = items[id]; return !i.cooked && (i.type === 'crop' || i.type === 'fish' || i.type === 'food' && id !== 'potion' && (i.heal ?? 0) > 0) && count(id) > 0; })
    .sort((a, b) => sell(a) - sell(b)).map(id => ({ id, count: count(id), value: Math.max(1, Math.round(Math.sqrt(sell(id)) / 3)) }));
}
export const worth = (list: readonly GroveFood[]) => list.reduce((n, f) => n + f.count * f.value, 0);
/** Just enough of it for `need`, or null when there is too little: nothing is ever half fed. */
export function mealFor(list: readonly GroveFood[], need: number): GroveFood[] | null {
  const out: GroveFood[] = []; for (const f of list) { if (need <= 0) break; const count = Math.min(f.count, Math.ceil(need / f.value)); out.push({ ...f, count }); need -= count * f.value; } return need > 0 ? null : out;
}
/** Feeds the tree to its next size in one go; `use` takes the food out of the bag. The new size, or 0 when it did not grow. */
export function feedGrove(s: Pick<SaveState, 'tale'>, id: GroveId, list: readonly GroveFood[], use: (item: string, n: number) => boolean): number {
  const need = groveNeed(s, id), meal = need ? mealFor(list, need) : null; if (!meal) return 0;
  for (const f of meal) use(f.id, f.count); const n = groveSize(s, id) + 1; setGrove(s, id, n); return n;
}

const picked = (id: GroveId) => `picked:${id}:`;
/** Minutes until something hangs on the tree: 0 now, Infinity without a tree. A new tree bears at once, and a clock that ran ahead holds nothing back. */
export function bearsIn(s: Pick<SaveState, 'tale'>, id: GroveId, now: number): number {
  if (!groveSize(s, id)) return Infinity; const at = Number(s.tale?.notes.find(n => n.startsWith(picked(id)))?.slice(picked(id).length)), past = minute(now) - at;
  return past >= 0 && past < BEAR_MIN ? BEAR_MIN - past : 0;
}
/** Picks what the tree bears, as many as its size; `stow` puts it away. Where it went, or false: not ripe, or no room anywhere, and then it stays on the tree. */
export function pickGrove<R>(s: Pick<SaveState, 'tale'>, id: GroveId, now: number, stow: (item: string, n: number) => R | false): R | false {
  if (bearsIn(s, id, now)) return false; const got = stow(BEARS[id], groveSize(s, id)); if (got) note(s, picked(id), minute(now)); return got;
}
