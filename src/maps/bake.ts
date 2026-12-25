import { zoneAt } from '../environments.ts';
import { HOME } from './home.ts';
import { offHand } from '../hand.ts';
import type { Dot, MapData, MapPlace } from './types.ts';

/** The map painted once into 1 m squares: bits 0-2 the region, then what lies there. */
export const MAP_SIZE = 296, MAP_HALF = MAP_SIZE / 2;
export const REGION_IDS = ['home', 'forest', 'meadow', 'swamp', 'canyon'] as const;
export const WATER = 8, WALL = 16, ROAD = 32;
/**
 * One round piece of the river, a hedge or a cliff. (nx, nz) points across the line it belongs to: whatever ends up inside is
 * pushed out that way, to the side it is on (world.ts resolveOverlap). Water and `soft` hedges stop walking but no shot; a
 * cliff stops both.
 */
export interface Solid { x: number; z: number; r: number; nx: number; nz: number; water?: true; soft?: true }
interface Bit { x0: number; z0: number; x1: number; z1: number; line: Dot[] }
export interface BakedMap {
  data: MapData; grid: Uint8Array; solids: Solid[];
  /** The roads and the waters cut into short pieces with their boxes, for quick distances. */
  roadBits: Bit[]; riverBits: Bit[]; creekBits: Bit[];
  river: Dot[]; creek: Dot[]; roads: { id: string; line: Dot[] }[]; walls: { low: boolean; cliff: boolean; half: number; line: Dot[] }[];
}

/** A smooth curve through the points (Catmull-Rom), about `step` metres between samples. */
export function curve(line: readonly Dot[], step = 1): Dot[] {
  const out: Dot[] = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[Math.max(0, i - 1)], b = line[i], c = line[i + 1], d = line[Math.min(line.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    const at = (k: 0 | 1, t: number) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    for (let s = 0; s < n; s++) out.push([at(0, s / n), at(1, s / n)]);
  }
  out.push(line[line.length - 1]); return out;
}
/** Metres from a point to a line. */
export function lineDistance(line: readonly Dot[], x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ex = x - ax - dx * t, ez = z - az - dz * t;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best);
}
function bits(line: Dot[]): Bit[] {
  const out: Bit[] = [];
  for (let i = 0; i < line.length - 1; i += 10) { const l = line.slice(i, i + 11), xs = l.map(p => p[0]), zs = l.map(p => p[1]); out.push({ x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), line: l }); }
  return out;
}
/** Metres to the nearest of the pieces, or `cap` when all are further. */
function nearest(list: readonly Bit[], x: number, z: number, cap: number) {
  let d = cap;
  for (const b of list) if (Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1) < d) d = Math.min(d, lineDistance(b.line, x, z));
  return d;
}
/** The line cut into pieces `step` apart, each with the direction across it. */
function beads(line: readonly Dot[], step: number, each: (x: number, z: number, nx: number, nz: number) => void) {
  let left = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, l = Math.hypot(dx, dz); if (!l) continue;
    for (; left < l; left += step) each(ax + dx * left / l, az + dz * left / l, -dz / l, dx / l);
    left -= l;
  }
}
/** How far past the water line the bank stops a walker (as at a pond, swim-rules.ts SWIM.lip). */
const LIP = .15;

export function bakeMap(data: MapData): BakedMap {
  const river = curve(data.river.line), creek = data.creek ? curve(data.creek.line) : [], roads = data.roads.map(r => ({ id: r.id, line: curve(r.line) })), solids: Solid[] = [];
  const walls = data.walls.map(w => ({ low: !!w.low, cliff: !!w.cliff, half: w.cliff ? w.low ? 1 : 1.25 : .75, line: curve(w.line) }));
  for (const [line, width] of [[river, data.river.width], [creek, data.creek?.width ?? 0]] as const) beads(line, 1.2, (x, z, nx, nz) => {
    const r = width / 2 + LIP; if (!data.crossings.some(c => Math.hypot(c.x - x, c.z - z) < c.half + r)) solids.push({ x, z, r, nx, nz, water: true });
  });
  for (const w of walls) beads(w.line, .9, (x, z, nx, nz) => solids.push(w.cliff ? { x, z, r: w.half, nx, nz } : { x, z, r: w.half, nx, nz, soft: true }));
  const grid = new Uint8Array(MAP_SIZE * MAP_SIZE), p = { x: 0, z: 0 };
  for (let j = 0, o = 0; j < MAP_SIZE; j++) for (let i = 0; i < MAP_SIZE; i++) { p.x = i - MAP_HALF + .5; p.z = j - MAP_HALF + .5; grid[o++] = REGION_IDS.indexOf(zoneAt(p)); }
  const stamp = (x: number, z: number, r: number, bit: number) => {
    for (let j = Math.max(0, Math.floor(z - r + MAP_HALF)); j <= Math.min(MAP_SIZE - 1, z + r + MAP_HALF); j++) for (let i = Math.max(0, Math.floor(x - r + MAP_HALF)); i <= Math.min(MAP_SIZE - 1, x + r + MAP_HALF); i++)
      if (Math.hypot(i - MAP_HALF + .5 - x, j - MAP_HALF + .5 - z) < r) grid[j * MAP_SIZE + i] |= bit;
  };
  for (const s of solids) stamp(s.x, s.z, s.r, s.water ? WATER : WALL);
  for (const r of roads) beads(r.line, .8, (x, z) => stamp(x, z, data.roadWidth / 2, ROAD));
  for (const [x, z, r] of data.ponds) stamp(x, z, r, WATER);
  return { data, grid, solids, river, creek, roads, walls, roadBits: roads.flatMap(r => bits(r.line)), riverBits: bits(river), creekBits: bits(creek) };
}
let baked: BakedMap | undefined;
/** The home world's map, painted on first use (a few milliseconds). */
export const homeMap = () => baked ??= bakeMap(HOME);
/** The square a point lies in (0 beyond the edge). */
export function cellAt(x: number, z: number, map = homeMap()) {
  const i = Math.floor(x + MAP_HALF), j = Math.floor(z + MAP_HALF);
  return i < 0 || j < 0 || i >= MAP_SIZE || j >= MAP_SIZE ? 0 : map.grid[j * MAP_SIZE + i];
}
/** Metres to the river or the creek: 0 at the water line, at most `cap`. */
export const bankDistance = (x: number, z: number, map = homeMap(), cap = 12) => Math.min(nearest(map.riverBits, x, z, cap + 3) - map.data.river.width / 2, nearest(map.creekBits, x, z, cap + 3) - (map.data.creek?.width ?? 0) / 2, cap);
/** Metres to the middle of the nearest road, at most `cap` (a small one is much quicker). */
export const roadDistance = (x: number, z: number, map = homeMap(), cap = Infinity) => nearest(map.roadBits, x, z, cap);
/** The named place a point is in: places win over regions in the banner and on the map. */
export function namedPlace(x: number, z: number, data: MapData = HOME): MapPlace | undefined {
  for (const p of data.places) if (Math.hypot(x - p.x, z - p.z) < p.r) return p; // asked every frame: nothing is made
  return undefined;
}
/** Something saved long ago may lie where water, a hedge or a cliff is now: the nearest spot beside it (the save keeps its own numbers). */
export function besideWalls(x: number, z: number, clear = .9, map = homeMap()): { x: number; z: number } {
  for (let pass = 0; pass < 8; pass++) {
    let hit = false;
    for (const s of map.solids) if (Math.hypot(x - s.x, z - s.z) < s.r + clear) { const d = (x - s.x) * s.nx + (z - s.z) * s.nz, go = (d < 0 ? -1 : 1) * (s.r + clear + .02) - d; x += s.nx * go; z += s.nz * go; hit = true; }
    for (const [px, pz, pr] of map.data.ponds) { const d = Math.hypot(x - px, z - pz) || .01, r = pr + LIP + clear; if (d < r) { x = px + (x - px) / d * (r + .02); z = pz + (z - pz) / d * (r + .02); hit = true; } }
    if (!hit) break;
  }
  return { x, z };
}
/** A pet or a dog at rest beside the explorer never sits in a hedge or in the stone hand (they follow straight and catch up, so they are never shut out). */
export function offHedge(p: { x: number; z: number }) { offHand(p); if (cellAt(p.x, p.z) & WALL) { const q = besideWalls(p.x, p.z, .3); p.x = q.x; p.z = q.z; } }
/** No river and no hedge on the straight way between two points (looked up in the grid, a step a metre). */
export function clearWay(ax: number, az: number, bx: number, bz: number, map = homeMap()) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az));
  for (let i = 1; i < n; i++) if (cellAt(ax + (bx - ax) * i / n, az + (bz - az) * i / n, map) & (WATER | WALL)) return false;
  return true;
}
