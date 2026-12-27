/**
 * Where a creature's feet stand. A foot on the ground is held at its spot in the world until its turn to step, so it can
 * not slide, whatever moves the body: a stroll, a chase, a charge, a turn on the spot or a knock. The clock that decides
 * whose turn it is runs on the ground covered, never on time.
 *
 * Plain numbers, no three.js: tests/creature-gait.test.ts walks these feet and measures how far a standing one moves.
 */
export interface Foot {
  /** Its resting place under the body (metres of the model, body's own axes: side, ahead). */ side: number; ahead: number;
  /** Its turn in the cycle (0-1). */ offset: number;
  /** Where it is now: on the ground plane, how high, and which way it points. */ x: number; z: number; y: number; yaw: number;
  /** Standing; else `t` runs 0-1 through its step, from (fromX, fromZ). `hurry`: a step taken out of turn, by time; `pull`: the leg could not reach it any more (rig.ts), so it must step. */
  down: boolean; t: number; fromX: number; fromZ: number; fromYaw: number; hurry: boolean; pull: boolean;
}
export const newFoot = (side: number, ahead: number, offset = 0): Foot => ({ side, ahead, offset, x: 0, z: 0, y: 0, yaw: 0, down: true, t: 0, fromX: 0, fromZ: 0, fromYaw: 0, hurry: false, pull: false });

/** walk: feet in turn. hop: the body leaps from spot to spot. still: it never leaves its place. */
export type GaitKind = 'walk' | 'hop' | 'still';
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, lo: number, hi: number) => v < lo ? lo : v > hi ? hi : v;
const ease = (t: number) => t * t * (3 - 2 * t);
/** Seconds of a step taken out of turn (settling after a stop, catching up after a knock), and of one hop. */
export const STEP_TIME = .17, HOP_TIME = .46;
/** The part of a hop spent on the ground. */
export const HOP_REST = .36;

export class Gait {
  /** The body's drawn size. */ size = 1; phase = 0; /** Metres a second, smoothed, and its direction. */ speed = 0; vx = 0; vz = 0; dirX = 0; dirZ = 1;
  /** Speed change ahead and to the side (m/s², smoothed) and turning (rad/s): what tails and ears answer to. */
  push = 0; sway = 0; spin = 0;
  moving = false; /** 0 at rest, 1 in full stride. */ blend = 0;
  /** How long one full cycle is on the ground now, the part of it a foot stands, and how far it is passed over while it does. */
  stride = 1; duty = .6; reach = .5; lift = .1;
  /** hop: how far the drawn body is from the body of the rules, its height, and the squash (-1 pressed … +1 stretched). */
  ox = 0; oz = 0; up = 0; press = 0;
  private x = NaN; private z = NaN; private yaw = 0;
  readonly feet: Foot[]; kind: GaitKind;
  constructor(feet: Foot[], kind: GaitKind) { this.feet = feet; this.kind = kind; if (kind === 'hop') this.phase = HOP_REST / 2; }

  /** Puts every foot under the body at once (it was moved there by the game, not on its legs). */
  place(x: number, z: number, yaw: number) {
    this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = this.speed = this.push = this.sway = this.spin = this.ox = this.oz = this.up = this.press = 0;
    const s = Math.sin(yaw) * this.size, c = Math.cos(yaw) * this.size;
    for (const f of this.feet) { f.x = x + s * f.ahead + c * f.side; f.z = z + c * f.ahead - s * f.side; f.y = 0; f.yaw = yaw; f.down = true; f.t = 0; f.hurry = false; }
  }

  /**
   * One frame: the body is at (x, z) facing `yaw`; `leg` is its hip height in metres. `free`: its feet are off the
   * ground (thrown, stunned in the air), so they hang under it.
   */
  step(dt: number, x: number, z: number, yaw: number, leg: number, free = false) {
    if (!(dt > 0)) { if (Number.isNaN(this.x)) this.place(x, z, yaw); return; }
    const dx = x - this.x, dz = z - this.z, dist = Math.hypot(dx, dz);
    if (!(dist < Math.max(2.5, leg * 4))) { this.place(x, z, yaw); return; }
    const k = Math.min(1, dt * 12), wasX = this.vx, wasZ = this.vz, turned = turn(yaw - this.yaw);
    this.vx += (dx / dt - this.vx) * k; this.vz += (dz / dt - this.vz) * k; this.speed = Math.hypot(this.vx, this.vz);
    this.x = x; this.z = z; this.yaw = yaw;
    const s = Math.sin(yaw), c = Math.cos(yaw), ax = (this.vx - wasX) / dt, az = (this.vz - wasZ) / dt;
    this.push += (ax * s + az * c - this.push) * k; this.sway += (ax * c - az * s - this.sway) * k; this.spin += (clamp(turned / dt, -12, 12) - this.spin) * k;
    this.moving = dist > dt * .15;
    if (this.speed > .1) { this.dirX = this.vx / this.speed; this.dirZ = this.vz / this.speed; }
    this.blend += ((this.moving ? 1 : 0) - this.blend) * Math.min(1, dt * 9);
    if (this.kind === 'still') return;
    if (this.kind === 'hop') { this.hop(dt, dist, x, z, s, c, leg, free); return; }

    // The faster it goes for its size, the longer the step and the shorter each foot stands.
    const u = this.speed / Math.max(.1, leg * 3);
    this.duty = clamp(.70 - .15 * u, .32, .70); this.reach = leg * clamp(.62 + .34 * u, .62, 1.18); this.stride = this.reach / this.duty; this.lift = leg * clamp(.16 + .12 * u, .16, .42);
    if (this.moving) this.phase = (this.phase + dist / this.stride) % 1;
    let worst: Foot | null = null, far = leg * .16, busy = false;
    for (const f of this.feet) {
      const rx = x + (s * f.ahead + c * f.side) * this.size, rz = z + (c * f.ahead - s * f.side) * this.size, p = (this.phase + f.offset) % 1, stands = p < this.duty;
      if (f.down) {
        const off = Math.hypot(f.x - rx, f.z - rz);
        // Out of turn: the body was knocked or carried further than the leg reaches.
        if (free || f.pull || off > this.reach * .5 + leg * .75) this.raise(f, true);
        else if (this.moving && !stands) this.raise(f, false);
        else if (!this.moving) { const need = Math.max(off, Math.abs(turn(yaw - f.yaw)) * leg * .3); if (need > far) { far = need; worst = f; } }
      }
      if (f.down) continue;
      if (free) { f.x += (rx - f.x) * Math.min(1, dt * 14); f.z += (rz - f.z) * Math.min(1, dt * 14); f.y += (leg * .12 - f.y) * Math.min(1, dt * 10); f.t = .5; f.yaw = yaw; f.fromX = f.x; f.fromZ = f.z; f.hurry = true; continue; }
      if (!this.moving) f.hurry = true;
      const was = f.t; f.t = f.hurry ? f.t + dt / STEP_TIME : stands ? 1 : (p - this.duty) / (1 - this.duty);
      if (!f.hurry && f.t < was) f.t = was;
      // Where it will come down: ahead of its place by half the ground it then stands through, plus what the body still covers meanwhile.
      const left = 1 - Math.min(1, f.t), lead = this.moving ? this.reach * .5 + left * (f.hurry ? this.speed * STEP_TIME : (1 - this.duty) * this.stride) : 0;
      const tx = rx + this.dirX * lead, tz = rz + this.dirZ * lead;
      if (f.t >= 1) { f.x = tx; f.z = tz; f.y = 0; f.yaw = yaw; f.down = true; f.hurry = false; continue; }
      const e = ease(f.t); f.x = f.fromX + (tx - f.fromX) * e; f.z = f.fromZ + (tz - f.fromZ) * e; f.y = this.lift * Math.sin(Math.PI * Math.pow(f.t, .8)); f.yaw = f.fromYaw + turn(yaw - f.fromYaw) * e; busy = true;
    }
    // Standing about: one foot at a time (and its partner in the cycle) is put back under the body.
    if (worst && !busy) for (const f of this.feet) if (f === worst || Math.abs(f.offset - worst.offset) < .01) this.raise(f, true);
  }
  private raise(f: Foot, hurry: boolean) { f.down = f.pull = false; f.t = 0; f.fromX = f.x; f.fromZ = f.z; f.fromYaw = f.yaw; f.hurry = hurry; }

  /** Leaps: on the ground the drawn body waits at its spot, then it flies to the next; on average it is where the rules have it. */
  private hop(dt: number, dist: number, x: number, z: number, s: number, c: number, leg: number, free: boolean) {
    const g = HOP_REST; this.stride = Math.max(leg * .5, this.speed * HOP_TIME); this.duty = g;
    const flying = this.phase >= g;
    if (this.moving) this.phase = (this.phase + Math.min(dist / this.stride, dt / HOP_TIME * 1.6)) % 1;
    else if (flying) { this.phase += dt / HOP_TIME; if (this.phase >= 1) this.phase = 0; } // it always lands
    else this.phase += clamp(g / 2 - this.phase, -dt / HOP_TIME, dt / HOP_TIME); // and waits, halfway through its rest
    const p = this.phase, air = p < g ? 0 : (p - g) / (1 - g), move = this.blend > .02 || p >= g ? 1 : 0, off = (air - p + g / 2) * this.stride * Math.min(1, this.blend * 1.6) * move;
    this.ox = this.dirX * off; this.oz = this.dirZ * off;
    const high = leg * .34 + Math.min(.42, this.speed * .13); this.up = 4 * air * (1 - air) * high; this.lift = high;
    // Pressed down in the middle of the rest, stretched on the way up, gathered at the top.
    const down = p < g ? Math.sin(Math.PI * p / g) : 0; this.press = -down * Math.min(1, this.blend * 1.3) + (p >= g ? Math.cos(Math.PI * air) * .5 : 0);
    const bx = x + this.ox, bz = z + this.oz;
    for (const f of this.feet) {
      const rx = bx + (s * f.ahead + c * f.side) * this.size, rz = bz + (c * f.ahead - s * f.side) * this.size;
      if (free) { f.x = rx; f.z = rz; f.y = leg * .1; f.yaw = this.yaw; f.down = false; f.hurry = true; continue; }
      if (p < g) {
        if (!f.down) { f.fromX = f.x = rx; f.fromZ = f.z = rz; f.y = 0; f.yaw = this.yaw; f.down = true; f.pull = false; }
        // A knock, or a turn on the spot: a small leap puts them right.
        else if (f.pull || Math.hypot(f.x - rx, f.z - rz) > leg * .8 || (!this.moving && Math.abs(turn(this.yaw - f.yaw)) > .5)) this.phase = g;
        continue;
      }
      // In the air the back legs stretch out behind, as they pushed off; the front ones reach for the ground.
      const swing = Math.sin(Math.PI * air), out = leg * (f.ahead < 0 ? -.75 * (1.25 - air) : .30) * swing;
      f.down = false; f.x = rx + s * out; f.z = rz + c * out; f.y = this.up * (f.ahead < 0 ? .72 : .95) + leg * .08 * swing; f.yaw = this.yaw;
    }
  }
}

/** Whose turn it is. Four legs walk one by one, trot in diagonal pairs and gallop front and back; many legs run in two sets. */
export function turns(tag: string, pace: 'walk' | 'trot' | 'gallop' = 'trot'): number {
  if (tag === 'l') return 0; if (tag === 'r') return .5;
  const many = /^(\d)([lr])$/.exec(tag); if (many) return (Number(many[1]) * .5 + (many[2] === 'r' ? .5 : 0) + Number(many[1]) * .06) % 1;
  const set = pace === 'trot' ? { fl: 0, br: .02, fr: .5, bl: .52 } : pace === 'walk' ? { bl: 0, fl: .25, br: .5, fr: .75 } : { bl: 0, br: .12, fl: .5, fr: .62 };
  return (set as Record<string, number>)[tag] ?? 0;
}
