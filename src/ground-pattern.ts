import * as T from 'three';
import type { PlanetId } from './model.ts';
import { patchShader } from './shader-patch.ts';

/**
 * The small pattern that keeps wide ground from looking empty: brushed grass, ripples and pebbles in sand, wind lines on
 * ice, cracked plates by the lava. It is drawn by this file on the first visit (nothing to download), repeats every
 * 8 m, and only makes the ground's own colours a little lighter or darker, so the palette stays in charge. The cost is one
 * texture read per ground pixel, and no draw call. Far away the mipmaps average it out to nothing: no shimmer.
 */
export const PATTERN = { metres: 8, size: 512 } as const;
type Kind = 'grass' | 'sand' | 'ice' | 'plates' | 'waves' | 'clouds';
/** [what grows, what bare ground shows, strength of each]. Bare ground is where a green world's colour turns sandy. */
const WEAR: Partial<Record<PlanetId, [Kind, Kind, number, number]>> = {
  home: ['grass', 'sand', .3, .12], jungle: ['grass', 'sand', .3, .12], cloud: ['grass', 'sand', .26, .1], candy: ['sand', 'sand', .13, .13],
  shadow: ['grass', 'grass', .34, .34], ocean: ['sand', 'sand', .11, .11], ice: ['ice', 'ice', .1, .1], lava: ['plates', 'plates', .24, .24],
};
const N = PATTERN.size, wrap = (v: number) => ((v % N) + N) % N;
/** A repeatable dice, so every visit and every machine draws the same ground. */
function dice(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** One soft dot of `value` (0 dark, .5 nothing, 1 light) laid over what is there; edges wrap round. */
function dot(a: Float32Array, x: number, y: number, r: number, value: number, strength = 1, squash = 1) {
  const reach = Math.ceil(r + 1);
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
    const k = Math.min(1, r + .5 - Math.hypot(i, j / squash)) * strength; if (k <= 0) continue;
    const at = wrap(Math.round(y) + j) * N + wrap(Math.round(x) + i); a[at] += (value - a[at]) * k;
  }
}
/** A blade of grass or a scratch: a tapering stroke from `from` to `to` in value. */
function stroke(a: Float32Array, x: number, y: number, angle: number, length: number, width: number, from: number, to: number, bend = 0) {
  for (let t = 0; t <= 1; t += .8 / length) { const turn = angle + bend * t; dot(a, x + Math.cos(turn) * length * t, y + Math.sin(turn) * length * t, width * (1 - t * .85), from + (to - from) * t); }
}
/** Smooth noise that repeats after `cells` cells across the tile. */
function rolling(cells: number, rnd: () => number) {
  const grid = Float32Array.from({ length: cells * cells }, rnd), at = (i: number, j: number) => grid[(j % cells) * cells + i % cells], s = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => { const u = wrap(x) / N * cells, v = wrap(y) / N * cells, i = Math.floor(u), j = Math.floor(v), p = s(u - i), q = s(v - j); return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q; };
}
const drawings: Record<Kind, (a: Float32Array, rnd: () => number) => void> = {
  // Tufts that lean away from the camera, each over its own soft shade, with single blades between them.
  grass(a, rnd) {
    const patch = rolling(5, rnd); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] += (patch(x, y) - .5) * .28;
    for (let n = 0; n < 135; n++) {
      const x = rnd() * N, y = rnd() * N, blades = 3 + Math.floor(rnd() * 3), size = 16 + rnd() * 15;
      dot(a, x, y, size * .55, .22, .5, .5);
      for (let b = 0; b < blades; b++) { const lean = (b / (blades - 1) - .5) * 1.7; stroke(a, x + lean * 4, y - 2, Math.PI / 2 - lean * .62, size * (1 - Math.abs(lean) * .22), 3, .3, 1, -lean * .5); }
    }
    for (let n = 0; n < 190; n++) stroke(a, rnd() * N, rnd() * N, Math.PI / 2 + (rnd() - .5) * 1.1, 6 + rnd() * 6, 1.5, .5, rnd() < .4 ? .2 : .82);
  },
  // Wind ripples that wander and fade, pebbles with a lit top, a few dry cracks.
  sand(a, rnd) {
    const bend = rolling(4, rnd), where = rolling(3, rnd), grain = rolling(64, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const w = Math.sin((y / N * 11 + bend(x, y) * 2.6) * Math.PI * 2), k = Math.max(0, where(x, y) * 1.7 - .45);
      a[y * N + x] += (w > 0 ? w * w * .42 : w * .16) * k + (grain(x, y) - .5) * .16;
    }
    for (let n = 0; n < 46; n++) { const x = rnd() * N, y = rnd() * N, r = 2 + rnd() * 4.5; dot(a, x + 1, y - r * .7, r * 1.15, .1, .7, .6); dot(a, x, y, r, .78, 1, .75); dot(a, x - r * .2, y + r * .25, r * .5, 1, .8, .7); }
  },
  // Long lines the wind drew in the snow, and small sparkles.
  ice(a, rnd) {
    const bend = rolling(3, rnd), where = rolling(4, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = Math.sin(((y * 2 + x) / N * 5 + bend(x, y) * 1.8) * Math.PI * 2); a[y * N + x] += (Math.max(0, w) ** 3 * .8 - .12) * Math.max(0, where(x, y) * 1.8 - .4); }
    for (let n = 0; n < 60; n++) { const x = rnd() * N, y = rnd() * N, r = 3 + rnd() * 5; for (let q = 0; q < 4; q++) stroke(a, x, y, q * Math.PI / 2, r, 1.2, 1, .9); }
    for (let n = 0; n < 9; n++) { let x = rnd() * N, y = rnd() * N, t = rnd() * 6.3; for (let q = 0; q < 4; q++) { const l = 14 + rnd() * 20; stroke(a, x, y, t, l, 1.4 - q * .25, .12, .2); x += Math.cos(t) * l; y += Math.sin(t) * l; t += (rnd() - .5) * 1.4; } }
  },
  // Light through moving water (and the bright seams of a lava lake): thin wandering lines round uneven cells.
  waves(a, rnd) {
    const cells = 6, points = Array.from({ length: cells * cells }, () => [.1 + rnd() * .8, .1 + rnd() * .8]), warp = rolling(9, rnd), where = rolling(3, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * cells + (warp(x, y) - .5) * 1.1, v = y / N * cells + (warp(y + 77, x) - .5) * 1.1, i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = points[((j + q + cells) % cells) * cells + (i + p + cells) % cells], d = Math.hypot(i + p + c[0] - u, j + q + c[1] - v); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      a[y * N + x] = .5 + Math.max(0, 1 - (d2 - d1) / .17) ** 1.5 * .5 * Math.min(1, .25 + where(x, y) * 1.1);
    }
  },
  // Fair-weather clouds seen from above, for the sky under the Cloud Islands.
  clouds(a, rnd) {
    const big = rolling(3, rnd), mid = rolling(8, rnd), small = rolling(19, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = big(x, y) * .6 + mid(x, y) * .28 + small(x, y) * .12; a[y * N + x] = .5 + Math.min(1, Math.max(0, (v - .53) * 5)) * .5; }
  },
  // Plates of cooled rock: dark seams, each plate with its own tone and a lit upper edge.
  plates(a, rnd) {
    const cells = 11, points = Array.from({ length: cells * cells }, () => [.15 + rnd() * .7, .15 + rnd() * .7, rnd()]), warp = rolling(16, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * cells + (warp(x, y) - .5) * .5, v = y / N * cells + (warp(y, x) - .5) * .5, i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9, tone = 0, up = 0;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = points[((j + q + cells) % cells) * cells + (i + p + cells) % cells], dx = i + p + c[0] - u, dy = j + q + c[1] - v, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; tone = c[2]; up = dy; } else if (d < d2) d2 = d; }
      const edge = d2 - d1; a[y * N + x] = edge < .07 ? .06 : edge < .13 ? .06 + (edge - .07) / .06 * .4 : .44 + tone * .2 + (edge < .3 && up < -.1 ? .22 * (1 - (edge - .13) / .17) : 0);
    }
  },
};
function draw(kind: Kind) {
  const a = new Float32Array(N * N).fill(.5); drawings[kind](a, dice(kind.length * 7919 + kind.charCodeAt(0)));
  if (kind === 'waves' || kind === 'clouds') return a; // these add light to a plain sheet
  // Its average is "no change", so a planet's ground keeps the brightness its palette gave it.
  let sum = 0; for (const v of a) sum += v; const shift = .5 - sum / a.length; for (let i = 0; i < a.length; i++) a[i] = Math.min(1, Math.max(0, a[i] + shift)); return a;
}
const drawn = new Map<string, T.DataTexture>();
/** Two patterns in one texture (red, green), made once. */
function sheet(one: Kind, two: Kind): T.DataTexture {
  const key = `${one}|${two}`, known = drawn.get(key); if (known) return known;
  const a = draw(one), b = two === one ? a : draw(two), bytes = new Uint8Array(N * N * 2);
  for (let i = 0; i < N * N; i++) { bytes[i * 2] = Math.round(a[i] * 255); bytes[i * 2 + 1] = Math.round(b[i] * 255); }
  const texture = new T.DataTexture(bytes, N, N, T.RGFormat); texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter; texture.minFilter = T.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.anisotropy = 4; texture.needsUpdate = true;
  texture.userData.sharedKit = true; drawn.set(key, texture); return texture;
}
/** The world's own seconds, for the sheets that drift (EnvironmentView.update). */
export const patternTime = { value: 0 };
function lay<M extends T.Material>(material: M, texture: T.DataTexture, metres: number, name: string, drift: boolean, colour: string, uniforms: Record<string, T.IUniform>): M {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, { groundPattern: { value: texture }, patternTime });
    shader.vertexShader = patchShader(shader.vertexShader, { '#include <common>': '#include <common>\nvarying vec2 vGround;', '#include <begin_vertex>': `#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz * vec2(1.0, -1.0) / ${metres.toFixed(1)};` });
    shader.fragmentShader = patchShader(shader.fragmentShader, {
      '#include <common>': '#include <common>\nvarying vec2 vGround;\nuniform sampler2D groundPattern;\nuniform vec2 groundStrength;\nuniform vec3 groundLight;\nuniform float patternTime;',
      '#include <color_fragment>': `#include <color_fragment>\nvec2 mark = (texture2D(groundPattern, vGround${drift ? ' + vec2(0.012, 0.007) * patternTime' : ''}).rg - 0.5) * groundStrength;\n${colour}`,
    });
  };
  material.customProgramCacheKey = () => `ground-pattern-${name}${metres}`;
  return material;
}
/** Lays a planet's pattern over its vertex-coloured ground, in metres of the world, so tiles and islands join up. */
export function patternGround<M extends T.Material>(material: M, planet: PlanetId): M {
  const wear = WEAR[planet]; if (!wear) return material;
  return lay(material, sheet(wear[0], wear[1]), PATTERN.metres, 'ground', false, 'diffuseColor.rgb *= 1.0 + mix(mark.x, mark.y, smoothstep(-0.05, 0.08, vColor.r - vColor.g));',
    { groundStrength: { value: new T.Vector2(wear[2] * 2, wear[3] * 2) }, groundLight: { value: new T.Color('#ffffff') } });
}
/** A wide one-colour sheet (sea, sky below, lava lake) with slowly drifting lines of `light`. */
export function patternSheet<M extends T.Material>(material: M, kind: 'waves' | 'clouds', light: string, strength: number, metres: number): M {
  return lay(material, sheet(kind, kind), metres, 'sheet', true, 'diffuseColor.rgb = mix(diffuseColor.rgb, groundLight, clamp(mark.x, 0.0, 1.0));', { groundStrength: { value: new T.Vector2(strength * 2, strength * 2) }, groundLight: { value: new T.Color(light) } });
}
