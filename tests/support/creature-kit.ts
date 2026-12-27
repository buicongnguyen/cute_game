import { readFileSync } from 'node:fs';
import * as T from 'three';
import { createGltfLoader, KitLibrary } from '../../src/assets.ts';
import { CREATURE_FILES, creatureKit, loadBodies } from '../../src/creature-art.ts';

/** Reads the creatures' real files from disk (the game fetches them): the scene of one, by the address the game asks for. */
export async function creatureScene(url: string) {
  const data = readFileSync(new URL('../../public/assets/models/' + url.split('/').pop()!.split('?')[0], import.meta.url));
  return (await createGltfLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, '')).scene;
}
/** A library with every creature's real body, and the code that moves them. */
export async function realCreatures() { const kit = new KitLibrary(CREATURE_FILES, creatureScene); await Promise.all([kit.load(), loadBodies()]); return kit; }
/** The game's own library filled from disk: worlds built after this draw the real creatures. */
export async function fillCreatureKit(files: readonly string[] = CREATURE_FILES) {
  (creatureKit as unknown as { loadScene: typeof creatureScene }).loadScene = creatureScene; await Promise.all([creatureKit.also(...[...files]), creatureKit.load(), loadBodies()]);
}
/** The colour that covers most of a creature's real body (corner colours are sRGB bytes), and its share of the surface. */
export function mainColour(kit: KitLibrary, type: string) {
  const g = kit.parts(type)![0].geometry, c = g.getAttribute('color'), p = g.getAttribute('position'), index = g.index!, bins = new Map<string, { area: number; hex: string }>(); let all = 0;
  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), q = new T.Color(), hsl = { h: 0, s: 0, l: 0 };
  for (let i = 0; i < index.count; i += 3) {
    const [u, v, w] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)], area = b.fromBufferAttribute(p, v).sub(a.fromBufferAttribute(p, u)).cross(d.fromBufferAttribute(p, w).sub(a)).length(); all += area;
    q.setRGB(c.getX(u), c.getY(u), c.getZ(u)).getHSL(hsl); const key = `${Math.round(hsl.h * 24)}:${Math.round(hsl.l * 4)}`, bin = bins.get(key) ?? { area: 0, hex: '#' + q.getHexString(T.LinearSRGBColorSpace) }; bin.area += area; bins.set(key, bin);
  }
  const best = [...bins.values()].sort((x, y) => y.area - x.area)[0]; return { hex: best.hex, share: best.area / all };
}
