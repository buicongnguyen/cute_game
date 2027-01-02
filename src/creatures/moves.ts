import type * as T from 'three';
import type { GaitKind } from './gait.ts';
import type { Rig } from './rig.ts';

/**
 * How each creature carries itself: over the feet (gait.ts) it breathes, looks at the explorer, blinks, swings its tail
 * and ears by its own weight, and fights with the part of the body made for it. Looks only: times, reach and damage are
 * the rules' (world.ts), which hand in how far a wind-up or a blow has come.
 */
export type Blow = 'bite' | 'swipe' | 'ram' | 'pinch' | 'sting' | 'spit' | 'snap' | 'dive' | 'butt' | 'lash';
export interface Moves {
  gait: GaitKind; pace?: 'walk' | 'trot' | 'gallop'; blow: Blow;
  /** Bob of the body over its steps (metres, model), its side-to-side sway (rad). */ bob?: number; waddle?: number;
  /** Wings: beats a second and swing (rad). */ wings?: number; flap?: number;
  /** It rolls (its radius, metres), slithers, or hangs in the air. */ roll?: number; snake?: boolean; float?: boolean;
  /** How far its arms go back for a blow (1: from hanging to over the head). */ arms?: number; /** The bone that looks round, when not the head. */ look?: string;
  /** How it rests: on its belly with its chin on its paws, or flat on the ground; else it sits down. */ sleep?: 'belly' | 'flat';
}
export const MOVES: Readonly<Record<string, Moves>> = {
  mushroom: { gait: 'walk', blow: 'butt', bob: .07, waddle: .13 }, mushking: { gait: 'walk', blow: 'butt', bob: .05, waddle: .09 },
  boar: { gait: 'walk', blow: 'ram', bob: .035 }, wolf: { gait: 'walk', blow: 'bite', bob: .035 }, croc: { gait: 'walk', pace: 'trot', blow: 'bite', bob: .02, sleep: 'flat' },
  crab: { gait: 'walk', blow: 'pinch', bob: .012 }, frog: { gait: 'hop', blow: 'butt' },
  bear: { gait: 'walk', blow: 'swipe', bob: .05, waddle: .075, sleep: 'belly' }, treant: { gait: 'walk', blow: 'swipe', bob: .04, waddle: .06 },
  bee: { gait: 'still', blow: 'sting', wings: 15, flap: .7, float: true }, forest_raptor: { gait: 'still', blow: 'dive', wings: 2.4, flap: .62, float: true },
  chomper: { gait: 'still', blow: 'snap' }, cactus: { gait: 'still', blow: 'spit', look: 'stem2' },
  // Candy
  jelly: { gait: 'hop', blow: 'butt' }, gummy: { gait: 'walk', blow: 'bite', bob: .04 }, lollipop: { gait: 'still', blow: 'spit' }, bunny: { gait: 'hop', blow: 'butt' },
  chocobeetle: { gait: 'walk', blow: 'ram', bob: .012 }, cake: { gait: 'walk', blow: 'butt', bob: .05, waddle: .09 }, gingerbread: { gait: 'walk', blow: 'swipe', bob: .06, waddle: .10 }, jellyqueen: { gait: 'hop', blow: 'butt' },
  // Ice
  snowball: { gait: 'still', blow: 'butt', roll: .6 }, penguin: { gait: 'walk', blow: 'butt', bob: .03, waddle: .17 }, icebloom: { gait: 'still', blow: 'snap' }, seal: { gait: 'hop', blow: 'ram' },
  owl: { gait: 'still', blow: 'dive', wings: 3, flap: .6, float: true }, yeti: { gait: 'walk', blow: 'swipe', bob: .05, waddle: .08 }, mammoth: { gait: 'walk', pace: 'walk', blow: 'ram', bob: .03 }, frostowl: { gait: 'still', blow: 'dive', wings: 1.7, flap: .5, float: true },
  // Lava
  magmaslime: { gait: 'hop', blow: 'butt' }, minislime: { gait: 'hop', blow: 'butt' }, firelizard: { gait: 'walk', blow: 'bite', bob: .02 }, volcano: { gait: 'still', blow: 'spit', look: 'stem' },
  firebat: { gait: 'still', blow: 'dive', wings: 5.5, flap: .7, float: true }, magmacrab: { gait: 'walk', blow: 'pinch', bob: .012 }, magmaturtle: { gait: 'walk', pace: 'walk', blow: 'ram', bob: .02 }, lavaworm: { gait: 'still', blow: 'bite', snake: true },
  golem: { gait: 'walk', blow: 'swipe', bob: .04, waddle: .07 }, dragon: { gait: 'still', blow: 'bite', wings: 1.3, flap: .5, float: true },
  // Toys
  toysoldier: { gait: 'walk', blow: 'butt', bob: .03, waddle: .05 }, windmouse: { gait: 'walk', blow: 'ram', bob: .02 }, jackbox: { gait: 'still', blow: 'spit' }, robot: { gait: 'walk', blow: 'swipe', bob: .03, waddle: .06 },
  // Jungle
  monkey: { gait: 'walk', blow: 'swipe', bob: .05, waddle: .10 }, snake: { gait: 'still', blow: 'bite', snake: true }, chameleon: { gait: 'walk', pace: 'walk', blow: 'bite', bob: .015 }, flytrap: { gait: 'still', blow: 'snap' }, gorilla: { gait: 'walk', blow: 'swipe', bob: .05, waddle: .08 },
  // Sea
  jellyzap: { gait: 'still', blow: 'spit', float: true }, hammershark: { gait: 'walk', blow: 'bite', bob: .05, waddle: .07 }, urchin: { gait: 'still', blow: 'spit' }, leviathan: { gait: 'still', blow: 'bite', snake: true },
  // Clouds
  cloudsheep: { gait: 'walk', blow: 'ram', bob: .045 }, thunderbird: { gait: 'still', blow: 'dive', wings: 2.6, flap: .6, float: true }, windspirit: { gait: 'still', blow: 'spit', float: true }, phoenix: { gait: 'still', blow: 'dive', wings: 1.5, flap: .5, float: true },
  // Night
  wisp: { gait: 'still', blow: 'butt', float: true }, spider: { gait: 'walk', blow: 'bite', bob: .012 }, demoneye: { gait: 'still', blow: 'spit', wings: 3, flap: .5, float: true }, shadowlord: { gait: 'still', blow: 'swipe', float: true },
  // Titans
  titan_turtle: { gait: 'walk', pace: 'walk', blow: 'ram', bob: .03, waddle: .035 }, titan_hydra: { gait: 'walk', pace: 'walk', blow: 'bite', bob: .035, waddle: .03 }, titan_crystal: { gait: 'still', blow: 'swipe', float: true },
  titan_scorpion: { gait: 'walk', blow: 'lash', bob: .015 }, titan_clock: { gait: 'walk', blow: 'bite', bob: .012 }, titan_flower: { gait: 'still', blow: 'snap' }, titan_kraken: { gait: 'walk', blow: 'swipe', bob: .03, arms: .35 },
  titan_whale: { gait: 'still', blow: 'ram', wings: .7, flap: .45, float: true }, titan_eye: { gait: 'still', blow: 'spit', float: true },
  // The Starlit Vault
  dg_gnat: { gait: 'still', blow: 'sting', wings: 14, flap: .7, float: true }, dg_truffle: { gait: 'walk', blow: 'ram', bob: .012 }, dg_tintoad: { gait: 'hop', blow: 'butt' }, dg_waxwisp: { gait: 'still', blow: 'spit', float: true },
  dg_urchin: { gait: 'hop', blow: 'butt' }, dg_shrimp: { gait: 'walk', blow: 'spit', bob: .02 }, dg_imp: { gait: 'walk', blow: 'swipe', bob: .04, waddle: .09 }, dg_bellowbug: { gait: 'walk', blow: 'spit', bob: .012 },
  dg_comet: { gait: 'still', blow: 'dive', float: true }, dg_moonhare: { gait: 'hop', blow: 'swipe' },
  dg_morel: { gait: 'walk', blow: 'swipe', bob: .05, waddle: .09 }, dg_owl: { gait: 'still', blow: 'dive', wings: 1.7, flap: .5, float: true }, dg_anemone: { gait: 'hop', blow: 'swipe' },
  dg_bellows: { gait: 'walk', blow: 'swipe', bob: .04, waddle: .07 }, dg_empress: { gait: 'still', blow: 'swipe', wings: 1.2, flap: .45, float: true },
  // The first companions (creatures_pets.py; the bunny moves as its big sister on the candy planet does)
  pet_robot: { gait: 'walk', blow: 'swipe', bob: .05, waddle: .12 }, pet_turtle: { gait: 'walk', pace: 'trot', blow: 'ram', bob: .025, waddle: .04 }, pet_sheep: { gait: 'walk', blow: 'ram', bob: .05 },
  pet_parrot: { gait: 'still', blow: 'dive', wings: 3.4, flap: .72, float: true }, pet_firefly: { gait: 'still', blow: 'sting', wings: 13, flap: .6, float: true }, pet_dragon: { gait: 'still', blow: 'bite', wings: 2.8, flap: .62, float: true },
  // The story's people
  nib: { gait: 'walk', pace: 'trot', blow: 'butt', bob: .035, waddle: .12 }, wick: { gait: 'walk', blow: 'butt', bob: .03, waddle: .07 }, bo: { gait: 'still', blow: 'butt' }, bo_sleep: { gait: 'still', blow: 'butt' },
};

/** What the rules tell a body this frame. */
export interface Cue {
  dt: number; /** The world's clock. */ time: number; /** Its own number, so no two move alike. */ seed: number;
  /** 0-1 through a wind-up; 1-0 through the blow after it. */ windup: number; strike: number;
  charge: boolean; /** Dizzy; on its knees (a broken guardian). */ stun: boolean; broken: number; /** Asleep or at peace: how far it has lain down (0-1). */ calm: number;
  /** Off its feet: thrown, or leaping in surprise. */ air: boolean; /** Getting its breath back after a charge. */ spent: boolean;
  /** 1-0 after a hit. */ hurt: number; /** Below a third of its health. */ weak: boolean; angry: boolean;
  /** The explorer, as an angle from straight ahead (rad), and how far. */ aim: number; away: number;
  /** A flyer that has landed: it stands with its wings folded (0-1). */ perch?: number;
  /** A home guardian's own attack (signature-world.ts): what its body does, and how far along or how deep in it is (0-1). */ act?: 'stuck' | 'ram' | 'dizzy' | 'dive' | 'leap' | 'flop' | 'float' | 'squash'; much?: number;
}
interface Swing { i: number; x: number; z: number; vx: number; vz: number; stiff: number; heavy: number }
const clamp = (v: number, lo: number, hi: number) => v < lo ? lo : v > hi ? hi : v, ease = (t: number) => t * t * (3 - 2 * t);

/** One creature in motion: what it remembers from frame to frame. */
export class Mover {
  /** Nothing but the stride may move it (a herd's round must close: herd.ts): no blink, and its key turns with its steps. */ awake = false;
  readonly rig: Rig; readonly moves: Moves; private swings: Swing[] = []; private look = 0; private blink = 1; private nextBlink = 1; private roll = 0; private beat = 0; private turnOff = 0; private faced = NaN; private rest = 0; private wound = 0; private bare = 0;
  private readonly b: Record<string, number> = {}; private readonly wings: number[][]; /** What hangs from a flyer, and what it stands on when it lands. */ private readonly feet: number[]; private readonly stems: number[]; /** More heads than one: neck, head and jaw of each. */ private readonly heads: number[][]; private readonly spine: number[]; private readonly tails: number[]; private readonly trail: Float32Array | null; private trailAt = 0;
  constructor(rig: Rig, moves: Moves) {
    this.rig = rig; this.moves = moves; const names = rig.shape.names, all = (test: RegExp) => names.map((n, i) => test.test(n) ? i : -1).filter(i => i >= 0);
    for (const n of ['body', 'chest', 'head', 'jaw', 'arm_l', 'arm_r', 'arm_l2', 'arm_r2', 'claw_l', 'claw_r', 'eye_l', 'eye_r', 'brow_l', 'brow_r', 'tail', 'key', 'shell']) this.b[n] = rig.bone(n);
    this.b.look = moves.look ? rig.bone(moves.look) : this.b.head;
    for (const i of all(/^(tail\d?|trunk\d?|ear_.|tuft\d?|leg_m.|scarf)$/)) this.swings.push({ i, x: 0, z: 0, vx: 0, vz: 0, stiff: /^t.+\d$/.test(names[i]) ? 60 : 90, heavy: /^ear/.test(names[i]) ? 1.5 : 1 });
    this.feet = moves.float ? all(/^leg_.$/) : []; for (const i of this.feet) this.swings.push({ i, x: 0, z: 0, vx: 0, vz: 0, stiff: 40, heavy: 1.8 });
    for (const s of ['l', 'r']) for (const i of all(new RegExp(`^arm_${s}$`))) if (moves.gait === 'still' && !moves.float) this.swings.push({ i, x: 0, z: 0, vx: 0, vz: 0, stiff: 50, heavy: 1.4 });
    this.wings = ['l', 'r'].map(s => all(new RegExp(`^wing_${s}\\d?$`))); this.stems = all(/^stem\d?$/); this.tails = moves.blow === 'lash' ? all(/^tail\d?$/) : []; this.heads = ['l', 'r'].map(s => ['neck', 'head', 'jaw'].map(n => rig.bone(`${n}_${s}`))).filter(h => h[0] >= 0); this.spine = moves.snake ? all(/^(body|spine\d+)$/) : [];
    this.trail = moves.snake ? new Float32Array(TRAIL * 2) : null;
  }

  /** Sets every bone for this frame; `root` is the body's group, already in its place (its tilt and squash may still change). */
  pose(root: T.Object3D, x: number, z: number, cue: Cue) {
    const { rig, moves, b } = this, { gait } = rig, dt = Math.min(.1, cue.dt), leg = Math.max(.12, rig.shape.leg * rig.scale), t = cue.time + cue.seed; rig.rest();
    // The rules turn a creature at once; the body follows within a moment, so it is seen to turn.
    const yaw = root.rotation.y; if (Number.isNaN(this.faced)) this.faced = yaw;
    const want = Math.atan2(Math.sin(yaw - this.faced), Math.cos(yaw - this.faced)), most = dt * (moves.float ? 9 : 11); this.faced += clamp(want * Math.min(1, dt * 14), -most, most);
    this.turnOff = Math.atan2(Math.sin(this.faced - yaw), Math.cos(this.faced - yaw)); rig.turn(b.body, 0, this.turnOff);
    gait.size = rig.scale; gait.step(dt, x, z, this.faced, leg, cue.air); rig.air += ((cue.air ? 1 : 0) - rig.air) * Math.min(1, dt * 16); if (rig.air < .01) rig.air = 0;
    const run = gait.blend, loose = 1 - (cue.perch ?? 0), step = gait.phase * Math.PI * 2, fast = clamp(gait.speed / (leg * 5), 0, 1), up = 1 / rig.scale;

    // Breathing, and the body's own bob and sway over its feet.
    const breath = Math.sin(t * (cue.calm ? 1.3 : 2.4)), chest = b.chest >= 0 ? b.chest : b.body; rig.grow(chest, 1 + breath * .012 * (1 - run), 1 + breath * .018, 1 + breath * .014 * (1 - run));
    if (moves.gait === 'walk') {
      const biped = rig.shape.legs.length === 2, beats = biped || rig.shape.legs.length > 4 ? 2 : moves.pace === 'gallop' ? 1 : 2;
      rig.shift(b.body, biped ? -Math.sin(step + .6) * (moves.waddle ?? 0) * .35 * run : 0, ((Math.cos(step * beats + .5) - 1) * (moves.bob ?? .03) * (.7 + fast * .5) - fast * .02) * run, 0);
      rig.turn(b.body, (fast * .07 + clamp(gait.push * .012, -.12, .12)) * run, 0, -Math.sin(step + .6) * (moves.waddle ?? .02) * run - clamp(gait.spin * gait.speed * .012, -.16, .16));
      if (chest !== b.body) rig.turn(chest, 0, Math.sin(step) * .10 * run * (biped ? 1.4 : .5), 0);
      if (biped) for (const [s, arm, fore] of [[1, b.arm_l, b.arm_l2], [-1, b.arm_r, b.arm_r2]] as const) { rig.turn(arm, Math.sin(step + .2) * .55 * s * run * (.6 + fast), 0, 0); rig.turn(fore, -(.12 + .18 * fast) * run, 0, 0); }
      else if (moves.blow !== 'pinch' && moves.blow !== 'lash') rig.turn(b.head, Math.sin(step * beats) * .045 * run, 0, 0); // the head keeps itself level
    } else if (moves.gait === 'hop') {
      const k = gait.press; rig.shift(b.body, gait.ox * Math.cos(yaw) * up - gait.oz * Math.sin(yaw) * up, gait.up * up, (gait.ox * Math.sin(yaw) + gait.oz * Math.cos(yaw)) * up);
      const s = 1 + k * .2 + breath * .012; rig.grow(b.body, 1 - (s - 1) * .55, s, 1 - (s - 1) * .55); if (rig.shape.legs.length) rig.turn(b.body, gait.up > 0 ? -k * .5 : 0, 0, 0);
    }
    if (moves.roll) this.rolling(moves.roll, x, z, dt, cue);
    if (moves.float) {
      const hover = Math.sin(t * 2.1) * .06 * loose; rig.shift(b.body, 0, hover, 0); rig.turn(b.body, clamp(gait.speed * .045, 0, .32) * (moves.blow === 'sting' ? 1 : .7) * loose, 0, clamp(-gait.spin * .05 - gait.sway * .02, -.45, .45) * loose);
    }
    if (this.wings[0].length) {
      const busy = (moves.wings ?? 3) * (moves.float ? 1 + (cue.windup > 0 ? .6 : 0) : .25 + run), glide = moves.blow === 'dive' && cue.charge ? 1 : 0; this.beat += dt * busy * Math.PI * 2;
      const flap = Math.sin(this.beat) * (moves.flap ?? .5) * (1 - glide), tip = Math.sin(this.beat - .9) * (moves.flap ?? .5) * .7 * (1 - glide), sweep = glide * .7, folded = 1 - loose, ruffle = folded && !cue.calm && Math.sin(t * .9) > .94 ? Math.sin(t * 34) * .16 * folded : 0; // landed, they lie along its back, and now and then it shakes them out
      this.wings.forEach((w, k) => { const s = k ? 1 : -1; rig.turn(w[0], -1.35 * folded, s * (sweep + 1.25 * folded), s * ((flap + .12) * loose + ruffle)); if (w[1] !== undefined) rig.turn(w[1], 0, s * (sweep * .5 + .3 * folded), s * (tip - .1) * loose); });
    }
    for (let k = 0; k < this.stems.length; k++) { const lag = k * .7; rig.turn(this.stems[k], Math.sin(t * 1.25 - lag) * .05, 0, Math.sin(t * 1.7 - lag) * .065); }
    this.bare += ((cue.spent ? 1 : 0) - this.bare) * Math.min(1, dt * 7); if (this.bare > .01) rig.turn(b.shell, -.95 * this.bare, 0, 0); // tipped over: what is under the shell can be hit
    if (b.key >= 0) { this.wound = this.awake ? gait.phase * Math.PI * 2 : (this.wound + dt * (1.2 + gait.speed * 2.4)) % (Math.PI * 2); if (rig.shape.info.key === 'y') rig.turn(b.key, 0, this.wound, 0); else rig.turn(b.key, 0, 0, this.wound); }
    if (this.trail) this.slither(x, z, dt, t);

    // It watches the explorer, up to where its neck goes.
    const seen = !cue.calm && !cue.stun && cue.away < 11, aim = seen ? clamp(cue.aim - this.turnOff, -.85, .85) : !cue.calm && run < .3 ? Math.sin(t * .37) * Math.max(0, Math.sin(t * .83)) * .6 : 0;
    this.look += (aim - this.look) * Math.min(1, dt * 6); if (!moves.roll) rig.turn(b.look, 0, this.look * (moves.gait === 'hop' && !rig.shape.legs.length ? .4 : .8), 0);
    this.heads.forEach(([neck, head, jaw], k) => { // each has a mind of its own, but they all watch the explorer
      const own = t * (1.1 + k * .23) + k * 2.6, sag = cue.calm ? .55 : 0; rig.turn(neck, Math.sin(own) * .07 + sag, this.look * .25, Math.sin(own * .8) * .09); rig.turn(head, Math.sin(own * 1.3) * .08 - (cue.calm ? .2 : 0), this.look * .6 + Math.sin(own * .6) * .16 * (cue.calm ? 0 : 1), 0);
      if (!cue.calm) rig.turn(jaw, .10 + Math.max(0, Math.sin(own * 1.7)) * .16, 0, 0);
    });
    if (cue.weak && !cue.calm) { rig.turn(b.head, .12, 0, Math.sin(t * 3) * .04); if (moves.gait === 'walk') rig.turn(b.body, 0, 0, Math.max(0, Math.sin(step)) * .11 * run); } // it limps
    if (moves.blow !== 'pinch' && b.jaw >= 0 && !cue.calm) rig.turn(b.jaw, (.05 + .04 * breath) + (run > .4 ? .10 : 0), 0, 0);

    if (cue.act) this.signature(cue.act, cue.much ?? 0, t); else this.fight(cue, t);
    if (cue.calm) this.sleep(cue.calm, breath, cue.perch ?? 0);
    if (cue.broken > 0) { const k = cue.broken; rig.shift(b.body, 0, -rig.shape.hip * .38 * k, 0); rig.turn(b.head, .35 * k, 0, Math.sin(t * 5) * .16 * k); rig.turn(b.arm_l, .25 * k, 0, 0); rig.turn(b.arm_r, .25 * k, 0, 0); }
    else if (cue.stun) { rig.turn(b.head, .06, 0, Math.sin(t * 11) * .22); if (b.head < 0) rig.turn(b.body, 0, 0, Math.sin(t * 11) * .1); }

    // Loose parts lag behind: pushed back by a start, thrown on by a stop, out by a turn.
    const push = clamp(gait.push, -30, 30), sway = clamp(gait.sway + gait.spin * gait.speed * .6, -30, 30), h = Math.min(.034, dt);
    for (const s of this.swings) {
      const tail = s.i === b.tail || s.stiff === 60, wag = tail ? Math.sin(t * (cue.angry ? 9 : 4.5) - s.i) * (cue.calm ? .03 : .11 + run * .06) : 0;
      s.vx += (-s.x * s.stiff - s.vx * 9 + push * s.heavy * (tail ? 1 : -1) * .9 + (gait.kind === 'hop' ? gait.press * 16 : Math.cos(step * 2) * run * 7)) * h; s.vz += (-s.z * s.stiff - s.vz * 9 + sway * s.heavy * .9) * h; s.x = clamp(s.x + s.vx * h, -.7, .7); s.z = clamp(s.z + s.vz * h, -.7, .7);
      if (tail) rig.turn(s.i, s.x * .6, wag + s.z * .7, 0); else { const free = s.heavy === 1.8 ? loose : 1; rig.turn(s.i, s.x * free, 0, s.z * free); }
    }
    this.eyes(cue, dt);
  }

  /** Beaten: it hangs loose in its last pose while the game throws and shrinks it. */
  fall(root: T.Object3D) { const { rig, b } = this; rig.air = 1; if (this.blink > .2) { this.blink = .12; rig.grow(b.eye_l, 1, .2, 1); rig.grow(b.eye_r, 1, .2, 1); } rig.finish(root); }
  /** The blow: gathered in the wind-up, let go in the strike. */
  private fight(cue: Cue, t: number) {
    const { rig, b, moves } = this, w = ease(cue.windup), s = cue.strike, hit = s > 0 ? Math.sin(Math.PI * Math.min(1, s * 1.15)) : 0, shake = w > .35 ? Math.sin(t * 58) * .016 * w : 0, go = cue.charge ? 1 : 0, big = rig.shape.hip;
    if (!w && !hit && !go) return;
    const low = (k: number) => rig.shift(b.body, shake, -big * k * w, -big * .22 * w + big * .55 * hit);
    switch (moves.blow) {
      case 'bite': low(.22); rig.turn(b.chest, .14 * w - .10 * hit, 0, 0); rig.turn(b.head, -.34 * w + .30 * hit, 0, 0); rig.turn(b.jaw, .72 * w + (s > .55 ? .75 : -.02) * (hit ? 1 : 0) + go * .35, 0, 0); if (b.head >= 0) rig.shift(b.head, 0, 0, big * (-.10 * w + .22 * hit));
        this.heads.forEach(([neck, head, jaw], k) => { const d = k ? 1 : -1; rig.turn(neck, -.42 * w + .5 * hit, -d * .25 * hit, -d * .14 * w); rig.turn(head, -.2 * w + .1 * hit, 0, 0); rig.turn(jaw, .6 * w + (s > .55 ? .6 : 0), 0, 0); }); break;
      case 'swipe': low(.12); rig.turn(b.chest, -.26 * w + .42 * hit + go * .3, 0, 0); rig.turn(b.head, .22 * w - .2 * hit, 0, 0); rig.turn(b.jaw, .4 * w + .5 * hit, 0, 0);
        { const up = (-2.35 * w - .9 * hit - go * .7) * (moves.arms ?? 1) + (moves.arms ? 1.5 * hit : 0); rig.turn(b.arm_l, up, 0, -.25 * w); rig.turn(b.arm_r, up, 0, .25 * w); } rig.turn(b.arm_l2, -.5 * w - .15 * hit, 0, 0); rig.turn(b.arm_r2, -.5 * w - .15 * hit, 0, 0); break;
      case 'ram': low(.20); rig.turn(b.body, .10 * w, 0, 0); rig.turn(b.head, .38 * w + .26 * go + .1 * hit, 0, 0); rig.turn(b.body, .10 * go - .12 * hit, 0, 0); if (rig.gait.feet[0] && w > .2 && w < .95) { const paw = rig.gait.feet[0]; paw.y = Math.max(0, Math.sin(t * 13)) * big * rig.scale * .3; } break;
      case 'lash': this.tails.forEach((i, k) => rig.turn(i, -.10 * w + (.55 - k * .22) * hit, 0, 0)); // the claws open, and the tail comes over the head, uncurling
      // falls through
      case 'pinch': low(.10); rig.turn(b.body, -.16 * w + .14 * hit, 0, 0); for (const [arm, fore, claw, d] of [[b.arm_l, b.arm_l2, b.claw_l, -1], [b.arm_r, b.arm_r2, b.claw_r, 1]] as const) { rig.turn(arm, -.42 * w + .1 * hit, d * .42 * w - d * .38 * hit, 0); rig.turn(fore, -.18 * w, d * .2 * w - d * .32 * hit, 0); rig.turn(claw, 0, -d * (.62 * w - .1 * hit), 0); } break;
      case 'sting': rig.shift(b.body, shake, .16 * w - .10 * hit, -.24 * w + .5 * hit); rig.turn(b.body, .35 * w - .75 * hit, 0, 0); rig.turn(b.tail, -.5 * w + .9 * hit, 0, 0); break;
      case 'dive': rig.shift(b.body, shake, .2 * w, -.18 * w); rig.turn(b.body, -.42 * w + .42 * go + .3 * hit, 0, 0); rig.turn(b.jaw, .5 * w + .3 * go, 0, 0); break;
      case 'spit': rig.grow(b.look, 1 + .14 * w - .1 * hit, 1 - .12 * w + .14 * hit, 1 + .14 * w - .1 * hit); for (const i of this.stems) rig.turn(i, -.10 * w + .16 * hit, 0, shake); break;
      case 'snap': for (const i of this.stems) rig.turn(i, -.30 * w + .46 * hit, 0, shake * .6); rig.turn(b.head, .34 * w - .30 * hit, 0, 0); rig.turn(b.jaw, .62 * w + (s > .5 ? .6 : 0), 0, 0); break;
      default: low(.16); rig.turn(b.body, -.18 * w + .36 * hit + go * .24, 0, 0); rig.turn(b.head, -.16 * w + .30 * hit, 0, 0); rig.turn(b.arm_l, .9 * w - 1.2 * hit, 0, 0); rig.turn(b.arm_r, .9 * w - 1.2 * hit, 0, 0); if (rig.gait.kind === 'hop') rig.grow(b.body, 1 + .12 * w - .08 * hit, 1 - .2 * w + .14 * hit, 1 + .12 * w - .08 * hit);
    }
  }
  /** The guardians' own attacks: the run, the dive, the bounce, and how each of them is open afterwards. */
  private signature(act: NonNullable<Cue['act']>, k: number, t: number) {
    const { rig, b } = this, hip = rig.shape.hip;
    switch (act) {
      // Bent over, both arms straight down in the ground, tugging to get them out.
      case 'stuck': { const tug = Math.max(0, Math.sin(t * 7)) * k; rig.shift(b.body, 0, (-hip * .34 + tug * .07) * k, 0); rig.turn(b.body, (.5 - tug * .12) * k, 0, Math.sin(t * 7) * .05 * k); rig.turn(b.head, -.34 * k, Math.sin(t * 3.5) * .16 * k, 0); rig.turn(b.arm_l, -.3 * k, 0, (.55 - tug * .1) * k); rig.turn(b.arm_r, -.3 * k, 0, (tug * .1 - .55) * k); rig.turn(b.arm_l2, 0, 0, 1.75 * k); rig.turn(b.arm_r2, 0, 0, -1.75 * k); break; } // its branches grow upwards: shoulder and elbow both turn them over
      // Head down, arms back.
      case 'ram': rig.shift(b.body, 0, -hip * .18, 0); rig.turn(b.body, .42, 0, 0); rig.turn(b.head, .12, 0, 0); rig.turn(b.arm_l, .9, 0, -.2); rig.turn(b.arm_r, .9, 0, .2); break;
      // Down on its seat, paws hanging, the head going round after the stars.
      case 'dizzy': rig.shift(b.body, 0, -hip * .62 * k, -hip * .15 * k); rig.turn(b.body, -.16 * k + Math.cos(t * 4) * .05 * k, 0, Math.sin(t * 4) * .10 * k); rig.turn(b.head, (.16 + Math.cos(t * 4) * .2) * k, Math.sin(t * 11) * .16 * k, Math.sin(t * 4) * .30 * k); rig.turn(b.arm_l, -.35 * k, 0, -.3 * k); rig.turn(b.arm_r, -.35 * k, 0, .3 * k); rig.turn(b.jaw, .25 * k, 0, 0); break;
      // Nose first into the ground.
      case 'dive': rig.turn(b.body, .8 * Math.sin(Math.PI * Math.min(1, k)), 0, 0); rig.turn(b.tail, -.7 * k, 0, 0); break;
      // Up out of it with its jaws wide open, and over onto its belly.
      case 'leap': rig.turn(b.body, k < .3 ? -1 : -1 + 1.15 * ease((k - .3) / .7), 0, 0); rig.turn(b.jaw, .85 * (1 - k * .6), 0, 0); rig.turn(b.tail, .5 - k, 0, 0); break;
      // Flat on its belly, chin down, the tail in the air.
      case 'flop': rig.shift(b.body, 0, -hip * .7 * k, 0); rig.grow(b.body, 1 + .08 * k, 1 - .12 * k, 1 + .04 * k); rig.turn(b.head, (.05 + Math.sin(t * 5) * .04) * k, Math.sin(t * 5) * .12 * k, 0); rig.turn(b.jaw, (.18 + Math.max(0, Math.sin(t * 6)) * .2) * k, 0, 0); rig.turn(b.tail, -.95 * k, Math.sin(t * 6) * .35 * k, 0); break;
      // In the air: long and thin. On the ground: short and wide.
      case 'float': rig.grow(b.body, 1 - .12 * k, 1 + .2 * k, 1 - .12 * k); rig.turn(b.arm_l, -.9 * k, 0, -.6 * k); rig.turn(b.arm_r, -.9 * k, 0, .6 * k); break;
      case 'squash': { const flat = k * (.46 + Math.sin(t * 9) * .03); rig.grow(b.body, 1 + flat * .5, 1 - flat, 1 + flat * .5); rig.turn(b.head, 0, 0, Math.sin(t * 4) * .10 * k); rig.turn(b.arm_l, 0, 0, -.5 * k); rig.turn(b.arm_r, 0, 0, .5 * k); break; }
    }
  }
  /** At peace: it lies or sits down where it stands, its feet folding under it. */
  private sleep(k: number, breath: number, perch: number) {
    const { rig, b } = this, hip = rig.shape.hip, how = this.moves.sleep;
    if (how === 'belly') { // tipped forward onto its belly, the head laid back so the chin rests on the paws
      rig.air = Math.max(rig.air, k); rig.turn(b.body, 1.36 * k, 0, 0); rig.shift(b.body, 0, .42 * k, -.85 * k); rig.turn(b.head, (-1.18 + breath * .025) * k, 0, .10 * k); rig.shift(b.head, 0, .06 * k, .10 * k);
      rig.turn(b.arm_l, -2.5 * k, 0, -.45 * k); rig.turn(b.arm_r, -2.5 * k, 0, .45 * k); rig.turn(b.arm_l2, -.25 * k, 0, .5 * k); rig.turn(b.arm_r2, -.25 * k, 0, -.5 * k);
    } else { const down = perch ? .05 : hip * (how ? .62 : .50); rig.shift(b.body, 0, -down * k, 0); if (!perch) rig.grow(b.body, 1 + .04 * k, 1 - .07 * k, 1 + .04 * k); /* it slumps: a body that already stands on the ground can not go lower */ if (perch) for (const i of this.feet) rig.shift(i, 0, down * k, 0); /* a bird on its post only sinks into its feathers */ rig.turn(b.head, ((how ? .02 : .14) + breath * .02) * k, 0, 0); rig.turn(b.arm_l, .12 * k, 0, .10 * k); rig.turn(b.arm_r, .12 * k, 0, -.10 * k); }
  }
  /** Eyes blink, squeeze shut at a blow, stay shut in sleep; the brows lift when it is not cross. */
  private eyes(cue: Cue, dt: number) {
    const { rig, b } = this; if (this.awake) return; this.nextBlink -= dt; if (this.nextBlink < -.14) this.nextBlink = 1.6 + ((cue.seed * 7.3 + cue.time) % 3.4);
    const open = cue.calm ? .12 : cue.hurt > 0 || this.nextBlink < 0 ? .12 : cue.stun ? .55 : cue.windup > .3 ? 1.08 : 1; this.blink += (open - this.blink) * Math.min(1, dt * 30);
    rig.grow(b.eye_l, 1 + (1 - this.blink) * .12, this.blink, 1); rig.grow(b.eye_r, 1 + (1 - this.blink) * .12, this.blink, 1);
    if (cue.calm) { rig.grow(b.brow_l, .01); rig.grow(b.brow_r, .01); } else { const y = cue.stun ? .03 : -cue.windup * .012; rig.shift(b.brow_l, 0, y, 0); rig.shift(b.brow_r, 0, y, 0); }
  }
  /** A ball turns by the ground it covers; standing, it comes to rest face up. */
  private rolling(r: number, _x: number, _z: number, dt: number, cue: Cue) {
    const { rig, b } = this, g = rig.gait, ahead = g.speed * dt * Math.max(0, Math.cos(Math.atan2(g.dirX, g.dirZ) - this.faced));
    if (g.moving && !cue.windup) this.roll += ahead / (r * rig.scale); else { const home = Math.round(this.roll / (Math.PI * 2)) * Math.PI * 2; this.roll += (home - this.roll) * Math.min(1, dt * 7); }
    if (this.roll > 60) this.roll -= Math.PI * 16;
    // About its middle, not the ground under it: the pivot of `body` is at the feet, so the middle is put back.
    const a = this.roll, y = this.turnOff; rig.turn(b.body, a, 0, 0); rig.shift(b.body, -r * Math.sin(a) * Math.sin(y), r - r * Math.cos(a), -r * Math.sin(a) * Math.cos(y));
  }
  /** Each length of a snake goes where the one before it went: its trail is remembered, and the bones are laid along it. */
  private slither(x: number, z: number, dt: number, t: number) {
    const { rig } = this, tr = this.trail!, s = rig.scale, sin = Math.sin(this.faced), cos = Math.cos(this.faced), g = rig.gait, wave = Math.sin(this.rest * 5.2) * .16 * s, gap = .05 * s;
    this.rest += g.speed * dt / Math.max(.2, s);
    const hx = x + cos * wave * g.blend, hz = z - sin * wave * g.blend, last = this.trailAt * 2;
    if (!this.trailAt || Math.hypot(hx - tr[last - 2], hz - tr[last - 1]) > 3 * s) { this.trailAt = 0; for (let i = TRAIL - 1; i >= 0; i--) { tr[(TRAIL - 1 - i) * 2] = x - sin * gap * i; tr[(TRAIL - 1 - i) * 2 + 1] = z - cos * gap * i; } this.trailAt = TRAIL; }
    else { const d = Math.hypot(hx - tr[last - 2], hz - tr[last - 1]); if (d > gap) { tr.copyWithin(0, 2); tr[TRAIL * 2 - 2] = hx; tr[TRAIL * 2 - 1] = hz; } }
    // Walk back along the trail; each bone turns towards the point its own length behind the last.
    let px = hx, pz = hz, i = TRAIL - 1, before = this.faced; const P = rig.shape.pivots;
    for (let k = 1; k < this.spine.length; k++) {
      const a = this.spine[k - 1], c = this.spine[k], span = Math.hypot(P[a * 3 + 2] - P[c * 3 + 2], P[a * 3] - P[c * 3]) * s;
      let qx = px, qz = pz; while (i >= 0) { qx = tr[i * 2]; qz = tr[i * 2 + 1]; if (Math.hypot(qx - px, qz - pz) >= span) break; i--; }
      const way = Math.atan2(px - qx, pz - qz), bend = clamp(Math.atan2(Math.sin(way - before), Math.cos(way - before)), -.95, .95); rig.turn(c, 0, bend, 0); before += bend;
      px -= Math.sin(before) * span; pz -= Math.cos(before) * span;
      if (g.blend < .5) rig.turn(c, Math.sin(t * 1.6 - k * .6) * .01, 0, 0);
    }
  }
}
const TRAIL = 72;
