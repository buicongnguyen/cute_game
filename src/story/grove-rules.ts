/**
 * The places that grow in the lands the player has won (groves.ts shows them): every big one that is calm gives a seed for a
 * spot of its own land. Planting costs nothing, then the tree eats crops, fish and food, and with each size the flowers round
 * it reach further, it bears more of that land's own materials, and the big one holds a boss longer when it is called
 * (call-rules.ts). One note of the story record keeps a place ('grove:forest:2'): the old note is replaced, never added to,
 * and nothing is ever lost by staying away.
 */
import type { PlanetId } from '../content.ts';
import type { SaveState } from '../model.ts';
import type { Region } from '../warmth.ts';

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
export function setGrove(s: Pick<SaveState, 'tale'>, id: GroveId, n: number) {
  if (!s.tale) return; s.tale.notes = [mark(id) + n, ...s.tale.notes.filter(x => !x.startsWith(mark(id)))]; // in front: a full record drops its last notes
}
