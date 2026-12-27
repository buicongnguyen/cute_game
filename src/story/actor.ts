/**
 * Somebody of the story in the world who is neither a friend nor an enemy: Nib, Wick, the giant, a guardian of a planet
 * at peace. A sculpted body (creatures/bodies.ts) that walks on its own feet, with a few gestures over its walk.
 */
import * as T from 'three';
import type { Mover } from '../creatures/bodies.ts';
import { creatureArt, creatureFile, creatureKit, loadBodies, moverOf } from '../creature-art.ts';
import { modelUrl } from '../assets.ts';
import { toonMaterial } from '../toon.ts';

/** The people of the story (art/blender/kit/creatures_story.py), fetched when first wanted: Nib and the sleeping giant, whom the first film needs; Wick and the giant awake. */
export const NIGHT = modelUrl('creatures-night.glb'), MORNING = modelUrl('creatures-morning.glb');
export const loadBody = async (type: string) => {
  const file = type === 'nib' || type === 'bo_sleep' ? NIGHT : type === 'wick' || type === 'bo' ? MORNING : creatureFile(type);
  if (file) await Promise.all([loadBodies(), creatureKit.also(file)]);
};

/** `reach`: arms up and forward, to take or to give; `hold`: something carried before it; `shy`: hands before its face. */
export type Act = 'none' | 'sit' | 'hold' | 'reach' | 'wave' | 'shy' | 'puff';
const CUE = { dt: 0, time: 0, seed: 1, windup: 0, strike: 0, charge: false, stun: false, broken: 0, calm: 0, air: false, spent: false, hurt: 0, weak: false, angry: false, aim: 0, away: 99 };
const turnTo = (from: number, to: number, most: number) => from + Math.max(-most, Math.min(most, Math.atan2(Math.sin(to - from), Math.cos(to - from))));

function standIn() {
  const g = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(.4, 14, 10), toonMaterial({ color: '#3a2a86' })); ball.position.y = .42; g.add(ball);
  for (const x of [-.14, .14]) { const eye = new T.Mesh(new T.SphereGeometry(.09, 10, 8), toonMaterial({ color: '#ffe45a' })); eye.position.set(x, .5, .34); g.add(eye); }
  return g;
}

export class Actor {
  readonly root: T.Group; private mover: Mover | undefined;
  x = 0; z = 0; /** The ground under it. */ y = 0; face = 0; size: number;
  /** Leaning toward where it looks (rad): the giant lies on his side. */ tilt = 0;
  act: Act = 'none'; /** 0 awake, 1 asleep or at peace. */ calm = 0; /** Its feet hang (carried, falling). */ air = false;
  /** Whom it watches. */ watch: { x: number; z: number } | null = null;
  /** Where it walks to, and how fast (m/s); null once there. */ to: { x: number; z: number } | null = null; speed = 2;
  /** Keeps a step out of walls; the stage walks through air. */ clear: ((p: { x: number; z: number }) => void) | null = null;
  private act01 = 0; private was: Act = 'none';

  constructor(root: T.Group, size = 1) {
    this.root = root; this.size = size; this.mover = moverOf(root); root.rotation.order = 'YXZ'; root.userData.environment = true;
    root.traverse(o => { o.raycast = () => {}; if (o instanceof T.Mesh && !o.userData.outline) o.castShadow = true; });
    if (size > 9) for (const o of (root.userData.outlines as T.Object3D[] | undefined) ?? []) o.visible = false; // ink as thick as a tree
  }
  /** Its own body, or a small round shadow with two eyes when its file could not be had: the story goes on. */
  static make(type: string, size = 1) { return new Actor(creatureArt(type) ?? standIn(), size); }
  put(x: number, z: number, face = this.face, y = 0) { this.x = x; this.z = z; this.face = face; this.y = y; this.to = null; return this; }
  go(x: number, z: number, speed: number) { this.to = { x, z }; this.speed = speed; return this; }
  /** Height of its head over its feet, for a bubble. */
  get tall() { return ((this.mover?.rig.shape as { top?: number } | undefined)?.top ?? 1) * this.size; }

  step(dt: number, time: number) {
    const { root, mover, to } = this;
    if (to) {
      const dx = to.x - this.x, dz = to.z - this.z, d = Math.hypot(dx, dz), step = Math.min(d, this.speed * dt);
      if (d < .05) this.to = null; else { this.x += dx / d * step; this.z += dz / d * step; this.clear?.(this); this.face = turnTo(this.face, Math.atan2(dx, dz), dt * 12); }
    } else if (this.watch) this.face = turnTo(this.face, Math.atan2(this.watch.x - this.x, this.watch.z - this.z), dt * 6);
    root.position.set(this.x, this.y, this.z); root.rotation.set(this.tilt, this.face, 0); root.scale.setScalar(this.size); if (!mover) return;
    const { rig } = mover; rig.ground = this.y; rig.scale = this.size;
    CUE.dt = dt; CUE.time = time; CUE.seed = root.id % 17; CUE.calm = this.calm; CUE.air = this.air; CUE.away = 99;
    if (this.watch && !to) { const a = Math.atan2(this.watch.x - this.x, this.watch.z - this.z) - this.face; CUE.aim = Math.atan2(Math.sin(a), Math.cos(a)); CUE.away = 1; }
    mover.pose(root, this.x, this.z, CUE);
    if (this.act !== this.was && this.act01 > 0) this.act01 = Math.max(0, this.act01 - dt * 6); else { this.was = this.act; this.act01 = Math.min(1, this.act01 + dt * 5); }
    this.gesture(this.was, this.act01 * this.act01 * (3 - 2 * this.act01), time); rig.finish(root);
  }
  private gesture(act: Act, k: number, t: number) {
    if (act === 'none' || !k) return;
    const { rig } = this.mover!, b = (n: string) => rig.bone(n), arms = (x: number, z: number) => { rig.turn(b('arm_l'), x * k, 0, z * k); rig.turn(b('arm_r'), x * k, 0, -z * k); };
    if (act === 'sit') { rig.shift(b('body'), 0, -rig.shape.hip * .58 * k, 0); arms(-.5, .1); }
    else if (act === 'hold') { arms(-1.0, .35); rig.turn(b('head'), .1 * k); }
    else if (act === 'reach') { arms(-2.3 + Math.sin(t * 5) * .06, .2); rig.turn(b('head'), -.28 * k); }
    else if (act === 'wave') { rig.turn(b('arm_l'), -2.7 * k, 0, (.35 + Math.sin(t * 9) * .45) * k); rig.turn(b('body'), 0, 0, Math.sin(t * 4.5) * .05 * k); }
    else if (act === 'shy') { arms(-2.0, -.55); rig.turn(b('head'), .30 * k, 0, Math.sin(t * 26) * .025 * k); rig.shift(b('body'), Math.sin(t * 31) * .006 * k, -rig.shape.hip * .14 * k, 0); }
    else { rig.turn(b('body'), .30 * k); rig.shift(b('body'), 0, (Math.sin(t * 9) * .018 - .02) * k, 0); arms(-.3, .3); } // out of breath
  }
}
