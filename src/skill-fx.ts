import * as T from 'three';
import { RibbonBatch } from './ribbons.ts';
import type { Effects } from './fx.ts';
import type { CombatEffect } from './combat.ts';
import { DisguiseFx } from './disguise-fx.ts';

/**
 * Electric shots and bursts (look 'shock'): crackling bolts, a blue-white flash, branching arcs, and a ⚡ mark (`shock`
 * seconds) on every creature inside the burst, which combat-view/hud read through statusMarks. Pooled, two ribbon draws,
 * nothing allocated per frame. The combat simulation decides every hit; this only draws what an effect says, so remote
 * players see the same. The looks of the disguise skills are disguise-fx.ts.
 */
export interface ShockTarget { x: number; z: number; radius: number; hp: number; shock?: number }
export interface SkillFxHost {
  /** The explorer model (local or remote) standing within ~1.5 m of x,z, null when none. */
  explorerAt(x: number, z: number): T.Object3D | null;
  ground(x: number, z: number): number;
  targets(): readonly ShockTarget[];
  sound(kind: 'shock' | 'zap'): void;
  /** Particle density 0-1 of the graphics setting, and whether a cast at x,z is the local player's. */
  density?(): number;
  isLocal?(x: number, z: number): boolean;
}
/** Seconds a creature shows ⚡ after an electric hit. */
export const SHOCK_MARK = 1.1;
const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

interface Bolt { live: boolean; a: Float32Array; b: Float32Array; seg: Float32Array; n: number; forks: number; life: number; max: number; width: number; jag: number; branches: number; next: number; flicker: number }

const MAX_SEG = 16, CRACKLE_QUEUE = 24;
const GLOW_BLUE = new T.Color('#2a8cff'), CORE_WHITE = new T.Color('#f4fdff');

export class SkillFx {
  readonly disguises:DisguiseFx;
  readonly root = new T.Group();
  readonly glow = new RibbonBatch(1024, { renderOrder: 3 });
  readonly core = new RibbonBatch(768, { renderOrder: 4 });
  private bolts: Bolt[] = Array.from({ length: 64 }, () => ({ live: false, a: new Float32Array(3), b: new Float32Array(3), seg: new Float32Array(MAX_SEG * 6), n: 0, forks: 0, life: 0, max: 1, width: .1, jag: .2, branches: 0, next: 0, flicker: 1 }));
  private crackles = new Float32Array(CRACKLE_QUEUE * 5); private crackleCount = 0;
  private shocked = new Set<ShockTarget>();
  private time = 0; private lastSound = -1; private fx: Effects | null; private host: SkillFxHost; private scene: T.Scene;
  private u = new T.Vector3(); private v = new T.Vector3(); private d = new T.Vector3();

  constructor(scene: T.Scene, fx: Effects | null, host: SkillFxHost) {
    this.disguises=new DisguiseFx(host);this.root.add(this.disguises.root);
    this.scene = scene; this.fx = fx; this.host = host;
    this.root.name = 'skill-fx';
    this.root.add(this.glow.mesh, this.core.mesh);
    scene.add(this.root);
  }
  /** True while anything is drawn (tests and the idle early-out). */
  get busy() { return this.disguises.busy || this.bolts.some(b => b.live) || this.crackleCount > 0 || this.shocked.size > 0; }
  get liveBolts() { return this.bolts.reduce((n, b) => n + (b.live ? 1 : 0), 0); }

  /** An electric burst (look 'shock') of `e.radius`: flash, branching arcs, sparks, a ring, ⚡ on every creature inside (`mark`). */
  shock(e: CombatEffect, strong = e.radius >= 1.5, mark = true) {
    const y = this.host.ground(e.x, e.z), r = Math.max(.6, e.radius), size = strong ? 1 : .6;
    this.fx?.flash({ x: e.x, y: y + .8, z: e.z }, '#ffffff', 1.4 * size + .4, .09);
    this.fx?.flash({ x: e.x, y: y + .8, z: e.z }, '#5fbfff', 2.6 * size + .6, .2);
    this.fx?.burst({ x: e.x, y, z: e.z }, { n: strong ? 12 : 6, color: ['#ffffff', '#bfefff', '#5fbfff'], glow: true, size: .08, speed: 5 + r, up: 3, life: .35, y: .6, gravity: 5 });
    if (strong) this.fx?.ring({ x: e.x, z: e.z }, { color: '#9fe6ff', from: .3, to: r, life: .28, y: y + .12, thick: .12, opacity: .9 });
    const count = strong ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const a = (i + Math.random() * .7) / count * TAU, d = r * rand(.55, 1);
      this.bolt(e.x, y + rand(.7, 1), e.z, e.x + Math.sin(a) * d, y + rand(.05, .8), e.z + Math.cos(a) * d, { life: rand(.2, .32), width: strong ? .14 : .1, branches: strong ? 2 : 1 });
    }
    if (mark) for (const t of this.host.targets()) if (t.hp > 0 && Math.hypot(t.x - e.x, t.z - e.z) <= r + t.radius) { t.shock = Math.max(t.shock ?? 0, SHOCK_MARK); this.shocked.add(t); }
    if (this.time - this.lastSound > .09) { this.lastSound = this.time; this.host.sound('shock'); }
  }

  /** A crackling lightning bolt from a to b (re-jagged 30 times a second), with small forks. */
  bolt(ax: number, ay: number, az: number, bx: number, by: number, bz: number, { life = .2, width = .1, jag = .16, branches = 1 } = {}) {
    const b = this.bolts.find(x => !x.live) ?? this.bolts.reduce((p, q) => p.life < q.life ? p : q);
    b.live = true; b.a[0] = ax; b.a[1] = ay; b.a[2] = az; b.b[0] = bx; b.b[1] = by; b.b[2] = bz;
    b.life = b.max = life; b.width = width; b.jag = jag; b.branches = branches; b.next = 0;
    return b;
  }

  /** A flying electric shot at x,y,z heading dx,dz: drawn this frame as a glowing streak with a crackle. */
  crackle(x: number, y: number, z: number, dx: number, dz: number) {
    if (this.crackleCount >= CRACKLE_QUEUE) return;
    const i = this.crackleCount++ * 5; this.crackles[i] = x; this.crackles[i + 1] = y; this.crackles[i + 2] = z; this.crackles[i + 3] = dx; this.crackles[i + 4] = dz;
  }

  update(dt: number) {
    if (this.root.parent !== this.scene) this.scene.add(this.root);
    this.time += dt;
    this.glow.clear(); this.core.clear();
    if (this.busy) { this.drawBolts(dt); this.drawCrackles(); this.drawShocked(dt); }
    this.glow.commit(); this.core.commit();
  }

  private forkAt = new Int8Array(4);
  private segment(b: Bolt, i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) { const o = i * 6, s = b.seg; s[o] = ax; s[o + 1] = ay; s[o + 2] = az; s[o + 3] = bx; s[o + 4] = by; s[o + 5] = bz; }
  private jag(b: Bolt) {
    const ax = b.a[0], ay = b.a[1], az = b.a[2], d = this.d.set(b.b[0] - ax, b.b[1] - ay, b.b[2] - az), length = d.length() || 1;
    d.multiplyScalar(1 / length);
    this.u.set(0, 1, 0).cross(d); if (this.u.lengthSq() < 1e-4) this.u.set(1, 0, 0); this.u.normalize(); this.v.copy(d).cross(this.u);
    const points = Math.max(3, Math.min(9, Math.round(length / .32) + 2)), amp = b.jag * Math.min(1.4, length);
    let n = 0, forks = 0, px = ax, py = ay, pz = az;
    for (let i = 1; i < points; i++) {
      const s = i / (points - 1), taper = i === points - 1 ? 0 : Math.sin(s * Math.PI), ou = rand(-1, 1) * amp * taper, ov = rand(-1, 1) * amp * taper;
      const x = ax + d.x * length * s + this.u.x * ou + this.v.x * ov, y = ay + d.y * length * s + this.u.y * ou + this.v.y * ov, z = az + d.z * length * s + this.u.z * ou + this.v.z * ov;
      this.segment(b, n++, px, py, pz, x, y, z); px = x; py = y; pz = z;
      if (i < points - 1 && forks < b.branches && Math.random() < .45) this.forkAt[forks++] = n - 1;
    }
    // Forks: a short two-step zigzag leaving a joint at up to 50° from the main bolt.
    for (let f = 0; f < forks && n + 2 <= MAX_SEG; f++) {
      const k = this.forkAt[f], reach = length * rand(.18, .32);
      let bx = b.seg[k * 6 + 3], by = b.seg[k * 6 + 4], bz = b.seg[k * 6 + 5];
      for (let step = 0; step < 2; step++) {
        const turn = rand(-.9, .9), x = bx + (d.x + this.u.x * turn) * reach * .5 + this.v.x * rand(-.3, .3) * reach, y = by + (d.y + this.u.y * turn) * reach * .5 + rand(-.15, .1), z = bz + (d.z + this.u.z * turn) * reach * .5 + this.v.z * rand(-.3, .3) * reach;
        this.segment(b, n++, bx, by, bz, x, y, z); bx = x; by = y; bz = z;
      }
    }
    b.n = n; b.forks = n - (points - 1); b.flicker = rand(.65, 1);
  }

  private drawBolts(dt: number) {
    for (const b of this.bolts) {
      if (!b.live) continue;
      b.life -= dt; if (b.life <= 0) { b.live = false; continue; }
      b.next -= dt; if (b.next <= 0) { b.next = 1 / 30; this.jag(b); }
      const k = Math.sqrt(b.life / b.max) * b.flicker;
      for (let i = 0; i < b.n; i++) {
        const o = i * 6, w = b.width * (i < b.n - b.forks ? 1 : .6);
        this.glow.add(b.seg[o], b.seg[o + 1], b.seg[o + 2], b.seg[o + 3], b.seg[o + 4], b.seg[o + 5], w * 3.6, w * 3.6, GLOW_BLUE, .8 * k, 0);
        this.core.add(b.seg[o], b.seg[o + 1], b.seg[o + 2], b.seg[o + 3], b.seg[o + 4], b.seg[o + 5], w, w, CORE_WHITE, k, 1);
      }
    }
  }

  private drawCrackles() {
    for (let i = 0; i < this.crackleCount; i++) {
      const o = i * 5, x = this.crackles[o], y = this.crackles[o + 1], z = this.crackles[o + 2], dx = this.crackles[o + 3], dz = this.crackles[o + 4];
      // A streak behind the shot (wide at the head), and a few jagged sparks jumping off it.
      this.glow.add(x - dx * .9, y, z - dz * .9, x, y, z, .06, .42, GLOW_BLUE, .75, 0);
      this.core.add(x - dx * .6, y, z - dz * .6, x, y, z, .02, .12, CORE_WHITE, .95, 1);
      for (let j = 0; j < 2; j++) {
        const a = Math.random() * TAU, r = rand(.2, .38), mx = x + Math.cos(a) * r * .5 + rand(-.08, .08), my = y + rand(-.15, .15), mz = z + Math.sin(a) * r * .5 + rand(-.08, .08);
        const ex = x + Math.cos(a + rand(-.6, .6)) * r, ey = y + rand(-.25, .25), ez = z + Math.sin(a + rand(-.6, .6)) * r;
        this.core.add(x, y, z, mx, my, mz, .035, .03, CORE_WHITE, .9, 1); this.core.add(mx, my, mz, ex, ey, ez, .03, .02, CORE_WHITE, .8, 1);
        this.glow.add(x, y, z, ex, ey, ez, .12, .08, GLOW_BLUE, .45, 0);
      }
    }
    this.crackleCount = 0;
  }

  /** Shocked creatures count their ⚡ down and twitch with a small spark now and then. */
  private drawShocked(dt: number) {
    for (const t of this.shocked) {
      t.shock = Math.max(0, (t.shock ?? 0) - dt);
      if (t.shock <= 0 || t.hp <= 0) { t.shock = 0; this.shocked.delete(t); continue; }
      if (Math.random() < dt * 7) {
        const y = this.host.ground(t.x, t.z), a = Math.random() * TAU, r = t.radius * rand(.4, .9), h = rand(.4, 1.2);
        this.bolt(t.x + Math.cos(a) * r, y + h, t.z + Math.sin(a) * r, t.x + Math.cos(a + 1.6) * r, y + h + rand(-.3, .3), t.z + Math.sin(a + 1.6) * r, { life: .09, width: .05, jag: .25, branches: 0 });
      }
    }
  }

  clear() {
    this.disguises.clear();
    for (const b of this.bolts) b.live = false;
    for (const t of this.shocked) t.shock = 0; this.shocked.clear(); this.crackleCount = 0;
    this.glow.clear(); this.core.clear(); this.glow.commit(); this.core.commit();
  }
}
