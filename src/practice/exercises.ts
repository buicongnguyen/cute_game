/**
 * The four exercises of the Practice Yard: which skill each one trains, where its mat lies, how its beats run, what the
 * camera looks for, and the explorer's body through a repetition. Numbers and poses only; yard.ts draws the place and
 * round.ts runs a round.
 */
import type { HeroMotion } from '../hero-motion.ts';

/** A part of the (mirrored) camera picture: left, top, right, bottom as shares of it. */
export type Zone = readonly [number, number, number, number];
export interface Exercise {
  name: string; icon: string;
  /** The skill it trains: the slot's own name and drawing (combat.ts BASE_SKILLS; the fourth is whatever the weapon brings). */
  skill: string; skillIcon: string;
  /** The mat: metres from the middle of the yard, and its colour. */
  at: readonly [number, number]; color: string;
  /** Seconds between two beats, first and last: it gets quicker. */
  pace: readonly [number, number];
  /** Camera mode: what to do, seconds between two beats, and where to move on each beat (all of its zones at once). */
  say: string; camPace: readonly [number, number]; zones: readonly (readonly Zone[])[];
  /** Turned away from the camera, so that the movement is seen from the side (radians). */
  turn: number;
  /** How far behind the middle of the mat it stands (m): lying down, the body is in front of the feet. */
  back: number;
}
const UP_LEFT: Zone = [.04, .02, .34, .42], UP_RIGHT: Zone = [.66, .02, .96, .42];
export const EXERCISES: readonly Exercise[] = [
  { name: 'Jumping jacks', icon: '🤸', skill: 'Petal Gale', skillIcon: '🌸', at: [-3.7, .4], color: '#ff5fa2', pace: [.78, .56], turn: 0, back: 0,
    say: 'Jump and throw both arms up!', camPace: [1.3, 1.05], zones: [[UP_LEFT, UP_RIGHT]] },
  { name: 'High knees', icon: '🏃', skill: 'Breeze Step', skillIcon: '🍃', at: [-1.25, -1.2], color: '#3fc04a', pace: [.68, .46], turn: .5, back: 0,
    say: 'Lift one knee, then the other!', camPace: [1.05, .85], zones: [[[.14, .52, .46, .96]], [[.54, .52, .86, .96]]] },
  { name: 'Squats', icon: '🏋️', skill: 'Root Quake', skillIcon: '🪨', at: [1.25, -1.2], color: '#ff9a1f', pace: [.98, .7], turn: .62, back: 0,
    say: 'Down low, and up again!', camPace: [1.5, 1.25], zones: [[[.28, .3, .72, .8]]] },
  { name: 'Push-ups', icon: '💪', skill: 'Weapon special', skillIcon: '🌟', at: [3.7, .4], color: '#3f8cff', pace: [1.05, .76], turn: 1.25, back: .95,
    say: 'Punch left, punch right!', camPace: [1, .8], zones: [[[0, .18, .3, .62]], [[.7, .18, 1, .62]]] },
];

/** When each beat falls, in seconds from the start: three to count in, then `count` that get quicker. */
export const LEAD = 3;
export function beatTimes(pace: readonly [number, number], count: number): number[] {
  const out: number[] = []; let t = pace[0] * (LEAD + 1);
  for (let i = 0; i < count; i++) { out.push(t); t += pace[0] + (pace[1] - pace[0]) * (i / Math.max(1, count - 1)); }
  return out;
}

type Turn = { rotation: { set(x: number, y: number, z: number): unknown }; scale: { y: number } } | null | undefined;
export interface Body { armL: Turn; armR: Turn; legL: Turn; legR: Turn; head: Turn; /** How long a leg and an arm are (m, before the explorer's own size). */ leg: number; arm: number; shoulder: number }
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/**
 * The body `k` of the way through a repetition (0: ready, 1: the far point; a little past 1 is an effort), on the `side`
 * whose turn it is (0 left, 1 right). `tired` (0 to 1) is a beat that was missed: it sways. Feet stay on the ground
 * except in a jump: the legs are stiff, so a bend is a lean of the leg and the body comes down by what it loses.
 */
export function pose(index: number, m: HeroMotion, b: Body, k: number, side: number, tired: number, clock: number) {
  const sway = Math.sin(clock * 9) * tired; m.twist = sway * .25; m.lean = 0; m.lift = 0; m.sy = 1 + Math.sin(clock * 3) * .012; if (b.armL) b.armL.scale.y = 1; if (b.armR) b.armR.scale.y = 1;
  if (index === 0) {
    b.armL?.rotation.set(0, 0, mix(-.22, -2.75, k)); b.armR?.rotation.set(0, 0, mix(.22, 2.75, k)); b.legL?.rotation.set(0, 0, -.5 * k); b.legR?.rotation.set(0, 0, .5 * k); b.head?.rotation.set(-.14 * k + tired * .25, 0, sway * .2);
    m.lift = .24 * Math.sin(Math.min(1, k) * Math.PI * .5) - b.leg * (1 - Math.cos(.5 * k)); m.sy *= 1 + .05 * k;
  } else if (index === 1) {
    const up = -1.65 * k, back = .16 * k; b.legL?.rotation.set(side ? back : up, 0, 0); b.legR?.rotation.set(side ? up : back, 0, 0);
    b.armL?.rotation.set(side ? -1.5 * k - .25 : .7 * k - .25, 0, -.18); b.armR?.rotation.set(side ? .7 * k - .25 : -1.5 * k - .25, 0, .18); b.head?.rotation.set(tired * .3, 0, sway * .15);
    m.twist += (side ? .16 : -.16) * k; m.lean = .05 - .08 * k; m.lift = .07 * k;
  } else if (index === 2) {
    const bend = 1.18 * k, lean = .2 * k; b.legL?.rotation.set(-bend, 0, -.16); b.legR?.rotation.set(-bend, 0, .16); b.armL?.rotation.set(-1.5 * k - .1, 0, .12); b.armR?.rotation.set(-1.5 * k - .1, 0, -.12); b.head?.rotation.set(-.12 * k + tired * .35, 0, sway * .15);
    m.lean = lean; m.lift = -b.leg * (1 - Math.cos(bend)) + b.leg * Math.sin(bend) * Math.sin(lean); m.sy *= 1 - .03 * k;
  } else {
    // Lying on hands and toes: down is the far point. The arms stay upright under the shoulders and give way.
    const lean = mix(1.06, 1.38, k) + sway * .03, high = b.shoulder * Math.cos(lean) + .14, long = Math.max(.35, Math.min(1.25, (high - .05) / b.arm));
    for (const arm of [b.armL, b.armR]) if (arm) { arm.rotation.set(-lean, 0, 0); arm.scale.y = long; }
    b.legL?.rotation.set(.06, 0, -.08); b.legR?.rotation.set(.06, 0, .08); b.head?.rotation.set(-.62 + .2 * k + tired * .5, 0, sway * .2);
    m.twist = sway * .05; m.lean = lean; m.lift = .14; m.sy = 1;
  }
}
/** How far a repetition is `t` seconds after it began, when beats are `gap` apart: out at once, held, and back in time for the next. */
export function reach(t: number, gap: number) {
  const out = Math.min(.13, gap * .2), hold = gap * .16, back = gap * .42;
  return t < 0 ? 0 : t < out ? 1 - (1 - t / out) ** 3 : t < out + hold ? 1 + .06 * Math.sin((t - out) / hold * Math.PI) : Math.max(0, .5 + .5 * Math.cos(Math.min(1, (t - out - hold) / back) * Math.PI));
}
