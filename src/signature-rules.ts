/**
 * The four guardians of the home world each have one attack nobody else has, and when it is over the guardian is open
 * for a moment (stuck, dizzy, flat on its belly). This file is the small half the start download carries: names, warning
 * times, colours and the first marks. How an attack runs (signature-attacks.ts, shared with the server) and how it looks
 * (signature-world.ts) come with the features after Start; until they are there the guardian uses the attack it replaces.
 */
export type SignatureSkill = 'roots' | 'ram' | 'ambush' | 'bounce';
interface Signature { boss: string; /** The shared attack whose turn it takes: as often, and no harder. */ replaces: 'barrage' | 'charge' | 'spin'; windup: number; color: string; callout: string; /** What floats over it when it is open. */ word: string }
export const SIGNATURES: Readonly<Record<SignatureSkill, Signature>> = {
  roots: { boss: 'treant', replaces: 'barrage', windup: 1.3, color: '#ff7a1f', callout: '⚠️ ROOTS', word: 'Stuck!' },
  ram: { boss: 'bear', replaces: 'charge', windup: 1.15, color: '#ffb13d', callout: '⚠️ HEADLONG RUN', word: 'Dizzy!' },
  ambush: { boss: 'croc', replaces: 'spin', windup: .8, color: '#ff3b3b', callout: '⚠️ DIVE', word: 'Belly flop!' },
  bounce: { boss: 'mushking', replaces: 'spin', windup: 1.1, color: '#ffb13d', callout: '⚠️ BIG BOUNCES', word: 'Squashed!' },
};
const pick = <T>(f: (s: Signature) => T) => Object.fromEntries(Object.entries(SIGNATURES).map(([k, s]) => [k, f(s)])) as Record<SignatureSkill, T>;
export const SIGNATURE_WINDUPS = pick(s => s.windup), SIGNATURE_COLORS = pick(s => s.color), SIGNATURE_CALLOUTS = pick(s => s.callout);
export const isSignature = (skill: string | undefined): skill is SignatureSkill => !!skill && Object.hasOwn(SIGNATURES, skill);

export interface SignaturePoint { x: number; z: number }
export interface SignatureMark extends SignaturePoint { r: number; delay: number }
/** dive, follow, lurk: the crocodile under the ground; air, squat: the mushroom's bounces; run: roots or the bear under way; rest: the bear hit somebody; open: it can not fight back. */
export type SignatureStage = 'run' | 'dive' | 'follow' | 'lurk' | 'leap' | 'air' | 'squat' | 'rest' | 'open';
/** One attack under way. Plain numbers only: it travels in the snapshots, and solo, host and server step the same one. */
export interface SignatureAttack { /** The guardian's attack number (attackCount). */ id: number; skill: SignatureSkill; stage: SignatureStage; /** Seconds in this stage, and altogether. */ age: number; total: number; /** Where it began, or where this bounce began. */ x: number; z: number; /** The danger marks; `next`: the first that has not struck yet. */ marks: SignatureMark[]; next: number; /** Whom it has hit (once each, except a bounce). */ struck: string[]; /** Metres run (the bear). */ ran?: number }
export const signatureOpen = (a: SignatureAttack | undefined) => a?.stage === 'open';
/** Off the ground or under it: nobody bumps into its body. */
export const signatureGhost = (a: SignatureAttack | undefined) => !!a && (a.stage === 'dive' || a.stage === 'follow' || a.stage === 'lurk' || a.stage === 'leap' || a.stage === 'air');

/** Roots: lines this far apart (from middle to middle) and this wide, so 1.3 m between two of them are safe. */
export const ROOTS = { apart: 2.9, r: .8, first: 2.1, step: 1.45, count: 7, gap: .05 } as const;
/** The run: how far (shorter than the charge it replaces, 12.6 m, so that whoever stepped aside reaches the bear while it is dizzy), and half its width: the bear's body and a player's shoulders (1.1 + .45), so a step to its side is enough, also from right in front of it. */
export const RAM = { length: 9, r: 1.5 } as const;
/** Bounces: each ring a little smaller, no farther than `far`; `air` seconds of flight, `squat` between two. */
export const BOUNCE = { r: [3.4, 3, 2.6], far: 6, air: .65, squat: .45 } as const;
const round = (n: number) => Math.round(n * 100) / 100;
/** Towards `to`, no farther than `far`. */
export function within(from: SignaturePoint, to: SignaturePoint, far: number): SignaturePoint { const dx = to.x - from.x, dz = to.z - from.z, k = Math.min(1, far / (Math.hypot(dx, dz) || 1)); return { x: from.x + dx * k, z: from.z + dz * k }; }
/** The marks a wind-up shows (`delay`: seconds from its start to the blow). The crocodile has none yet: its ring comes when it has stopped. */
export function signatureMarks(skill: SignatureSkill, from: SignaturePoint, target: SignaturePoint, phase = 1, seed = 1): SignatureMark[] {
  const windup = SIGNATURE_WINDUPS[skill], d = Math.hypot(target.x - from.x, target.z - from.z) || 1, dx = (target.x - from.x) / d, dz = (target.z - from.z) / d, mark = (x: number, z: number, r: number, delay: number): SignatureMark => ({ x: round(x), z: round(z), r, delay: round(delay) });
  if (skill === 'roots') {
    // One line at the player, one beside it (the side changes with the attack); below half health one on either side.
    const sides = phase >= 2 ? [0, 1, -1] : [0, seed % 4 < 2 ? 1 : -1];
    return Array.from({ length: ROOTS.count }, (_, k) => sides.map(s => { const a = ROOTS.first + k * ROOTS.step; return mark(from.x + dx * a + dz * s * ROOTS.apart, from.z + dz * a - dx * s * ROOTS.apart, ROOTS.r, windup + k * ROOTS.gap); })).flat();
  }
  if (skill === 'ram') return Array.from({ length: 5 }, (_, i) => mark(from.x + dx * (i + 1) * 1.8, from.z + dz * (i + 1) * 1.8, RAM.r, windup));
  if (skill === 'bounce') { const p = within(from, target, BOUNCE.far); return [mark(p.x, p.z, BOUNCE.r[0], windup + BOUNCE.air)]; }
  return [];
}
