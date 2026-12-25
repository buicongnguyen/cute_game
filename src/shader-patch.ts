import * as T from 'three';

/**
 * Rewrites pieces of a three.js shader: each key is text three ships, each value takes its place (first match only).
 * A new three.js can reword its shaders, and a plain `replace` then does nothing without a word. In development and in
 * tests a missing piece throws here; a published build (its three.js is fixed) draws on without that patch.
 */
export function patchShader(source: string, pieces: Record<string, string>) {
  for (const [find, put] of Object.entries(pieces)) {
    if (!import.meta.env?.PROD && !source.includes(find)) throw new Error(`three.js r${T.REVISION} has no "${find}" in this shader: the patch must be written again`);
    source = source.replace(find, () => put);
  }
  return source;
}

/**
 * The shadow edge the game was drawn with. Since r182 three softens shadows with five samples turned by a per-pixel noise,
 * which shows as grain on flat toon colours. This puts back the even 17-point filter from before: the centre and two
 * rings of eight, half a texel and one texel out, each reading one whole shadow texel.
 */
export function installShadowFilter() {
  const chunk = T.ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes('shadowTexel')) return;
  const noisy = /vec2 texelSize[^]*?\) \* 0\.2;/.exec(chunk)?.[0] ?? 'the PCF samples', ring = [-1, 0, 1], taps = ['0.0, 0.0'];
  for (const r of [1, .5]) for (const y of ring) for (const x of ring) if (x || y) taps.push(`${(x * r).toFixed(1)}, ${(y * r).toFixed(1)}`);
  T.ShaderChunk.shadowmap_pars_fragment = patchShader(chunk, { [noisy]: `vec2 shadowTexel = shadowCoord.xy * shadowMapSize;
shadow = ( ${taps.map(at => `texture( shadowMap, vec3( ( floor( shadowTexel + vec2( ${at} ) * shadowRadius ) + 0.5 ) / shadowMapSize, shadowCoord.z ) )`).join(' +\n')} ) / 17.0;` });
}
/**
 * The few MeshStandardMaterials left in the world (summons, thrown stones) as they were: since r181 and r188 three takes the
 * reflected share out of their matt colour, and lets hemisphere light shine on them, which made them paler. The game has no
 * environment maps, so nothing else reads these lines.
 */
export function installPlainStandard() {
  const chunk = T.ShaderChunk.lights_physical_pars_fragment, sky = 'vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );';
  if (chunk.includes(sky)) T.ShaderChunk.lights_physical_pars_fragment = patchShader(chunk, { [sky]: 'vec3 indirectSpecular = vec3( 0.0 );', 'specularBRDF * material.multiScatteringCompensation': 'specularBRDF', 'diffuseBRDF * ( 1.0 - F )': 'diffuseBRDF', 'BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering )': 'BRDF_Lambert( material.diffuseContribution )' });
}
// Once, as this module loads: before any renderer compiles a shader.
installShadowFilter(); installPlainStandard();
