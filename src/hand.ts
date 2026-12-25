/**
 * The stone hand at the heart of the village (docs/REDESIGN.md), the middle of the world: where it stands, for everything that walks or is placed
 * there. Pure, so the save rules and the server read it too; ember-hand.ts draws it.
 */
export const HAND = { x: 0, z: 0, r: 1.6 } as const;
/** Ground beds and decorations leave free round it: the stone and the friends' lamps (features/warmth-view.ts). */
export const HAND_CLEAR = 3;
type Spot = { x: number; z: number };
/** Whoever follows straight (a pet, a dog) slides round the stone instead of standing in it. */
export function offHand(p: Spot, clear = .35) {
  const d = Math.hypot(p.x, p.z), r = HAND.r + clear; if (d >= r) return;
  if (d < .01) p.x = r; else { p.x *= r / d; p.z *= r / d; }
}
/** Where to head next on the straight way from `a` to `goal`: the goal, or a point beside the hand while it is in the way. */
export function roundHand(a: Spot, goal: Spot): Spot {
  const r = HAND.r + .7, dx = goal.x - a.x, dz = goal.z - a.z, l = dx * dx + dz * dz || 1, t = -(a.x * dx + a.z * dz) / l, cx = a.x + dx * t, cz = a.z + dz * t, d = Math.hypot(cx, cz);
  if (t <= 0 || t >= 1 || d >= r) return goal;
  // The nearest point of the way, pushed out to the side it is on (to one side of the way when it leads dead through the middle).
  const out = (r + .15) / (d > .05 ? d : Math.sqrt(l)); return d > .05 ? { x: cx * out, z: cz * out } : { x: -dz * out, z: dx * out };
}
