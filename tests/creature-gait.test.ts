import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { creatureArt, moverOf } from '../src/creature-art.ts';
import type { Cue } from '../src/creatures/bodies.ts';
import { ENEMY_TYPES, creatureTravelPace, enemyScale } from '../src/enemy-types.ts';
import { Stepper } from '../src/creatures/bodies.ts';
import { realCreatures } from './support/creature-kit.ts';

const kit = await realCreatures(), DT = 1 / 60;
const CUE: Cue = { dt: DT, time: 0, seed: 1, windup: 0, strike: 0, charge: false, stun: false, broken: 0, calm: 0, hurt: 0, weak: false, angry: false, aim: 0, away: 99, air: 0, spent: false } as Cue;
/** Walks a creature's drawn body along `path` (metres a second, turn) and gives the farthest a standing foot moved between two frames, in metres. */
function walk(type: string, path: (t: number) => { speed: number; turn: number }, seconds = 5) {
  const root = creatureArt(type, kit)!, mover = moverOf(root)!, def = ENEMY_TYPES[type], rig = mover.rig, legs = rig.shape.legs, v = new T.Vector3(), bone = new T.Matrix4(); root.rotation.order = 'YXZ'; root.scale.setScalar(enemyScale(type, def.boss)); rig.scale = root.scale.x;
  let slip = 0, stood = 0, steps = 0, x = 0, z = 0, yaw = 0; const last: (null | { x: number; z: number })[] = legs.map(() => null);
  for (let k = 0; k < seconds / DT; k++) {
    const { speed, turn } = path(k * DT); yaw += turn * DT; x += Math.sin(yaw) * speed * DT; z += Math.cos(yaw) * speed * DT;
    root.position.set(x, 0, z); root.rotation.set(0, yaw, 0); mover.pose(root, x, z, { ...CUE, time: k * DT }); rig.finish(root); root.updateMatrix();
    legs.forEach((leg, i) => {
      const foot = rig.gait.feet[i]; if (!foot.down || rig.air > 0) { if (last[i]) steps++; last[i] = null; return; }
      v.set(...leg.foot as [number, number, number]).applyMatrix4(rig.matrixOf(leg.c < 0 ? leg.b : leg.c, bone)).applyMatrix4(root.matrix); // the sole as it is drawn
      const was = last[i]; if (was) { stood++; slip = Math.max(slip, Math.hypot(v.x - was.x, v.z - was.z)); } last[i] = { x: v.x, z: v.z };
    });
  }
  return { slip, stood, steps, legs: legs.length };
}
const WALKERS = Object.keys(ENEMY_TYPES).filter(id => kit.has(id) && moverOf(creatureArt(id, kit)!)!.rig.shape.legs.length && ENEMY_TYPES[id].speed > 0 && !ENEMY_TYPES[id].flying);

test('no standing foot slides: strolling, chasing, and turning, for every creature with feet', () => {
  assert.ok(WALKERS.length >= 25, `${WALKERS.length} creatures with feet`);
  for (const id of WALKERS) {
    const top = ENEMY_TYPES[id].speed * creatureTravelPace(id, ENEMY_TYPES[id].boss);
    for (const [how, path] of [['stroll', () => ({ speed: top * .35, turn: 0 })], ['chase', () => ({ speed: top, turn: 0 })], ['curve', (t: number) => ({ speed: top * .6, turn: Math.sin(t) * 1.4 })], ['stop and go', (t: number) => ({ speed: t % 2 < 1 ? top : 0, turn: 0 })]] as const) {
      const r = walk(id, path); assert.ok(r.slip < .004, `${id}, ${how}: a standing foot moved ${(r.slip * 1000).toFixed(1)} mm`); assert.ok(r.steps >= 2, `${id}, ${how}: ${r.steps} steps`);
    }
  }
});

test('feet stay under the body: a creature thrown aside steps after it and stands again', () => {
  for (const id of ['wolf', 'bear', 'crab', 'boar']) {
    const root = creatureArt(id, kit)!, mover = moverOf(root)!, rig = mover.rig; rig.scale = 1; let x = 0;
    for (let k = 0; k < 150; k++) { if (k > 30 && k < 42) x += .18; root.position.set(x, 0, 0); mover.pose(root, x, 0, { ...CUE, time: k * DT }); rig.finish(root); }
    for (const [i, f] of rig.gait.feet.entries()) { assert.ok(f.down, `${id} stands`); const leg = rig.shape.legs[i]; assert.ok(Math.hypot(f.x - x - leg.foot[0], f.z - leg.foot[2]) < .5, `${id}: foot ${i} was left behind`); }
  }
});

test('no trunk goes into the ground: crouching, kneeling, asleep, charging, tipped by a blow or turned right over', () => {
  const v = new T.Vector3(), bone = new T.Matrix4();
  for (const id of Object.keys(ENEMY_TYPES).filter(id => kit.has(id) && !ENEMY_TYPES[id].flying)) {
    const root = creatureArt(id, kit)!, mover = moverOf(root)!, rig = mover.rig, { corners, low } = rig.shape; rig.scale = 1; root.rotation.order = 'YXZ'; let x = 0;
    for (const [how, cue, tilt] of [['wind-up', { windup: 1 }, 0], ['on its knees', { broken: 1 }, 0], ['asleep', { calm: 1 }, 0], ['charge', { charge: true }, 0], ['hit', {}, .5], ['on its back', {}, -1.57], ['upside down', {}, Math.PI]] as [string, Partial<Cue>, number][])
      for (let k = 0; k < 40; k++) {
        if (cue.charge) x += .12; root.position.set(x, 0, 0); root.rotation.set(tilt, 1, 0); mover.pose(root, x, 0, { ...CUE, ...cue, time: k * DT }); rig.finish(root); root.updateMatrix(); if (k % 13) continue;
        for (let c = 0; c < corners.length; c += 4) { v.set(corners[c + 1], corners[c + 2], corners[c + 3]).applyMatrix4(rig.matrixOf(corners[c], bone)).applyMatrix4(root.matrix); assert.ok(v.y > low - .03, `${id}, ${how}: ${(low - v.y).toFixed(2)} m in the ground`); }
      }
  }
});

test('a body that can not bend goes in leaps: it stands still on its spot between them', () => {
  const s = new Stepper(), m = new T.Object3D(); let still = 0, moved = 0, last = NaN, high = 0;
  for (let k = 0; k < 300; k++) { m.position.set(k * DT * 1.5, 0, 0); m.scale.setScalar(1); s.step(m, DT, 4); const d = Math.abs(m.position.x - last); if (d < 1e-6) still++; else if (d === d) { moved++; assert.ok(m.position.y > 0 || high > 0, `it moved ${d.toFixed(3)} m on the ground`); } last = m.position.x; high = m.position.y; }
  assert.ok(still > 60 && moved > 60, `${still} frames still, ${moved} in the air`);
});

test('a ray finds every living body: boss wear asks for the surface, and an error there once stopped the game', () => {
  const ray = new T.Raycaster(), from = new T.Vector3(), aim = new T.Vector3(); let bodies = 0;
  for (const id of Object.keys(ENEMY_TYPES).filter(id => kit.has(id))) {
    const root = creatureArt(id, kit)!, mover = moverOf(root); if (!mover) continue; bodies++;
    mover.pose(root, 0, 0, CUE); mover.rig.finish(root); root.updateMatrixWorld(true); const box = new T.Box3().setFromObject(root), middle = box.getCenter(new T.Vector3()); let hits = 0;
    for (let a = 0; a < 8; a++) for (const share of [.25, .5, .75]) {
      aim.set(middle.x, box.min.y + (box.max.y - box.min.y) * share, middle.z); from.set(middle.x + Math.sin(a * .785) * 20, aim.y + 2, middle.z + Math.cos(a * .785) * 20);
      ray.set(from, aim.sub(from).normalize()); hits += ray.intersectObject(root, true).length;
    }
    assert.ok(hits > 0, `${id}: no ray found it`);
  }
  assert.ok(bodies >= 40, `${bodies} living bodies`);
});
