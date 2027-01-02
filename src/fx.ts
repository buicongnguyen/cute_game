import { perfFlags } from './perf-flags.ts';
import { queueAttributeRange } from './buffer-updates.ts';
import * as T from 'three';
import { toonMaterial } from './toon.ts';
import { CardBatch } from './glow-cards.ts';
import { nextStackSlot, stackLift, STACK, POWER_LANE_LIFT } from './feel-rules.ts';
import type { Shake } from './shake.ts';
import { PUNCH, zoomPunch } from './camera-rig.ts';
import type { CombatHit } from './combat.ts';

/**
 * Pooled visual feedback: particles, glow sparks, rings, flashes, slash arcs and
 * world-anchored floating text. Every particle of a kind shares one instanced draw
 * call, so a big hit costs the same GPU work as a small one and nothing is
 * allocated per spark.
 */
export interface BurstOptions {
  n?: number; color?: string | string[]; speed?: number; up?: number; size?: number; life?: number;
  glow?: boolean; gravity?: number; spread?: number; y?: number;
}
export interface RingOptions { color?: string; from?: number; to?: number; life?: number; y?: number; thick?: number; opacity?: number }
export interface Point3 { x: number; y?: number; z: number }

const TAU = Math.PI * 2;
const between = (min: number, max: number) => min + Math.random() * (max - min);
const tmpMatrix = new T.Matrix4(), tmpQuat = new T.Quaternion(), tmpScale = new T.Vector3(), tmpPos = new T.Vector3(), tmpColor = new T.Color();
const UP = new T.Vector3(0, 1, 0);

let glowTexture: T.Texture | null = null;
/** A soft round spark drawn once and shared by every glow particle, flash and orb. */
function softDot() {
  if (glowTexture) return glowTexture;
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (!canvas) return (glowTexture = new T.Texture());
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!, gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)'); gradient.addColorStop(.25, 'rgba(255,255,255,.85)');
  gradient.addColorStop(.6, 'rgba(255,255,255,.22)'); gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
  return (glowTexture = new T.CanvasTexture(canvas));
}

/** Particles stored as flat arrays and drawn with one InstancedMesh. */
export class ParticlePool {
  readonly mesh: T.InstancedMesh;
  count = 0;
  private readonly max: number;
  private readonly glow: boolean;
  private p: Float32Array; private v: Float32Array; private c: Float32Array;
  private life: Float32Array; private span: Float32Array; private size: Float32Array; private spin: Float32Array; private grav: Float32Array;
  private homing: Float32Array; private targets: Array<(() => T.Vector3) | null>; private arrive: Array<(() => void) | null>;
  private camera: T.Camera | null = null;
  private colorsDirty = false;

  constructor(max: number, glow: boolean) {
    this.max = max; this.glow = glow;
    const geometry = glow ? new T.PlaneGeometry(1, 1) : new T.IcosahedronGeometry(.5, 0);
    const material = glow
      ? new T.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, blending: T.AdditiveBlending })
      : toonMaterial({ flatShading: true });
    this.mesh = new T.InstancedMesh(geometry, material, max);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.setColorAt(0, tmpColor.set('#ffffff'));
    this.mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = glow ? 3 : 0;
    this.mesh.castShadow = false;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.span = new Float32Array(max); this.size = new Float32Array(max);
    this.spin = new Float32Array(max); this.grav = new Float32Array(max); this.homing = new Float32Array(max);
    this.targets = new Array(max).fill(null); this.arrive = new Array(max).fill(null);
  }

  setCamera(camera: T.Camera) { this.camera = camera; }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, color: string, gravity = 12,
    target: (() => T.Vector3) | null = null, arrive: (() => void) | null = null, homingDelay = 0) {
    let i = this.count;
    if (i >= this.max) i = Math.floor(Math.random() * this.max); // Recycle a random spark rather than drop the newest.
    else this.count++;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    tmpColor.set(color); this.c[i * 3] = tmpColor.r; this.c[i * 3 + 1] = tmpColor.g; this.c[i * 3 + 2] = tmpColor.b;
    this.life[i] = life; this.span[i] = life; this.size[i] = size; this.spin[i] = between(-10, 10); this.grav[i] = gravity;
    this.targets[i] = target; this.arrive[i] = arrive; this.homing[i] = target ? -homingDelay : 0;
    this.mesh.setColorAt(i, tmpColor);
    this.colorsDirty = true;
  }

  private remove(i: number) {
    const last = --this.count;
    if (i === last) { this.targets[i] = null; this.arrive[i] = null; return; }
    for (let k = 0; k < 3; k++) { this.p[i * 3 + k] = this.p[last * 3 + k]; this.v[i * 3 + k] = this.v[last * 3 + k]; this.c[i * 3 + k] = this.c[last * 3 + k]; }
    this.life[i] = this.life[last]; this.span[i] = this.span[last]; this.size[i] = this.size[last]; this.spin[i] = this.spin[last];
    this.grav[i] = this.grav[last]; this.homing[i] = this.homing[last]; this.targets[i] = this.targets[last]; this.arrive[i] = this.arrive[last];
    this.targets[last] = null; this.arrive[last] = null;
    this.mesh.setColorAt(i, tmpColor.setRGB(this.c[i * 3], this.c[i * 3 + 1], this.c[i * 3 + 2]));
    this.colorsDirty = true;
  }

  update(dt: number) {
    const faceCamera = this.glow && this.camera;
    for (let i = 0; i < this.count; i++) {
      const target = this.targets[i];
      if (target) {
        this.homing[i] += dt;
        if (this.homing[i] > 0) {
          // Loot orbs drift, then home in on the player and vanish on arrival.
          const goal = target(), dx = goal.x - this.p[i * 3], dy = goal.y + 1 - this.p[i * 3 + 1], dz = goal.z - this.p[i * 3 + 2];
          const distance = Math.hypot(dx, dy, dz), pull = Math.min(1, this.homing[i] * 1.5) * 30;
          if (distance < .45) { const done = this.arrive[i]; this.remove(i--); done?.(); continue; }
          this.v[i * 3] += (dx / distance * pull - this.v[i * 3]) * Math.min(1, dt * 6);
          this.v[i * 3 + 1] += (dy / distance * pull - this.v[i * 3 + 1]) * Math.min(1, dt * 6);
          this.v[i * 3 + 2] += (dz / distance * pull - this.v[i * 3 + 2]) * Math.min(1, dt * 6);
          this.life[i] = Math.max(this.life[i], .2);
        } else this.v[i * 3 + 1] -= this.grav[i] * dt * .4;
      } else this.v[i * 3 + 1] -= this.grav[i] * dt;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.remove(i--); continue; }
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      if (this.p[i * 3 + 1] < .03 && !target) { this.p[i * 3 + 1] = .03; this.v[i * 3 + 1] *= -.35; this.v[i * 3] *= .6; this.v[i * 3 + 2] *= .6; }
      const fade = this.life[i] / this.span[i], scale = this.size[i] * (this.glow ? .4 + fade * .6 : Math.min(1, fade * 1.6));
      tmpPos.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
      if (faceCamera) tmpQuat.copy(this.camera!.quaternion);
      else tmpQuat.setFromAxisAngle(UP, this.spin[i] * (this.span[i] - this.life[i]));
      this.mesh.setMatrixAt(i, tmpMatrix.compose(tmpPos, tmpQuat, tmpScale.setScalar(scale)));
    }
    this.mesh.count = this.count;
    if (perfFlags.selectiveParticleUploads) {
      // count controls expiry/clear; unused tail slots never need a GPU write.
      if (this.count) queueAttributeRange(this.mesh.instanceMatrix, 0, this.count * 16);
      if (this.count && this.colorsDirty && this.mesh.instanceColor) {
        queueAttributeRange(this.mesh.instanceColor, 0, this.count * 3);
        this.colorsDirty = false;
      }
    } else {
      this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) { this.mesh.instanceColor.clearUpdateRanges(); this.mesh.instanceColor.needsUpdate = true; }
      this.colorsDirty = true; // A/B switch back must synchronize colours.
    }
  }

  clear() { this.count = 0; this.mesh.count = 0; this.targets.fill(null); this.arrive.fill(null); }
}

type TransientKind = 'ring' | 'flash' | 'arc' | 'spark';
/** A ring, light, swing or impact star that is alive: painted as a glow card every frame, and pooled when it is over. */
interface Transient { kind: TransientKind; x: number; y: number; z: number; color: string; t: number; life: number; from: number; to: number; opacity: number; facing: number; a: number; b: number }
interface Floater { el: HTMLElement; pos: T.Vector3; t: number; life: number; vx: number; lane?: boolean; /** A word: never higher on the screen than this (px), so the boss's health bar does not cover it. */ roof?: number }

/** Scene-level effects plus camera shake and hit-stop state shared by the game loop. */
export class Effects {
  readonly sparks = new ParticlePool(420, false);
  readonly glow = new ParticlePool(360, true);
  /** 0–1: fewer particles on lower graphics settings. */
  density = 1;
  /** The camera's shake (shake.ts) and the feel of a landed blow (hit-stop.ts hitFeel: it returns the cents the blow's sound goes up by). Both come after Start (features/comfort.ts): until then the camera neither shakes nor punches, whatever asks for it. */
  rig?: Shake; feel?: (hit: CombatHit, broke: boolean, kill: boolean, chain: number) => number;
  /** The seconds of hit-stop still to spend (main.ts frame). */
  hitstop = 0;
  /** A world step has run since the hit-stop was asked for, so the blow it holds on has been posed (main.ts frame waits for it). */
  posed = false;
  /** Seconds since the last zoom punch (camera-rig.ts zoomPunch). */
  private punchT = 1;
  /** The Flashes setting: 1, or .5 on Low; .5 too until features/comfort.ts has read the stored choice (the safe value). It scales the light blooms here and a creature's white hit flash (world.ts). */
  flashes = .5;
  /** A phone's buzz, through the game's one gate (main.ts vibrate: the Vibration switch, a touch screen); features/comfort.ts puts it here. */
  buzz?: (pattern: number | number[]) => void;
  /** Asked by that gate before every buzz: false when a longer one is still running and this one would cut it short (features/comfort.ts). */
  buzzFree?: (pattern: number | number[]) => boolean;
  private root = new T.Group();
  private transients: Transient[] = [];
  /** Finished rings, flashes, swings and stars wait here for the next hit: nothing is allocated per blow. */
  private free: Transient[] = [];
  /** All of them in one draw (glow-cards.ts). */
  readonly cards = new CardBatch(256);
  private floaters: Floater[] = [];
  private layer: HTMLElement | null = null;
  private camera: T.Camera;
  private project = new T.Vector3();
  private side = 1;
  /** Damage-number stacks by key (a creature's id): the slot of its last number and when it showed. */
  private stacks = new Map<string, { slot: number; t: number }>();
  private textClock = 0;

  constructor(scene: T.Scene, camera: T.Camera, layer?: HTMLElement | null) {
    this.camera = camera; this.layer = layer ?? null;
    this.root.name = 'effects';
    this.root.add(this.sparks.mesh, this.glow.mesh, this.cards.mesh);
    this.glow.setCamera(camera);
    scene.add(this.root);
  }

  setTextLayer(layer: HTMLElement) { this.layer = layer; }
  /** Re-attach after a world rebuild replaced the scene contents. */
  attach(scene: T.Scene) { if (this.root.parent !== scene) scene.add(this.root); }

  burst(at: Point3, { n = 10, color = '#ffffff', speed = 5, up = 4, size = .12, life = .8, glow = false, gravity = 12, spread = 1, y = .6 }: BurstOptions = {}) {
    const pool = glow ? this.glow : this.sparks, colors = Array.isArray(color) ? color : [color];
    const count = Math.max(1, Math.round(n * this.density));
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU, velocity = between(.3, 1) * speed;
      pool.emit(at.x + between(-.2, .2) * spread, (at.y ?? 0) + y, at.z + between(-.2, .2) * spread,
        Math.cos(angle) * velocity, between(.4, 1) * up, Math.sin(angle) * velocity,
        between(.6, 1) * life, between(.6, 1.2) * size * (glow ? 2.4 : 1), colors[i % colors.length], gravity);
    }
  }

  /** Glowing orbs that pop out, then fly into `target` (loot, experience). */
  orbs(at: Point3, count: number, color: string, target: () => T.Vector3, arrive?: () => void) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      this.glow.emit(at.x, (at.y ?? 0) + 1, at.z, Math.cos(angle) * 4, between(4, 7), Math.sin(angle) * 4, 3, .42, color, 4, target, i === 0 ? arrive ?? null : null, .25 + i * .04);
    }
  }

  private take(kind: TransientKind, at: Point3, y: number, color: string, life: number, from: number, to: number, opacity: number, facing = 0, a = 0, b = 0) {
    const fx = this.free.pop() ?? {} as Transient; this.transients.push(Object.assign(fx, { kind, x: at.x, y, z: at.z, color, t: 0, life, from, to, opacity, facing, a, b }));
  }

  /** A ring of light on the ground; `thick` is its band as a part of its radius (1 = the whole disc, softly). */
  ring(at: Point3, { color = '#ffffff', from = .3, to = 4, life = .5, y = .08, thick = .18, opacity = .9 }: RingOptions = {}) { this.take('ring', at, y, color, life, from, to, opacity, 0, thick); }

  /** A quick bloom of light at a point, used for magic and muzzle flashes. */
  flash(at: Point3, color = '#ffffff', size = 1.4, life = .12) { this.take('flash', at, at.y ?? 1, color, life, size * .6, size, this.flashes * 1.5); }

  /** The impact star at the point of contact: an inked cartoon star for about a tenth of a second, turned at random. */
  spark(at: Point3, size = 1.3, life = .1, color = '#ffffff') { this.take('spark', at, at.y ?? 1, color === '#ffffff' ? '#ffd84a' : color, life, size * .36, size * .56, 1, Math.random() * TAU, Math.random()); }

  /**
   * The swoosh of a swing: a tapering crescent in front of the attacker. `opacity`, `from` and `to` (its size at the start
   * and the end, as parts of `radius`) turn it into the thin, still mark of a hit's area.
   */
  slash(at: Point3, facing: number, radius = 2.2, color = '#ffffff', { arc = 2.2, y = .9, life = .22, thick = .55, opacity = .9, from = .75, to = 1.08 } = {}) {
    this.take('arc', at, (at.y ?? 0) + y, color, life, from * radius, to * radius, opacity, facing, arc / TAU, thick / radius);
  }

  /**
   * Floating text anchored to a world point. Styles: dmg, crit, hurt, heal, xp, item, big, alert, callout.
   * Numbers land alternately left and right of the point, within ±0.3 m, so two creatures hit by
   * one spin tick never stack their numbers.
   */
  text(at: Point3, message: string, style = '', stack?: string) {
    if (!this.layer) return;
    const el = document.createElement('span');
    el.className = `float ${style}`; el.textContent = message;
    this.layer.append(el);
    // A creature's damage numbers stack upwards while blows keep landing (feel-rules.ts STACK), like the reference;
    // other numbers alternate left and right of the point and drift outward, so quick hits do not land on one spot.
    if (stack) {
      const last = this.stacks.get(stack), slot = last ? nextStackSlot(last.slot, last.t, this.textClock) : 0;
      this.stacks.set(stack, { slot, t: this.textClock });
      if (this.stacks.size > 64) for (const [key, value] of this.stacks) if (this.textClock - value.t > STACK.gap) this.stacks.delete(key);
      this.floaters.push({ el, pos: new T.Vector3(at.x + between(-.12, .12), (at.y ?? 0) + 1.6 + stackLift(slot), at.z), t: 0, life: style.includes('big') ? 1.1 : .85, vx: 0 });
      if (this.floaters.length > 40) { const old = this.floaters.shift()!; old.el.remove(); }
      return;
    }
    // The lane (the hero's power-ready call): one at a time, still and centred, above every damage number.
    if (style.includes('lane')) {
      for (let i = this.floaters.length - 1; i >= 0; i--) if (this.floaters[i].lane) { this.floaters[i].el.remove(); this.floaters.splice(i, 1); }
      this.floaters.push({ el, pos: new T.Vector3(at.x, (at.y ?? 0) + POWER_LANE_LIFT, at.z), t: 0, life: 1.2, vx: 0, lane: true });
      return;
    }
    const side = this.side = -this.side, centred = style.includes('callout') || style.includes('alert') || style.includes('skillname');
    this.floaters.push({ el, pos: new T.Vector3(at.x + (centred ? 0 : side * between(.25, .5)), (at.y ?? 0) + 1.8, at.z + (centred ? 0 : between(-.3, .3))), t: 0, life: style.includes('callout') ? 1.6 : style.includes('big') ? 1.3 : 1, vx: centred ? 0 : side * .6, roof: centred ? this.roof() : undefined });
    if (this.floaters.length > 40) { const old = this.floaters.shift()!; old.el.remove(); }
  }

  /** A camera shake of `amount` (metres at its start); with (dx, dz) it kicks along that way first. */
  shake(amount: number, dx = 0, dz = 0) { this.rig?.add(amount, dx, dz); }
  /** Asks for a hit-stop; the longer of two wins. `_light`: a plain light hit (hit-stop.ts budgetStops reads it once the features are there). */
  freeze(seconds: number, _light?: boolean) { if (!(this.hitstop > 0)) this.posed = false; this.hitstop = Math.max(this.hitstop, seconds); }
  /** The zoom punch: the camera jumps 3% closer and is back in 80 ms (not with Screen shake Off). */
  punch() { this.punchT = 0; }
  /** The camera's roll for this frame (rad). */
  get roll() { return this.rig?.roll ?? 0; }

  /**
   * Camera offset for this frame; the world adds it after following the player. With `view` (the camera's place from
   * its target) the zoom punch is in it too: that much of the way towards the target.
   */
  shakeOffset(dt: number, out: T.Vector3, view?: T.Vector3) {
    if (this.rig) this.rig.offset(dt, out); else out.set(0, 0, 0);
    if (this.punchT < PUNCH.time) { if (view) out.addScaledVector(view, zoomPunch(this.punchT, this.rig?.gain ?? 0) - 1); this.punchT += dt; }
    return out;
  }

  update(dt: number) {
    this.posed = true; this.sparks.update(dt); this.glow.update(dt);
    const cards = this.cards; cards.clear(); let kept = 0;
    for (const fx of this.transients) {
      fx.t += dt; const r = Math.min(1, fx.t / fx.life); if (r >= 1) { this.free.push(fx); continue; } this.transients[kept++] = fx;
      const size = fx.from + (fx.to - fx.from) * (fx.kind === 'flash' ? r : 1 - (1 - r) ** 3), alpha = fx.opacity * (1 - r);
      if (fx.kind === 'ring') { if (fx.a > .8) cards.flat('pool', fx.color, fx.x, fx.y, fx.z, size * 1.08, size * 1.08, 0, alpha * 1.5, 0, .35, .3); else cards.flat('ring', fx.color, fx.x, fx.y, fx.z, size, size, 0, alpha, fx.a); }
      else if (fx.kind === 'arc') cards.flat('slash', fx.color, fx.x, fx.y, fx.z, size, size, fx.facing, alpha, fx.a, fx.b);
      else if (fx.kind === 'flash') cards.face('glow', fx.color, fx.x, fx.y, fx.z, size, size, alpha, 0, 0, 0, .75);
      else cards.face('burst', fx.color, fx.x, fx.y, fx.z, size, size, r < .6 ? 1 : (1 - r) / .4, fx.facing, fx.a); // the star holds full strength, then snaps out
    }
    this.transients.length = kept; cards.commit();
  }

  /** Just under the boss's health bar where that hangs at the top (upright phones), else 0. Read once per word. */
  private roof() { const bar = document.getElementById('boss-bar')?.getBoundingClientRect(); return bar?.height && bar.bottom < innerHeight / 2 ? bar.bottom + 18 : 0; }

  /** Floating text follows its world point every frame, so it never lags the camera. */
  updateText(dt: number, width: number, height: number) {
    this.textClock += dt;
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i]; f.t += dt; if (!f.lane) f.pos.y += dt * 1.4; f.pos.x += dt * f.vx;
      const r = f.t / f.life;
      if (r >= 1) { f.el.remove(); this.floaters.splice(i, 1); continue; }
      this.project.copy(f.pos).project(this.camera);
      // Phones get 0.8x text so numbers and loot lines cover less of a narrow fight.
      const pop = (f.t < .12 ? .6 + f.t / .12 * .7 : 1.3 - Math.min(.3, (f.t - .12) * 1.5)) * (width < 600 ? .8 : 1);
      f.el.style.transform = `translate(${(this.project.x * .5 + .5) * width}px,${Math.max(f.roof ?? -height, (-this.project.y * .5 + .5) * height)}px) translate(-50%,-50%) scale(${pop.toFixed(3)})`;
      f.el.style.opacity = r > .7 ? String((1 - r) / .3) : '1';
    }
  }

  clear() {
    this.sparks.clear(); this.glow.clear();
    this.free.push(...this.transients); this.transients = []; this.cards.clear(); this.cards.commit();
    for (const f of this.floaters) f.el.remove();
    this.floaters = []; this.stacks.clear();
    if (this.rig) this.rig.trauma = 0; this.punchT = 1; this.hitstop = 0;
  }

  get activeCount() { return this.sparks.count + this.glow.count + this.transients.length; }
  /** Finished effect objects waiting for reuse (tests). */
  get pooledCount() { return this.free.length; }
}
