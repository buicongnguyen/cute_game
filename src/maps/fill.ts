import { zoneAt } from '../environments.ts';
import type { DecorPlacement } from '../biomes.ts';
import { bankDistance, homeMap, lineDistance, roadDistance, type BakedMap } from './bake.ts';

/**
 * The scenery of the home world as the map asks for it. What stood in the wilds before the map stays where it was; the
 * map only takes pieces away (water, roads, places). The forest is planted anew: each tree is decided by its own small
 * square and nothing else, so a new place takes the trees inside it and moves none.
 */
const TAU = Math.PI * 2;
/** 0..1 from whole numbers, the same on every machine. */
export function dice(a: number, b: number, c: number) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
/** Soft hills of 0..1 about `size` metres across: groves and glades. */
function drift(x: number, z: number, size: number, seed: number) {
  const u = x / size, v = z / size, i = Math.floor(u), j = Math.floor(v), s = (t: number) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), n = (p: number, q: number) => dice(p, q, seed);
  return (n(i, j) * (1 - a) + n(i + 1, j) * a) * (1 - b) + (n(i, j + 1) * (1 - a) + n(i + 1, j + 1) * a) * b;
}
/** In the thick forest a creature's clearing is 3.4 m instead of 4.5: it wanders 2 m, so it still never brushes a trunk. */
const TIGHT = .75;
const near = (p: { x: number; z: number }, x: number, z: number) => Math.hypot(x - p.x, z - p.z);

export interface FillContext {
  /** False where something already stands (buildings, ponds). */
  free: (x: number, z: number, r: number) => boolean;
  /** True where a creature needs its clearing (biomes.ts CLEARING). */
  cleared: (type: string, x: number, z: number, tight?: number) => boolean;
  map?: BakedMap;
}
/** Does random scenery of this size fit here: off the road, out of the water and the walls, outside the places? */
function openGround(map: BakedMap, x: number, z: number, block: boolean) {
  if (map.data.places.some(p => near(p, x, z) < (p.clear ?? p.r))) return false;
  if (roadDistance(x, z, map) < (block ? 4 : 2)) return false;
  if (bankDistance(x, z, map) < (block ? 2 : 1) || map.data.ponds.some(p => Math.hypot(x - p[0], z - p[1]) < p[2] + .5)) return false;
  return !map.walls.some(w => lineDistance(w.line, x, z) < w.half + .75);
}

function forest({ free, cleared }: FillContext, map: BakedMap): DecorPlacement[] {
  const out: DecorPlacement[] = [];
  const add = (type: string, x: number, z: number, turn: number, scale: number, radius = 0) => out.push({ type, x, z, y: 0, rotation: turn * TAU, scale, radius: radius * scale });
  const inside = (x: number, z: number) => { const d = Math.hypot(x, z); return d > 20.5 && d < 145 && zoneAt({ x, z }) === 'forest'; };
  // Tall pieces: one square, one tree at most. Thick groves, open glades between them, an avenue along the road.
  const T = 3.1, spot = (i: number, j: number): [number, number] => [(i + .5 + (dice(i, j, 1) - .5) * .9) * T, (j + .5 + (dice(i, j, 2) - .5) * .9) * T];
  // Two spots closer than a walker needs: the one with the lower throw stays bare. Only the squares next door are asked, so this stays local.
  const crowded = (i: number, j: number, x: number, z: number) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const [ox, oz] = spot(i + a, j + b); if (Math.hypot(ox - x, oz - z) < 2.2 && dice(i + a, j + b, 7) > dice(i, j, 7)) return true; } return false; };
  for (let i = -46; i < 0; i++) for (let j = -34; j < 34; j++) {
    const [x, z] = spot(i, j);
    if (!inside(x, z) || !inside(x, Math.abs(z) + 1)) continue;
    const road = roadDistance(x, z, map), grove = drift(x, z, 17, 7), hunting = Math.hypot(x + 30, z) < 11; // the neighbours' hunting ground stays open
    const chance = hunting ? .2 : road < 12 && grove > .12 ? 1 : grove > .5 ? .92 : grove > .34 ? .6 : .08;
    if (dice(i, j, 3) > chance || crowded(i, j, x, z)) continue;
    // South of a road the crowns would stand before the explorer: they keep further off.
    if (!openGround(map, x, z, true) || roadDistance(x, z - 2, map) < 4.2) continue;
    const pine = drift(x + 200, z, 23, 11) > .5 ? .8 : .22, kind = dice(i, j, 4), big = dice(i, j, 5), turn = dice(i, j, 6);
    if (kind > .93) { if (free(x, z, .6) && !cleared('rock', x, z, TIGHT)) add('rock', x, z, turn, 1 + big * .9, .35); continue; }
    const type = kind < pine * .93 ? 'tree_pine' : 'tree_round', scale = .95 + big * big * (road > 9 && grove > .5 ? .85 : .4);
    if (free(x, z, .8) && !cleared(type, x, z, TIGHT)) add(type, x, z, turn, scale, type === 'tree_pine' ? .45 : .55);
  }
  // Undergrowth: ferns and toadstools in the shade, flowers and grass in the glades.
  const U = 2.7;
  for (let i = -55; i < 0; i++) for (let j = -40; j < 40; j++) {
    const x = (i + .5 + (dice(i, j, 21) - .5) * .8) * U, z = (j + .5 + (dice(i, j, 22) - .5) * .8) * U;
    if (!inside(x, z) || dice(i, j, 23) > .62) continue;
    const grove = drift(x, z, 17, 7), k = dice(i, j, 24), type = grove > .42 ? k < .34 ? 'fern' : k < .5 ? 'toadstools' : k < .62 ? 'bush' : k < .66 ? 'log' : 'tuft' : k < .3 ? 'flowers' : k < .36 ? 'bush' : k < .4 ? 'toadstools' : 'tuft';
    if (openGround(map, x, z, type === 'bush' || type === 'log') && free(x, z, .4) && !cleared(type, x, z)) add(type, x, z, dice(i, j, 25), .8 + dice(i, j, 26) * .55);
  }
  return out;
}

/** `kept`: the frozen pieces of the village, the other wilds and the rim. */
export function homeScenery(kept: readonly DecorPlacement[], context: FillContext): DecorPlacement[] {
  const map = context.map ?? homeMap(), stays = kept.filter(p => { const d = Math.hypot(p.x, p.z); return d < 18 || d > 148 || openGround(map, p.x, p.z, p.radius > 0) && !(p.radius && context.cleared(p.type, p.x, p.z)); });
  return [...stays, ...forest(context, map)];
}
