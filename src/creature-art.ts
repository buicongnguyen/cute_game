import type * as T from 'three';
import { transferFlash } from './flash-materials.ts';
import { KitLibrary, modelUrl } from './assets.ts';
import { outlineMaterial } from './outline.ts';
import { PLANETS } from './content.ts';
import { TITANS } from './titan-content.ts';
import { loadWithRetry } from './art-retry.ts';
import type { Herd, HerdStep, Mover, Moves } from './creatures/bodies.ts';

/**
 * The wild creatures' bodies: one skinned shape each, sculpted by art/blender/kit/sculpt_creatures.py (CONTRACT.md
 * "Creatures"), and what moves them (src/creatures, a chunk of its own that comes with the first file). Home's common
 * creatures come with the first visit, its four guardians and every titan when one is near, another planet's on the
 * flight there, the Vault's at its door. Until
 * a body is there (and when it cannot come) the creature is a round stand-in in its colours (world.ts standIn).
 */
const file = (part: string) => modelUrl(`creatures${part && '-' + part}.glb`);
const PART = new Map<string, string>([['minislime', 'lava'], ...Object.entries(TITANS).map(([id, t]) => [id, 'titan-' + t.planet] as [string, string]), ...Object.entries(PLANETS).flatMap(([id, p]) => [...p.spawns.map(s => s[0]), ...p.bosses].map(type => [type, id === 'home' ? 'guards' : id] as [string, string]))]);
for (const type of ['mushroom', 'boar', 'bee', 'wolf', 'chomper', 'frog', 'cactus', 'crab', 'forest_raptor']) PART.set(type, '');
/** The Starlit Vault's fifteen. */
export const VAULT_CREATURES = file('vault');
/** The file a creature's body is in. */
export const creatureFile = (type: string) => PART.has(type) ? file(PART.get(type)!) : type.startsWith('dg_') ? VAULT_CREATURES : undefined;
/** The file of a planet's creatures. */
export const planetCreatures = (planet: string) => file(planet === 'home' ? '' : planet);
export const CREATURE_FILES = [...[...new Set(PART.values())].map(file), VAULT_CREATURES];
export const creatureKit = new KitLibrary([file('')]);

let bodies: typeof import('./creatures/bodies.ts') | null = null;
/** The code that moves them. */
export const loadBodies = async () => { bodies ??= await loadWithRetry('creatures', () => import('./creatures/bodies.ts'), m => { bodies = m; }) ?? null; };
export const loadCreatures = () => Promise.all([creatureKit.load(), loadBodies()]);
/** A body of this kind can be made now. */
export const hasCreature = (type: string, kit = creatureKit) => !!bodies && kit.ready && kit.has(type);
/** A new body of `type`, or null while its file or the code is not there. */
export function creatureArt(type: string, kit = creatureKit): T.Group | null {
  return hasCreature(type, kit) ? bodies!.makeCreature(type, kit.parts(type)![0].geometry, outlineMaterial()) : null;
}
/** The same from another file's shape (the little companions: pet-body.ts); null while the code is not there. `own`: what it does differently from its kind. */
export const creatureBody = (type: string, geometry: T.BufferGeometry, own?: Partial<Moves>) => bodies?.makeCreature(type, geometry, outlineMaterial(), own) ?? null;
/** Many of `type` in one draw, walking at about `speed` (m/s) at this drawn size; null while its file or the code is not there. */
export const herdArt = (type: string, speed: number, scale: number, kit = creatureKit): Herd | null => hasCreature(type, kit) ? bodies!.makeHerd(type, kit.parts(type)![0].geometry, speed, scale) : null;
export const herdStep = (): HerdStep => new bodies!.HerdStep();
export const herdPose = (...at: Parameters<typeof import('./creatures/bodies.ts').herdPose>) => bodies!.herdPose(...at);
export const moverOf = (root: T.Object3D) => root.userData.mover as Mover | undefined;
/** What makes a stiff body (a stand-in) go over the ground in steps instead of gliding. */
export const stepperOf = (root: T.Object3D) => bodies ? (root.userData.stepper ??= new bodies.Stepper()) as InstanceType<typeof bodies.Stepper> : undefined;

/** Cached animation lookups and measurements that belong to the model being replaced. */
// 'footprint' is the target ring's measured size (world.ts updateTarget): a new body must be measured again.
export const MODEL_CACHE = ['pickHeight', 'pickHeightAsset', 'castsShadow', 'outlined', 'footprint'];
/**
 * Moves a prepared creature model's parts into an existing creature's root, so the entity, its position, facing,
 * scale and AI state stay as they are while its look changes (the kit arriving after the creature spawned).
 */
export function adoptCreatureModel(root: T.Object3D, model: T.Object3D, dispose: (old: T.Object3D) => void) {
  for (const child of [...root.children]) { root.remove(child); dispose(child); }
  for (const child of [...model.children]) root.add(child);
  for (const key of MODEL_CACHE) delete root.userData[key];
  transferFlash(model, root); root.userData.outlines = model.userData.outlines; root.userData.mover = model.userData.mover; root.userData.creatureArt = true;
}
