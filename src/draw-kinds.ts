import * as T from 'three';

/**
 * One material, many kinds of mesh. three.js remembers one shader per material: when a shared material is drawn on a
 * single mesh, then on instanced scenery, then on a creature with bones, it works the whole shader key out again at every
 * switch (14 to 19 times a frame, a tenth of the frame's own time). So every kind after the first draws with its own *face*
 * of the material: an object that reads everything from the shared one (colour, textures, a later change too) and is only
 * remembered apart. The shaders are the same ones; none is added.
 *
 * The matrix pass (scene-matrices.ts) calls `settle` once for every object that enters the scene.
 */
type Drawn = T.Mesh & Partial<Pick<T.InstancedMesh, 'isInstancedMesh' | 'instanceColor'>> & { isSkinnedMesh?: boolean };
const kindOf = (o: Drawn, m: T.Material) => (o.isInstancedMesh ? o.instanceColor ? 'tinted' : 'many' : o.isSkinnedMesh ? 'bones' : 'one')
  + (m.vertexColors && o.geometry.getAttribute('color')?.itemSize === 4 ? '-alpha' : '') + (o.geometry.morphAttributes?.position ? '-morph' : '');

const known = new WeakMap<T.Material, { first: string; faces: Map<string, T.Material> }>(), isFace = new WeakSet<T.Material>();
let faces = 0;
/** The face of `material` for this kind of mesh; the first kind that asks is served by the material itself. */
function faceOf(material: T.Material, kind: string): T.Material {
  if (isFace.has(material)) return material;
  let entry = known.get(material); if (!entry) known.set(material, entry = { first: kind, faces: new Map() });
  if (entry.first === kind) return material;
  let face = entry.faces.get(kind);
  if (!face) {
    face = Object.create(material, { id: { value: 1e6 + ++faces }, uuid: { value: `${material.uuid}-${kind}` }, _listeners: { value: undefined, writable: true } }) as T.Material;
    const own = face; material.addEventListener('dispose', () => own.dispatchEvent({ type: 'dispose' })); // its shaders go with the shared one's
    entry.faces.set(kind, face); isFace.add(face);
  }
  return face;
}

/** The shadow pass draws everything with one material of its own: each kind gets one here, for the same reason. */
const depth = new Map<string, T.Material>();
const plainDepth = (m: T.Material & { displacementMap?: unknown }) => !(m.alphaTest > 0) && !m.alphaToCoverage && !m.displacementMap && !m.clipShadows;

export function settle(o: T.Object3D) {
  const mesh = o as Drawn; if (!mesh.isMesh || !mesh.material || !mesh.geometry) return;
  const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of list) {
    // An unlit see-through surface of one colour looks the same drawn once: three would draw its back, then its front, and look its shader up for each.
    if ((m as T.MeshBasicMaterial).isMeshBasicMaterial && m.transparent && m.side === T.DoubleSide && !m.depthWrite && !m.vertexColors && !(m as T.MeshBasicMaterial).map) m.forceSinglePass = true;
  }
  if (Array.isArray(mesh.material)) mesh.material = list.map(m => faceOf(m, kindOf(mesh, m))); else mesh.material = faceOf(mesh.material, kindOf(mesh, mesh.material));
  if (mesh.customDepthMaterial || !list.every(plainDepth)) return;
  const kind = kindOf(mesh, list[0]).replace('-alpha', ''); if (kind === 'one') return; // three's own serves these
  let m = depth.get(kind); if (!m) { depth.set(kind, m = new T.MeshDepthMaterial()); m.name = `depth-${kind}`; m.userData.sharedKit = true; }
  mesh.customDepthMaterial = m;
}
