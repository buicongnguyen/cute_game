import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three';
import { KitLibrary, createGltfLoader } from '../src/assets.ts';
import { TITANS } from '../src/titan-content.ts';
import { DUNGEON_ENEMIES } from '../src/dungeon-content.ts';
import { enemyScale } from '../src/enemy-types.ts';
import { sizeFactor } from '../src/creature-sizes.ts';
import { creatureArt } from '../src/creature-art.ts';
import { realCreatures } from './support/creature-kit.ts';

const kitOf = async (file: string) => {
  const bytes = await readFile(new URL('../public/assets/models/' + file, import.meta.url)); assert.ok(bytes.length < 250_000, `${file}: ${bytes.length} bytes`);
  const gltf = await createGltfLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, ''), kit = new KitLibrary([file], async () => gltf.scene); await kit.load(); assert.equal(kit.ready, true); return kit;
};
const creatures = await realCreatures();
const sizeOf = (type: string, scale: number) => { const g = creatures.parts(type)![0].geometry; g.computeBoundingBox(); return g.boundingBox!.getSize(new T.Vector3()).multiplyScalar(scale); };

test('every titan has a small companion and a trophy hat, and its file no longer carries the titan itself', async () => {
  const kit = await kitOf('titans.glb');
  for (const id of Object.keys(TITANS)) {
    const key = id.replace('titan_', ''), pet = kit.instance('pet_t_' + key), hat = kit.instance('hat_t_' + key); assert.ok(pet && hat, id); assert.equal(kit.has(id), false);
    const petBox = new T.Box3().setFromObject(pet); assert.ok(petBox.max.y < .71); assert.ok(petBox.min.y >= -1e-5);
    const hatBox = new T.Box3().setFromObject(hat); assert.ok(hatBox.min.y >= 2.029 && hatBox.max.y < 2.481, id); let head = false; hat.traverse(n => { if (n.userData.tag === 'head') head = true; }); assert.equal(head, true, id);
  }
});

test('a titan and a vault guardian are as big as the rules have them, and light enough', () => {
  for (const [id, t] of Object.entries(TITANS)) {
    assert.ok(creatureArt(id, creatures), id); const size = sizeOf(id, enemyScale(id, true)), wide = Math.max(size.x, size.z) / 2, tall = t.height * sizeFactor(id), radius = t.radius * sizeFactor(id);
    assert.ok(size.y > tall * .7 && size.y < tall * 1.5, `${id} is ${size.y.toFixed(1)} m tall, the rules say ${tall.toFixed(1)}`); assert.ok(wide > radius * .85 && wide < radius * 1.25, `${id} reaches ${wide.toFixed(1)} m, its body ${radius.toFixed(1)}`);
    assert.ok(creatures.parts(id)![0].geometry.index!.count / 3 < 7500, id);
  }
  for (const [id, d] of Object.entries(DUNGEON_ENEMIES)) {
    assert.ok(creatureArt(id, creatures), id); const size = sizeOf(id, enemyScale(id, d.boss)), wide = Math.max(size.x, size.z) / 2; assert.ok(wide > (d.radius ?? .8) * .55, `${id} reaches ${wide.toFixed(2)} m, its body ${d.radius}`);
    assert.ok(d.boss ? size.y > 3 && size.y < 5 : size.y > .6 && size.y < 2, `${id} is ${size.y.toFixed(1)} m tall`); assert.ok(creatures.parts(id)![0].geometry.index!.count / 3 < (d.boss ? 6000 : 3000), id);
  }
});

test('the Vault keeps its hall, its keeper and the five companions; its creatures have a file of their own', async () => {
  const kit = await kitOf('dungeon.glb');
  for (const part of ['dg_floor', 'dg_wall', 'dg_portal', 'dg_lobby', 'dg_keeper', 'dg_dress_grotto', 'dg_dress_belfry', 'dg_dress_coral', 'dg_dress_forge', 'dg_dress_observatory', 'pet_dg_morel', 'pet_dg_owl', 'pet_dg_anemone', 'pet_dg_bellows', 'pet_dg_empress', 'item_dg_seal']) assert.ok(kit.has(part), part);
  for (const id of Object.keys(DUNGEON_ENEMIES)) assert.equal(kit.has(id), false, id);
});
