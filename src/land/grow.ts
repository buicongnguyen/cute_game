/**
 * The rules of the player's land: a seed is planted for nothing, then the tree eats what the player grows, catches and
 * cooks, and at each new size the land round it reaches further. A grown tree bears fruit, which feeds the next one.
 * Pure: the save is changed here only by the functions that are handed one.
 */
import { LAND_SPOTS, type LandId, type LandSave } from '../land-save.ts';

/** Permanent: the item each tree bears is in content.ts. */
export const TREES = {
  forest: { name: 'Blossom tree', icon: '🌸', land: 'Blossom Garden', fruit: 'blossom_plum', petals: ['#ff7ab8', '#ffb3d6', '#fff3c4'] },
  canyon: { name: 'Flame tree', icon: '🍁', land: 'Flame Garden', fruit: 'flame_orange', petals: ['#ff5a2b', '#ffa22e', '#ffe066'] },
  swamp: { name: 'Moon willow', icon: '🌙', land: 'Moon Garden', fruit: 'moon_pear', petals: ['#3fe0c0', '#b8fff0', '#ffe27a'] },
  meadow: { name: 'Star tree', icon: '⭐', land: 'Star Garden', fruit: 'star_lemon', petals: ['#ffd23f', '#fff08a', '#ff8fc4'] },
} as const satisfies Record<LandId, unknown>;
export const SIZES = ['Seed', 'Seedling', 'Young tree', 'Tall tree', 'Giant tree'] as const;
export const LAST = SIZES.length - 1;
/** Food each size needs to become the next: planting costs nothing. */
export const HUNGER = [0, 10, 30, 80] as const;
/** EXP for reaching each size. */
export const GROWTH_XP = [0, 5, 10, 30, 80] as const;
export const FRUIT_MS = 10 * 60_000;

/** What a tree gets out of one piece: a carrot 1, a pumpkin 2, a roasted melon 7, a peach 16. */
export const foodValue = (sell: number) => Math.max(1, Math.round(Math.sqrt(sell) / 3));
interface Edible { type: string; sell?: number; heal?: number; cooked?: boolean; buff?: unknown }
/** Crops, fish and food; potions are for the fight. */
export const isFood = (id: string, item: Edible) => item.type === 'crop' || item.type === 'fish' || item.type === 'food' && id !== 'potion' && (item.heal ?? 0) > 0;
export interface Food { id: string; count: number; value: number; cooked: boolean }
/** Everything a tree eats, the cheapest first. */
export function foods(items: Readonly<Record<string, Edible>>, count: (id: string) => number): Food[] {
  return Object.keys(items).filter(id => isFood(id, items[id])).map(id => ({ id, count: count(id), value: foodValue(items[id].sell ?? 0), cooked: !!items[id].cooked, sell: items[id].sell ?? 0 })).filter(f => f.count > 0).sort((a, b) => a.sell - b.sell);
}
/** What the big button gives: the cheapest raw food first, never more than the tree still needs. Cooked meals are only given by hand. */
export function meal(list: readonly Food[], need: number): Food[] {
  const out: Food[] = [];
  for (const f of list) { if (need <= 0) break; if (f.cooked) continue; const count = Math.min(f.count, Math.ceil(need / f.value)); out.push({ ...f, count }); need -= count * f.value; }
  return out;
}
export const worth = (list: readonly Food[]) => list.reduce((n, f) => n + f.count * f.value, 0);
export const reachOf = (id: LandId, n: number) => LAND_SPOTS[id][2][n];
/** Fruit on a tree of this size, and when it is ripe again. */
export const fruitCount = (n: number) => n >= 2 ? n + 1 : 0;
export const ripeAt = (land: LandSave | undefined, id: LandId) => { const tree = land?.[id]; return tree && tree.n >= 2 ? tree.t + FRUIT_MS : Infinity; };

/** Plants the seed: a sprout, and the first land. */
export function plant(s: { land?: LandSave }, id: LandId) { if (s.land?.[id]) return false; (s.land ??= {})[id] = { n: 1, f: 0, t: 0 }; return true; }
/** Gives food; true when the tree grew. What is over at that size is kept, but a tree grows one size at a time. */
export function feed(s: { land?: LandSave }, id: LandId, value: number, now: number) {
  const tree = s.land?.[id]; if (!tree || tree.n >= LAST) return false;
  tree.f += value; if (tree.f < HUNGER[tree.n]) return false;
  tree.f = Math.min(tree.f - HUNGER[tree.n], tree.n + 1 < LAST ? HUNGER[tree.n + 1] - 1 : 0); tree.n++;
  if (tree.n === 2) tree.t = now - FRUIT_MS; // the first fruit hangs there at once
  return true;
}
