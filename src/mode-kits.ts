import type * as T from 'three';
import { KitLibrary, createGltfLoader, modelUrl } from './assets.ts';

/**
 * The mode model whose gear the world draws on any explorer: the giant's horn crown and little companion (colossus.glb).
 * Only the kit is here, for the start download; the drawing code (colossus-art.ts) loads with the mode.
 */
const colossusFile = modelUrl('colossus.glb');
let scene: Promise<T.Group> | null = null;
/** The giant's file, fetched once for its gear and its body (colossus-art.ts); a failed download may be tried again. */
export const loadColossusScene = () => scene ??= createGltfLoader().loadAsync(colossusFile).then(g => g.scene).catch(error => { scene = null; throw error; });
export const colossusGearKit = new KitLibrary([colossusFile], () => loadColossusScene()); colossusGearKit.warmOnLoad = true;
