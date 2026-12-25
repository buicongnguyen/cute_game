/**
 * The feast by the stone hand: once all four lands are warm the table stands there, the friends leave their work for it
 * (seam.ts `seats`, friend-crew.ts), and the explorer joins them. The table goes when the explorer walks away afterwards.
 * Fetched only then (story/play.ts). One mesh for everything on the ground: one draw and its shadow.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { FriendId } from '../friends-state.ts';

type Spot = { x: number; z: number };
/** What stands where, from the middle of the table (x east, z south, height, turn). */
const SET: readonly [model: string, x: number, z: number, y?: number, turn?: number][] = [
  ['feast_table', 0, 0], ['feast_bench', 0, -1.15], ['feast_bench', 0, 1.2], ['honey_cake', .25, .3, .76], ['soup_pot', 3.05, .55, 0, .5],
];
const SEATS: Record<FriendId, { x: number; z: number; face: number; pose: 'sit' | 'cook' }> = {
  sprout: { x: -.75, z: -1.12, face: 0, pose: 'sit' }, clover: { x: .75, z: -1.12, face: 0, pose: 'sit' }, pepper: { x: 3.35, z: -.15, face: -.35, pose: 'cook' },
};
/** Half the ground the feast takes, and how the explorer walks round it. */
const HALF = { x: 3.7, z: 1.7 }, SOLID: readonly (readonly [number, number, number])[] = [[-1.9, 0, .85], [-.65, 0, .85], [.65, 0, .85], [1.9, 0, .85], [3.05, .55, .42]];
const PETALS = { n: 7, color: ['#ffd36a', '#ff9fc4', '#fff3c4', '#ffb14a'], speed: 1.4, up: 3.4, size: .14, life: 1.6, gravity: 3, y: 1.4 };

/** The free ground nearest to the front of the hand; the player's own things stay where they are. */
export function feastSpot(taken: readonly { x: number; z: number; r: number }[]): Spot {
  let best: Spot = { x: 0, z: 4.6 }, least = Infinity;
  for (let x = -7; x <= 7; x += .5) for (let z = 4; z <= 10; z += .5) {
    let cost = Math.abs(x) + Math.abs(z - 4.6) * 1.3;
    for (const o of taken) if (Math.hypot(Math.max(0, Math.abs(o.x - x) - HALF.x), Math.max(0, Math.abs(o.z - z) - HALF.z)) < o.r) cost += 100;
    if (cost < least) { least = cost; best = { x, z }; }
  }
  return best;
}

export class Feast {
  private s: GameServices; private mesh: T.Mesh[] = []; private root: T.Object3D | null = null; private solids: { x: number; z: number; r: number }[] = []; private at: Spot = { x: 0, z: 0 }; private petals = 0;
  /** The feast has been held: the table goes as soon as the explorer has left. */
  over = false;
  constructor(s: GameServices) { this.s = s; }
  get laid() { return !!this.root; }
  /** Lays the table, or lays it again after the world was built anew. */
  private lay() {
    const w = this.s.world, groups = new Map<T.Material, [T.BufferGeometry, T.Matrix4][]>();
    const beds = this.s.state().plots.map((_, i) => ({ ...this.s.story.rules.bedPosition(this.s.state(), i), r: 1 }));
    this.at = feastSpot([...w.obstacles, ...beds]);
    for (const [model, x, z, y = 0, turn = 0] of SET) for (const p of this.s.home.emberKit.mergedParts(model) ?? []) {
      const lie = new T.Matrix4().makeRotationY(turn).setPosition(this.at.x + x, y, this.at.z + z).multiply(p.matrix), list = groups.get(p.material) ?? []; list.push([p.geometry, lie]); groups.set(p.material, list);
    }
    for (const [material, parts] of groups) { const m = new T.Mesh(join(parts), material); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; m.userData.environment = true; m.name = 'feast'; w.root.add(m); this.mesh.push(m); }
    this.solids = SOLID.map(([x, z, r]) => ({ x: this.at.x + x, z: this.at.z + z, r })); w.obstacles.push(...this.solids); w.resolveOverlap(w.position, w.obstacles, .36);
    w.story!.seats = Object.fromEntries(Object.entries(SEATS).map(([id, p]) => [id, { ...p, x: this.at.x + p.x, z: this.at.z + p.z }]));
    this.root = w.root;
  }
  /** The friends go back to their work. */
  private empty() { if (this.s.world.story) this.s.world.story.seats = undefined; }
  clear() {
    const w = this.s.world; this.empty(); if (this.root === w.root) w.obstacles = w.obstacles.filter(o => !this.solids.includes(o));
    for (const m of this.mesh) { m.removeFromParent(); m.geometry.dispose(); } this.mesh = []; this.solids = []; this.root = null;
  }
  /** Petals over the table, and everybody throws up their arms. */
  toast() { const w = this.s.world; for (const p of Object.values(w.story?.seats ?? {})) p!.cheer = 2.2; w.playPose?.('cheer', 1.8); for (const x of [-1.6, 0, 1.6]) w.fx?.burst({ x: this.at.x + x, z: this.at.z }, { ...PETALS, n: 16, up: 6, speed: 2.6 }); }
  /** A few times a second. `wanted`: the story is at the feast. */
  tick(dt: number, wanted: boolean) {
    const w = this.s.world, home = w.planet === 'home', far = Math.hypot(w.position.x - this.at.x, w.position.z - this.at.z);
    if (this.root && this.root !== w.root) { this.mesh = []; this.solids = []; this.root = null; this.empty(); }
    if (!wanted && this.over && (!this.root || far > 24)) { this.over = false; this.clear(); }
    if (home && !w.interior && (wanted || this.over) && !this.root && this.s.home.emberKit.ready) this.lay();
    if (this.root && !w.interior && far < 14 && (this.petals -= dt) <= 0) { this.petals = 1.1; w.fx?.burst({ x: this.at.x + (Math.random() - .5) * 5, z: this.at.z + (Math.random() - .5) * 2 }, PETALS); }
  }
}

/** Several plain vertex-coloured shapes as one. */
function join(parts: readonly [T.BufferGeometry, T.Matrix4][]) {
  const out = new T.BufferGeometry(), index: number[] = []; let first = 0;
  const all = parts.map(([g, lie]) => { const c = g.clone().applyMatrix4(lie), n = c.getAttribute('position').count; if (c.index) for (let i = 0; i < c.index.count; i++) index.push(first + c.index.getX(i)); else for (let i = 0; i < n; i++) index.push(first + i); first += n; return c; });
  for (const name of Object.keys(all[0].attributes)) { const size = all[0].getAttribute(name).itemSize, to = new Float32Array(first * size); let o = 0; for (const g of all) { const from = g.getAttribute(name); for (let i = 0; i < from.count; i++) for (let k = 0; k < size; k++) to[o++] = from.getComponent(i, k); } out.setAttribute(name, new T.BufferAttribute(to, size)); }
  for (const g of all) g.dispose(); out.setIndex(index); out.computeBoundingSphere(); return out;
}
