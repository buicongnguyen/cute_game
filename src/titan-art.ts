import { KitLibrary, modelUrl } from './assets.ts';

/** The titans' small copies: nine companions and nine trophy hats. The titans themselves are creatures (creature-art.ts). */
export const titanKitFile = modelUrl('titans.glb');
export const titanKit = new KitLibrary([titanKitFile]);
