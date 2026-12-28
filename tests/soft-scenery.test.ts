import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { KitLibrary, bakeModel } from '../src/assets.ts';
import { PATTERN, patternGround, patternSheet } from '../src/ground-pattern.ts';
import { PLANETS, type PlanetId } from '../src/model.ts';
import { creatureScene } from './support/creature-kit.ts';

const SOFT: Record<string, [string[], number]> = {
  'scenery.glb': [['tree_blossom', 'tree_round', 'tree_pine', 'bush', 'tuft', 'rock', 'stone_step', 'mushroom', 'flowers'], 600], 'wilds.glb': [['tree_swamp', 'toadstools', 'rock_red', 'crystals', 'fern'], 500],
  'worlds-bright.glb': [['jungletree', 'palm', 'skyrock', 'coral'], 450], 'worlds-harsh.glb': [['snow_pine', 'ice_spire', 'snow_rock', 'lava_rock'], 250], 'ctf.glb': [['ctf_tree', 'ctf_rock'], 300], 'rescue.glb': [['rs_tree', 'rs_bush'], 300],
};
const load = async (file: string) => { const kit = new KitLibrary([file], creatureScene); await kit.load(); return kit; };

test('trees, stones and plants carry their own light, and stay light to draw', async () => {
  for (const [file, [names, limit]] of Object.entries(SOFT)) {
    const kit = await load(file);
    for (const name of names) {
      const parts = kit.parts(name); assert.ok(parts?.length, name); let count = 0, dark = 1, bright = 0;
      for (const p of parts) { count += p.geometry.index!.count / 3; assert.ok(p.geometry.userData.bakedLight, `${name}: ${p.name} has no light`); const c = p.geometry.getAttribute('color'); assert.equal(c.itemSize, 3); for (let i = 0; i < c.count; i++) { dark = Math.min(dark, c.getY(i)); bright = Math.max(bright, c.getY(i)); } }
      assert.ok(count <= limit, `${name}: ${count} triangles`); assert.ok(bright > .9 && dark < bright - .15, `${name}: light from ${dark.toFixed(2)} to ${bright.toFixed(2)}`);
    }
  }
});

test('merging keeps the light: the tint times the light, both sides casting', async () => {
  const kit = await load('scenery.glb'), parts = kit.mergedParts('tree_round', { 'Leaf A': '#ff0000', 'Leaf B': '#ff0000' })!, reds = new Set<number>(); assert.equal(parts.length, 1, 'one draw');
  const c = parts[0].geometry.getAttribute('color'); for (let i = 0; i < c.count; i++) if (c.getY(i) < 1e-4) reds.add(Math.round(c.getX(i) * 40)); assert.ok(reds.size > 5, `${reds.size} shades of the tint`); assert.equal((parts[0].material as T.Material).shadowSide, T.DoubleSide);
});

test('a block of village pieces is one mesh, with lit and plain pieces together', async () => {
  const kit = await load('scenery.glb'), block = new T.Group(); for (const name of ['tree_round', 'fence', 'rock']) block.add(kit.instance(name)!);
  bakeModel(block); const meshes: T.Mesh[] = []; block.traverse(o => { if (o instanceof T.Mesh && o.visible) meshes.push(o); }); assert.ok(meshes.length <= 2, `${meshes.length} draws`); assert.ok(meshes.some(m => (m.material as T.Material).shadowSide === T.DoubleSide));
});

test('the ground\'s pattern is drawn the same each time and leaves its brightness alone', () => {
  const textures = new Map<string, T.DataTexture>();
  for (const planet of Object.keys(PLANETS) as PlanetId[]) {
    const material = patternGround(new T.MeshToonMaterial({ vertexColors: true }), planet), shader = { uniforms: {} as Record<string, T.IUniform>, vertexShader: T.ShaderLib.toon.vertexShader, fragmentShader: T.ShaderLib.toon.fragmentShader };
    material.onBeforeCompile(shader as never, undefined as never); const uniform = shader.uniforms.groundPattern; if (!uniform) continue; textures.set(planet, uniform.value as T.DataTexture); assert.match(shader.fragmentShader, /groundPattern/);
  }
  assert.ok(textures.size >= 7, `${textures.size} planets`); assert.equal(textures.get('home'), textures.get('jungle'), 'one texture for the same ground');
  for (const [planet, t] of textures) { const d = t.image.data as Uint8Array; assert.equal(d.length, PATTERN.size ** 2 * 2); let sum = 0; for (let i = 0; i < d.length; i += 2) sum += d[i]; assert.ok(Math.abs(sum / (d.length / 2) - 127.5) < 4, `${planet}: mean ${(sum / (d.length / 2)).toFixed(1)}`); }
  const sea = patternSheet(new T.MeshToonMaterial(), 'waves', '#ffffff', .5, 15), lava = patternSheet(new T.MeshToonMaterial(), 'waves', '#ffff00', .9, 11); assert.notEqual(sea.customProgramCacheKey(), lava.customProgramCacheKey());
});
