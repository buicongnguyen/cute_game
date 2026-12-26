/**
 * A calm guardian's face: eyes shut, cross brows and bared teeth gone, a small smile. The models are one mesh each, whose
 * loose pieces (an eye, a brow) are separate islands of triangles: a copy of the shape has those moved, so it costs nothing to draw.
 */
import * as T from 'three';

/** `shut`: a sleeping eye; `gone`: drawn no more; `smile`: a line with its ends up. */
type Act = 'shut' | 'gone' | 'smile';
/** Per guardian: the middle of a piece (both sides of the face: x is mirrored) in the model's own metres, and what becomes of it. */
const FACES: Record<string, readonly (readonly [x: number, y: number, z: number, act: Act])[]> = {
  treant: [[.18, 1.37, .49, 'shut'], [.19, 1.38, .53, 'gone'], [.18, 1.47, .5, 'gone'], [0, 1.16, .51, 'smile']],
  bear: [[.15, 1.85, .49, 'shut'], [.18, 1.89, .5, 'gone'], [.14, 1.84, .52, 'gone'], [.19, 1.84, .51, 'gone'], [.14, 1.89, .51, 'gone'], [.11, 1.93, .49, 'gone'], [0, 1.55, .62, 'smile']],
  croc: [[.19, .98, 1.21, 'shut'], [.21, 1.02, 1.21, 'gone'], [.18, .97, 1.25, 'gone'], [.17, 1.02, 1.22, 'gone'], [.22, .97, 1.23, 'gone'], [.2, 1.03, 1.18, 'gone']],
  mushking: [[.17, .77, .48, 'shut'], [.21, .82, .49, 'gone'], [.15, .73, .53, 'gone'], [.15, .82, .52, 'gone'], [.22, .73, .5, 'gone'], [.14, .89, .49, 'gone'], [.13, .62, .55, 'gone'], [0, .52, .51, 'smile']],
};
const calm = new WeakMap<T.BufferGeometry, T.BufferGeometry>();

/** The loose pieces of a shape: which vertices belong together. */
function pieces(g: T.BufferGeometry): number[][] {
  const p = g.getAttribute('position'), n = p.count, up = Array.from({ length: n }, (_, i) => i), index = g.index, seen = new Map<string, number>();
  const find = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, o = seen.get(k); if (o === undefined) seen.set(k, i); else up[find(i)] = find(o); }
  for (let i = 0, end = index?.count ?? n; i < end; i += 3) { const [a, b, c] = [0, 1, 2].map(k => find(index ? index.getX(i + k) : i + k)); up[a] = b; up[find(b)] = find(c); }
  const out = new Map<number, number[]>(); for (let i = 0; i < n; i++) { const r = find(i), list = out.get(r); if (list) list.push(i); else out.set(r, [i]); }
  return [...out.values()];
}
/** The same shape with a calm face. */
export function calmShape(g: T.BufferGeometry, type: string): T.BufferGeometry {
  const made = calm.get(g); if (made || !FACES[type]) return made ?? g;
  const out = g.clone(), p = out.getAttribute('position') as T.BufferAttribute; out.userData = { ...g.userData, sharedKit: true, awake: g };
  for (const piece of pieces(g)) {
    if (piece.length > 60) continue; // the head itself
    const box = new T.Box3(), v = new T.Vector3(), mid = new T.Vector3(), size = new T.Vector3(); for (const i of piece) box.expandByPoint(v.fromBufferAttribute(p, i)); box.getCenter(mid); box.getSize(size);
    const act = FACES[type].find(([x, y, z]) => Math.abs(Math.abs(mid.x) - x) < .02 && Math.abs(mid.y - y) < .02 && Math.abs(mid.z - z) < .03)?.[3]; if (!act) continue;
    for (const i of piece) {
      v.fromBufferAttribute(p, i); const dx = (v.x - mid.x) / (size.x / 2);
      if (act === 'gone') v.copy(mid).setZ(mid.z - .2);
      else { const wide = act === 'shut' ? 1.25 : 1.1, thin = Math.min(1, .045 / size.y); v.set(mid.x + (v.x - mid.x) * wide, mid.y + (v.y - mid.y) * thin + size.x * .28 * (dx * dx - .5), v.z + .025); }
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  calm.set(g, out); return out;
}
/** Puts the calm face on a guardian's model, or its own back. */
export function setFace(model: T.Object3D, type: string, asleep: boolean) {
  model.traverse(o => { if (!(o instanceof T.Mesh) || o.name !== 'creature-body') return; const was = o.geometry as T.BufferGeometry, awake = (was.userData.awake as T.BufferGeometry | undefined) ?? was, next = asleep ? calmShape(awake, type) : awake; o.geometry = next; for (const c of o.children) if (c instanceof T.Mesh && c.geometry === was) c.geometry = next; });
}
