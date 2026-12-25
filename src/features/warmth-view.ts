/**
 * What the player sees of warm and cold places (docs/REDESIGN.md, phase 2), after Start: the land grid the dusk shader reads
 * (dusk.ts), the sky and the fog for the explorer's place, and the sweep of colour when a place turns warm.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { HomePlace } from '../warmth.ts';
import type { BakedMap } from '../maps/bake.ts';

/** Width and height of the texture: 296 m of land with 2 columns either side, under 4 rows that hold the toon ramp. */
export const LAND = 300; const LEFT = 2, TOP = 4, SIZE = 296;
export type Warm = Readonly<Record<HomePlace, boolean>>;
const PLACES: readonly HomePlace[] = ['village', 'forest', 'meadow', 'swamp', 'canyon']; // the order of maps/bake.ts REGION_IDS
/** Lamplight on the ground: x, z, how far it reaches (m) and how strong it is (0-1). */
export type Glow = readonly [x: number, z: number, reach: number, strength: number];

/** Averages each square with its neighbours `r` metres either way, along both axes. */
function soften(field: Float32Array, r: number) {
  const line = new Float32Array(SIZE), n = r * 2 + 1;
  for (const [step, next] of [[1, SIZE], [SIZE, 1]]) for (let k = 0; k < SIZE; k++) {
    const at = (i: number) => field[k * next + Math.max(0, Math.min(SIZE - 1, i)) * step];
    let sum = 0; for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < SIZE; i++) { line[i] = sum / n; sum += at(i + r + 1) - at(i - r); }
    for (let i = 0; i < SIZE; i++) field[k * next + i * step] = line[i];
  }
}
/** How cold each square metre is: 1 in a cold place, 0 in a warm one, about 10 m of blend between them. */
export function coldField(map: BakedMap, warm: Warm) {
  const field = new Float32Array(SIZE * SIZE);
  for (let j = 0, o = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++, o++) {
    // The village's own light reaches just past its fence.
    const x = i - SIZE / 2 + .5, z = j - SIZE / 2 + .5, place = x * x + z * z < 21 * 21 ? 'village' : PLACES[map.grid[o] & 7];
    field[o] = warm[place] ? 0 : 1;
  }
  soften(field, 3); soften(field, 2);
  return field;
}
export function glowField(glows: readonly Glow[]) {
  const field = new Float32Array(SIZE * SIZE);
  for (const [x, z, reach, strength] of glows) for (let j = Math.max(0, Math.floor(z - reach + SIZE / 2)); j < Math.min(SIZE, z + reach + SIZE / 2); j++) for (let i = Math.max(0, Math.floor(x - reach + SIZE / 2)); i < Math.min(SIZE, x + reach + SIZE / 2); i++) {
    const d = Math.hypot(i - SIZE / 2 + .5 - x, j - SIZE / 2 + .5 - z) / reach, o = j * SIZE + i; if (d >= 1) continue;
    const k = strength * (1 - d * d) ** 2; field[o] = field[o] + k - field[o] * k;
  }
  return field;
}
/** Paints one channel of the land (0 after, 1 before, 2 lamplight), its outermost squares repeated in the margin. */
export function paint(data: Uint8Array, channel: 0 | 1 | 2, field: Float32Array) {
  for (let y = TOP; y < LAND; y++) for (let x = 0; x < LAND; x++) data[(y * LAND + x) * 4 + channel] = Math.round(255 * field[(y - TOP) * SIZE + Math.max(0, Math.min(SIZE - 1, x - LEFT))]);
}
/** The lamps of the map: every lantern, fire and glowing tree of the places and bridges (home.ts), as glows. */
const LAMPS: Record<string, readonly [reach: number, strength: number, dz?: number]> = { lantern_post: [6, .85], campfire: [8.5, 1], tree_heart: [10, 1, 2.2], log_gate: [5.5, .7] };
export function mapGlows({ data }: BakedMap): Glow[] {
  const out: Glow[] = [];
  for (const p of data.places) for (const [model, dx, dz] of p.props ?? []) { const l = LAMPS[model]; if (l) out.push([p.x + dx, p.z + dz + (l[2] ?? 0), l[0], l[1]]); }
  for (const c of data.crossings) if (c.look === 'bridge') out.push([c.x - 3.4, c.z, 4.6, .7], [c.x + 3.4, c.z, 4.6, .7]);
  return out;
}
/** The village by dusk: the cottage's door and windows, the kitchen fire, the well-lit crystal; the hand's coal and the friends' lamps join when they burn. */
const VILLAGE: readonly Glow[] = [[0, -3.9, 6.5, 1], [-3.2, -6, 4.5, .7], [3.2, -6, 4.5, .7], [1, 10.5, 5, .85]];

export function mount(s: GameServices) {
  const w = s.world, { homeMap, ramp, warmPlaces, DUSK_SKY } = s.home, map = homeMap();
  const day = new T.Color(), dusk = new T.Color(DUSK_SKY[1]);
  let now = warmPlaces(s.state()), after = coldField(map, now);
  const data = new Uint8Array(LAND * LAND * 4), image = ramp.image as { data: Uint8Array; width: number; height: number };
  // The ramp's five steps stretched over the first rows: the toon shader reads them there as before.
  for (let y = 0; y < TOP; y++) for (let x = 0; x < LAND; x++) for (let c = 0; c < 4; c++) data[(y * LAND + x) * 4 + c] = image.data[Math.floor(x * image.width / LAND) * 4 + c];
  paint(data, 0, after); paint(data, 1, after); paint(data, 2, glowField([...mapGlows(map), ...VILLAGE]));
  ramp.dispose(); ramp.image = { data, width: LAND, height: LAND } as typeof ramp.image; ramp.magFilter = ramp.minFilter = T.LinearFilter; ramp.needsUpdate = true;
  /** How cold the explorer's place is, from the grid (nearest metre, eased over time). */
  const coldAt = (x: number, z: number) => after[Math.max(0, Math.min(SIZE - 1, Math.floor(z + SIZE / 2))) * SIZE + Math.max(0, Math.min(SIZE - 1, Math.floor(x + SIZE / 2)))];
  s.onFrame(() => {
    const light = w.dusk; if (!light || w.planet !== 'home') return;
    light.even(0);
    const k = coldAt(w.position.x, w.position.z), look = w.look; if (!look || w.flatSky) return;
    day.set(look.sky[1]).lerp(dusk, k); w.skyColor.copy(day); if (w.scene.fog instanceof T.Fog) w.scene.fog.color.copy(day);
  });
}
