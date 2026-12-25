import type { DecorKind, DecorPlacement } from '../biomes.ts';
import type { BakedMap } from './bake.ts';
import type { PlaceDress } from './types.ts';

/**
 * Walls, crossings and the pieces of the named places, as scenery: they batch, fade, cast shadows and block like the rest.
 * Loaded after Start (features/home-map.ts), so nothing here is imported by start code, and what it needs from there is
 * handed in (`Tools`).
 */
export interface Tools {
  roadDistance: typeof import('./bake.ts').roadDistance; bankDistance: typeof import('./bake.ts').bankDistance;
}
/** The models of places-west.glb and places-land.glb. `hides`: see biomes.ts DecorKind. */
export const PLACE_DECOR: Record<string, DecorKind> = {
  ...Object.fromEntries(['tree_heart', 'thicket_low', 'tent_camp', 'campfire', 'lantern_post', 'signpost', 'stump_seat', 'cart_broken', 'bear_den', 'shell_big', 'reed_totem', 'mushroom_giant_a', 'mushroom_giant_b', 'cliff_corner', 'lily_big'].map(name => [name, { kit: 'places' } as DecorKind])),
  bridge_wood: { kit: 'places', hides: 0 }, boardwalk: { kit: 'places', hides: 0 }, thicket: { kit: 'places', hides: 1 }, log_gate: { kit: 'places', hides: 1.7 },
  cliff: { kit: 'places', hides: 2 }, cliff_low: { kit: 'places', hides: 0 }, red_arch: { kit: 'places', hides: 2.6 }, stone_step: { kit: 'scenery' },
};
/** Stand-ins at the size of the models, for a file that does not come: [colour, tapered post (1) or box (0), x, y, z, width, height, depth]. */
type Block = readonly [color: string, round: 0 | 1, x: number, y: number, z: number, w: number, h: number, d: number];
const WOOD = '#a8683a', LEAF = '#2f9a3c', CLAY = '#e0793c', SAND = '#ffc868', LAMP = '#ffb838';
export const STAND_INS: Record<string, readonly Block[]> = {
  bridge_wood: [['#c97b38', 0, 0, .06, 0, 8.2, .12, 3.6], [WOOD, 0, 0, .7, -1.95, 8, .16, .16], [WOOD, 0, 0, .7, 1.95, 8, .16, .16]],
  boardwalk: [['#c97b38', 0, 0, .06, 0, 4, .12, 2.4]], stone_step: [['#c8bca8', 1, 0, .03, 0, .8, .07, .6]],
  tree_heart: [['#8a4a26', 1, 0, 2, 0, 2.5, 4, 2.5], ['#5fc832', 1, 0, 5.2, -.6, 6.6, 3.4, 4.8]],
  thicket: [[LEAF, 0, 0, 1, 0, 3.05, 2, 1.5]], thicket_low: [[LEAF, 0, 0, .45, 0, 3.05, .9, 1.5]],
  tent_camp: [['#ff6a1c', 1, 0, 1.1, 0, 3.6, 2.2, 2.8]], campfire: [['#5e3120', 1, 0, .25, 0, 1.5, .5, 1.5]], stump_seat: [['#8a4a26', 1, 0, .25, 0, 1.15, .5, 1.15]],
  lantern_post: [[WOOD, 1, 0, 1, 0, .24, 2, .24], [LAMP, 0, .4, 1.5, 0, .36, .5, .36]], signpost: [[WOOD, 1, 0, 1, 0, .24, 2, .24], [WOOD, 0, 0, 1.7, 0, 1.3, .4, .12]],
  log_gate: [['#8a4a26', 1, -2.34, 1.3, 0, 1, 2.6, 1], ['#8a4a26', 1, 2.34, 1.3, 0, 1, 2.6, 1], ['#8a4a26', 0, 0, 2.7, 0, 6, .7, .9]],
  cliff: [[CLAY, 0, 0, 1.4, 0, 4, 2.8, 2.4], [SAND, 0, 0, 2.9, 0, 4, .3, 2]], cliff_low: [[CLAY, 0, 0, .4, 0, 4, .8, 2], [SAND, 0, 0, .9, 0, 4, .2, 1.7]], cliff_corner: [[CLAY, 1, 0, 1.6, 0, 2.4, 3.2, 2.4]],
  red_arch: [[CLAY, 1, -2, 2, 2.95, 1.8, 4, 1.8], [CLAY, 1, 2, 2, -2.95, 1.8, 4, 1.8]], cart_broken: [[WOOD, 0, 0, .9, 0, 2.6, 1.2, 1.6]], bear_den: [[CLAY, 1, 0, 1.9, -.4, 5.6, 3.8, 4.6]],
  shell_big: [['#14936f', 1, 0, .95, 0, 4.6, 1.9, 4.6]], lily_big: [['#4fbf3a', 1, 0, .08, 0, 2, .1, 2]], reed_totem: [['#3e9e4a', 1, 0, 1.1, 0, .7, 2.2, .7]],
  mushroom_giant_a: [['#f4ead8', 1, 0, 1.2, 0, 1.1, 2.4, 1.1], ['#e8443a', 1, 0, 3.4, -.5, 4, 2, 4]], mushroom_giant_b: [['#f4ead8', 1, -.35, 1, 0, .9, 2, .9], ['#ff8a14', 1, -.35, 2.6, 0, 3, 1.4, 3]],
};
/** The posts of a gate, an arch and a bridge block, the way between them does not: [east, south, radius] before turning. */
const POSTS: Record<string, readonly (readonly [number, number, number])[]> = {
  log_gate: [[-3.04, 0, .62], [3.04, 0, .62]], red_arch: [[-2, 2.95, .95], [2, -2.95, .95]],
  bridge_wood: [[-3.7, -1.9, .25], [3.7, -1.9, .25], [-3.7, 1.9, .25], [3.7, 1.9, .25]],
};

const TAU = Math.PI * 2, near = (p: { x: number; z: number }, x: number, z: number) => Math.hypot(x - p.x, z - p.z);
/** 0..1 from whole numbers, the same on every machine (as in fill.ts). */
function dice(a: number, b: number, c: number) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
const seedOf = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

/** A place's own pieces: what home-dress.ts names, then its ground cover from a stream seeded by the id. */
function dress(p: { id: string; x: number; z: number }, look: PlaceDress, map: BakedMap, { roadDistance, bankDistance }: Tools): DecorPlacement[] {
  const pond = (x: number, z: number, more = 0) => map.data.ponds.some(q => Math.hypot(x - q[0], z - q[1]) < q[2] + more);
  // Lily pads float: on a pond at the height of its water (world.ts makePond), on the creek just over it.
  const out: DecorPlacement[] = (look.props ?? []).map(([type, dx, dz, turn = 0, scale = 1, solid = 0]) => ({ type, x: p.x + dx, z: p.z + dz, y: type === 'lily_big' && pond(p.x + dx, p.z + dz) ? .27 : 0, rotation: turn / 360 * TAU, scale, radius: solid }));
  const seed = seedOf(p.id); let n = 0;
  for (const [type, count, from, to] of look.cover ?? []) for (let i = 0; i < count; i++, n++) {
    const a = dice(seed, n, 1) * TAU, d = Math.sqrt(from * from + dice(seed, n, 2) * (to * to - from * from)), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
    if (roadDistance(x, z, map) < 2 || bankDistance(x, z, map) < .5 || pond(x, z, .5) || out.some(o => near(o, x, z) < o.radius + .5)) continue;
    out.push({ type, x, z, y: 0, rotation: dice(seed, n, 3) * TAU, scale: .8 + dice(seed, n, 4) * .5, radius: 0 });
  }
  return out;
}

/** Everything the map builds: its hedges and cliffs, crossings and places. `homes`: toadstools keep 8 m from the creatures they look like (biomes.ts LOOKALIKES). */
export function placePieces(map: BakedMap, looks: Readonly<Record<string, PlaceDress>>, tools: Tools, homes: readonly { type?: string; x: number; z: number }[] = []) {
  const out: DecorPlacement[] = [], add = (type: string, x: number, z: number, rotation: number, scale = 1, y = 0) => out.push({ type, x, z, y, rotation, scale, radius: 0 });
  map.walls.forEach((w, row) => {
    const l = w.line, long: number[] = [0]; for (let i = 1; i < l.length; i++) long.push(long[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    const total = long[long.length - 1], tile = w.cliff ? 3.9 : 2.95, n = Math.max(1, Math.round(total / tile));
    const at = (d: number) => { let i = 1; while (i < l.length - 1 && long[i] < d) i++; const t = (d - long[i - 1]) / (long[i] - long[i - 1] || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; };
    let was = 0;
    for (let k = 0; k < n; k++) {
      const [ax, az] = at(total * k / n), [bx, bz] = at(total * (k + 1) / n), x = (ax + bx) / 2, z = (az + bz) / 2, long1 = Math.hypot(bx - ax, bz - az) || 1, turn = Math.atan2(az - bz, bx - ax);
      // The colliders come with the map (bake.ts), so these pieces carry no radius.
      if (w.cliff) {
        add(w.low ? 'cliff_low' : 'cliff', x, z, turn + (dice(row, k, 60) < .5 && !w.low ? Math.PI : 0), long1 / 4 * 1.04);
        // A round stack closes the ends of a high cliff and every sharp turn.
        if (!w.low && (!k || Math.abs(Math.atan2(Math.sin(turn - was), Math.cos(turn - was))) > .3)) add('cliff_corner', ax, az, dice(row, k, 61) * TAU, 1 + dice(row, k, 62) * .12);
        if (!w.low && k === n - 1) add('cliff_corner', bx, bz, row, 1.08);
      } else add(w.low ? 'thicket_low' : 'thicket', x, z, turn, 1.02);
      was = turn;
      // Flowers and toadstools at a hedge's feet, dry bushes and pebbles at a cliff's, on both sides.
      for (const side of [-1, 1]) for (let f = 0; f < (w.cliff ? 1 : 2); f++) {
        const r = dice(row * 100 + k, f, side + 40), s = side * (w.half + .3 + r * .4), t = (f + r - .75) * 1.3, pick = dice(k, f, side + 50) < .62;
        out.push({ type: w.cliff ? pick ? 'pebbles' : 'dry_bush' : pick ? 'flowers' : 'toadstools', x: x + (bx - ax) / long1 * t - (bz - az) / long1 * s, z: z + (bz - az) / long1 * t + (bx - ax) / long1 * s, y: 0, rotation: r * TAU, scale: .9 + r * .4, radius: 0 });
      }
    }
  });
  for (const c of map.data.crossings) {
    // Straight across whichever water it crosses.
    let a = map.river[0], b = map.river[1], best = Infinity;
    for (const line of [map.river, map.creek]) line.forEach((p, i) => { const d = Math.hypot(p[0] - c.x, p[1] - c.z); if (d < best && i > 0) { best = d; a = line[i - 1]; b = line[Math.min(line.length - 1, i + 1)]; } });
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = (b[1] - a[1]) / l, az = (a[0] - b[0]) / l, turn = Math.atan2(-az, ax);
    if (c.look === 'bridge') add('bridge_wood', c.x, c.z, turn);
    else if (c.look === 'boards') for (const s of [-2, 2]) add('boardwalk', c.x + ax * s, c.z + az * s, turn);
    else for (let k = -2; k <= 2; k++) for (const s of [-.75, .75]) add('stone_step', c.x + ax * k * 1.25 - az * (s + (k & 1) * .3), c.z + az * k * 1.25 + ax * (s + (k & 1) * .3), k * 1.7 + s, 1.7, .03);
  }
  for (const p of map.data.places) if (looks[p.id]) out.push(...dress(p, looks[p.id], map, tools));
  const pieces = out.filter(p => p.type !== 'toadstools' || !homes.some(h => /^mush/.test(h.type ?? '') && near(h, p.x, p.z) < 8));
  const posts = pieces.flatMap(p => (POSTS[p.type] ?? []).map(([dx, dz, r]) => ({ x: p.x + dx * Math.cos(p.rotation) + dz * Math.sin(p.rotation), z: p.z - dx * Math.sin(p.rotation) + dz * Math.cos(p.rotation), r })));
  return { pieces, posts };
}
