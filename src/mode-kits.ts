import type * as T from 'three';
import { KitLibrary, createGltfLoader, modelUrl } from './assets.ts';

/**
 * The two mode models whose gear the world draws on any explorer: the Vault's companions (dungeon.glb) and the giant's
 * horn crown and little companion (colossus.glb). Only the kits are here, for the start download; the drawing code of
 * the modes (dungeon-view.ts, colossus-art.ts) loads with them.
 */
export const dungeonKit = new KitLibrary([modelUrl('dungeon.glb')]); dungeonKit.warmOnLoad = true;
const colossusFile = modelUrl('colossus.glb');
let scene: Promise<T.Group> | null = null;
/** The giant's file, fetched once for its gear and its body (colossus-art.ts); a failed download may be tried again. */
export const loadColossusScene = () => scene ??= createGltfLoader().loadAsync(colossusFile).then(g => g.scene).catch(error => { scene = null; throw error; });
export const colossusGearKit = new KitLibrary([colossusFile], () => loadColossusScene()); colossusGearKit.warmOnLoad = true;
