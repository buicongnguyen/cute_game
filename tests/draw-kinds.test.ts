import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { settle } from '../src/draw-kinds.ts';
import { updateSceneMatrices } from '../src/scene-matrices.ts';

const box = () => new T.BoxGeometry(1, 1, 1);
const many = (material: T.Material, tinted = false) => { const m = new T.InstancedMesh(box(), material, 2); if (tinted) m.setColorAt(0, new T.Color('red')); return m; };

test('each kind of mesh draws with its own face of a shared material, and all faces follow the shared one', () => {
  const shared = new T.MeshToonMaterial({ color: '#ff0000' }), one = new T.Mesh(box(), shared), two = new T.Mesh(box(), shared), crowd = many(shared), tinted = many(shared, true), scene = new T.Scene();
  scene.add(one, two, crowd, tinted); updateSceneMatrices(scene);
  assert.equal(one.material, shared, 'the first kind keeps the material itself'); assert.equal(two.material, shared);
  const faces = [one.material, crowd.material, tinted.material] as T.MeshToonMaterial[];
  assert.equal(new Set(faces).size, 3); assert.equal(new Set(faces.map(m => m.id)).size, 3, 'three tells them apart by id'); assert.equal(new Set(faces.map(m => m.uuid)).size, 3);
  shared.color.set('#00ff00'); shared.emissiveIntensity = 3; shared.needsUpdate = true; shared.onBeforeCompile = () => {}; shared.customProgramCacheKey = () => 'mine';
  for (const m of faces) { assert.equal(m.color.getHex(), 0x00ff00); assert.equal(m.emissiveIntensity, 3); assert.equal(m.version, shared.version); assert.equal(m.customProgramCacheKey(), 'mine'); assert.ok(m instanceof T.MeshToonMaterial); }
  assert.equal(many(shared).material, shared); const later = many(shared); settle(later); assert.equal(later.material, crowd.material, 'one face per kind, however many meshes'); settle(later); assert.equal(later.material, crowd.material);
});
test('what the renderer made for a face goes when the shared material goes', () => {
  const shared = new T.MeshToonMaterial(), one = new T.Mesh(box(), shared), crowd = many(shared); settle(one); settle(crowd);
  const gone: string[] = []; shared.addEventListener('dispose', () => gone.push('shared')); crowd.material.addEventListener('dispose', () => gone.push('face'));
  assert.deepEqual(gone, []); shared.dispose(); assert.deepEqual(gone.sort(), ['face', 'shared']);
});
test('a copy of a face is a plain material (the hit flash makes one per creature)', () => {
  const shared = new T.MeshToonMaterial({ color: '#336699' }), crowd = many(shared); settle(new T.Mesh(box(), shared)); settle(crowd);
  const copy = (crowd.material as T.MeshToonMaterial).clone(); copy.color.set('#ffffff'); assert.equal(shared.color.getHexString(), '336699'); assert.equal(Object.getPrototypeOf(copy), T.MeshToonMaterial.prototype);
});
test('shadows: one depth material per kind; cut-out leaves keep three\'s own', () => {
  const m = new T.MeshToonMaterial(), a = many(m), b = many(m), one = new T.Mesh(box(), m), leaf = many(new T.MeshToonMaterial({ alphaTest: .5 })); [a, b, one, leaf].forEach(settle);
  assert.ok(a.customDepthMaterial); assert.equal(a.customDepthMaterial, b.customDepthMaterial); assert.equal(one.customDepthMaterial, undefined); assert.equal(leaf.customDepthMaterial, undefined);
});
test('an unlit see-through surface of one colour is drawn once; one with a picture keeps both passes', () => {
  const glow = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false }), pane = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, map: new T.Texture() });
  settle(new T.Mesh(box(), glow)); settle(new T.Mesh(box(), pane)); assert.equal(glow.forceSinglePass, true); assert.equal(pane.forceSinglePass, false);
});
