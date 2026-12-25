import * as T from 'three';
import { patchShader } from './shader-patch.ts';
import { warmPlaces, type WarmSave } from './warmth.ts';

/**
 * The blue dusk of the home world's cold places (docs/REDESIGN.md, phase 2), worked out per pixel inside the toon shader
 * that draws everything anyway: no extra pass, draw or program. Two things feed it:
 * - `DuskLight`, an ambient light whose colour is not a colour but three numbers for the shader (three sends one ambient
 *   colour to every lit material, and the game has no other ambient light). It hangs in the home world's root, so on other
 *   planets, indoors and in the modes the shader does exactly what it did;
 * - the land grid, painted by features/warmth-view.ts into the unused rows of the toon ramp's texture: for each metre how
 *   cold it is and how much lamplight falls there. Until it has loaded, everything outside the ring is cold, and only the cottage's door gives light.
 * Lamplight and the ember the explorer carries take the blue away around them and add amber, so colours come back there.
 * Every pixel of the world runs this, so what is the same or straight across a triangle comes from its corners (vDusk: the
 * place on the land grid, and the way from the ground under the middle of the view), and the ring is worked out only while one moves.
 */
const DUSK = `float duskCold=.0; vec3 duskGlow=vec3(.0);
#ifdef TOON
if(ambientLightColor.b<.0){
float pack=floor(-ambientLightColor.b/1000.),ring=-ambientLightColor.b-pack*1000.,past=.0,edge=.0;
vec4 land=vec4(.0,1.,.0,.0);
#ifdef USE_GRADIENTMAP
if(textureSize(gradientMap,0).y>8)land=textureLod(gradientMap,clamp(vDusk.xy,vec2(.01,.0167),vec2(.99,.9967)),.0);else
#endif
land.b=.95-.95*smoothstep(.0,6.,distance(vDusk.xy*300.,vec2(150.,147.2)));
if(ring<998.){
edge=floor(ambientLightColor.g/1000.+.5);
past=distance(vDusk.xy*300.-vec2(150.,152.),vec2(ambientLightColor.r,ambientLightColor.g-edge*1000.))-ring;
edge*=.1*abs(land.g-land.r)*(1.-smoothstep(.0,3.6,abs(past-3.2)));
duskCold=mix(land.r,land.g,smoothstep(.0,6.,past));
}else duskCold=mix(land.r,land.g,ambientLightColor.r);
duskCold*=pack*.01;
if(duskCold+edge>.0){
vec3 ink=material.diffuseColor;
float ember=1.-smoothstep(.0,4.6,length(vDusk.zw)),grey=dot(ink,vec3(.3,.5,.2));
duskGlow=duskCold*(land.b*vec3(4.6,2.,.4)+ember*vec3(2.1,1.25,.55))+edge*vec3(4.4,2.8,1.);
ink=mix(ink,vec3(2.1,1.1,.3)*grey,min(.32,ink.g)*step(ink.b,ink.g)*duskCold*land.b+.45*edge);
duskCold*=1.-.8*min(1.,1.3*land.b+.8*ember);
ink=mix(ink,vec3(.22,.44,1.5)*grey,.5*duskCold);
ink.b-=.6*duskCold*max(.0,ink.b-ink.g);
material.diffuseColor=ink;
}
}
#endif`;
if (!T.ShaderChunk.fog_vertex.includes('vDusk')) {
  T.ShaderChunk.fog_vertex += `
#ifdef TOON
vec3 duskDown=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
vec2 duskAt=(vec4(mvPosition.xyz,.0)*viewMatrix).xz;
vDusk=vec4((cameraPosition.xz+duskAt+vec2(150.,152.))/300.,duskAt+duskDown.xz*cameraPosition.y/duskDown.y);
#endif`;
  T.ShaderChunk.fog_pars_vertex += '\n#ifdef TOON\nvarying vec4 vDusk;\n#endif';
  T.ShaderChunk.fog_pars_fragment += '\n#ifdef TOON\nvarying vec4 vDusk;\n#endif';
}
/** Sun, sky and ground light of the dusk (linear): a lilac last light, a deep blue sky, a plum bounce. */
const SUN = 'vec3(.58,.46,1.7)', SKY = 'vec3(.2,.25,1.62)', GROUND = 'vec3(.36,.14,1.05)';
const chunk = T.ShaderChunk.lights_fragment_begin;
if (!chunk.includes('duskCold')) T.ShaderChunk.lights_fragment_begin = patchShader(chunk, {
  'IncidentLight directLight;': `IncidentLight directLight;\n${DUSK}`,
  'getDirectionalLightInfo( directionalLight, directLight );': `getDirectionalLightInfo( directionalLight, directLight );
if(duskCold>.0)directLight.color=mix(directLight.color,${SUN},duskCold);`,
  'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );': 'vec3 irradiance=ambientLightColor.b<.0?duskGlow:ambientLightColor;',
  'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );': `vec3 duskSky=getHemisphereLightIrradiance(hemisphereLights[ i ],geometryNormal);
if(duskCold>.0)duskSky=mix(duskSky,mix(${GROUND},${SKY},.5*dot(geometryNormal,hemisphereLights[ i ].direction)+.5),duskCold);
irradiance+=duskSky;`,
});

const EVEN = 999;
/** The carrier (above). The grid holds two states of the land, before and after a change; the carrier says where each shows. */
export class DuskLight extends T.AmbientLight {
  constructor() { super(0, 1); this.name = 'dusk'; this.userData.environment = true; }
  /** The state after inside a circle, the state before outside it (6 m soft), with a bright edge of `edge` (0-1) where they differ. */
  ring(x: number, z: number, radius: number, strength = 1, edge = 0) { this.color.r = x; this.color.g = z + 1000 * Math.round(edge * 10); this.pack(Math.min(radius, EVEN - 2), strength); return this; }
  /** One mix everywhere: 0 is the state after, 1 the state before. */
  even(before: number, strength = 1) { this.color.r = before; this.color.g = 0; this.pack(EVEN, strength); return this; }
  private pack(radius: number, strength: number) { const k = Math.round(strength * 100); this.visible = k > 0; this.color.b = -(k * 1000 + radius); }
}

/** The dusk's sky: high up and at the horizon (also the fog). */
export const DUSK_SKY = ['#141a5c', '#2c3a9c'] as const;
/**
 * The first frame of the home world (world.ts dressLook): all blue before the first harvest; with a warm village the light
 * ends at its fence, and features/warmth-view.ts then draws the true borders. A warm world has no dusk at all.
 */
export function startDusk(save: WarmSave, sky: T.Color, fog: T.Fog) {
  const light = new DuskLight(), warm = warmPlaces(save);
  if (!warm.village) { light.even(1); sky.set(DUSK_SKY[1]); fog.color.copy(sky); }
  else light.ring(0, 0, 18, Object.values(warm).every(Boolean) ? 0 : 1);
  return light;
}
