/**
 * The stone hand at the heart of the village (docs/REDESIGN.md): where it stands, for everything that walks or is placed
 * there. Pure, so the save rules and the server read it too; ember-hand.ts draws it.
 */
export const HAND = { x: 0, z: 0, r: 1.6 } as const;
/** Ground beds and decorations leave free round it: the stone and the friends' lamps (features/warmth-view.ts). */
export const HAND_CLEAR = 3;
type Spot = { x: number; z: number };
/** Whoever follows straight (a pet, a dog) slides round the stone instead of standing in it. */
export function offHand(p: Spot, clear = .35) {
  const dx = p.x - HAND.x, dz = p.z - HAND.z, d = Math.hypot(dx, dz), r = HAND.r + clear; if (d >= r) return;
  const k = d > .01 ? r / d : 0; p.x = HAND.x + (k ? dx * k : r); p.z = HAND.z + dz * k;
}
const past = { x: 0, z: 0 };
/** Where to head next on the straight way from `a` to `goal`: the goal, or a point beside the hand while it is in the way (reused, read it at once). */
export function roundHand(a: Spot, goal: Spot, clear = .7): Spot {
  const r = HAND.r + clear, ax = a.x - HAND.x, az = a.z - HAND.z, dx = goal.x - a.x, dz = goal.z - a.z, l = dx * dx + dz * dz, t = l ? -(ax * dx + az * dz) / l : 0;
  if (t <= 0 || t >= 1) return goal;
  const cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(cx, cz); if (d >= r) return goal;
  // Aim past the nearest point of the way, pushed out to the side it is on (due south of the hand when dead centre).
  const flat = Math.sqrt(l), nx = d > .05 ? cx / d : -dz / flat, nz = d > .05 ? cz / d : dx / flat;
  past.x = HAND.x + nx * (r + .15); past.z = HAND.z + nz * (r + .15); return past;
}
