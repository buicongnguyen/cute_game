import * as T from 'three';
import { patchShader } from '../shader-patch.ts';
import { toonMaterial } from '../toon.ts';
import { Rig, type Shape } from './rig.ts';
import { MOVES, Mover, type Cue, type Moves } from './moves.ts';

/**
 * Many of one creature in one draw (Rescue Call's raiders). Its own mover walks it through one full stride and one blow
 * beforehand; the bones of every moment go into a small texture, a row a moment, and each copy reads the row its own
 * walk has come to. The walk is read by the ground covered, so a foot on the ground stays where it is, at any speed.
 */
export const WALK = 24, BLOW = 14;
/** The part of a blow's rows that is its wind-up; the rest is the strike. */
const WIND = 9;
/** Every moment of the walk is reached in this many small steps, so a foot comes down at the same place each round. */
const FINE = 6;
export interface Herd {
  geometry: T.BufferGeometry; material: T.Material; top: number;
  /** Metres for one round of the walk's rows (at scale 1), or 0: it goes round by time, `beat` seconds (wings, hovering). */ stride: number; beat: number;
  /** The head's bone, where its crown and its neck are at rest: a helmet or a scarf rides on it. */ head: number; crown: T.Vector3; neck: T.Vector3;
  /** The bones: three rows of a matrix per bone, `width` texels a moment. */ poses: Float32Array; width: number;
}
const CUE: Cue = { dt: 0, time: 3, seed: 0, windup: 0, strike: 0, charge: false, stun: false, broken: 0, calm: 0, air: false, spent: false, hurt: 0, weak: false, angry: false, aim: 0, away: 99 };

/** `speed`: metres a second it will mostly go (a runner's stride is longer than a brute's); `scale`: its drawn size. */
export function bakeHerd(type: string, shape: Shape, speed: number, scale: number): Herd | null {
  const own = MOVES[type]; if (!own) return null;
  // What stands rooted in the wild has come a long way to be here: it hops.
  const moves: Moves = own.gait === 'still' && !own.float && !own.snake && !own.roll ? { ...own, gait: 'hop' } : own;
  const rig = new Rig(shape, new T.MeshBasicMaterial(), moves.gait, moves.pace), mover = new Mover(rig, moves), root = new T.Object3D(), g = rig.gait, bones = shape.names.length, width = bones * 3;
  root.scale.setScalar(scale); rig.scale = scale; mover.awake = true;
  const poses = new Float32Array(width * 4 * (WALK + BLOW)), m = new T.Matrix4(); let z = 0;
  const step = (dt: number, far: number, cue: Partial<Cue> = {}) => { z += far; root.position.set(0, 0, z); mover.pose(root, 0, z, { ...CUE, dt, ...cue }); rig.finish(root); };
  const keep = (row: number) => { for (let i = 0; i < bones; i++) { const e = rig.matrixOf(i, m).elements, o = (row * width + i * 3) * 4; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) poses[o + r * 4 + c] = e[c * 4 + r]; } };
  const paced = moves.gait !== 'still' || moves.snake || moves.roll, beat = paced ? 0 : moves.wings ? 1 / moves.wings : Math.PI * 2 / 2.1;
  for (let i = 0; i < 90; i++) step(1 / 30, paced ? speed / 30 : 0); // until it has settled into its stride
  let stride = 0;
  if (paced) {
    stride = moves.gait !== 'still' ? g.stride : moves.roll ? Math.PI * 2 * moves.roll * scale : Math.PI * 2 / 5.2 * scale;
    const far = stride / WALK / FINE, dt = far / speed, on = (n: number) => { for (let i = 0; i < n * FINE; i++) step(dt, far); };
    if (moves.gait !== 'still') { g.phase = .4 / WALK / FINE; on(WALK * 3); } // the first row is the start of the round
    for (let i = 0; i < WALK; i++) { keep(i); on(1); }
  } else for (let i = 0; i < WALK; i++) { keep(i); step(beat / WALK, 0, moves.wings ? {} : { time: 3 + beat * (i + 1) / WALK }); }
  for (let i = 0; i < 40; i++) step(1 / 30, 0);
  for (let i = 0; i < BLOW; i++) { const wind = i < WIND, k = wind ? i / (WIND - 1) : 1 - (i - WIND) / (BLOW - WIND - 1); keep(WALK + i); step(1 / 30, 0, wind ? { windup: k } : { strike: k }); }
  rig.dispose(); (rig.mesh.material as T.Material).dispose();
  const texture = new T.DataTexture(poses, width, WALK + BLOW, T.RGBAFormat, T.FloatType); texture.needsUpdate = true;
  const head = Math.max(0, rig.bone('head')), j = head * 3, crown = crownOf(shape, head);
  return { geometry: shape.geometry, material: herdMaterial(texture), top: shape.top, stride: stride / scale, beat, head, crown, neck: new T.Vector3(0, head ? shape.pivots[j + 1] : crown.y * .7, head ? shape.pivots[j + 2] : 0), poses, width };
}
/** The top of the head (without ears and horns that stand on bones of their own). */
function crownOf(shape: Shape, head: number) {
  const p = shape.geometry.getAttribute('position'), bone = shape.geometry.getAttribute('skinIndex'), pull = shape.geometry.getAttribute('skinWeight'); let top = 0, low = Infinity, back = Infinity, front = -Infinity;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < p.count; i++) {
    let b = 0, most = 0; for (let k = 0; k < 4; k++) if (pull.getComponent(i, k) > most) { most = pull.getComponent(i, k); b = bone.getComponent(i, k); }
    if (b !== head) continue; const y = p.getY(i);
    if (!pass) { top = Math.max(top, y); low = Math.min(low, y); } else if (y > top - (top - low) * .5) { back = Math.min(back, p.getZ(i)); front = Math.max(front, p.getZ(i)); }
  }
  return new T.Vector3(0, top || shape.top, top ? (back + front) / 2 : 0);
}
/** Where a bone of the herd is at a moment of its walk or its blow (`row`), as a matrix on the resting body. */
export function herdPose(herd: Herd, bone: number, row: number, target: T.Matrix4) {
  const p = herd.poses, o = (Math.round(row) * herd.width + bone * 3) * 4;
  return target.set(p[o], p[o + 1], p[o + 2], p[o + 3], p[o + 4], p[o + 5], p[o + 6], p[o + 7], p[o + 8], p[o + 9], p[o + 10], p[o + 11], 0, 0, 0, 1);
}

const PARS = /* glsl */`
attribute vec4 skinIndex; attribute vec4 skinWeight; attribute vec3 aRow; uniform highp sampler2D uPoses;
void bone(int row, float at, float w, inout vec4 a, inout vec4 b, inout vec4 c) {
  if (w > 0.) { int x = int(at + .5) * 3; a += w * texelFetch(uPoses, ivec2(x, row), 0); b += w * texelFetch(uPoses, ivec2(x + 1, row), 0); c += w * texelFetch(uPoses, ivec2(x + 2, row), 0); }
}
void bonesOf(int row, out vec4 a, out vec4 b, out vec4 c) {
  a = b = c = vec4(0.);
  bone(row, skinIndex.x, skinWeight.x, a, b, c); bone(row, skinIndex.y, skinWeight.y, a, b, c); bone(row, skinIndex.z, skinWeight.z, a, b, c); bone(row, skinIndex.w, skinWeight.w, a, b, c);
}
`;
/** The creatures' one toon material, with the bones read from the texture; `aRow` = this copy's row, the next, and how far between them. */
function herdMaterial(poses: T.DataTexture) {
  const m = toonMaterial({ color: '#ffffff', vertexColors: true }); m.name = 'Creature herd'; const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    before?.call(m, shader, renderer); shader.uniforms.uPoses = { value: poses };
    shader.vertexShader = PARS + patchShader(shader.vertexShader, {
      '#include <beginnormal_vertex>': `#include <beginnormal_vertex>
  vec4 hA, hB, hC, hD, hE, hF; bonesOf(int(aRow.x + .5), hA, hB, hC); if (aRow.z > 0.) { bonesOf(int(aRow.y + .5), hD, hE, hF); hA = mix(hA, hD, aRow.z); hB = mix(hB, hE, aRow.z); hC = mix(hC, hF, aRow.z); }
  objectNormal = vec3(dot(hA.xyz, objectNormal), dot(hB.xyz, objectNormal), dot(hC.xyz, objectNormal));`,
      '#include <begin_vertex>': `#include <begin_vertex>
  transformed = vec3(dot(hA, vec4(transformed, 1.)), dot(hB, vec4(transformed, 1.)), dot(hC, vec4(transformed, 1.)));`,
    });
  };
  m.customProgramCacheKey = () => `herd|${key}`;
  m.addEventListener('dispose', () => poses.dispose());
  return m;
}

/** Where one copy is in its walk and its blow. */
export class HerdStep {
  private x = NaN; private z = 0; private at = 0; /** 0 walking … 1 at its blow. */ private fight = 0; seen = 0;
  /**
   * This frame's rows for the copy at (x, z), drawn `size` times the herd's scale-1 body. `blow`: how far its next blow has come
   * (0-1; the last third of it is the strike), or null while it goes on its way. Writes three numbers into `out` at `o`.
   */
  row(herd: Herd, x: number, z: number, dt: number, size: number, blow: number | null, out: Float32Array, o: number) {
    const far = Number.isNaN(this.x) ? 0 : Math.hypot(x - this.x, z - this.z); this.x = x; this.z = z;
    if (far < 2) this.at = (this.at + (herd.stride ? far / (herd.stride * size) : dt / herd.beat)) % 1;
    this.fight += ((blow === null ? 0 : 1) - this.fight) * Math.min(1, dt * 12); if (this.fight < .02) this.fight = 0; else if (this.fight > .98) this.fight = 1;
    const w = this.at * WALK, w0 = Math.floor(w) % WALK;
    if (!this.fight) { out[o] = w0; out[o + 1] = (w0 + 1) % WALK; out[o + 2] = w - Math.floor(w); return; }
    const k = blow === null ? 0 : Math.max(0, Math.min(1, blow)), b = (k < .67 ? k / .67 * (WIND - 1) : WIND + (k - .67) / .33 * (BLOW - WIND - 1)), b0 = Math.min(BLOW - 1, Math.floor(b));
    if (this.fight < 1) { out[o] = w0; out[o + 1] = WALK + b0; out[o + 2] = this.fight; return; }
    out[o] = WALK + b0; out[o + 1] = WALK + Math.min(BLOW - 1, b0 + 1); out[o + 2] = b - b0;
  }
}
