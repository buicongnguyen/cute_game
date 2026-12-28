import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { KitLibrary } from '../src/assets.ts';
import { loadBodies } from '../src/creature-art.ts';
import { BOSS_PETS } from '../src/boss-pet-content.ts';
import { TITANS } from '../src/titan-content.ts';
import { DUNGEON_PETS } from '../src/dungeon-content.ts';
import { FIRST_PETS, PET_NAP, babyOf, babyPet, parentOf } from '../src/pet-body.ts';
import { FLYING_PETS } from '../src/pet-pen.ts';
import { PetCompanion } from '../src/pet-world.ts';
import { applyDye } from '../src/dye-render.ts';
import * as M from '../src/model.ts';
import { creatureScene } from './support/creature-kit.ts';

const DT = 1 / 60, FILES = { b: 'boss-pets.glb', t: 'titan-pets.glb', dg: 'vault-pets.glb', first: 'pets.glb' }, kits: Record<string, KitLibrary> = {};
for (const [k, f] of Object.entries(FILES)) { kits[k] = new KitLibrary([f], creatureScene); await kits[k].load(); } await loadBodies();
const IDS = [...FIRST_PETS, ...Object.keys(BOSS_PETS).map(k => 'pet_b_' + k), ...Object.keys(TITANS).map(k => 'pet_t_' + k.replace('titan_', '')), ...Object.keys(DUNGEON_PETS)];
const kitOf = (id: string) => kits[FIRST_PETS.includes(id) ? 'first' : id.split('_')[1]];
const make = (id: string) => { const pet = babyPet(id, kitOf(id)); assert.ok(pet, id); return pet; };

test('the first seven, and a baby of every boss, titan and Vault guardian: small, light, with a face and bones', () => {
  assert.equal(IDS.length, 38);
  for (const id of IDS) {
    const pet = make(id), body = babyOf(pet)!, geometry = kitOf(id).parts(id)![0].geometry, fit = (geometry.userData.body as { fit: number }).fit; geometry.computeBoundingBox();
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

test('left alone at the pen it dozes off; a step, a shot or the explorer coming near wakes it', () => {
  const pet = make('pet_b_bear'), body = babyOf(pet)!, far = { x: 9, z: 0 }; body.penned = true; const run = (seconds: number, watch: { x: number; z: number }) => { for (let t = 0; t < seconds; t += DT) body.step(DT, t, 1, watch); };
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
  assert.equal(parentOf('pet_dog'), undefined); assert.equal(parentOf('pet_colossus'), undefined); assert.equal(parentOf('pet_parrot'), 'pet_parrot'); assert.equal(parentOf('pet_dg_owl'), 'dg_owl'); assert.equal(babyPet('pet_dog', kits.first), null); assert.equal(babyPet('pet_b_bear', new KitLibrary(['none.glb'])), null); assert.equal(babyOf(undefined), undefined);
});

/** A host for the companion controller with a real body (world.ts passes itself). */
function host(pet: string) {
  const s = M.newGame(); s.bag[pet] = 1; s.gear.pet = pet; s.farm.built = true;
  return { companion: make(pet), planet: 'home', position: new T.Vector3(0, 0, 2), facing: 0, boarded: false, time: 0, state: s, farmView: { isBuilt: true } };
}
test('in the game every kind of pet does fall asleep: at the pen on a long stop, and beside an explorer who stands still', () => {
  for (const id of ['pet_sheep', 'pet_parrot', 'pet_b_bear']) {
    const h = host(id), c = new PetCompanion(), body = babyOf(h.companion)!; let slept = 0, awake = 0;
    for (let t = 0; t < 120; t += DT) { h.time += DT; c.update(h, DT); if (body.asleep > .9) slept += DT; else awake += DT; }
    assert.equal(c.place, 'pen'); assert.ok(slept > 8 && awake > 40, `${id} at the pen: ${slept.toFixed(0)} s asleep, ${awake.toFixed(0)} s awake`);
  }
  const h = host('bunny'), c = new PetCompanion(), body = babyOf(h.companion)!; h.position.set(0, 0, 40);
  for (let t = 0; t < PET_NAP + 8; t += DT) { h.time += DT; c.update(h, DT); } assert.equal(c.place, 'follow'); assert.ok(body.asleep > .9, 'it naps beside you');
  for (let t = 0; t < 1.5; t += DT) { h.time += DT; h.position.x += 4 * DT; c.update(h, DT); } assert.ok(body.asleep < .1, 'off we go');
});

test('the parrot and the dragon land on a post: feet on it, wings folded along the back, and they open them to fly', () => {
  for (const id of ['pet_parrot', 'pet_dragon']) {
    const h = host(id), c = new PetCompanion(), pet = h.companion, body = babyOf(pet)!, { rig } = body.mover, wing = rig.bone('wing_r2') >= 0 ? rig.bone('wing_r2') : rig.bone('wing_r'), at = new T.Vector3(), root = new T.Vector3();
    const spread = () => { rig.whereIs(wing, at); rig.whereIs(rig.bone('wing_r'), root); return Math.abs(at.x - root.x) / at.distanceTo(root); };
    let folded = 0, rest = 0; for (let t = 0; t < 9; t += DT) { h.time += DT; c.update(h, DT); rest = c.link.resting ? rest + DT : 0; if (rest > 1.8) { folded = spread(); assert.ok(Math.abs(pet.position.y - .9) < .7 && pet.position.y > .4, 'up on something'); break; } }
    assert.ok(folded > 0 && folded < .5, `${id}: folded wings reach out by ${folded.toFixed(2)}`);
    h.position.set(0, 0, 40); let open = 0; for (let t = 0; t < 3; t += DT) { h.time += DT; c.update(h, DT); if (t > 1) open = Math.max(open, spread()); } assert.ok(open > .8, `${id}: open wings reach out by ${open.toFixed(2)}`);
  }
});

test('a dye recolours a body\'s coat but not its eyes, and leaves the plain pet as it was', () => {
  const plain = make('pet_robot'), dyed = applyDye(make('pet_robot'), 'dye_gilded_pet_robot'), mesh = (o: T.Object3D) => o.getObjectByName('creature-body') as T.SkinnedMesh, a = mesh(plain).geometry, b = mesh(dyed).geometry;
  assert.notEqual(a, b); assert.equal(a.getAttribute('position'), b.getAttribute('position'), 'the shape is shared'); assert.equal(mesh(plain).material, mesh(dyed).material, 'and so is the material');
  const from = a.getAttribute('color'), to = b.getAttribute('color'), bone = a.getAttribute('skinIndex'), names = babyOf(plain)!.mover.rig.shape.names; let eyes = 0, coat = 0, gold = 0;
  for (let i = 0; i < from.count; i++) {
    const same = [0, 1, 2].every(k => Math.abs(from.getComponent(i, k) - to.getComponent(i, k)) < 1e-4);
    if (names[bone.getX(i)].startsWith('eye_')) { eyes++; assert.ok(same, 'eyes keep their colour'); } else { coat++; if (to.getX(i) > to.getY(i) && to.getY(i) > to.getZ(i)) gold++; }
  }
  assert.ok(eyes > 60); assert.ok(gold / coat > .98, `${gold} of ${coat} corners are gold`);
  assert.equal(mesh(applyDye(make('pet_robot'), 'dye_gilded_pet_robot')).geometry, b, 'worked out once');
});
