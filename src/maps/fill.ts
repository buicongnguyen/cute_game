import { zoneAt } from '../environments.ts';
import type { DecorPlacement } from '../biomes.ts';
import { HEDGE, homeMap, lineDistance, roadDistance, type BakedMap } from './bake.ts';
import type { MapPlace } from './types.ts';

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
/** Does random scenery of this size fit here: off the road, out of the water and the hedges, outside the places? */
function openGround(map: BakedMap, x: number, z: number, block: boolean) {
  if (map.data.places.some(p => near(p, x, z) < (p.clear ?? p.r))) return false;
  if (roadDistance(x, z, map) < (block ? 4 : 2)) return false;
  if (lineDistance(map.river, x, z) < map.data.river.width / 2 + (block ? 2 : 1)) return false;
  return !map.hedges.some(h => lineDistance(h.line, x, z) < HEDGE);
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

/** A place's own pieces: what the map names, then its ground cover from a stream seeded by the id. */
function dress(p: MapPlace, map: BakedMap): DecorPlacement[] {
  const out: DecorPlacement[] = (p.props ?? []).map(([type, dx, dz, turn = 0, scale = 1, solid = 0]) => ({ type, x: p.x + dx, z: p.z + dz, y: 0, rotation: turn / 360 * TAU, scale, radius: solid }));
  const seed = [...p.id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261); let n = 0;
  for (const [type, count, from, to] of p.cover ?? []) for (let i = 0; i < count; i++, n++) {
    const a = dice(seed, n, 1) * TAU, d = Math.sqrt(from * from + dice(seed, n, 2) * (to * to - from * from)), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
    if (roadDistance(x, z, map) < 2 || lineDistance(map.river, x, z) < 3 || out.some(o => near(o, x, z) < o.radius + .5)) continue;
    out.push({ type, x, z, y: 0, rotation: dice(seed, n, 3) * TAU, scale: .8 + dice(seed, n, 4) * .5, radius: 0 });
  }
  return out;
}

/** Hedges, crossings and places, as pieces of scenery (they batch, fade and cast shadows like the rest). */
export function builtPieces(map: BakedMap): DecorPlacement[] {
  const out: DecorPlacement[] = [];
  map.hedges.forEach((h, row) => {
    const l = h.line, long: number[] = [0]; for (let i = 1; i < l.length; i++) long.push(long[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    const total = long[long.length - 1], n = Math.max(1, Math.round(total / 2.95)), at = (d: number) => { let i = 1; while (i < l.length - 1 && long[i] < d) i++; const t = (d - long[i - 1]) / (long[i] - long[i - 1] || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; };
    for (let k = 0; k < n; k++) {
      const [ax, az] = at(total * k / n), [bx, bz] = at(total * (k + 1) / n), x = (ax + bx) / 2, z = (az + bz) / 2, w = Math.hypot(bx - ax, bz - az) || 1;
      // The hedge's colliders come with the map (bake.ts), so these pieces carry no radius.
      out.push({ type: h.low ? 'thicket_low' : 'thicket', x, z, y: 0, rotation: Math.atan2(az - bz, bx - ax), scale: 1.02, radius: 0 });
      // Flowers and toadstools at its feet, on both sides.
      for (const side of [-1, 1]) for (let f = 0; f < 2; f++) { const r = dice(row * 100 + k, f, side + 40), s = side * (1.05 + r * .4), t = (f + r - .75) * 1.3; out.push({ type: dice(k, f, side + 50) < .62 ? 'flowers' : 'toadstools', x: x + (bx - ax) / w * t - (bz - az) / w * s, z: z + (bz - az) / w * t + (bx - ax) / w * s, y: 0, rotation: r * TAU, scale: .9 + r * .4, radius: 0 }); }
    }
  });
  for (const c of map.data.crossings) {
    let best = 1; map.river.forEach((p, i) => { if (Math.hypot(p[0] - c.x, p[1] - c.z) < Math.hypot(map.river[best][0] - c.x, map.river[best][1] - c.z)) best = i; });
    const a = map.river[best - 1], b = map.river[Math.min(map.river.length - 1, best + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = (b[1] - a[1]) / l, az = (a[0] - b[0]) / l; // straight across the water
    if (c.look === 'bridge') {
      out.push({ type: 'bridge_wood', x: c.x, z: c.z, y: 0, rotation: Math.atan2(-az, ax), scale: 1, radius: 0 });
    } else for (let k = -2; k <= 2; k++) for (const s of [-.75, .75]) out.push({ type: 'stone_step', x: c.x + ax * k * 1.25 - az * (s + (k & 1) * .3), z: c.z + az * k * 1.25 + ax * (s + (k & 1) * .3), y: .03, rotation: k * 1.7 + s, scale: 1.7, radius: 0 });
  }
  for (const p of map.data.places) out.push(...dress(p, map));
  return out;
}

/** `kept`: the frozen pieces of the village, the other wilds and the rim. */
export function homeScenery(kept: readonly DecorPlacement[], context: FillContext): DecorPlacement[] {
  const map = context.map ?? homeMap(), stays = kept.filter(p => { const d = Math.hypot(p.x, p.z); return d < 18 || d > 148 || openGround(map, p.x, p.z, p.radius > 0) && !(p.radius && context.cleared(p.type, p.x, p.z)); });
  return [...stays, ...forest(context, map), ...builtPieces(map).filter(p => p.type !== 'toadstools' || !context.cleared(p.type, p.x, p.z))];
}

/** The posts of a gate and a bridge block, the way between them does not: [east, south, radius] before turning. */
const POSTS: Record<string, readonly (readonly [number, number, number])[]> = {
  log_gate: [[-3.04, 0, .62], [3.04, 0, .62]],
  bridge_wood: [[-3.7, -1.9, .25], [3.7, -1.9, .25], [-3.7, 1.9, .25], [3.7, 1.9, .25]],
};
export function posts(decor: readonly DecorPlacement[]) {
  return decor.flatMap(p => (POSTS[p.type] ?? []).map(([dx, dz, r]) => ({ x: p.x + dx * Math.cos(p.rotation) + dz * Math.sin(p.rotation), z: p.z - dx * Math.sin(p.rotation) + dz * Math.cos(p.rotation), r })));
}
