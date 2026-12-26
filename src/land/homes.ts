/**
 * The tree house of a giant tree and the neighbour who moves in: what the house costs, who comes to which land, what they
 * wish for, and what a friend brings. A neighbour wishes for one kind of food a day; granting it is worth a heart, up to
 * five, and pays more than the market. Nothing is lost by staying away: a wish that is not granted is just gone by morning.
 * Pure: the save is changed here only by the functions that are handed one. folk.ts shows them, play.ts asks.
 */
import type { LandId, LandSave, LandTree } from '../land-save.ts';
import { FRUIT_MS, LAST, TREES } from './grow.ts';

export const HEARTS = 5;
/** The heart that opens the fruit basket, and how often the fruit then piles up. */
export const BASKET = 3, PILED = 6;
export const HOUSE_XP = 60, WISH_XP = 12;
interface Neighbour {
  /** The pieces of the kit and the portrait are named after it (art/blender/kit/build_homes.py FOLK). */
  who: string; name: string; trait: string;
  /** What the house takes besides the tree's own fruit, and where that is found. */
  mat: readonly [item: string, count: number, from: string];
  /** Foods of its wishes: a creature of the land drops it, a tree bears it, or the garden grows it (then only from its level on). */
  likes: readonly string[];
  /** With the first heart and with the last. */
  gifts: readonly [first: string, last: string];
  /** The roof, and where the house stands from its tree (x, z): PLACE in build_homes.py. */
  roof: string; at: readonly [x: number, z: number];
  moves: string; thanks: string; best: string; chat: readonly string[];
}
export const FOLK: Readonly<Record<LandId, Neighbour>> = {
  forest: {
    who: 'hazel', name: 'Hazel', trait: 'A squirrel who forgets where the nuts are', mat: ['leather', 6, 'Bun Boars drop leather: good door hinges'], likes: ['pumpkin', 'steam_bun', 'carrot', 'blossom_plum', 'berry', 'goldcorn'],
    gifts: ['deco_totem', 'deco_fruittree'], roof: '#2F9DF0', at: [-1.15, 2.75],
    moves: 'Hello! Is this tree taken? I brought my own spoon.', thanks: 'For me? I will bury half of it for later!', best: 'You are my best friend, boss. I lit the lanterns so you always find us.',
    chat: ['I buried a nut here. Or there. Please do not move the grass.', 'The tree hums at night. It only knows one song.', 'Your flags wave at me all day. I always wave back.'],
  },
  canyon: {
    who: 'flint', name: 'Flint', trait: 'A fox, and very brave with the door closed', mat: ['spine', 6, 'Prickly Pineapples drop spines: good nails'], likes: ['lobster', 'pine_slice', 'chili', 'flame_orange', 'carrot', 'star'],
    gifts: ['deco_lamp', 'deco_musicbox'], roof: '#22B573', at: [-1.15, 2.75],
    moves: 'A house with a view! I will guard it. From inside. With the door closed.', thanks: 'Crunchy! I was not hungry. My belly made that noise on purpose.', best: 'Best friend is my job now. The lanterns are for you, boss.',
    chat: ['The canyon said my name back to me. Very polite canyon.', 'I counted the creatures on our land. None! You are welcome, boss.', 'A pineapple looked at me today. I looked back. I won.'],
  },
  swamp: {
    who: 'pebble', name: 'Pebble', trait: 'An otter who hopes it will rain', mat: ['sap', 6, 'Snapping Flowers drop sap: good glue'], likes: ['fish_perch', 'mint', 'moon_pear', 'radish', 'bean', 'fish_clown'],
    gifts: ['deco_shell', 'deco_aquarium'], roof: '#FF7A2E', at: [-1.15, 2.95],
    moves: 'A dry house! I never had one. Where do I put the puddle?', thanks: 'Delicious! I will float on my back and eat it slowly.', best: 'You are my favourite person who is not a fish. Look, lanterns!',
    chat: ['It might rain today. I really hope so.', 'I gave every stone here a name. That one is Steve.', 'The frogs sing at night. I know all the words now.'],
  },
  meadow: {
    who: 'button', name: 'Button', trait: 'A rabbit who sews and measures everything', mat: ['steam_bun', 6, 'Bun Boars drop buns: builders get hungry'], likes: ['carrot', 'steam_bun', 'star_lemon', 'radish', 'clover', 'candy'],
    gifts: ['deco_teddy', 'deco_rainbow'], roof: '#F0457A', at: [-1.15, 2.7],
    moves: 'What a lovely tree! I measured it. It is exactly one tree tall.', thanks: 'Oh, thank you! I will sew a pocket just to keep it in.', best: 'Best friends get lanterns. That is a rule. I just made it up.',
    chat: ['I sewed a button on the lawn. It looks finished now.', 'The bees said hello. All of them. It took a while.', 'The builders ate the buns. Then they ate the plan.'],
  },
};
export const needs = (id: LandId): readonly (readonly [item: string, count: number, from: string])[] => [FOLK[id].mat, [TREES[id].fruit, 5, 'The tree bears them: paint for the roof']];

type Land = { land?: LandSave };
type Take = (item: string, count: number) => boolean;
/** Builds the house on a giant tree, once, when everything is there. */
export function build(s: Land, id: LandId, count: (item: string) => number, take: Take) {
  const tree = s.land?.[id]; if (!tree || tree.n < LAST || tree.h || needs(id).some(([item, n]) => count(item) < n)) return false;
  for (const [item, n] of needs(id)) take(item, n);
  tree.h = { v: 0, d: 0 }; return true;
}

export interface Wish { item: string; count: number; energy: number }
interface Foods { crops: Readonly<Record<string, { level: number }>>; items: Readonly<Record<string, { sell?: number }>> }
/** What a neighbour would love on this day: another food than the day before, and nothing the garden cannot grow yet. */
export function wishOf(id: LandId, day: number, level: number, { crops, items }: Foods): Wish {
  const list = FOLK[id].likes.filter(x => !Object.hasOwn(crops, x) || crops[x].level <= level), item = list[day % list.length], sell = items[item].sell ?? 0, count = Math.max(1, Math.min(3, Math.round(60 / sell)));
  return { item, count, energy: Math.round(sell * count * 1.5) + 20 };
}
/** The wish of today is still open. */
export const wishing = (tree: LandTree | undefined, day: number) => !!tree?.h && tree.h.d !== day;
/** Grants the wish of the day; the hearts after it, and the present that comes with this heart. null: not open, or not enough food. */
export function grant(s: Land & { energy: number }, id: LandId, day: number, wish: Wish, take: Take): { hearts: number; more: boolean; gift?: string } | null {
  const tree = s.land?.[id], home = tree?.h; if (!home || !wishing(tree, day) || !take(wish.item, wish.count)) return null;
  const more = home.v < HEARTS; home.d = day; if (more) home.v++; s.energy += wish.energy;
  return { hearts: home.v, more, ...(more && home.v === 1 && { gift: FOLK[id].gifts[0] }), ...(more && home.v === HEARTS && { gift: FOLK[id].gifts[1] }) };
}
/** How many times the fruit has ripened since it was last picked: one crop hangs on the tree, a basket holds more. */
export const pickings = (tree: LandTree, now: number) => Math.max(0, Math.min((tree.h?.v ?? 0) >= BASKET ? PILED : 1, Math.floor((now - tree.t) / FRUIT_MS)));
/** The day on this clock, as a number: a new wish at midnight. */
export const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
