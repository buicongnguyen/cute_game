import * as T from 'three';
import { Gait, newFoot, turns, type Foot, type GaitKind } from './gait.ts';

/**
 * A creature's body: one skinned mesh whose bones are plain numbers (no scene objects), so the whole animal is one draw
 * and posing it costs a few multiplications a bone. The shape and its bones come from creatures*.glb (sculpt.py): the
 * node's extras list every bone with its parent and resting place; all rest without a turn, so a bone's bind is a shift.
 *
 * Each frame the moves (moves.ts) set turns, shifts and sizes of bones, and `finish` solves the legs: the hip goes where
 * the body carries it, the foot stays where the gait holds it, and the knee is found between them.
 */
/** Parts that may touch the ground or dip into it: what hangs, swings or steps. Everything else is the trunk, which `finish` keeps out of the ground. */
const LIMB = /^(leg|arm|claw|wing|ear|tail|tuft|trunk|scarf|key|brow|eye)/;
/** The ways a trunk part is looked at for its lowest corners, whichever way it is turned. */
const WAYS = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [.6, -.8, 0], [-.6, -.8, 0], [0, -.8, .6], [0, -.8, -.6], [.5, -.7, .5], [-.5, -.7, .5], [.5, -.7, -.5], [-.5, -.7, -.5]];
/** The outermost corners of every trunk part ([bone, x, y, z] each), how low the trunk rests, and how far each leg's toes reach past its ankle. */
function outline(geometry: T.BufferGeometry, names: string[], legs: Leg[]) {
  const pos = geometry.getAttribute('position'), si = geometry.getAttribute('skinIndex'), sw = geometry.getAttribute('skinWeight'), corners: number[] = []; let low = 0;
  if (!si || !sw) return { corners: new Float32Array(0), low };
  const mine: number[][] = names.map(() => []);
  for (let i = 0; i < pos.count; i++) { let best = 0, most = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > most) { most = w; best = si.getComponent(i, k); } } mine[best]?.push(i); }
  names.forEach((name, b) => {
    if (LIMB.test(name)) return; const kept = new Set<number>();
    for (const [x, y, z] of WAYS) { let at = -1, far = -Infinity; for (const i of mine[b]) { const d = pos.getX(i) * x + pos.getY(i) * y + pos.getZ(i) * z; if (d > far) { far = d; at = i; } } if (at >= 0) kept.add(at); }
    for (const i of kept) { corners.push(b, pos.getX(i), pos.getY(i), pos.getZ(i)); low = Math.min(low, pos.getY(i)); }
  });
  for (const l of legs) if (l.c >= 0) for (const i of mine[l.c]) if (pos.getY(i) < l.foot[1]) l.toe = Math.max(l.toe, pos.getZ(i) - l.foot[2]);
  return { corners: Float32Array.from(corners), low };
}

export interface Leg { /** How far the toes reach ahead of the ankle. */ toe: number;  a: number; b: number; /** The ankle bone (-1: a pointed leg). */ c: number; up: number; low: number; hip: number[]; knee: number[]; foot: number[]; /** Unit directions at rest and the way the knee bends. */ d1: number[]; d2: number[]; bend: number[]; tag: string }
export interface Shape { /** What keeps the trunk out of the ground (outline). */ corners: Float32Array; low: number; geometry: T.BufferGeometry; names: string[]; at: Map<string, number>; parents: Int8Array; pivots: Float32Array; legs: Leg[]; /** Metres (unscaled): hip height, how far a leg reaches, and the model's top. */ hip: number; leg: number; top: number; info: Record<string, unknown> }

const srgb = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const len = (v: number[]) => Math.hypot(v[0], v[1], v[2]), sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v: number[]) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Reads one creature of a file (its bones came with it: KitLibrary keeps them in `userData.body`). */
export function shapeOf(geometry: T.BufferGeometry): Shape {
  const info = geometry.userData.body as Record<string, unknown>, rows = info.bones as [string, number, number, number, number][], names = rows.map(r => r[0]), at = new Map(names.map((n, i) => [n, i]));
  const parents = Int8Array.from(rows, r => r[1]), pivots = Float32Array.from(rows.flatMap(r => r.slice(2) as number[]));
  // The file holds colours as sRGB bytes (dark tones survive in 8 bits); the shader wants linear light.
  const raw = geometry.getAttribute('color'), linear = new Uint16Array(raw.count * 3), table = Float32Array.from({ length: 256 }, (_, i) => srgb(i / 255) * 65535);
  for (let i = 0; i < raw.count; i++) for (let c = 0; c < 3; c++) linear[i * 3 + c] = table[Math.round(raw.getComponent(i, c) * 255)];
  geometry.setAttribute('color', new T.BufferAttribute(linear, 3, true));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere(); geometry.boundingSphere!.radius *= 1.25; geometry.userData.sharedKit = true;
  const pivot = (i: number) => [pivots[i * 3], pivots[i * 3 + 1], pivots[i * 3 + 2]], tips = (info.tips ?? {}) as Record<string, number[]>, legs: Leg[] = [];
  names.forEach((name, a) => {
    if (!/^leg_\w*[a-z]$/.test(name) || !at.has(name + '2')) return;
    const b = at.get(name + '2')!, c = at.get(name + '3') ?? -1, hip = pivot(a), knee = pivot(b), foot = c < 0 ? tips[name] : pivot(c); if (!foot) return;
    const along = unit(sub(foot, hip)), out = sub(knee, hip), k = out[0] * along[0] + out[1] * along[1] + out[2] * along[2];
    let bend = [out[0] - along[0] * k, out[1] - along[1] * k, out[2] - along[2] * k]; if (len(bend) < .02) bend = [0, 0, name.startsWith('leg_b') ? -1 : 1];
    legs.push({ toe: 0, a, b, c, up: len(sub(knee, hip)), low: len(sub(foot, knee)), hip, knee, foot, d1: unit(sub(knee, hip)), d2: unit(sub(foot, knee)), bend: unit(bend), tag: name.slice(4) });
  });
  const hip = legs.length ? Math.max(...legs.map(l => l.hip[1])) : .5;
  return { ...outline(geometry, names, legs), geometry, names, at, parents, pivots, legs, hip, leg: Math.min(hip, ...legs.map(l => l.up + l.low)), top: geometry.boundingBox!.max.y, info };
}

const IDENTITY = new T.Matrix4(), INV = new T.Matrix4(), P = new T.Vector3(), H = new T.Vector3(), K = new T.Vector3(), D = new T.Vector3(), B = new T.Vector3();
/** Bones a creature may have (their matrices fill a texture of 12 x 12). */
export const MAX_BONES = 36;
const SIDE = 12;

/** The pose of one creature. `rot` (x, y, z; turned y, x, z), `off` (metres) and `size` per bone are set afresh every frame by the moves. */
export class Rig {
  readonly shape: Shape; readonly mesh: T.SkinnedMesh; readonly gait: Gait;
  readonly rot: Float32Array; readonly off: Float32Array; readonly size: Float32Array;
  /** Bones the legs drive. */ private readonly solved: Uint8Array;
  private readonly model: Float32Array; private readonly out: Float32Array; private readonly texture: T.DataTexture;
  /** The body's drawn scale and the ground under it. `air`: 0 its feet hold the ground, 1 they hang from it (thrown, leaping, turned over). */
  scale = 1; ground = 0; air = 0;
  constructor(shape: Shape, material: T.Material, kind: GaitKind, pace: 'walk' | 'trot' | 'gallop' = 'trot') {
    const n = shape.names.length; this.shape = shape; if (n > MAX_BONES) throw new Error(`${n} bones`);
    this.rot = new Float32Array(n * 3); this.off = new Float32Array(n * 3); this.size = new Float32Array(n * 3).fill(1); this.solved = new Uint8Array(n); this.model = new Float32Array(n * 16);
    this.out = new Float32Array(SIDE * SIDE * 4); for (let i = 0; i < SIDE * SIDE / 4; i++) IDENTITY.toArray(this.out, i * 16);
    this.texture = new T.DataTexture(this.out, SIDE, SIDE, T.RGBAFormat, T.FloatType); this.texture.needsUpdate = true;
    // three asks a skeleton for its texture only: this one has no bone objects, and its numbers are ready before the frame is drawn.
    const skeleton = new T.Skeleton([], []); skeleton.boneMatrices = this.out; skeleton.boneTexture = this.texture; skeleton.update = () => {};
    this.mesh = skinned(shape, material, skeleton); this.mesh.name = 'creature-body'; this.mesh.castShadow = true; // its own soft shade is in its colours: a hard shadow across a face would only dirty it
    for (const l of shape.legs) { this.solved[l.a] = this.solved[l.b] = 1; if (l.c >= 0) this.solved[l.c] = 1; }
    this.gait = new Gait(shape.legs.map(l => newFoot(l.foot[0], l.foot[2], turns(l.tag, pace))), kind);
  }
  /** The outline: the same body and bones, drawn from behind. */
  hull(material: T.Material) { const m = skinned(this.shape, material, this.mesh.skeleton); m.raycast = () => {}; return m; }
  bone(name: string) { return this.shape.at.get(name) ?? -1; }
  /** Back to rest; the moves then add to it. */
  rest() { this.rot.fill(0); this.off.fill(0); this.size.fill(1); }
  turn(i: number, x: number, y = 0, z = 0) { if (i < 0) return; const r = this.rot; r[i * 3] += x; r[i * 3 + 1] += y; r[i * 3 + 2] += z; }
  shift(i: number, x: number, y: number, z: number) { if (i < 0) return; const o = this.off; o[i * 3] += x; o[i * 3 + 1] += y; o[i * 3 + 2] += z; }
  grow(i: number, x: number, y = x, z = x) { if (i < 0) return; const s = this.size; s[i * 3] *= x; s[i * 3 + 1] *= y; s[i * 3 + 2] *= z; }

  /** Works out every bone, once the body itself (the group the mesh hangs in) has its final place, tilt and squash. */
  finish(root: T.Object3D) {
    const { parents, pivots, legs } = this.shape, M = this.model, { rot, off, size } = this, n = parents.length;
    for (let i = 0; i < n; i++) {
      if (this.solved[i]) continue;
      const q = parents[i], j = i * 3, o = i * 16;
      const cx = Math.cos(rot[j]), sx = Math.sin(rot[j]), cy = Math.cos(rot[j + 1]), sy = Math.sin(rot[j + 1]), cz = Math.cos(rot[j + 2]), sz = Math.sin(rot[j + 2]), a = size[j], b = size[j + 1], c = size[j + 2];
      // Y, then X, then Z, then size.
      const r00 = (cy * cz + sy * sx * sz) * a, r10 = cx * sz * a, r20 = (-sy * cz + cy * sx * sz) * a, r01 = (-cy * sz + sy * sx * cz) * b, r11 = cx * cz * b, r21 = (sy * sz + cy * sx * cz) * b, r02 = sy * cx * c, r12 = -sx * c, r22 = cy * cx * c;
      const tx = pivots[j] + off[j] - (q < 0 ? 0 : pivots[q * 3]), ty = pivots[j + 1] + off[j + 1] - (q < 0 ? 0 : pivots[q * 3 + 1]), tz = pivots[j + 2] + off[j + 2] - (q < 0 ? 0 : pivots[q * 3 + 2]);
      if (q < 0) { M[o] = r00; M[o + 1] = r10; M[o + 2] = r20; M[o + 4] = r01; M[o + 5] = r11; M[o + 6] = r21; M[o + 8] = r02; M[o + 9] = r12; M[o + 10] = r22; M[o + 12] = tx; M[o + 13] = ty; M[o + 14] = tz; }
      else {
        const e = q * 16, m0 = M[e], m1 = M[e + 1], m2 = M[e + 2], m4 = M[e + 4], m5 = M[e + 5], m6 = M[e + 6], m8 = M[e + 8], m9 = M[e + 9], m10 = M[e + 10];
        M[o] = m0 * r00 + m4 * r10 + m8 * r20; M[o + 1] = m1 * r00 + m5 * r10 + m9 * r20; M[o + 2] = m2 * r00 + m6 * r10 + m10 * r20;
        M[o + 4] = m0 * r01 + m4 * r11 + m8 * r21; M[o + 5] = m1 * r01 + m5 * r11 + m9 * r21; M[o + 6] = m2 * r01 + m6 * r11 + m10 * r21;
        M[o + 8] = m0 * r02 + m4 * r12 + m8 * r22; M[o + 9] = m1 * r02 + m5 * r12 + m9 * r22; M[o + 10] = m2 * r02 + m6 * r12 + m10 * r22;
        M[o + 12] = m0 * tx + m4 * ty + m8 * tz + M[e + 12]; M[o + 13] = m1 * tx + m5 * ty + m9 * tz + M[e + 13]; M[o + 14] = m2 * tx + m6 * ty + m10 * tz + M[e + 14];
      }
    }
    // However it crouches, kneels, rolls or is knocked over, its trunk goes no lower than it stands at rest: the body comes up by what would be in the ground.
    root.updateMatrix(); INV.copy(root.matrix).invert();
    const { corners, low } = this.shape, R = root.matrix.elements, I = INV.elements, floor = Math.min(root.position.y, this.ground) + low * root.scale.y - .02; let sunk = 0;
    for (let k = 0; k < corners.length; k += 4) {
      const o = corners[k] * 16, b = corners[k] * 3, x = corners[k + 1] - pivots[b], y = corners[k + 2] - pivots[b + 1], z = corners[k + 3] - pivots[b + 2];
      const at = R[13] + R[1] * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]) + R[5] * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]) + R[9] * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]);
      if (floor - at > sunk) sunk = floor - at;
    }
    for (let i = 0; i < n; i++) if (!this.solved[i]) { const o = i * 16; if (sunk) { M[o + 12] += I[4] * sunk; M[o + 13] += I[5] * sunk; M[o + 14] += I[6] * sunk; } this.write(i, pivots[i * 3], pivots[i * 3 + 1], pivots[i * 3 + 2]); }
    if (legs.length) { const turned = root.rotation.y; for (let i = 0; i < legs.length; i++) this.solve(legs[i], this.gait.feet[i], turned); }
    this.texture.needsUpdate = true;
  }
  /** The bone's matrix for the shader: its place now, after taking its resting place away. */
  private write(i: number, px: number, py: number, pz: number) {
    const M = this.model, o = i * 16, w = this.out; for (let k = 0; k < 12; k++) w[o + k] = M[o + k];
    w[o + 3] = w[o + 7] = w[o + 11] = 0; w[o + 12] = M[o + 12] - (M[o] * px + M[o + 4] * py + M[o + 8] * pz); w[o + 13] = M[o + 13] - (M[o + 1] * px + M[o + 5] * py + M[o + 9] * pz); w[o + 14] = M[o + 14] - (M[o + 2] * px + M[o + 6] * py + M[o + 10] * pz); w[o + 15] = 1;
  }
  private solve(l: Leg, f: Foot, yaw: number) {
    const M = this.model, q = this.shape.parents[l.a], e = q * 16, piv = this.shape.pivots, hx = l.hip[0] - piv[q * 3], hy = l.hip[1] - piv[q * 3 + 1], hz = l.hip[2] - piv[q * 3 + 2];
    H.set(M[e] * hx + M[e + 4] * hy + M[e + 8] * hz + M[e + 12], M[e + 1] * hx + M[e + 5] * hy + M[e + 9] * hz + M[e + 13], M[e + 2] * hx + M[e + 6] * hy + M[e + 10] * hz + M[e + 14]);
    P.set(f.x, this.ground + f.y + l.foot[1] * this.scale, f.z).applyMatrix4(INV);
    // Off the ground its feet hang from the hips, drawn up a little.
    if (this.air > 0) { const w = this.air, j = q * 3, fx = l.foot[0] - piv[j], fy = l.foot[1] + (l.hip[1] - l.foot[1]) * .16 - piv[j + 1], fz = l.foot[2] - piv[j + 2]; P.multiplyScalar(1 - w); P.x += (M[e] * fx + M[e + 4] * fy + M[e + 8] * fz + M[e + 12]) * w; P.y += (M[e + 1] * fx + M[e + 5] * fy + M[e + 9] * fz + M[e + 13]) * w; P.z += (M[e + 2] * fx + M[e + 6] * fy + M[e + 10] * fz + M[e + 14]) * w; }
    // A paw that tips as it leaves the ground goes up with it, or its toes would dig in.
    const tip = f.down ? 0 : Math.sin(Math.PI * Math.min(1, f.t)) * .55; if (l.c >= 0 && tip && !this.air) P.y += Math.max(0, Math.sin(tip) * l.toe - f.y / this.scale);
    D.copy(P).sub(H);
    let far = D.length(); if (far < 1e-4) { D.set(0, -1, 0); far = 1e-4; } else D.divideScalar(far);
    // A leg gives a little when it is asked for more than its length (rubber, not bone: it reads as effort), and never folds flat.
    const whole = l.up + l.low, give = far > whole * .995 ? Math.min(1.65, far / (whole * .995)) : 1, up = l.up * give, low = l.low * give, reach = Math.min(far, (up + low) * .9999);
    if (far > reach) { P.copy(H).addScaledVector(D, reach); if (far > reach * 1.001 && give > 1.6) f.pull = f.down; }
    const run = Math.max(-up, Math.min(up, (up * up - low * low + reach * reach) / (2 * reach))), out = Math.sqrt(Math.max(0, up * up - run * run));
    B.set(M[e] * l.bend[0] + M[e + 4] * l.bend[1] + M[e + 8] * l.bend[2], M[e + 1] * l.bend[0] + M[e + 5] * l.bend[1] + M[e + 9] * l.bend[2], M[e + 2] * l.bend[0] + M[e + 6] * l.bend[1] + M[e + 10] * l.bend[2]);
    B.addScaledVector(D, -B.dot(D)); if (B.lengthSq() < 1e-6) B.set(0, 0, 1).addScaledVector(D, -D.z); B.normalize();
    K.copy(H).addScaledVector(D, run).addScaledVector(B, out);
    this.span(l.a, l.d1, H, K, give, l.hip); this.span(l.b, l.d2, K, P, give, l.knee);
    if (l.c < 0) return;
    // The paw keeps level and keeps the way it was put down, whatever the body does; it tips as it leaves the ground.
    const o = l.c * 16, spin = f.yaw - yaw, cy = Math.cos(spin), sy = Math.sin(spin), cx = Math.cos(tip), sx = Math.sin(tip);
    M[o] = cy; M[o + 1] = 0; M[o + 2] = -sy; M[o + 4] = sy * sx; M[o + 5] = cx; M[o + 6] = cy * sx; M[o + 8] = sy * cx; M[o + 9] = -sx; M[o + 10] = cy * cx; M[o + 12] = P.x; M[o + 13] = P.y; M[o + 14] = P.z;
    this.write(l.c, l.foot[0], l.foot[1], l.foot[2]);
  }
  /** Turns a bone from its resting direction to the line between two points, the short way, stretched along itself by `give`. */
  private span(i: number, d: number[], from: T.Vector3, to: T.Vector3, give: number, pivot: number[]) {
    const M = this.model, o = i * 16; let x = to.x - from.x, y = to.y - from.y, z = to.z - from.z; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const c = d[0] * x + d[1] * y + d[2] * z, vx = d[1] * z - d[2] * y, vy = d[2] * x - d[0] * z, vz = d[0] * y - d[1] * x, k = 1 / Math.max(1e-4, 1 + c);
    let a = vx * vx * k + c, b = vx * vy * k + vz, e = vx * vz * k - vy, f = vx * vy * k - vz, g = vy * vy * k + c, h = vy * vz * k + vx, p = vx * vz * k + vy, q = vy * vz * k - vx, r = vz * vz * k + c;
    if (give > 1) { const s = give - 1; a += x * d[0] * s; b += y * d[0] * s; e += z * d[0] * s; f += x * d[1] * s; g += y * d[1] * s; h += z * d[1] * s; p += x * d[2] * s; q += y * d[2] * s; r += z * d[2] * s; }
    M[o] = a; M[o + 1] = b; M[o + 2] = e; M[o + 4] = f; M[o + 5] = g; M[o + 6] = h; M[o + 8] = p; M[o + 9] = q; M[o + 10] = r; M[o + 12] = from.x; M[o + 13] = from.y; M[o + 14] = from.z;
    this.write(i, pivot[0], pivot[1], pivot[2]);
  }
  /** Where a bone is now, in the model's own space (tests, and things that ride on a creature). */
  whereIs(i: number, target: T.Vector3) { const o = i * 16; return target.set(this.model[o + 12], this.model[o + 13], this.model[o + 14]); }
  /** The matrix a corner pulled only by this bone gets. */
  matrixOf(i: number, target: T.Matrix4) { return target.fromArray(this.out, i * 16); }
  dispose() { this.texture.dispose(); }
}

function skinned(shape: Shape, material: T.Material, skeleton: T.Skeleton) {
  const m = new T.SkinnedMesh(shape.geometry, material); m.bindMode = T.DetachedBindMode; m.skeleton = skeleton; m.bindMatrix.identity(); m.bindMatrixInverse.identity();
  // Boxes and rays use the resting shape: the bones only stir it.
  m.boundingBox = shape.geometry.boundingBox; m.boundingSphere = shape.geometry.boundingSphere;
  m.getVertexPosition = T.Mesh.prototype.getVertexPosition; m.getVertexAttribute = T.Mesh.prototype.getVertexAttribute; return m;
}
