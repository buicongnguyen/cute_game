/**
 * What marks the ground as the player's own: a mown lawn, a line of flags in the explorer's colour, flowers and a board
 * with the explorer's name. Each land is three draws: the lawn, everything that stands on it as one mesh, and the name.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { KitPart } from '../assets.ts';
import { LAND_SPOTS, type LandId } from '../land-save.ts';

const TAU = Math.PI * 2;
/** [middle, near the border, the border itself]: greener and brighter than the wild ground of its region. */
const LAWN: Readonly<Record<LandId, readonly [string, string, string]>> = {
  forest: ['#a4f06a', '#7fe05a', '#ffb3d6'], canyon: ['#c4ec5c', '#9ade4e', '#ffb04a'], swamp: ['#7ff0a0', '#4fdc94', '#b8fff0'], meadow: ['#c6ef5a', '#9fe04a', '#ffe066'],
};
const FLOWERS: Readonly<Record<LandId, readonly string[]>> = {
  forest: ['#ff5fa8', '#ffffff', '#ffb3d6'], canyon: ['#ff5a2b', '#ffd23f', '#ffffff'], swamp: ['#8f6bff', '#ffffff', '#3fd8ff'], meadow: ['#ffffff', '#ff7ab8', '#ffb01f'],
};
/** A stream of numbers that is the same for the same land, so its flowers never move. */
const stream = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };

/** Squares of mown grass, lying on their corners, with a few blades in them. */
export function mown() {
  const n = 64, data = new Uint8Array(n * n * 4), random = stream(77);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const soft = (v: number) => Math.max(-1, Math.min(1, Math.sin(v / n * TAU) * 6)), k = .93 + .07 * soft(x + .5) * soft(y + .5); data.fill(Math.round(255 * k), (y * n + x) * 4, (y * n + x) * 4 + 3); data[(y * n + x) * 4 + 3] = 255; }
  for (let i = 0; i < 34; i++) { const x = Math.floor(random() * n), y = Math.floor(random() * n); for (let k = 0; k < 4; k++) { const o = (((y + k) % n) * n + (x + (k > 1 ? 1 : 0)) % n) * 4; for (let c = 0; c < 3; c++) data[o + c] = Math.round(data[o + c] * .9); } }
  const texture = new T.DataTexture(data, n, n); texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.magFilter = T.LinearFilter; texture.minFilter = T.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.userData.sharedKit = true; texture.needsUpdate = true;
  return texture;
}
/** Seen from the village fence outwards: nothing of the player's land is drawn on the village green. */
const village = (x: number, z: number) => Math.max(0, Math.min(1, (Math.hypot(x, z) - 17.9) / .7));

/** The lawn round (0, 0) of its own mesh, `reach` metres wide, so that it can spread by its scale. */
export function lawn(id: LandId, reach: number, material: T.Material, keep: readonly number[]) {
  const [sx, sz] = LAND_SPOTS[id], rings = Math.ceil(reach) + 1, n = 60, position: number[] = [], color: number[] = [], uv: number[] = [], index: number[] = [], tones = LAWN[id].map(c => new T.Color(c)), tone = new T.Color();
  for (let ring = 0; ring <= rings; ring++) {
    const last = ring === rings, r = last ? reach + .35 : reach * ring / (rings - 1);
    for (let k = 0; k <= n; k++) {
      const x = Math.cos(k / n * TAU) * r, z = Math.sin(k / n * TAU) * r, out = r / reach;
      tone.copy(tones[0]).lerp(tones[1], out * out); if (out > .94) tone.copy(tones[2]);
      position.push(x, .018, z); color.push(tone.r * keep[0], tone.g * keep[1], tone.b * keep[2], (last ? 0 : 1) * village(sx + x, sz + z)); uv.push((x + z) / 3.4, (x - z) / 3.4);
      if (ring && k) { const o = position.length / 3 - 1, u = o - n - 1; index.push(u - 1, u, o, u - 1, o, o - 1); }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 4)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(index); geometry.computeBoundingSphere();
  const mesh = new T.Mesh(geometry, material); mesh.name = 'land-lawn'; mesh.receiveShadow = true; mesh.renderOrder = -3; mesh.raycast = () => {}; mesh.position.set(sx, 0, sz); return mesh;
}

/** Many small plain pieces as one mesh, their colours in the vertices. */
export class Pile {
  private position: number[] = []; private normal: number[] = []; private color: number[] = []; private index: number[] = [];
  private p = new T.Vector3(); private turned = new T.Matrix3(); private at = new T.Matrix4();
  /** `cloth` colours what the kit leaves white for it ("Land cloth"); `only` takes the parts of one material; `back`: seen from behind too. */
  add(parts: readonly KitPart[] | undefined, where: T.Matrix4, cloth: T.Color, only?: string, back = 1) {
    for (const part of parts ?? []) {
      if (only && part.material.name !== only) continue;
      const from = part.geometry.getAttribute('position'), normals = part.geometry.getAttribute('normal'), first = this.position.length / 3, tone = part.material.name === 'Land cloth' ? cloth : (part.material as T.MeshToonMaterial).color;
      this.at.multiplyMatrices(where, part.matrix); this.turned.getNormalMatrix(this.at);
      if (back < 0) this.turned.multiplyScalar(-1);
      for (let i = 0; i < from.count; i++) { this.p.fromBufferAttribute(from, i).applyMatrix4(this.at); this.position.push(this.p.x, this.p.y, this.p.z); this.p.fromBufferAttribute(normals, i).applyMatrix3(this.turned).normalize(); this.normal.push(this.p.x, this.p.y, this.p.z); this.color.push(tone.r, tone.g, tone.b); }
      const list = part.geometry.index, n = list?.count ?? from.count; for (let i = 0; i < n; i++) { const o = back > 0 ? i : n - 1 - i; this.index.push(first + (list ? list.getX(o) : o)); }
    }
  }
  mesh(material: T.Material) {
    const geometry = new T.BufferGeometry(); for (const [name, list] of [['position', this.position], ['normal', this.normal], ['color', this.color]] as const) geometry.setAttribute(name, new T.Float32BufferAttribute(list, 3));
    geometry.setIndex(this.index); geometry.computeBoundingSphere(); const mesh = new T.Mesh(geometry, material); mesh.receiveShadow = true; mesh.raycast = () => {}; return mesh;
  }
}

/** Parts that share a material as one mesh each, so that a tree with a house in it costs no more draws than the tree and its lamps. */
export function joined(parts: readonly KitPart[]): KitPart[] {
  const sets = new Map<T.Material, KitPart[]>(); for (const p of parts) sets.set(p.material, [...sets.get(p.material) ?? [], p]);
  return [...sets.values()].map(set => {
    if (set.length < 2) return set[0];
    const names = Object.keys(set[0].geometry.attributes).filter(name => set.every(p => p.geometry.hasAttribute(name))), data = names.map(() => [] as number[]), index: number[] = []; let first = 0;
    for (const p of set) {
      const g = p.geometry.clone().applyMatrix4(p.matrix), count = g.getAttribute('position').count; names.forEach((name, k) => { const a = g.getAttribute(name); for (let i = 0; i < a.count * a.itemSize; i++) data[k].push(a.array[i]); });
      for (let i = 0, n = g.index?.count ?? count; i < n; i++) index.push(first + (g.index ? g.index.getX(i) : i)); first += count; g.dispose();
    }
    const geometry = new T.BufferGeometry(); names.forEach((name, k) => geometry.setAttribute(name, new T.Float32BufferAttribute(data[k], set[0].geometry.getAttribute(name).itemSize))); geometry.setIndex(index); geometry.computeBoundingSphere(); geometry.userData.sharedKit = true;
    return { ...set[0], geometry, matrix: new T.Matrix4() };
  });
}

/** Where the board stands from its tree, in front of it and beside the trunk, and how big it is. */
export const BOARD = [2.9, 2.9, 1.35] as const;
const STEP = 2.4;
/** The flags round a land: every step of the ring [x, z, turn, length], and the lone posts where a gap begins. `free`: whether a flag may stand here. */
export function ring(id: LandId, reach: number, free: (x: number, z: number) => boolean) {
  const [sx, sz] = LAND_SPOTS[id], r = reach - .3, n = Math.round(TAU * r / STEP), at = (i: number) => [sx + Math.cos(i / n * TAU) * r, sz + Math.sin(i / n * TAU) * r] as const;
  const steps: [number, number, number, number][] = [], posts: [number, number][] = [], open = Array.from({ length: n }, (_, i) => { const a = at(i), m = at(i + .5), b = at(i + 1); return free(...a) && free(...m) && free(...b); });
  open.forEach((ok, i) => { const a = at(i), b = at(i + 1); if (ok) steps.push([a[0], a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP]); else if (open[(i + n - 1) % n]) posts.push([a[0], a[1]]); });
  return { steps, posts };
}

/** Flags, flowers and the board of one land, relative to its tree. */
export function dressing(id: LandId, reach: number, color: string, kit: GameServices['home']['landKit'], material: T.Material, free: (x: number, z: number) => boolean) {
  const [sx, sz] = LAND_SPOTS[id], pile = new Pile(), lie = new T.Matrix4(), cloth = new T.Color(color), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0), size = new T.Vector3(), spot = new T.Vector3(), put = (x: number, z: number, angle: number, wide = 1, tall = wide) => lie.compose(spot.set(x - sx, 0, z - sz), turn.setFromAxisAngle(up, angle), size.set(wide, tall, tall));
  const { steps, posts } = ring(id, reach, free), flags = kit.parts('land_bunting');
  for (const [x, z, angle, wide] of steps) { put(x, z, angle, wide, 1); pile.add(flags, lie, cloth); for (const cloths of ['Land cloth', 'Hand gold']) pile.add(flags, lie, cloth, cloths, -1); }
  for (const [x, z] of posts) pile.add(flags, put(x, z, 0), cloth, 'Mushroom spots');
  pile.add(kit.parts('land_sign'), put(sx + BOARD[0], sz + BOARD[1], 0, BOARD[2]), cloth);
  // Flowers in loose bunches just inside the flags, a few nearer the tree.
  const random = stream(id.length * 977 + 5), bunches = Math.round(reach * 1.5), tone = new T.Color();
  for (let b = 0; b < bunches; b++) {
    const a = (b + random() * .5) / bunches * TAU, far = b % 4 === 3 ? reach * (.45 + random() * .2) : reach - 1.3 - random() * .8, hue = FLOWERS[id][b % 3], kind = b % 2 ? 'land_flower_a' : 'land_flower_b';
    for (let k = 0; k < 3; k++) { const x = sx + Math.cos(a) * far + (random() - .5) * 1.5, z = sz + Math.sin(a) * far + (random() - .5) * 1.5, turned = random() * TAU, big = .9 + random() * .5; if (free(x, z) && Math.hypot(x - sx - BOARD[0], z - sz - BOARD[1]) > 1.6) pile.add(kit.parts(kind), put(x, z, turned, big), tone.set(hue)); }
  }
  const mesh = pile.mesh(material); mesh.name = 'land-flags'; mesh.position.set(sx, 0, sz); return mesh;
}

let seedShape: T.BufferGeometry | null = null;
/** A seed in its nest: one draw, no shadow, one shape for all four. */
export function seedMesh(kit: GameServices['home']['landKit'], material: T.Material) {
  if (!seedShape) { const pile = new Pile(); pile.add(kit.parts('land_seed'), new T.Matrix4(), new T.Color('#fff')); seedShape = pile.mesh(material).geometry; seedShape.userData.sharedKit = true; }
  const mesh = new T.Mesh(seedShape, material); mesh.name = 'land-seed'; mesh.raycast = () => {}; return mesh;
}
/** The explorer's name on the board. */
export function nameBoard(name: string, icon: string) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 94; const ctx = canvas.getContext('2d'); if (!ctx) return null;
  ctx.fillStyle = '#fff3d0'; ctx.fillRect(0, 0, 256, 94); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a2c14';
  let px = 46; const label = `${icon} ${name}`; do ctx.font = `900 ${px}px system-ui, sans-serif`; while (ctx.measureText(label).width > 236 && (px -= 2) > 16); ctx.fillText(label, 128, 50);
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(1.52, .56), new T.MeshBasicMaterial({ map: texture })); mesh.name = 'land-name'; mesh.raycast = () => {}; return mesh;
}
