import * as T from 'three';

/**
 * Extra shot looks (shot-art.ts owns the shared pools and calls these builders). Every builder only adds a handful of
 * meshes from shared geometries and shared materials, and registers cheap animations in `g.userData.anim` that
 * poseShot() plays without allocating: flapping wings, wobbling beads, flames, twinkling sparkles.
 * Shots fly along +z; flat shapes lie on the ground plane (shape +y = forward).
 */
export type Add = (geometry: T.BufferGeometry, material: T.Material, scale?: [number, number, number], at?: [number, number, number], rot?: [number, number, number]) => T.Mesh;
export interface Kit {
  g: T.Group; r: number; col: string; add: Add; ball: T.BufferGeometry; lowBall: T.BufferGeometry;
  shared: <G extends T.BufferGeometry>(key: string, make: () => G) => G; basic: (color: string, opacity?: number) => T.Material;
  inked: (k: number, at?: [number, number, number]) => T.Mesh; sparkle: (color: string, size: number, at?: [number, number, number], phase?: number) => void;
}
export type Anim = { o: T.Object3D; t: 'flap' | 'puff' | 'wob' | 'swirl' | 'flick' | 'twinkle' | 'spinz'; a: number; b: number };
const PI = Math.PI;
const note = (g: T.Group, o: T.Object3D, t: Anim['t'], a = 0, b = 0) => { ((g.userData.anim ??= []) as Anim[]).push({ o, t, a, b }); };
export const noteAnim = note;

/** A toy gear seen from above: eight square teeth. */
const gearShape = () => { const s = new T.Shape(), n = 8; for (let i = 0; i < n * 4; i++) { const r = i % 4 < 2 ? 1 : .74, a = (i + (i % 2 ? .3 : 0)) * PI * 2 / (n * 4); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const hole = new T.Path(); hole.absarc(0, 0, .3, 0, PI * 2, true); s.holes.push(hole); return new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.15); };
/** Half of a folded paper wing: a long triangle whose root is at the origin and which points along +x. */
const foldShape = () => { const s = new T.Shape(); s.moveTo(0, .75); s.lineTo(1.7, -.15); s.lineTo(0, -.55); return new T.ShapeGeometry(s); };
const flat = [PI / 2, 0, 0] as [number, number, number];

export function buildExtra(look: string, k: Kit): { haloSize?: number; haloColor?: string } | null {
  const { g, r, add, shared, basic, ball, lowBall } = k;
  const cone = () => shared('cone', () => new T.ConeGeometry(1, 2.4, 6));
  switch (look) {
    case 'water': { // a blue-white surf blade: bulging crescent, foam rim, droplets that trail behind
      add(shared('wave-a', () => new T.RingGeometry(.5, .82, 16, 1, PI / 2 - 1.0, 2.0)), basic('#2f9bff', .96), [r * 4.2, r * 4.2, 1], [0, 0, 0], flat);
      add(shared('wave-b', () => new T.RingGeometry(.74, .88, 16, 1, PI / 2 - .95, 1.9)), basic('#f4feff'), [r * 4.2, r * 4.2, 1], [0, .02, .0], flat);
      for (let i = 0; i < 3; i++) { const d = add(lowBall, basic('#ffffff', .9), [r * .3, r * .3, r * .3], [(i - 1) * r * 1.6, 0, -r * (1.4 + i % 2 * .8)]); note(g, d, 'puff', i / 3, r * 2.4); }
      g.userData.yaw = true; // the crescent bulges along +z: poseShot turns it to face the flight
      return { haloSize: 3.4, haloColor: '#66c4ff' };
    }
    case 'dragon': { // a golden scale crescent with a red edge and three spines
      add(shared('wave-a', () => new T.RingGeometry(.5, .82, 16, 1, PI / 2 - 1.0, 2.0)), basic('#ffb81f', .98), [r * 3.8, r * 3.8, 1], [0, 0, 0], flat);
      add(shared('wave-c', () => new T.RingGeometry(.8, .92, 16, 1, PI / 2 - .95, 1.9)), basic('#e8352b'), [r * 3.8, r * 3.8, 1], [0, 0, 0], flat);
      for (let i = -1; i <= 1; i++) add(cone(), basic('#fff0a0'), [r * .35, r * .35, r * .5], [i * r * 1.9, 0, r * (3.1 - Math.abs(i) * .9)], [PI / 2, 0, 0]);
      g.userData.yaw = true;
      return { haloSize: 4, haloColor: '#ffc83a' };
    }
    case 'thorn': { // a barbed thorn: long green spike, red-tipped, two side barbs
      add(cone(), basic('#7cc233'), [r * 1.1, r * 1.1, r * 1.5], [0, 0, r * .8], [PI / 2, 0, 0]);
      add(cone(), basic('#d8324a'), [r * .45, r * .45, r * .7], [0, 0, r * 4.3], [PI / 2, 0, 0]);
      add(shared('cyl', () => new T.CylinderGeometry(.6, 1, 1, 6)), basic('#4f8a24'), [r * 1.3, r * .5, r * 1.3], [0, 0, -r * 1.4], [PI / 2, 0, 0]);
      for (const s of [-1, 1]) add(cone(), basic('#9ed94a'), [r * .4, r * .4, r * .6], [s * r * .7, 0, r * .3], [PI / 2, 0, s * .9]);
      g.userData.yaw = true; return { haloSize: 2.6, haloColor: '#c8f070' };
    }
    case 'crane': { // a folded paper crane: a white body with a long neck and tail, a red beak and two flapping wings
      add(cone(), basic('#ffffff'), [r * .5, r * .42, r * .55], [0, 0, r * .1], [PI / 2, 0, 0]); add(cone(), basic('#e9ddff'), [r * .5, r * .42, r * .6], [0, 0, -r * .8], [-PI / 2, 0, 0]);
      add(cone(), basic('#ffffff'), [r * .22, r * .8, r * .22], [0, r * .8, r * 1.0], [.45, 0, 0]); add(cone(), basic('#ff4b5c'), [r * .2, r * .28, r * .2], [0, r * 1.55, r * 1.7], [2.0, 0, 0]);
      add(cone(), basic('#cdb6ff'), [r * .18, r * .7, r * .1], [0, r * .55, -r * 1.7], [-.75, 0, 0]);
      for (const s of [-1, 1]) { const p = new T.Group(); p.position.set(s * r * .15, r * .25, 0); g.add(p); const w = new T.Mesh(shared('fold', foldShape), basic(s < 0 ? '#f1e8ff' : '#ffffff')); w.scale.set(s * r * 1.5, r * 1.5, 1); w.rotation.x = PI / 2; p.add(w); note(g, p, 'flap', s, 0); }
      g.userData.yaw = true; return { haloSize: 4.4, haloColor: '#b79bff' };
    }
    case 'gear': { // a golden toy gear, spinning flat, with a red hub
      const spin = new T.Group(); g.add(spin); note(g, spin, 'spinz', 14); const flatGear = new T.Group(); flatGear.rotation.x = PI / 2; spin.add(flatGear);
      const rim = new T.Mesh(shared('gear', gearShape), basic('#b8741a')); rim.scale.set(r * 1.5, r * 1.5, r * 1.1); flatGear.add(rim);
      const face = new T.Mesh(shared('gear', gearShape), basic('#ffc93c')); face.scale.set(r * 1.38, r * 1.38, r * 1.5); flatGear.add(face);
      for (let i = 0; i < 4; i++) { const b = new T.Mesh(lowBall, basic('#fff3b8')); b.position.set(Math.cos(i * PI / 2) * r * .72, Math.sin(i * PI / 2) * r * .72, -r * .24); b.scale.setScalar(r * .13); flatGear.add(b); }
      const hub = new T.Mesh(ball, basic('#ff5a4a')); hub.scale.setScalar(r * .42); spin.add(hub); return { haloSize: 3.4, haloColor: '#ffb52e' };
    }
    case 'bone': { // a big cartoon bone, turning end over end like a boomerang
      const spin = new T.Group(); g.add(spin); note(g, spin, 'spinz', 13); const at = (m: T.Mesh, x: number, z: number) => { m.position.set(x, 0, z); spin.add(m); };
      const ink = basic('#9a7a4a'), white = basic('#fff8e6'), cyl = shared('cyl8', () => new T.CylinderGeometry(1, 1, 1, 8)); const bar = (m: T.Material, w: number) => { const b = new T.Mesh(cyl, m); b.scale.set(w, r * 2.4, w); b.rotation.z = PI / 2; at(b, 0, 0); };
      bar(ink, r * .36); bar(white, r * .28); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const o = new T.Mesh(lowBall, ink); o.scale.setScalar(r * .54); at(o, sx * r * 1.25, sz * r * .36); const k2 = new T.Mesh(ball, white); k2.scale.setScalar(r * .5); at(k2, sx * r * 1.25, sz * r * .36); k2.position.y = r * .1; }
      return { haloSize: 3.2, haloColor: '#ffe2a0' };
    }
    case 'seed': { // a striped sunflower seed
      const s2 = Math.max(r, .2); add(ball, basic('#3a2a1c'), [s2 * .8, s2 * .5, s2 * 1.4]); for (const x of [-1, 0, 1]) add(ball, basic('#fff2d0'), [s2 * .1, s2 * .5, s2 * 1.2], [x * s2 * .4, s2 * .08, 0]);
      g.userData.yaw = true; return { haloSize: 5, haloColor: '#ffd23f' };
    }
    case 'tomato': { // a round red tomato with a green star of leaves, tumbling
      const t = new T.Group(); g.add(t); note(g, t, 'swirl', 9); const put = (geo: T.BufferGeometry, c: string, s: [number, number, number], p: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => { const m = new T.Mesh(geo, basic(c)); m.scale.set(...s); m.position.set(...p); m.rotation.set(...rot); t.add(m); };
      k.inked(r * 1.1); put(ball, '#e8291f', [r * 1.15, r, r * 1.15], [0, 0, 0]); put(ball, '#ff6a55', [r * .7, r * .55, r * .7], [-r * .3, r * .35, r * .3]); put(ball, '#ffd6cc', [r * .2, r * .16, r * .2], [-r * .5, r * .62, r * .45]);
      for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; put(cone(), '#3fae3a', [r * .2, r * .3, r * .1], [Math.cos(a) * r * .4, r * 1.0, Math.sin(a) * r * .4], [Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3]); } put(cone(), '#2f8a2c', [r * .1, r * .2, r * .1], [0, r * 1.2, 0]);
      return { haloSize: 3.4, haloColor: '#ff7a5a' };
    }
    case 'carrot': { // a sharp orange carrot flying tip first, green leaves behind
      const s2 = r * 1.15; add(cone(), basic('#a8480e'), [s2 * .56, s2 * 1.3, s2 * .56], [0, -.02, s2 * .3], [PI / 2, 0, 0]); add(cone(), basic('#ff8420'), [s2 * .5, s2 * 1.26, s2 * .5], [0, .02, s2 * .32], [PI / 2, 0, 0]);
      for (let i = 0; i < 3; i++) add(shared('band', () => new T.TorusGeometry(1, .12, 4, 10)), basic('#d9600f'), [s2 * (.42 - i * .1), s2 * (.42 - i * .1), s2 * .4], [0, .02, -s2 * .8 + i * s2 * .72]);
      for (let i = -1; i <= 1; i++) add(cone(), basic(i ? '#3fae3a' : '#7ad84a'), [s2 * .16, s2 * .5, s2 * .1], [i * s2 * .3, s2 * .12, -s2 * 1.75], [-PI / 2, 0, -i * .5]);
      g.userData.yaw = true; return { haloSize: 3, haloColor: '#ff9a3c' };
    }
  }
  return null;
}

/** Plays the animations registered by buildExtra() and shot-art.ts. No allocation. */
export function playAnims(g: T.Group, time: number, seed: number) {
  const list = g.userData.anim as Anim[] | undefined; if (!list) return;
  for (let i = 0; i < list.length; i++) {
    const n = list[i], o = n.o;
    switch (n.t) {
      case 'flap': o.rotation.z = n.a * Math.sin(time * 20 + seed) * .7; break;
      case 'puff': { const ph = (time * 3 + n.a) % 1; o.position.z = -n.b * (.5 + ph); o.scale.setScalar(Math.max(.01, n.b * .22 * (1 - ph * .6))); break; }
      case 'wob': o.position.x = Math.sin(time * 12 + n.a) * n.b; break;
      case 'swirl': o.rotation.z = time * n.a; break;
      case 'flick': o.scale.z = n.a * (1.4 + .5 * Math.sin(time * 34 + seed)); break;
      case 'twinkle': o.scale.setScalar(Math.max(.02, n.a ? n.a * (.6 + .5 * Math.sin(time * 26)) : (.5 + .5 * Math.abs(Math.sin(time * 9 + n.b))) * (o.userData.base ?? 1))); break;
      case 'spinz': o.rotation.y = time * n.a; break;
    }
  }
}
