/**
 * The people and things of the story in the world: Nib, who hides, runs and later comes along; Wick; the torn pages and
 * the sooty footprints; a planet's big one at peace while its scene is on; the giant asleep under the clouds. Where they
 * are follows from the save alone (deeds.ts), so a reload finds them where they belong. Nobody here is an enemy.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Entity, World } from '../world.ts';
import { toonMaterial } from '../toon.ts';
import { terrainHeight } from '../environments.ts';
import { enemyScale } from '../enemy-types.ts';
import { Actor, loadBody } from './actor.ts';
import type { Deed } from './deeds.ts';
import type { SceneId } from './lines.ts';

type Spot = { x: number; z: number };
export interface CastHost {
  s: GameServices;
  deed(): Deed | null; done(id: string): boolean; has(note: string): boolean;
  /** Writes a small fact of the story into the save. */
  note(text: string): void;
  /** Puts a scene in line; true while it is on or waiting. */
  tell(id: SceneId): void; telling(id: SceneId): boolean;
  /** A page was picked up. */
  found(id: string): void;
  /** The line of the day of somebody who lives in the village now. */
  hello(who: 'nib' | 'wick'): string;
}
/** What Nib squeaks when it is caught, and got away again. */
export const SQUEAKS = ['Not Nib! Somebody else!', 'Hands off! Nib is ticklish!'] as const;
const PUFF = { n: 14, color: ['#5a45b8', '#8f7bff', '#ffe45a'], speed: 2.4, up: 2.4, size: .16, life: .7, gravity: 1 }, SPARKS = { n: 2, color: ['#fff3c4', '#ffd36a'], glow: true, speed: .5, up: 1.4, size: .1, life: 1.2, gravity: -.1, y: .5 };
/** Seen no farther than ordinary creatures. */
const SEEN = 46;
/** Metres: near enough to take a page, to catch Nib, to talk; and when Nib takes fright. */
const TAKE = 1.7, CATCH = 1.5, TALK = 2.6, FRIGHT = 6;
/** Where the two live once they have come home: by the stone hand, between the lamps. */
const HOMES = { nib: { x: 2.3, z: -1.5 }, wick: { x: -3, z: .1 } } as const;
/** From the hand to the first page, outside the west gate. */
const SOOT: readonly Spot[] = [{ x: -1.6, z: .9 }, { x: -9, z: 1.6 }, { x: -17.6, z: 0 }, { x: -22, z: 2 }], FIRST_PAGE = { x: -25, z: 4.4 };
/** Nib's hiding places on the toy planet: how far from the landing place, and how far off the way to the robot. */
const HIDES = [[15, -.5], [25, .55], [19, -1.1], [31, .9], [23, -.1]] as const;
/** Where the other things lie between the landing place and the planet's big one: how much of the way, and how far beside it (rad). */
const ON_THE_WAY = { page: [.5, .4], nib: [.72, -.35], wick: [.6, .3] } as const;

/** The free, dry ground nearest to a wish. */
export function freeSpot(w: World, x: number, z: number, room = 1): Spot {
  const layout = w.environment.layout, free = (px: number, pz: number) => !w.blocked(px, pz) && terrainHeight(layout, { x: px, z: pz }) > -.24;
  for (let r = 0; r < 40; r += 1) for (let i = 0; i < (r ? 16 : 1); i++) {
    const a = i * Math.PI / 8 + r, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
    if (free(px, pz) && free(px + room, pz) && free(px - room, pz) && free(px, pz + room) && free(px, pz - room)) return { x: px, z: pz };
  }
  return { x, z };
}

export class Cast {
  private o: CastHost; private w: World;
  private nib: Actor | null = null; private wick: Actor | null = null; private peace: { actor: Actor; scene: SceneId; type: string; left: number } | null = null; private giant: Actor | null = null;
  private page: T.Mesh | null = null; private soot: T.InstancedMesh | null = null; private root: unknown = null; private spots = new Map<string, Spot>(); private wanted = new Set<string>(); private have = new Set<string>();
  private hide = 0; private tired = 0; private safe = 0; private stuck = 0; private clock = 0; private away = 0; private entities: Partial<Record<'nib' | 'wick', Entity>> = {}; private fell: { type: string; x: number; z: number; scene: SceneId; wait: number } | null = null;
  constructor(o: CastHost) { this.o = o; this.w = o.s.world; }

  /** True once this body can be shown; asks for it the first time. */
  body(type: string) { if (this.have.has(type)) return true; if (!this.wanted.has(type)) { this.wanted.add(type); void loadBody(type).then(() => this.have.add(type)); } return false; }
  private add(type: string, at: Spot, size = 1) { const a = Actor.make(type, size); a.put(at.x, at.z); a.clear = p => this.w.resolveOverlap(p, this.w.obstacles, .3 * size); this.w.root.add(a.root); return a; }
  private puff(at: Spot, y = .5) { this.w.fx?.burst({ x: at.x, y, z: at.z }, PUFF); }

  /** Where a deed's thing is on this planet: always the same place. */
  spot(kind: 'page' | 'nib' | 'wick', boss: string, i = 0): Spot {
    const w = this.w, key = kind + i; let at = this.spots.get(key); if (at) return at;
    if (w.planet === 'home') at = kind === 'page' ? freeSpot(w, FIRST_PAGE.x, FIRST_PAGE.z) : HOMES[kind];
    else {
      const e = w.enemies.find(x => x.type === boss), bx = e?.homeX ?? 0, bz = e?.homeZ ?? -60, far = Math.hypot(bx, bz) || 1, way = Math.atan2(bx, bz), hunt = kind === 'nib' && w.planet === 'toy';
      const [d, off] = hunt ? HIDES[i % HIDES.length] : [far * ON_THE_WAY[kind][0], ON_THE_WAY[kind][1]], r = Math.min(70, Math.max(14, d));
      at = freeSpot(w, Math.sin(way + off) * r, Math.cos(way + off) * r, 1.2);
    }
    this.spots.set(key, at); return at;
  }
  /** Where the pointer leads for this deed. */
  goal(d: Deed): Spot | null {
    const f = d.finish, boss = BOSS[d.planet ?? 'home'] ?? '';
    if ('find' in f) return this.spot('page', boss);
    if ('catch' in f) return this.nib ?? this.spot('nib', boss, this.hide);
    if ('meet' in f) return (f.meet === 'nib' ? this.nib : this.wick) ?? this.spot(f.meet, boss);
    return null;
  }
  /** A big one was beaten: it comes back at peace for its scene. */
  calmed(type: string, x: number, z: number, scene: SceneId) { this.fell = { type, x, z, scene, wait: 1.1 }; }
  /** Beaten before its turn, it is long gone when its scene comes: it returns beside the explorer, unless it still stands in sight. */
  calmedNear(type: string, scene: SceneId) {
    const p = this.w.position, a = this.peace?.type === type ? this.peace.actor : this.fell?.type === type ? this.fell : null; if (a && Math.hypot(a.x - p.x, a.z - p.z) < 30) return;
    const at = freeSpot(this.w, p.x + 4, p.z - 5, 2); this.calmed(type, at.x, at.z, scene);
  }
  tap(e: Entity) { for (const who of ['nib', 'wick'] as const) if (this.entities[who] === e) { this.speak(who, this.o.hello(who)); if (who === 'nib' && this.nib) { this.nib.act = 'wave'; this.away = 1.6; } return true; } return false; }
  speak(who: 'nib' | 'wick', text: string) { const a = this[who]; if (a) this.o.s.story.bubble('friend:' + who, this.o.s.t(text), () => ({ x: a.x, z: a.z })); }
  /** Off the stage while a film is on. */
  hidden = false;

  frame(dt: number) {
    const { w, o } = this; if (this.root !== w.root) this.rebuilt();
    const out = w.interior || this.hidden, d = o.deed(), p = w.position; this.clock += dt; this.safe -= dt; this.away -= dt;
    this.pages(d); this.sooty(d);
    this.nibs(d, dt); this.wicks(d);
    if (this.fell && (this.fell.wait -= dt) <= 0) { const f = this.fell; if (this.body(f.type)) { this.fell = null; this.peace?.actor.root.removeFromParent(); const actor = this.add(f.type, f, enemyScale(f.type, true)); actor.watch = w.position; actor.calm = FLIES.has(f.type) ? 0 : 1; actor.y = Math.max(0, terrainHeight(w.environment.layout, f)); this.peace = { actor, scene: f.scene, type: f.type, left: 25 }; this.puff(f, 1.2); } }
    if (this.peace) { const { actor, scene, type } = this.peace; if (!o.telling(scene) && ((this.peace.left -= dt) < 0 || w.enemies.some(e => e.type === type && e.hp > 0))) { this.puff(actor, 1.2); actor.root.removeFromParent(); this.peace = null; } }
    // Under the clouds lies the one whose pillow this is.
    if (w.planet === 'cloud' && !this.giant && this.body('bo_sleep')) { this.giant = this.add('bo_sleep', { x: 30, z: -33 }, 15); this.giant.y = -11; this.giant.tilt = .6; this.giant.clear = null; this.giant.calm = 1; }
    for (const a of [this.nib, this.wick, this.peace?.actor, this.giant]) if (a) { a.root.visible = !out && (a === this.giant || Math.hypot(a.x - p.x, a.z - p.z) < SEEN); if (a.root.visible) a.step(dt, w.time); }
    for (const who of ['nib', 'wick'] as const) { const a = this[who], e = this.entities[who]; if (e && a) { e.x = a.x; e.z = a.z; e.mesh.position.set(a.x, 0, a.z); } }
  }
  private rebuilt() { this.root = this.w.root; this.spots.clear(); this.nib = this.wick = this.giant = this.peace = this.page = this.soot = null; this.entities = {}; this.fell = null; this.hide = 0; }

  /** Whoever lives in the village can be talked to. */
  private settle(who: 'nib' | 'wick', a: Actor, on: boolean) {
    const w = this.w, e = this.entities[who];
    if (on && !e) { const mesh = new T.Group(); w.root.add(mesh); const made: Entity = { id: 'story:' + who, kind: 'story', name: who === 'nib' ? 'Talk to Nib' : 'Talk to Wick', icon: '💬', mesh, x: a.x, z: a.z, radius: .6 }; mesh.userData.entity = made; w.entities.push(made); this.entities[who] = made; }
    else if (!on && e) { w.entities = w.entities.filter(x => x !== e); e.mesh.removeFromParent(); delete this.entities[who]; }
  }

  private nibs(d: Deed | null, dt: number) {
    const { w, o } = this, p = w.position, f = d?.finish, planet = w.planet, hunt = !!f && 'catch' in f && planet === d!.planet, full = !!f && 'meet' in f && f.meet === 'nib' && planet === d!.planet, friend = o.done('k1.nib'), leaving = !hunt && planet === 'toy' && !friend && !!this.nib;
    if (!hunt && !full && !friend && !leaving) { if (this.nib) { this.nib.root.removeFromParent(); this.nib = null; } return; }
    if (!this.nib) {
      if (!this.body('nib')) return;
      const at = friend && planet !== 'home' ? { x: p.x - 1.4, z: p.z + 1.2 } : this.spot('nib', BOSS[planet] ?? '', hunt ? this.hide : 0);
      this.nib = this.add('nib', at); if (friend) this.puff(at);
    }
    const n = this.nib, far = Math.hypot(n.x - p.x, n.z - p.z);
    if (hunt) {
      n.watch = p; n.speed = 4.4;
      if (far < CATCH && this.safe < 0) {
        const times = ['caught:1', 'caught:2', 'caught:3'], next = times.find(x => !o.has(x)); if (!next) return;
        o.note(next); this.puff(n); o.s.tone('pop'); this.safe = 1.6; this.tired = 0; w.fx?.text({ x: n.x, y: 1.6, z: n.z }, `${times.indexOf(next) + 1}/3`, 'callout');
        if (next === 'caught:3') { n.to = null; n.act = 'shy'; return; }
        this.speak('nib', SQUEAKS[times.indexOf(next) % SQUEAKS.length]); this.flee(6.4); return;
      }
      if (this.tired > 0) { this.tired -= dt; n.act = 'puff'; n.to = null; if (this.tired <= 0) n.act = 'none'; return; }
      if (n.to) { // it runs until it is out of breath; whoever is stuck behind a block pops out elsewhere
        this.stuck += dt; if (this.stuck > 7) { this.puff(n); n.put(n.to.x, n.to.z); this.puff(n); this.stuck = 0; } else if (this.stuck > 2.6 && far < 9 && this.safe < 0) { this.tired = 1.7; this.stuck = 0; } return;
      }
      if (far < FRIGHT) { if (o.has('met:nib')) this.flee(4.4); else { o.note('met:nib'); o.tell('thief'); n.act = 'shy'; this.safe = .6; } }
      else n.act = far < 13 ? 'shy' : 'none';
      return;
    }
    if (leaving) { // it says sorry and is off
      if (o.telling('caught')) { n.act = 'shy'; n.watch = p; n.to = null; this.away = 1.2; } else if (this.away > 0) n.act = 'wave';
      else if (!n.to && far < 14) { n.act = 'none'; const a = Math.atan2(n.x - p.x, n.z - p.z); n.go(n.x + Math.sin(a) * 30, n.z + Math.cos(a) * 30, 6.5); } else if (far > 15) { this.puff(n); n.root.removeFromParent(); this.nib = null; }
      return;
    }
    if (full) { n.act = 'sit'; n.watch = p; if (far < TALK) { o.note('meet:nib'); o.s.tone('pop'); } return; }
    // ---- one of us
    if (planet === 'home') { const at = this.spot('nib', ''); this.settle('nib', n, true); n.air = false; n.y = 0; if (o.telling('nib-home') || o.telling('after')) { n.watch = p; n.act = 'shy'; } else if (this.away <= 0) n.act = 'none'; n.watch = far < 6 ? p : { x: 0, z: 0 }; if (Math.hypot(n.x - at.x, n.z - at.z) > .4 && !n.to) n.go(at.x, at.z, 2.6); return; }
    const talk = o.telling('wick') || o.telling('mum'), water = planet === 'ocean' || planet === 'cloud' || w.playerFlying;
    n.air = water && !talk; n.act = o.telling('page-7') ? 'shy' : n.air ? 'none' : talk ? 'wave' : this.away > 0 ? 'wave' : 'none';
    if (n.air) { n.to = null; n.put(p.x, p.z, w.facing, p.y + (w.playerLift ?? 0) + (w.jump?.height ?? 0) + 1.62); n.size = .62; n.watch = null; return; } // a hat does not have to swim
    n.size = 1; n.y = Math.max(-.3, terrainHeight(w.environment.layout, n)); n.watch = p;
    const bx = p.x - Math.sin(w.facing) * 1.5 - Math.cos(w.facing) * .8, bz = p.z - Math.cos(w.facing) * 1.5 + Math.sin(w.facing) * .8, d2 = Math.hypot(bx - n.x, bz - n.z);
    if (far > 13) { this.puff(n); n.put(bx, bz); this.puff(n); } else if (d2 > 1.2) n.go(bx, bz, Math.min(9, 1.6 + d2 * 1.6)); else if (far < 1.1) n.to = null;
  }
  private flee(speed: number) { const n = this.nib!; this.hide++; const at = this.spot('nib', BOSS.toy, this.hide % HIDES.length); n.act = 'none'; n.go(at.x, at.z, speed); this.stuck = 0; }

  private wicks(d: Deed | null) {
    const { w, o } = this, p = w.position, there = w.planet === 'shadow' && !!d && (d.id === 'd1.wick' || d.id === 'd1.lord') || w.planet === 'shadow' && o.telling('mum'), home = w.planet === 'home' && o.done('d1.lord');
    if (!there && !home) { if (this.wick) { this.wick.root.removeFromParent(); this.wick = null; } return; }
    if (!this.wick) { if (!this.body('wick')) return; this.wick = this.add('wick', this.spot('wick', BOSS[w.planet] ?? ''), 1.1); }
    const k = this.wick, far = Math.hypot(k.x - p.x, k.z - p.z), met = o.done('d1.wick');
    if (home) this.settle('wick', k, true);
    k.act = there && !met ? 'sit' : 'none'; k.watch = far < 8 ? p : home ? { x: 0, z: 0 } : null;
    if (there && !met && far < TALK) { o.note('meet:wick'); o.s.tone('discover'); }
    if (there && o.telling('mum') && this.peace) { const m = this.peace.actor; k.watch = m; if (far > 9 && !k.to) { k.put(m.x + 2.4, m.z + 1.4); this.puff(k); } }
  }

  private pages(d: Deed | null) {
    const { w, o } = this, f = d?.finish, here = !!f && 'find' in f && w.planet === (d!.planet ?? 'home'); if (!here) { if (this.page) { this.page.removeFromParent(); this.page = null; } return; }
    const at = this.spot('page', BOSS[w.planet] ?? '');
    if (!this.page) { this.page = new T.Mesh(sheet(), paper()); this.page.castShadow = true; this.page.raycast = () => {}; this.page.userData.environment = true; w.root.add(this.page); }
    const m = this.page, t = w.time, ground = Math.max(0, terrainHeight(w.environment.layout, at)); m.visible = !w.interior && !this.hidden; m.position.set(at.x, ground + .75 + Math.sin(t * 2) * .09, at.z); m.rotation.set(-.35 + Math.sin(t * 1.4) * .08, Math.sin(t * .8) * .5, Math.sin(t * 1.7) * .08);
    const far = Math.hypot(at.x - w.position.x, at.z - w.position.z); if (far < 30 && this.clock > .28) { this.clock = 0; w.fx?.burst({ x: at.x, y: ground, z: at.z }, SPARKS); }
    if (far < TAKE && !w.interior && o.s.story.free()) { const id = (f as { find: string }).find; w.fx?.burst({ x: at.x, y: ground + .8, z: at.z }, { n: 20, color: ['#fff3c4', '#ffd36a', '#ffffff'], glow: true, speed: 3, up: 4, size: .14, life: .9, gravity: 4 }); m.removeFromParent(); this.page = null; o.note(id); o.found(id); }
  }
  private sooty(d: Deed | null) {
    const on = d?.id === 'p.soot' && this.w.planet === 'home'; if (!on) { if (this.soot) { this.soot.removeFromParent(); this.soot.dispose(); this.soot = null; } return; }
    if (!this.soot) { this.soot = footprints([...SOOT, this.spot('page', '')]); this.w.root.add(this.soot); }
    this.soot.visible = !this.w.interior;
  }
}
/** The big one of each planet in the story. */
const BOSS: Record<string, string> = { toy: 'robot', candy: 'cake', jungle: 'gorilla', ice: 'yeti', ocean: 'leviathan', lava: 'golem', cloud: 'phoenix', shadow: 'shadowlord' };
const FLIES = new Set(['phoenix', 'leviathan']);

let paperMade: T.Material | null = null;
const paper = () => paperMade ??= Object.assign(toonMaterial({ color: '#ffffff', vertexColors: true, side: T.DoubleSide, emissive: '#5a4420' }), { name: 'torn page' });
let sheetMade: T.BufferGeometry | null = null;
/** A torn page, a little curled, with lines of writing on it. */
function sheet() {
  if (sheetMade) return sheetMade;
  const g = new T.PlaneGeometry(.62, .8, 8, 16), at = g.getAttribute('position'), colour = new Float32Array(at.count * 3), ink = new T.Color('#8a6a4a'), cream = new T.Color('#fff4d6'), edge = new T.Color('#e8b86a');
  for (let i = 0; i < at.count; i++) {
    const col = i % 9, row = Math.floor(i / 9), x = at.getX(i), y = at.getY(i), torn = col === 0 ? (row * 7 % 5) * .012 : 0; at.setX(i, x + torn); at.setZ(i, x * x * .5 + Math.max(0, y - .2) ** 2 * .9);
    const c = row > 2 && row < 14 && row % 2 === 1 && col > 0 && col < (row % 4 === 1 ? 8 : 6) ? ink : col === 0 || row === 16 ? edge : cream; colour.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(colour, 3)); g.computeVertexNormals(); g.userData.sharedKit = true; return sheetMade = g;
}
/** Small bare feet along a way: one draw. */
function footprints(way: readonly Spot[]) {
  const parts: T.BufferGeometry[] = [[0, 0, .085, .12], [-.06, .15, .032, .036], [0, .172, .032, .038], [.06, .15, .032, .036]].map(([x, y, sx, sy]) => new T.CircleGeometry(1, 9).scale(sx, sy, 1).translate(x, y, 0));
  const g = new T.BufferGeometry(), at: number[] = [], index: number[] = []; let n = 0;
  for (const p of parts) { const a = p.getAttribute('position'); for (let i = 0; i < a.count; i++) at.push(a.getX(i), 0, -a.getY(i)); for (let i = 0; i < p.index!.count; i++) index.push(n + p.index!.getX(i)); n += a.count; p.dispose(); }
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(at.map(() => 1), 3)); g.setIndex(index); g.computeVertexNormals();
  const steps: T.Matrix4[] = [], m = new T.Matrix4();
  for (let i = 1, side = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], d = Math.hypot(b.x - a.x, b.z - a.z), turn = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI; for (let s = .3; s < d; s += .52, side = -side) steps.push(m.makeRotationY(turn).setPosition(a.x + (b.x - a.x) * s / d + Math.cos(turn) * .13 * side, .045, a.z + (b.z - a.z) * s / d - Math.sin(turn) * .13 * side).clone()); }
  const mesh = new T.InstancedMesh(g, toonMaterial({ color: '#3a2c48', vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }) /* the shader of the scattered things: no new one */, steps.length); steps.forEach((x, i) => mesh.setMatrixAt(i, x)); mesh.raycast = () => {}; mesh.userData.environment = true; mesh.name = 'soot'; mesh.renderOrder = 1; return mesh;
}
