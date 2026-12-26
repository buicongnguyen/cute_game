// The player's own land (docs/REDESIGN.md, "Your own land"): the save, what a tree eats, how far the land reaches, and what it keeps out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.ts';
import { LAND_SPOTS, onLand, parseLand, type LandId } from '../src/land-save.ts';
import { existsSync } from 'node:fs';
import * as L from '../src/land/grow.ts';
import * as H from '../src/land/homes.ts';
import { inSafeZone, keepsOff, onOwnGround, ownGround } from '../src/safe-zone.ts';
import { HOME } from '../src/maps/home.ts';
import { LOOT_TABLES } from '../src/content.ts';
import { LAND_FRUIT } from '../src/insight-graph.ts';
import VI from '../src/features-vi/land.ts';
import VI_STORY from '../src/features-vi/story.ts';
import { VI_PACK } from '../src/locales/vi-pack.ts';
import { KIT_FILES } from '../src/assets.ts';

const IDS = Object.keys(LAND_SPOTS) as LandId[], again = (s: M.SaveState) => M.parseSave(JSON.stringify(s))!;

test('the save keeps the land, an old save has none, and a broken record is mended or dropped', () => {
  const s = M.newGame(); assert.equal(s.land, undefined); assert.equal(again(s).land, undefined);
  s.land = { forest: { n: 3, f: 12, t: 1_700_000_000_000 }, swamp: { n: 1, f: 0, t: 0 } }; assert.deepEqual(again(s).land, s.land);
  for (const bad of [null, 7, 'x', [], {}, { mars: { n: 2 } }, { forest: 5 }, { forest: { n: 0 } }, { forest: { n: 'a' } }, { forest: { n: NaN } }]) assert.equal(parseLand(bad), undefined, JSON.stringify(bad));
  const mended = parseLand({ forest: { n: 99, f: -4, t: 'x' }, canyon: { n: 2.7, f: 1e9, t: Infinity } })!; assert.deepEqual(mended.forest, { n: 4, f: 0, t: 0 }); assert.deepEqual([mended.canyon!.n, mended.canyon!.f], [2, 999]);
  assert.ok(mended.canyon!.t <= Date.now(), 'a picking time from the future is now: the fruit is ripe again in ten minutes');
});
test('four lands outside the village, each growing, none on another, on a place of the map or past the edge of the world', () => {
  for (const id of IDS) {
    const [x, z, reach] = LAND_SPOTS[id]; assert.equal(reach.length, L.SIZES.length); for (let n = 1; n < reach.length; n++) assert.ok(reach[n] > reach[n - 1], id);
    assert.ok(Math.hypot(x, z) - 18 > 3, 'the seed is outside the fence'); assert.ok(Math.hypot(x, z) < 45, 'and a short walk away');
    for (const o of IDS) if (o !== id) assert.ok(Math.hypot(x - LAND_SPOTS[o][0], z - LAND_SPOTS[o][1]) > reach.at(-1)! + LAND_SPOTS[o][2].at(-1)! - 1, `${id} and ${o}`);
    for (const p of HOME.places) assert.ok(Math.hypot(p.x - x, p.z - z) > p.r + reach[1], `${id} on ${p.id}`);
  }
});
test('planting costs nothing, once; food makes the tree grow one size at a time and the rest is kept', () => {
  const s: { land?: M.SaveState['land'] } = {}; assert.equal(L.plant(s, 'forest'), true); assert.equal(L.plant(s, 'forest'), false); assert.deepEqual(s.land, { forest: { n: 1, f: 0, t: 0 } });
  assert.equal(L.feed(s, 'canyon', 5, 0), false, 'no tree there'); assert.equal(L.feed(s, 'forest', 9, 0), false); assert.equal(L.feed(s, 'forest', 3, 9e8), true); assert.deepEqual(s.land!.forest, { n: 2, f: 2, t: 9e8 - L.FRUIT_MS }); assert.equal(L.ripeAt(s.land, 'forest'), 9e8, 'the first fruit hangs there at once');
  assert.equal(L.feed(s, 'forest', 1000, 9e8), true); assert.equal(s.land!.forest!.n, 3, 'one size'); assert.equal(s.land!.forest!.f, L.HUNGER[3] - 1);
  assert.equal(L.feed(s, 'forest', 1, 9e8), true); assert.deepEqual([s.land!.forest!.n, s.land!.forest!.f], [L.LAST, 0]); assert.equal(L.feed(s, 'forest', 50, 9e8), false, 'full');
  assert.equal(L.ripeAt({ forest: { n: 1, f: 0, t: 0 } }, 'forest'), Infinity, 'a sprout bears nothing'); assert.ok(L.fruitCount(4) > L.fruitCount(2) && L.fruitCount(1) === 0);
});
test('a tree eats crops, fish and food, the cheapest first; the big button never takes a cooked meal, a potion or more than it needs', () => {
  const bag: Record<string, number> = { carrot: 30, cooked_carrot: 9, lobster: 4, potion: 5, fish_perch: 2, leather: 8, seed_star: 3 }, list = L.foods(M.ITEMS, id => bag[id] ?? 0);
  assert.deepEqual(list.map(f => f.id).sort(), ['carrot', 'cooked_carrot', 'fish_perch', 'lobster']); assert.ok(list.every((f, i) => !i || M.ITEMS[f.id].sell >= M.ITEMS[list[i - 1].id].sell));
  const small = L.meal(list, 10); assert.ok(small.every(f => !f.cooked)); assert.ok(L.worth(small) >= 10 && L.worth(small) < 10 + Math.max(...small.map(f => f.value)));
  assert.deepEqual(L.meal(list, 0), []); const all = L.meal(list, 1e6); assert.deepEqual(all.map(f => f.count), all.map(f => bag[f.id])); assert.ok(L.foodValue(0) === 1 && L.foodValue(26) > L.foodValue(9));
});
test('every fruit is an item, and the tasty creatures drop what they look like', () => {
  for (const id of IDS) { const fruit = M.ITEMS[L.TREES[id].fruit]; assert.ok(fruit && fruit.type === 'food' && fruit.heal! > 0, id); }
  for (const [enemy, food] of [['crab', 'lobster'], ['boar', 'steam_bun'], ['cactus', 'pine_slice']]) assert.ok(LOOT_TABLES[enemy].some(([id]) => id === food), enemy);
  assert.deepEqual(LAND_FRUIT, Object.fromEntries(IDS.map(id => [L.TREES[id].fruit, L.TREES[id].name])), 'the Almanac names the same trees');
  assert.ok(M.ITEMS.cooked_lobster.sell > M.ITEMS.lobster.sell); assert.match(KIT_FILES.land, /land\.glb$/);
});
test('creatures keep off the land and leave it when it grows round them; it is as safe as the village', () => {
  try {
    ownGround.push({ x: 40, z: 0, r: 6 }); assert.ok(onOwnGround(45, 0) && !onOwnGround(47, 0) && onOwnGround(47, 0, 2)); assert.ok(inSafeZone({ x: 41, z: 1 }, 'home')); assert.ok(!inSafeZone({ x: 50, z: 1 }, 'home'));
    assert.equal(keepsOff({ x: 50, z: 0 }, { x: 46.5, z: 0 }), false, 'not in'); assert.equal(keepsOff({ x: 50, z: 0 }, { x: 47.5, z: 0 }), true, 'up to it'); assert.equal(keepsOff({ x: 42, z: 0 }, { x: 43, z: 0 }), true, 'out'); assert.equal(keepsOff({ x: 43, z: 0 }, { x: 42, z: 0 }), false, 'not further in');
  } finally { ownGround.length = 0; }
});
test('decorations stand on the land too, clear of its border and its tree, and are still there after a reload', () => {
  const s = M.newGame(), [x, z] = LAND_SPOTS.forest, id = Object.keys(M.ITEMS).find(k => M.ITEMS[k].type === 'decor')!; s.bag[id] = 4;
  assert.ok(!M.placeDecoration(s, id, x + 4, z), 'wild ground'); s.land = { forest: { n: 1, f: 0, t: 0 } };
  assert.ok(M.placeDecoration(s, id, x + 4, z)); assert.ok(!M.placeDecoration(s, id, x + 5.5, z), 'on the flags'); assert.ok(!M.placeDecoration(s, id, x, z + 1), 'in the trunk'); assert.equal(s.decorations.length, 1);
  assert.deepEqual(again(s).decorations, s.decorations); assert.equal(onLand(s.land, x, z), true); assert.equal(onLand(undefined, x, z), false);
});
const food = { crops: M.CROPS, items: M.ITEMS };
test('a house stands only in a giant tree, once, and takes what it needs; the save keeps it with its hearts', () => {
  const s = M.newGame(), count = (id: string) => M.pantry(s, id), take = (id: string, n: number) => M.usePantry(s, id, n); s.land = { forest: { n: 3, f: 0, t: 0 } };
  s.bag.leather = 7; s.bag.blossom_plum = 4; assert.equal(H.build(s, 'forest', count, take), false, 'too small'); s.land.forest!.n = 4; assert.equal(H.build(s, 'forest', count, take), false, 'one plum short'); assert.equal(count('leather'), 7, 'nothing taken');
  s.bag.blossom_plum = 6; assert.equal(H.build(s, 'forest', count, take), true); assert.deepEqual([count('leather'), count('blossom_plum')], [1, 1]); assert.equal(H.build(s, 'forest', count, take), false, 'one house');
  s.land.forest!.h = { v: 3, d: 20_800 }; assert.deepEqual(again(s).land, s.land);
  assert.deepEqual(parseLand({ forest: { n: 4, f: 0, t: 0, h: { v: 99, d: -5 } } })!.forest!.h, { v: 5, d: 0 }); assert.equal(parseLand({ forest: { n: 3, f: 0, t: 0, h: { v: 2, d: 1 } } })!.forest!.h, undefined, 'no house in a small tree'); assert.ok(!('h' in parseLand({ forest: { n: 4, f: 0, t: 0 } })!.forest!));
});
test('a neighbour wishes for one food a day, never one the garden cannot grow yet, never the same twice running', () => {
  for (const id of IDS) for (const level of [1, 8, 40]) for (let day = 20_800; day < 20_830; day++) {
    const wish = H.wishOf(id, day, level, food), item = M.ITEMS[wish.item]; assert.ok(L.isFood(wish.item, item), wish.item); assert.ok(wish.count >= 1 && wish.count <= 3); assert.ok(wish.energy > item.sell! * wish.count, 'better than the market');
    const crop = (M.CROPS as Record<string, { level: number } | undefined>)[wish.item]; assert.ok(!crop || crop.level <= level, `${wish.item} at level ${level}`); assert.notEqual(wish.item, H.wishOf(id, day + 1, level, food).item);
  }
});
test('granting the wish of the day gives one heart, up to five; presents come with the first and the last, a basket with the third', () => {
  const s = M.newGame(); s.land = { meadow: { n: 4, f: 0, t: 0, h: { v: 0, d: 0 } } }; const take = (id: string, n: number) => M.usePantry(s, id, n), got: unknown[] = [];
  const first = H.wishOf('meadow', 1, 1, food); assert.equal(H.grant(s, 'meadow', 1, first, take), null, 'nothing to give'); assert.ok(H.wishing(s.land.meadow, 1), 'the wish is still open');
  for (let day = 1; day <= 7; day++) { const wish = H.wishOf('meadow', day, 1, food), energy = s.energy; s.bag[wish.item] = wish.count * 2; const done = H.grant(s, 'meadow', day, wish, take)!; got.push([done.hearts, done.gift ?? '']); assert.equal(s.energy, energy + wish.energy); assert.equal(H.grant(s, 'meadow', day, wish, take), null, 'once a day'); }
  assert.deepEqual(got, [[1, 'deco_teddy'], [2, ''], [3, ''], [4, ''], [5, 'deco_rainbow'], [5, ''], [5, '']]);
  const ripe = (v?: number, times = 1) => H.pickings({ n: 4, f: 0, t: 0, ...(v !== undefined && { h: { v, d: 0 } }) }, L.FRUIT_MS * times + 5);
  assert.deepEqual([ripe(undefined, 9), ripe(2, 9), ripe(3, 4), ripe(5, 99), ripe(5, 0)], [1, 1, 4, H.PILED, 0]);
});
test('every neighbour has what it needs: materials, foods and presents that exist, a portrait, and short words in both languages', () => {
  const table: Record<string, string> = { ...VI_PACK, ...VI };
  for (const id of IDS) {
    const f = H.FOLK[id], words = [f.name, f.trait, f.moves, f.thanks, f.best, ...f.chat, ...H.needs(id).map(n => n[2])];
    for (const item of [...H.needs(id).map(n => n[0]), ...f.likes, ...f.gifts]) assert.ok(M.ITEMS[item], item); for (const gift of f.gifts) assert.equal(M.ITEMS[gift].type, 'decor');
    assert.ok(Object.values(LOOT_TABLES).some(loot => loot.some(([item]) => item === f.mat[0])), `${f.mat[0]} drops somewhere`); assert.ok(existsSync(new URL(`../public/assets/icons/folk/${f.who}.webp`, import.meta.url)), f.who);
    for (const text of words) { assert.ok(table[text], `no Vietnamese for "${text}"`); assert.ok(text.length <= 90 && table[text].length <= 90, text); }
  }
  const noon = new Date(2026, 11, 26, 12), night = new Date(2026, 11, 26, 23, 59), next = new Date(2026, 11, 27, 0, 1); assert.equal(H.today(noon), H.today(night)); assert.equal(H.today(next), H.today(noon) + 1, 'a new wish at midnight');
});
test('what the land is called is there in Vietnamese, and its lines keep their numbers', () => {
  const table: Record<string, string> = { ...VI_PACK, ...VI_STORY, ...VI };
  for (const text of [...Object.keys(VI), 'Plant the seed', 'Feed the tree', 'Pick the fruit', 'A glowing seed', 'YOUR LAND', 'NEW LAND', ...L.SIZES.slice(1), ...IDS.flatMap(id => [L.TREES[id].name, L.TREES[id].land, M.ITEMS[L.TREES[id].fruit].name])]) {
    assert.ok(table[text], `no Vietnamese for "${text}"`); assert.deepEqual(table[text].match(/\{\w+\}/g)?.sort(), text.match(/\{\w+\}/g)?.sort(), text);
  }
});
