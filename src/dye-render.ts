import * as T from 'three';
import { DYE_STYLES, dyeInfo } from './dye-skins.ts';

/**
 * The 3D side of a dye (dye-skins.ts): the base piece's own model, recoloured. World.wearKit / petFor ask for the base
 * model (baseOf) and pass it through here. Plain-coloured parts keep their light and shade but take the style's hue;
 * parts coloured per vertex are multiplied by it. Prism gives each part its own hue. Materials are cached per source
 * material and style, and flagged shared so disposeTree never frees them.
 *
 * A body with bones (pet-body.ts) is one coat of colours in one material that every creature shares: its coat is
 * recoloured corner by corner instead, all but the eyes, and Prism runs a rainbow along it from nose to tail.
 */
const cache = new Map<string, T.Material>();
function dyed(source: T.MeshStandardMaterial | T.MeshToonMaterial, style: (typeof DYE_STYLES)[keyof typeof DYE_STYLES], part: number): T.Material {
  const key = `${source.uuid}:${style.id}:${style.rainbow ? part % 6 : 0}`;
  let made = cache.get(key);
  if (made) return made;
  const copy = source.clone(), tint = new T.Color(style.tint);
  if (style.rainbow) tint.setHSL((part % 6) / 6, .85, .6);
  if (source.vertexColors || source.map) copy.color.copy(tint);
  else {
    const tone = { h: 0, s: 0, l: 0 }; source.color.getHSL(tone);
    const goal = { h: 0, s: 0, l: 0 }; tint.getHSL(goal);
    // Keep the part's light and shade, take the style's hue and (most of) its saturation; very dark or pale parts stay a little themselves.
    copy.color.setHSL(goal.h, Math.min(1, goal.s * (.55 + .45 * Math.min(1, tone.s * 2 + .3))), Math.min(.92, Math.max(.08, tone.l * .55 + goal.l * .45)));
  }
  if (style.glow && copy instanceof T.MeshStandardMaterial) { copy.emissive.set(style.glow); copy.emissiveIntensity = .55; copy.metalness = Math.max(copy.metalness, style.id === 'gilded' ? .55 : .25); copy.roughness = Math.min(copy.roughness, .45); }
  copy.userData.sharedKit = true;
  cache.set(key, copy);
  return copy;
}
const coats = new WeakMap<T.BufferGeometry, Map<string, T.BufferGeometry>>();
function dyedCoat(source: T.BufferGeometry, style: (typeof DYE_STYLES)[keyof typeof DYE_STYLES]): T.BufferGeometry {
  let own = coats.get(source); if (!own) coats.set(source, own = new Map());
  const known = own.get(style.id); if (known) return known;
  const made = new T.BufferGeometry(), from = source.getAttribute('color'), at = source.getAttribute('position'), bone = source.getAttribute('skinIndex'), names = (source.userData.body as { bones: [string][] }).bones.map(b => b[0]);
  const c = new T.Color(), tint = new T.Color(style.tint), tone = { h: 0, s: 0, l: 0 }, goal = { h: 0, s: 0, l: 0 }, out = new Uint16Array(from.count * 3), { min, max } = source.boundingBox!; tint.getHSL(goal);
  for (let i = 0; i < from.count; i++) {
    c.fromBufferAttribute(from, i);
    if (!names[bone.getX(i)].startsWith('eye_')) {
      c.getHSL(tone); const h = style.rainbow ? .97 - (at.getZ(i) - min.z) / (max.z - min.z) * .92 : goal.h, deep = style.rainbow ? .5 : goal.l;
      c.setHSL(h, Math.min(1, (style.rainbow ? .95 : goal.s) * (.8 + .2 * Math.min(1, tone.s * 2))), Math.min(.9, deep * Math.min(1, .15 + tone.l * 3) * (.6 + .7 * tone.l))); // dark stays dark, white becomes the brightest of the hue
    }
    out[i * 3] = c.r * 65535; out[i * 3 + 1] = c.g * 65535; out[i * 3 + 2] = c.b * 65535;
  }
  for (const [name, attribute] of Object.entries(source.attributes)) if (name !== 'color') made.setAttribute(name, attribute);
  made.setAttribute('color', new T.BufferAttribute(out, 3, true)); made.setIndex(source.index); made.boundingBox = source.boundingBox; made.boundingSphere = source.boundingSphere; made.userData = { ...source.userData, sharedKit: true };
  own.set(style.id, made); return made;
}
/** Recolours a freshly built gear or companion model in place when `id` is a dye; any other id leaves it alone. Returns the model. */
export function applyDye<O extends T.Object3D | null>(model: O, id: string | undefined): O {
  const info = id ? dyeInfo(id) : undefined;
  if (!info || !model) return model;
  const style = DYE_STYLES[info.style]; let part = 0;
  model.traverse(node => {
    if (!(node instanceof T.Mesh) || Array.isArray(node.material)) return;
    const source = node.material;
    if (node instanceof T.SkinnedMesh) { if (!node.userData.outline) node.geometry = dyedCoat(node.geometry, style); return; }
    if (source instanceof T.MeshStandardMaterial || source instanceof T.MeshToonMaterial) node.material = dyed(source, style, part++);
  });
  model.userData.dye = info.style;
  return model;
}
