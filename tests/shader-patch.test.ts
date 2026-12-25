import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { installPlainStandard, installShadowFilter, patchShader } from '../src/shader-patch.ts';
import { outlineMaterial } from '../src/outline.ts';
import { fadeMaterial } from '../src/occluders.ts';

test('a shader patch replaces every piece, takes the text as it is, and fails loudly when three has reworded the shader', () => {
  assert.equal(patchShader('a b c', { a: '$&x', c: 'z' }), '$&x b z');
  assert.throws(() => patchShader('a b', { gone: 'x' }), /has no "gone"/);
});

test('the shadow edge is the even 17-point filter, installed once, without three\'s per-pixel noise', () => {
  const chunk = T.ShaderChunk.shadowmap_pars_fragment; installShadowFilter();
  assert.equal(T.ShaderChunk.shadowmap_pars_fragment, chunk, 'installing again changes nothing');
  const filter = chunk.slice(chunk.indexOf('vec2 shadowTexel'), chunk.indexOf('/ 17.0'));
  assert.equal(filter.split('texture( shadowMap').length - 1, 17); assert.ok(!filter.includes('phi'));
  const at = [...filter.matchAll(/shadowTexel \+ vec2\( (\S+), (\S+) \)/g)].map(m => [+m[1], +m[2]]);
  assert.equal(new Set(at.map(String)).size, 17, 'no point twice'); assert.deepEqual(at.reduce((a, b) => [a[0] + b[0], a[1] + b[1]]), [0, 0], 'centred');
});

test('the ink outline and the fading scenery find their places in the shaders three ships', () => {
  const compile = (m: T.Material, lib: { vertexShader: string; fragmentShader: string }) => {
    const shader = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    m.onBeforeCompile(shader as unknown as T.WebGLProgramParametersWithUniforms, null as unknown as T.WebGLRenderer); return shader;
  };
  assert.match(compile(outlineMaterial(), T.ShaderLib.basic).vertexShader, /transformed \+= normalize\( normal \)/);
  const faded = compile(fadeMaterial(new T.MeshToonMaterial()), T.ShaderLib.toon);
  assert.match(faded.vertexShader, /vFade = instanceFade/); assert.match(faded.fragmentShader, /diffuseColor\.a \*= vFade;\n#include <alphahash_fragment>/);
});

test('the few standard materials keep their matt colour: no reflected share taken out of it, no shine from the hemisphere light', () => {
  const chunk = T.ShaderChunk.lights_physical_pars_fragment; installPlainStandard();
  assert.equal(T.ShaderChunk.lights_physical_pars_fragment, chunk, 'installing again changes nothing');
  assert.ok(chunk.includes('vec3 indirectSpecular = vec3( 0.0 );') && !chunk.includes('( 1.0 - F )') && !chunk.includes('material.multiScatteringCompensation') && !chunk.includes('material.diffuseContribution ) * ('));
});
