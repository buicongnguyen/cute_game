import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { KitLibrary } from '../src/assets.ts';
import { loadBodies } from '../src/creature-art.ts';
import { BOSS_PETS } from '../src/boss-pet-content.ts';
import { TITANS } from '../src/titan-content.ts';
import { DUNGEON_PETS } from '../src/dungeon-content.ts';
import { PET_NAP, babyOf, babyPet, parentOf } from '../src/pet-body.ts';
import { FLYING_PETS } from '../src/pet-pen.ts';
import { creatureScene } from './support/creature-kit.ts';

const DT = 1 / 60, FILES = { b: 'boss-pets.glb', t: 'titan-pets.glb', dg: 'vault-pets.glb' }, kits: Record<string, KitLibrary> = {};
for (const [k, f] of Object.entries(FILES)) { kits[k] = new KitLibrary([f], creatureScene); await kits[k].load(); } await loadBodies();
const IDS = [...Object.keys(BOSS_PETS).map(k => 'pet_b_' + k), ...Object.keys(TITANS).map(k => 'pet_t_' + k.replace('titan_', '')), ...Object.keys(DUNGEON_PETS)];
const make = (id: string) => { const pet = babyPet(id, kits[id.split('_')[1]]); assert.ok(pet, id); return pet; };

test('every boss, titan and Vault guardian has a baby: small, light, with a face and bones', () => {
  assert.equal(IDS.length, 31);
  for (const id of IDS) {
    const pet = make(id), body = babyOf(pet)!, geometry = kits[id.split('_')[1]].parts(id)![0].geometry, fit = (geometry.userData.body as { fit: number }).fit; geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new T.Vector3()).multiplyScalar(fit); assert.ok(size.y < .92 && size.y > .3 && size.x < 1.4 && size.z < 1.12, `${id} ${size.toArray().map(v => v.toFixed(2))}`);
    assert.ok(geometry.index!.count / 3 <= 1500, `${id}: ${geometry.index!.count / 3} triangles`); assert.ok(body.mover.rig.bone('eye_l') >= 0, `${id} has eyes`);
    let draws = 0; pet.traverse(o => { if (o instanceof T.Mesh && !o.userData.outline) draws++; }); assert.equal(draws, 1, `${id} is one draw`);
  }
});

test('a walking pet steps: no standing foot slides while it follows or runs to catch up', () => {
  let walkers = 0;
  for (const id of IDS) {
    const pet = make(id), body = babyOf(pet)!, { rig } = body.mover; if (!rig.shape.legs.length || FLYING_PETS.includes(id)) continue; walkers++;
    for (const speed of [1.6, 5]) {
      const v = new T.Vector3(), bone = new T.Matrix4(), last: (null | T.Vector3)[] = rig.shape.legs.map(() => null); let slip = 0, steps = 0;
      for (let k = 0; k < 240; k++) {
        pet.position.x += speed * DT; pet.rotation.y = Math.PI / 2; body.step(DT, k * DT, 1, { x: pet.position.x + 1, z: 1 }); pet.updateMatrixWorld(true); const drawn = pet.children[0].matrixWorld;
        rig.shape.legs.forEach((leg, i) => {
          if (!rig.gait.feet[i].down || rig.air > 0) { if (last[i]) steps++; last[i] = null; return; }
          v.set(...leg.foot as [number, number, number]).applyMatrix4(rig.matrixOf(leg.c < 0 ? leg.b : leg.c, bone)).applyMatrix4(drawn); if (last[i]) slip = Math.max(slip, Math.hypot(v.x - last[i]!.x, v.z - last[i]!.z)); last[i] = v.clone();
        });
      }
      assert.ok(slip < .004, `${id} at ${speed} m/s: a standing foot moved ${(slip * 1000).toFixed(1)} mm`); assert.ok(steps > 4, `${id}: ${steps} steps`);
    }
  }
  assert.ok(walkers >= 15, `${walkers} walkers`);
});

test('left alone it dozes off; a step, a shot or the explorer coming near wakes it', () => {
  const pet = make('pet_b_bear'), body = babyOf(pet)!, far = { x: 9, z: 0 }, run = (seconds: number, watch: { x: number; z: number }) => { for (let t = 0; t < seconds; t += DT) body.step(DT, t, 1, watch); };
  run(PET_NAP - 2, far); assert.equal(body.asleep, 0); run(6, far); assert.ok(body.asleep > .9);
  run(2, { x: 1, z: 0 }); assert.ok(body.asleep < .1, 'the explorer is here'); run(PET_NAP + 4, far); assert.ok(body.asleep > .9);
  body.strike(); run(1.5, far); assert.ok(body.asleep < .1, 'it has shot');
  const owl = make('pet_b_frostowl'); for (let t = 0; t < PET_NAP + 6; t += DT) babyOf(owl)!.step(DT, t, 1, far); assert.equal(babyOf(owl)!.asleep, 0, 'a flyer stays in the air');
});

test('a pet in a friend\'s avatar walks where the friend is', () => {
  const friend = new T.Group(), pet = make('pet_b_robot'), body = babyOf(pet)!; pet.position.set(1, 0, -.6); friend.add(pet); friend.scale.setScalar(.8);
  for (let k = 0; k < 90; k++) { friend.position.x += 3 * DT; friend.rotation.y = Math.PI / 2; body.step(DT, k * DT, 1, friend.position, friend); }
  friend.updateMatrixWorld(true); const at = pet.getWorldPosition(new T.Vector3()); for (const f of body.mover.rig.gait.feet) assert.ok(Math.hypot(f.x - at.x, f.z - at.z) < .5, 'its feet are under it');
});

test('other pets have no parent, and nothing is made before the file is there', () => {
  assert.equal(parentOf('pet_parrot'), undefined); assert.equal(parentOf('pet_dg_owl'), 'dg_owl'); assert.equal(babyPet('pet_parrot', kits.b), null); assert.equal(babyPet('pet_b_bear', new KitLibrary(['none.glb'])), null); assert.equal(babyOf(undefined), undefined);
});
