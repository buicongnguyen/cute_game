import * as T from 'three';
import { PLANETS, type PlanetId } from './model.ts';
import { zoneAt, type EnvironmentLayout } from './environments.ts';
import { smoothstep, RIM_START } from './biomes.ts';
import { roadDistance } from './maps/bake.ts';
import { toonMaterial } from './toon.ts';
import { groundKeep } from './look.ts';
import { patternGround } from './ground-pattern.ts';
import { PALETTE, type HomeZone } from './planet-palette.ts';

/**
 * The ground is a grid of 80 m tiles (40 m drew twice the tiles in view for no gain: the ground casts no shadow and
 * its triangles are few) shaded with vertex colours instead of one flat
 * colour: home regions blend softly into each other, gentle noise breaks up large
 * areas, sand trails wind out to the border, ponds get a sandy halo, other planets get
 * a lighter landing area, and the land rises into hills beyond the border.
 */
const hash = (x: number, z: number) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
export function noise2(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
const HOME = { home: new T.Color('#93e06a'), forest: new T.Color('#5cbf57'), meadow: new T.Color('#a6e070'), swamp: new T.Color('#5fb889'), canyon: new T.Color('#f1bb7c') };
/** A planet's ground colours [low, high, landing pad]: our own (planet-palette.ts), or the planet facts'. */
export const groundBase = (planet: PlanetId) => PALETTE.ground[planet].base ?? PLANETS[planet].ground;
/** Width of the red band on the canyon's side of the village fence, in metres. */
const DANGER_BAND = 4;
const SAMPLES = [[0, 0], [4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5], [3.2, 3.2], [-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2]];
/**
 * Where a point of home is looked up for its paint: moved a few metres out in the wilds, so that no border between regions is a
 * ruler line. Only the paint: levels, the banner and the server go by zoneAt at the point itself. The result is one shared object.
 */
const bent = { x: 0, z: 0 };
function bend(x: number, z: number) {
  const k = smoothstep(Math.hypot(x, z), 20, 44) * 12, wide = noise2(x * .024 + 3.1, z * .024 + 5.3) - .5;
  bent.x = x + (noise2(x * .07 + 9.2, z * .07) - .5 + wide * 1.5) * k; bent.z = z + (noise2(x * .07, z * .07 + 31.7) - .5 - wide * 1.5) * k; return bent;
}
const paintZone = (x: number, z: number) => zoneAt(bend(x, z));
const scratch = new T.Color();

export interface Pond { x: number; z: number; r: number }
/**
 * What the richer ground (look.ts, perfFlags.richLook) reads besides the planet: where trees and rocks stand, where water
 * (or lava, or a glowing plant) lies, and where feet have worn the grass away. All of it goes into the vertex colours the
 * ground already carries, so it costs nothing to draw.
 */
export interface GroundDetail {
  /** 0..1: how much canopy and rock stands over a point (shadeField). */
  shade: (x: number, z: number) => number;
  /** Ponds: the grass round them grows lusher and darker. */
  water: readonly Pond[];
  /** Things that light the ground round them (lava pools, night flowers), with their colour and strength. */
  glow: readonly (Pond & { color: string; strength?: number })[];
  /** Worn patches: doorsteps, market fronts. */
  worn: readonly Pond[];
}
/** Deeper base colours per planet (planet-palette.ts): saturation and lightness shifts, the multiply colour of shade, and worn earth. */
const RICH = PALETTE.ground;
/** The home regions in the richer look: the same hues as HOME, a step more saturated (the colour curve adds the depth). */
const ZONES = PALETTE.zones, HOME_RICH = Object.fromEntries(Object.entries(ZONES).map(([zone, [base]]) => [zone, new T.Color(base)])) as Record<HomeZone, T.Color>;
const FIELD_CELL = 4, FIELD_HALF = 212, FIELD_N = Math.ceil(FIELD_HALF * 2 / FIELD_CELL) + 1;
/**
 * A coarse map of how much stands over the ground, from the scenery plan: each piece adds a soft blob as wide as its
 * crown. Sampled smoothly, so a lone tree leaves a soft dark patch and a grove one dark floor. Built once per world.
 */
export function shadeField(pieces: readonly { x: number; z: number; r: number; weight?: number }[]) {
  const grid = new Float32Array(FIELD_N * FIELD_N), at = (v: number) => (v + FIELD_HALF) / FIELD_CELL;
  for (const p of pieces) {
    const reach = p.r + FIELD_CELL, i0 = Math.max(0, Math.floor(at(p.x - reach))), i1 = Math.min(FIELD_N - 1, Math.ceil(at(p.x + reach))), j0 = Math.max(0, Math.floor(at(p.z - reach))), j1 = Math.min(FIELD_N - 1, Math.ceil(at(p.z + reach)));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i * FIELD_CELL - FIELD_HALF - p.x, j * FIELD_CELL - FIELD_HALF - p.z) / reach;
      if (d < 1) grid[j * FIELD_N + i] += (1 - d * d) * (p.weight ?? 1);
    }
  }
  return (x: number, z: number) => {
    const u = Math.max(0, Math.min(FIELD_N - 1.001, at(x))), v = Math.max(0, Math.min(FIELD_N - 1.001, at(z))), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * FIELD_N + i;
    return Math.min(1, (grid[k] * (1 - fu) + grid[k + 1] * fu) * (1 - fv) + (grid[k + FIELD_N] * (1 - fu) + grid[k + FIELD_N + 1] * fu) * fv);
  };
}
const tint = new T.Color();
/** The richer ground's work on a base colour: deeper and more saturated, broad light and dark drifts, shade under trees, lush banks, glow and wear. */
export function enrichGround(planet: PlanetId, x: number, z: number, detail: GroundDetail, out: T.Color) {
  const look = RICH[planet], plain = planet === 'toy';
  // Broad drifts (about 50 m and 14 m across): sunnier, yellower clearings and deeper, bluer hollows.
  const broad = noise2(x * .021 + 11.3, z * .021 - 7.1) - .5, mid = noise2(x * .07 - 3.7, z * .07 + 19.2) - .5, shade = detail.shade(x, z);
  if (plain) out.multiplyScalar(1 + broad * .08 + mid * .04);
  else out.offsetHSL(broad * .028, look.s + broad * .04, look.l + broad * .055 + mid * .03 + (1 - shade) * Math.max(0, broad) * .04);
  const zone = planet === 'home' ? paintZone(x, z) : null;
  // The second colour is a broad, faint drift; in the swamp it is moss, in clear patches of some 8 m (turned off the grid, with ragged edges).
  if (zone) out.lerp(tint.set(ZONES[zone][1]), zone === 'swamp' ? smoothstep(noise2(x * .1 + z * .06 + 41.7, z * .1 - x * .06) * .62 + noise2(x * .27, z * .27 + 3.3) * .38, .5, .64) * .85 : smoothstep(noise2(x * .045 + 41.7, z * .045 + 3.3), .48, .8) * .4);
  // Under trees and beside rocks the ground is darker: cool in the village, warm on the forest floor, rose-brown on the canyon's clay.
  if (shade > 0) out.lerp(tint.set(zone ? ZONES[zone][2] : look.shade).multiply(out), shade * (planet === 'lava' || planet === 'shadow' ? .4 : .7));
  for (const p of detail.water) {
    const d = Math.hypot(x - p.x, z - p.z) - p.r;
    if (d < 9 && !plain) { const k = 1 - smoothstep(d, .5, 9); out.offsetHSL(0, .1 * k, -.07 * k); }
  }
  for (const p of detail.glow) {
    const d = Math.hypot(x - p.x, z - p.z) - p.r, reach = 3 + p.r * .8;
    if (d < reach) out.lerp(tint.set(p.color), (1 - smoothstep(d, 0, reach)) * (p.strength ?? .5));
  }
  for (const p of detail.worn) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) out.lerp(tint.set(look.wear), (1 - smoothstep(d, p.r * .2, p.r)) * .45 * (.8 + mid)); }
  return out;
}
export interface GroundOptions {
  planet: PlanetId; layout: EnvironmentLayout; ponds: readonly Pond[];
  /** The richer ground's inputs; without them the ground is the reference's plain blend. */
  detail?: GroundDetail;
  /** Height of the flat ground (the ocean floor and cloud sea sit lower). */
  base: number;
  /** Extra height at a point, such as lava pools sunk below the rock. */
  height?: (x: number, z: number) => number;
  segments?: number;
}

export function groundColor(planet: PlanetId, x: number, z: number, ponds: readonly Pond[], out: T.Color, detail?: GroundDetail) {
  const r = Math.hypot(x, z);
  if (planet === 'home') {
    out.setRGB(0, 0, 0);
    const { x: bx, z: bz } = bend(x, z);
    for (const [dx, dz] of SAMPLES) out.add((detail ? HOME_RICH : HOME)[zoneAt({ x: bx + dx, z: bz + dz })]);
    out.multiplyScalar(1 / SAMPLES.length);
    out.offsetHSL(0, 0, (noise2(x * .15, z * .15) * .7 + noise2(x * .6, z * .6) * .3 - .5) * .09);
    if (detail) enrichGround(planet, x, z, detail, out);
    // The roads are ribbons of their own (features/home-map.ts): here only the ground beside them is a little worn.
    const trail = roadDistance(x, z, undefined, 4) + 2.3;
    if (detail && trail < 5 && r < RIM_START - 3) out.lerp(scratch.set(zoneAt({ x: bx, z: bz }) === 'canyon' ? '#dd9858' : '#c9c078'), (1 - smoothstep(trail, 1.6, 5)) * .4);
    if (Math.abs(r - 18) < .9) out.offsetHSL(0, 0, -.04);
    // The canyon's edge with the village warns before anything attacks (AAA-PLAN WP17): red at the fence line, back to warm clay DANGER_BAND m out.
    if (r >= 18 && x > Math.abs(z)) out.lerp(scratch.set('#d81c14'), (1 - smoothstep(r, 18, 18 + DANGER_BAND)) * .92);
    if (r > 146) out.lerp(scratch.set('#3f8f4a'), smoothstep(r, 146, 156));
  } else {
    const [low, high, pad] = groundBase(planet), n = noise2(x * .08, z * .08) * .65 + noise2(x * .4, z * .4) * .35;
    // The toy play-mat squares come from a texture (vertex colours would blur them); this only shades it.
    if (planet === 'toy') out.set('#ffffff').offsetHSL(0, 0, (n - .5) * .06);
    else out.set(low).lerp(scratch.set(high), smoothstep(n, .3, .75));
    // Patches and a fine dapple, so the plain between props reads as ground rather than a flat fill.
    const patch = RICH[planet].patch;
    if (patch) { out.lerp(scratch.set(patch), smoothstep(noise2(x * .11 + 31, z * .11 - 17), .5, .72) * .85); out.offsetHSL(0, 0, (noise2(x * .3 + 5, z * .3) - .5) * .08); }
    if (planet === 'lava') out.lerp(scratch.set('#3a2f3a'), Math.max(0, noise2(x * .2 + 7, z * .2) - .55) * 1.5);
    if (detail) enrichGround(planet, x, z, detail, out);
    out.lerp(scratch.set(pad), (1 - smoothstep(r, 9, 11.5)) * .8);
    if (Math.abs(r - 11) < .5) out.offsetHSL(0, 0, -.05);
    if (r > 146) out.lerp(scratch.set(pad).offsetHSL(0, 0, -.15), smoothstep(r, 146, 156));
  }
  // A sandy halo blends each pond into the grass.
  for (const p of ponds) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r * 1.05 + 1.6) out.lerp(scratch.set(planet === 'candy' ? '#ffd8ec' : '#ecd9a0'), (1 - smoothstep(d, p.r, p.r * 1.05 + 1.6)) * .85); }
  return out;
}

export const GROUND_TILE = 80;
/** One checker texture per colour pair for the session: every toy-planet visit reuses it instead of leaking a new one
 * (ground materials are disposed with the world, their maps are not). */
const checkers = new Map<string, T.DataTexture>();
/** A 2 × 2 pixel checker repeated so each square is 4 m, drawn crisp with nearest filtering. */
export function checker(a: string, b: string) {
  const key = a + '|' + b, cached = checkers.get(key); if (cached) return cached;
  // Raw pixels rather than a canvas, so worlds can also be built outside a browser (tests).
  const bytes = (hex: string) => { const c = new T.Color(hex); return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255]; };
  const [pa, pb] = [bytes(a), bytes(b)], texture = new T.DataTexture(new Uint8Array([...pa, ...pb, ...pb, ...pa]), 2, 2);
  texture.colorSpace = T.SRGBColorSpace; texture.magFilter = T.NearestFilter; texture.minFilter = T.NearestFilter; texture.generateMipmaps = false; texture.needsUpdate = true;
  texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.repeat.set(GROUND_TILE / 8, GROUND_TILE / 8);
  texture.userData.sharedKit = true; checkers.set(key, texture);
  return texture;
}

export function buildGround({ planet, ponds, base, height, segments = 20, detail }: GroundOptions): T.Group {
  // Under our warm light step the grass turned yellower and a little darker: its colour is corrected so sunlit ground looks as it did.
  const keep = groundKeep(planet), group = new T.Group(), material = toonMaterial({ vertexColors: true, map: planet === 'toy' ? checker(groundBase('toy')[0], groundBase('toy')[1]) : null }), color = new T.Color();
  group.name = 'ground'; group.userData.environment = true;
  if (detail) patternGround(material, planet);
  const step = GROUND_TILE, cells = Math.round(segments * step / 40);
  for (let tx = -200; tx < 200; tx += step) for (let tz = -200; tz < 200; tz += step) {
    const geometry = new T.PlaneGeometry(step, step, cells, cells).rotateX(-Math.PI / 2).translate(tx + step / 2, 0, tz + step / 2);
    const position = geometry.attributes.position, colors = new Float32Array(position.count * 3);
    let raised = false;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i), r = Math.hypot(x, z);
      // Hills rise behind the border so the world does not end at a flat edge.
      const hill = r > RIM_START + 8 ? (r - RIM_START - 8) * .4 + noise2(x * .2, z * .2) * 2 : 0, y = base + (height?.(x, z) ?? 0) + hill;
      if (y !== base) raised = true;
      position.setY(i, y);
      groundColor(planet, x, z, ponds, color, detail); colors.set([color.r * keep[0], color.g * keep[1], color.b * keep[2]], i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (raised) geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const tile = new T.Mesh(geometry, material); tile.receiveShadow = true; tile.castShadow = false; tile.matrixAutoUpdate = false;
    group.add(tile);
  }
  return group;
}
