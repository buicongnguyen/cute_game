import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { herdArt } from '../src/creature-art.ts';
import { HerdStep, herdPose, type Herd } from '../src/creatures/bodies.ts';
import { BLOW, WALK } from '../src/creatures/herd.ts';
import { shapeOf } from '../src/creatures/rig.ts';
import { ENEMY_TYPES, enemyScale } from '../src/enemy-types.ts';
import { MISSIONS, ROLES } from '../src/rescue-content.ts';
import { realCreatures } from './support/creature-kit.ts';

// Rescue Call's raiders are drawn from strides worked out beforehand (creatures/herd.ts): the feet must hold the ground there too.
const kit = await realCreatures(), pose = new T.Matrix4(), next = new T.Matrix4(), v = new T.Vector3();
const raiders = Object.values(MISSIONS).flatMap(m => Object.entries(m.kinds).map(([role, kind]) => [role as keyof typeof ROLES, kind] as const));
/** A corner of the body as the shader places it: the two rows mixed, then the drawn size. */
function drawn(herd: Herd, bone: number, at: number[], row: Float32Array, scale: number) {
  const a = v.fromArray(at).applyMatrix4(herdPose(herd, bone, row[0], pose)).toArray(), b = v.fromArray(at).applyMatrix4(herdPose(herd, bone, row[1], next)).toArray(); return a.map((n, i) => (n + (b[i] - n) * row[2]) * scale);
}

test('a raider\'s standing foot stays on its spot at every speed of the road, for each mission\'s creatures', () => {
  let walkers = 0;
  for (const [role, kind] of raiders) {
    const scale = enemyScale(kind, ENEMY_TYPES[kind].boss), herd = herdArt(kind, ROLES[role].speed, scale, kit)!; assert.ok(herd, kind);
    const shape = shapeOf(kit.parts(kind)![0].geometry.clone()); if (!shape.legs.length || !herd.stride) continue; walkers++;
    for (const speed of [ROLES[role].speed * .5, ROLES[role].speed]) for (const leg of shape.legs) {
      // Standing: on the ground at both moments it is between.
      const step = new HerdStep(), row = new Float32Array(3); let z = 0, last: number[] | null = null, slip = 0, stood = 0, flew = 0; const low = (r: number) => v.fromArray(leg.foot).applyMatrix4(herdPose(herd, leg.c < 0 ? leg.b : leg.c, r, pose)).y < leg.foot[1] + .0005;
      for (let k = 0; k < 300; k++) {
        z += speed / 60; step.row(herd, 0, z, 1 / 60, scale, null, row, 0); const p = drawn(herd, leg.c < 0 ? leg.b : leg.c, leg.foot, row, scale); p[2] += z;
        const down = low(row[0]) && low(row[1]); if (down && last) { slip = Math.max(slip, Math.hypot(p[0] - last[0], p[2] - last[2])); stood++; } if (!down) flew++; last = down ? p : null;
      }
      assert.ok(stood > 20 && flew > 20, `${kind}.${leg.tag}: ${stood} frames down, ${flew} up`); assert.ok(slip < .006, `${kind}.${leg.tag} at ${speed.toFixed(1)} m/s: a standing foot moved ${(slip * 1000).toFixed(0)} mm in a frame`);
    }
  }
  assert.ok(walkers >= 8, `${walkers} walkers`);
});

test('its blow gathers and lets go, it stands to do it, and its round closes', () => {
  for (const [role, kind] of raiders) {
    const herd = herdArt(kind, ROLES[role].speed, 1, kit)!; assert.equal(herd.poses.length, herd.width * 4 * (WALK + BLOW)); assert.ok(herd.poses.every(Number.isFinite), kind);
    const step = new HerdStep(), row = new Float32Array(3); for (let k = 0; k < 40; k++) step.row(herd, 0, 0, 1 / 60, 1, k / 40, row, 0);
    assert.ok(row[0] >= WALK && row[1] < WALK + BLOW, `${kind}: rows ${row}`);
    let moved = 0, seam = 0, most = 0; const far = (a: number, b: number) => { let d = 0; for (let i = 0; i < herd.width / 3; i++) { v.set(0, .5, .3).applyMatrix4(herdPose(herd, i, a, pose)); const w = v.clone(); v.set(0, .5, .3).applyMatrix4(herdPose(herd, i, b, next)); d = Math.max(d, w.distanceTo(v)); } return d; };
    for (let i = 0; i < BLOW; i++) moved = Math.max(moved, far(WALK, WALK + i)); assert.ok(moved > .05, `${kind} fights with its body (${moved.toFixed(3)} m)`);
    for (let i = 0; i < WALK - 1; i++) most = Math.max(most, far(i, i + 1)); seam = far(WALK - 1, 0); assert.ok(seam < most * 1.6 + .03, `${kind}: the round jumps ${seam.toFixed(3)} m where it closes (steps up to ${most.toFixed(3)})`);
  }
});
