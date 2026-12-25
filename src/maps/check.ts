import { zoneAt } from '../environments.ts';
import { bakeMap, lineDistance, MAP_HALF, MAP_SIZE, WALL, WATER, type BakedMap } from './bake.ts';
import type { SpawnRow } from './home-spawns.ts';
import type { MapData } from './types.ts';

/** What is wrong with a map, in words; an empty list means it can be played. tests/home-map.test.ts runs it over the home world. */
export function mapProblems(data: MapData, creatures: readonly SpawnRow[], map: BakedMap = bakeMap(data)): string[] {
  const out: string[] = [], seen = new Set<string>(), gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  for (const id of [...data.places, ...data.roads].map(p => p.id)) { if (seen.has(id)) out.push(`${id}: the id is used twice`); seen.add(id); }
  data.places.forEach((p, i) => {
    for (const q of data.places.slice(i + 1)) if (gap(p, q) < p.r + q.r) out.push(`${p.id} overlaps ${q.id}`);
    for (const a of data.arenas) if (gap(p, a) < p.r + a.r) out.push(`${p.id} lies in the mode arena at ${a.x}, ${a.z}`);
    if (Math.hypot(p.x, p.z) < 18 + p.r && p.clear !== 0) out.push(`${p.id} reaches into the village and its beds`);
    if (zoneAt(p) !== p.region) out.push(`${p.id} stands in ${zoneAt(p)}, not in ${p.region}`);
  });
  for (const s of map.solids) for (const a of data.arenas) if (gap(s, a) < a.r) { out.push(`water or a wall in the mode arena at ${a.x}, ${a.z}`); break; }
  for (const c of data.crossings) if (Math.min(lineDistance(map.river, c.x, c.z), lineDistance(map.creek, c.x, c.z)) > 1) out.push(`${c.id} is not on the water`);
  // Where a walker from the south gate can get to, square by square.
  const open = new Uint8Array(MAP_SIZE * MAP_SIZE), at = (x: number, z: number) => Math.floor(z + MAP_HALF) * MAP_SIZE + Math.floor(x + MAP_HALF), queue = [at(0, 20)]; open[queue[0]] = 1;
  while (queue.length) {
    const o = queue.pop()!, i = o % MAP_SIZE;
    for (const n of [i > 0 ? o - 1 : -1, i < MAP_SIZE - 1 ? o + 1 : -1, o - MAP_SIZE, o + MAP_SIZE]) if (n >= 0 && n < open.length && !open[n] && !(map.grid[n] & (WATER | WALL)) && Math.hypot(n % MAP_SIZE - MAP_HALF + .5, Math.floor(n / MAP_SIZE) - MAP_HALF + .5) < 147) { open[n] = 1; queue.push(n); }
  }
  // A place's middle may be a pond: then its shore counts.
  const shore = (p: { x: number; z: number; r: number }) => data.ponds.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2]) ? Array.from({ length: 12 }, (_, k) => at(p.x + Math.cos(k / 6 * Math.PI) * (p.r - .5), p.z + Math.sin(k / 6 * Math.PI) * (p.r - .5))) : [at(p.x, p.z)];
  for (const p of data.places) if (!shore(p).some(o => open[o])) out.push(`${p.id} cannot be reached from the village`);
  for (const c of data.crossings) if (!open[at(c.x, c.z)]) out.push(`${c.id} cannot be crossed`);
  map.roads.forEach(({ id, line }, i) => {
    if (line.some(([x, z]) => Math.hypot(x, z) > 18 && !open[at(x, z)])) out.push(`the road ${id} runs through water or a wall`);
    const to = data.places.find(p => p.id === data.roads[i].to), end = line[line.length - 1];
    if (!to || Math.hypot(end[0] - to.x, end[1] - to.z) > to.r) out.push(`the road ${id} does not end at a place`);
  });
  for (const [index, type, x, z] of creatures) {
    if (!open[at(x, z)]) out.push(`${type} ${index} is shut in`);
    if (map.solids.some(s => Math.hypot(x - s.x, z - s.z) < s.r + 2)) out.push(`${type} ${index} stands in water or a wall`);
  }
  return out;
}
