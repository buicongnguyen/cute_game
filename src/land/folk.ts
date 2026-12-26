/**
 * The neighbours of the player's land in the world: seven rigid pieces each with their colours in the vertices, one
 * material for all, a soft blob instead of a shadow. A neighbour strolls between the house, the board, the flowers and the
 * decorations, stops when the explorer comes near, waves, and says something once in a while. What it wishes for today hangs
 * in a balloon over its head. homes.ts has the rules, play.ts the dialog.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Entity } from '../world.ts';
import { LAND_SPOTS, type LandId } from '../land-save.ts';
import { reachOf } from './grow.ts';
import { FOLK } from './homes.ts';
import { BOARD, Pile } from './ground.ts';

type Role = 'body' | 'head' | 'arm' | 'leg' | 'tail';
/** Where each piece turns, in metres of the kit: JOINTS in build_homes.py, in the game's axes. An arm and a leg stand at -x and +x. */
const JOINTS: Readonly<Record<Role, readonly [number, number, number]>> = { body: [0, 0, 0], head: [0, .5, 0], arm: [.185, .43, .01], leg: [.09, .17, 0], tail: [0, .22, -.13] };
/** Shown bigger than life: about two thirds of the explorer, easy to see from the game's camera. */
const BIG = 1.4, PACE = 1.35, SEEN = 26;
/** The foot of the ladder, from the house. */
export const LADDER = [-.89, 1.62 + .7] as const;
const TAU = Math.PI * 2, nearer = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

interface Folk {
  id: LandId; entity: Entity; group: T.Group; pieces: Record<string, T.Mesh>; bundle: T.Mesh | null; balloon: T.Sprite | null; wish: string;
  goal: { x: number; z: number } | null; rest: number; stride: number; turn: number; wave: number; met: number; away: boolean; line: number; hop: number; /** Seconds its words still show: the balloon waits. */ talk: number;
}
export interface FolkHost {
  s: GameServices; material: T.Material;
  /** Whether somebody small may stand here: off the road, water and the things people use. */
  free(id: LandId, x: number, z: number): boolean;
  size(id: LandId): number;
  /** Today's open wish: the item, else ''. */
  wish(id: LandId): string;
  /** A line to say now, in the player's language. */
  line(id: LandId, turn: number): string;
}

export function neighbours({ s, material, free, size, wish, line }: FolkHost) {
  const w = s.world, g = s.story, kit = s.home.landKit, shapes = new Map<string, T.BufferGeometry>(), here = new Map<LandId, Folk>(), white = new T.Color('#fff');
  const blob = new T.CircleGeometry(.24, 18).rotateX(-Math.PI / 2), shade = new T.MeshBasicMaterial({ color: '#1d2a10', transparent: true, opacity: .26, depthWrite: false }); blob.userData.sharedKit = shade.userData.sharedKit = true;
  let quiet = 0, time = 0;

  function piece(name: string) {
    let shape = shapes.get(name);
    if (!shape) { const pile = new Pile(); pile.add(kit.parts(name), new T.Matrix4(), white); shape = pile.mesh(material).geometry; shape.userData.sharedKit = true; shapes.set(name, shape); }
    const mesh = new T.Mesh(shape, material); mesh.name = name; return mesh;
  }
  function figure(id: LandId) {
    const group = new T.Group(), pieces: Record<string, T.Mesh> = {}, who = FOLK[id].who;
    for (const role of Object.keys(JOINTS) as Role[]) for (const side of role === 'arm' || role === 'leg' ? [-1, 1] : [1]) {
      const [x, y, z] = JOINTS[role], mesh = piece(`folk_${who}_${role}`); mesh.position.set(x * side, y, z); mesh.scale.x = side; pieces[role + (side < 0 ? '-' : '')] = mesh; group.add(mesh);
    }
    const under = new T.Mesh(blob, shade); under.position.y = .025; under.raycast = () => {}; under.renderOrder = -2; group.add(under);
    group.scale.setScalar(BIG); group.name = 'folk-' + who; return { group, pieces };
  }
  /** The picture of a wish in a white balloon. */
  function balloon(item: string) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const ctx = canvas.getContext('2d'); if (!ctx) return null;
    const box = document.createElement('span'); box.innerHTML = g.mini(item); const from = box.querySelector('img')?.src;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(64, 54, 48, TAU * .19, TAU * .31, true); ctx.lineTo(64, 122); ctx.closePath(); ctx.fill(); ctx.stroke();
    const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace;
    if (from) { const img = new Image(); img.onload = () => { ctx.drawImage(img, 26, 16, 76, 76); map.needsUpdate = true; }; img.src = from; } else { ctx.font = '60px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(box.textContent ?? '', 64, 58); }
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); sprite.raycast = () => {}; sprite.scale.setScalar(.52); return sprite;
  }
  const pop = (f: Folk) => { if (f.balloon) { f.balloon.removeFromParent(); f.balloon.material.map?.dispose(); f.balloon.material.dispose(); f.balloon = null; } };

  /** The straight way from here to there is clear of the trunk, the house's posts and whatever stands about. */
  function clear(ax: number, az: number, bx: number, bz: number) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .5) || 1;
    for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (w.obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.r + .25)) return false; }
    return true;
  }
  const door = (id: LandId) => { const [x, z] = LAND_SPOTS[id], [hx, hz] = FOLK[id].at; return { x: x + hx + LADDER[0], z: z + hz + LADDER[1] }; };
  /** Somewhere to stroll to: home, the board, something the explorer has put up, or just the grass. */
  function stroll(f: Folk) {
    const [x, z] = LAND_SPOTS[f.id], reach = reachOf(f.id, size(f.id)), things = w.state.decorations.filter(d => Math.hypot(d.x - x, d.z - z) < reach);
    for (let i = 0; i < 10; i++) {
      const pick = Math.random(), thing = things[Math.floor(Math.random() * things.length)], a = Math.random() * TAU, far = 2.6 + Math.random() * (reach - 4.2);
      const to = pick < .15 ? door(f.id) : pick < .3 ? { x: x + BOARD[0], z: z + BOARD[1] + 1 } : pick < .55 && thing ? { x: thing.x + Math.sin(a) * 1.2, z: thing.z + Math.cos(a) * 1.2 } : { x: x + Math.cos(a) * far, z: z + Math.sin(a) * far };
      if (Math.hypot(to.x - x, to.z - z) < reach - 1 && free(f.id, to.x, to.z) && clear(f.entity.x, f.entity.z, to.x, to.z)) { f.goal = to; return; }
    }
    f.rest = 2;
  }
  /** Where its words hang: over the ears, so a little behind it on the ground. */
  const at = (f: Folk) => () => ({ x: f.entity.x, z: f.entity.z - .5 });

  /** Puts the neighbour of this land into the world; `fresh`: just moved in, so it comes walking from the edge with a bundle. */
  function join(id: LandId, fresh = false) {
    if (here.has(id) || !kit.has(`folk_${FOLK[id].who}_body`)) return;
    const { group, pieces } = figure(id), home = door(id), reach = reachOf(id, size(id)) - .7, [x, z] = LAND_SPOTS[id]; let from = home;
    if (fresh) { // from the side the explorer looks at: in front of the house
      for (let k = 0; k < 9; k++) { const a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .2, p = { x: x + Math.cos(a) * reach, z: z + Math.sin(a) * reach }; if (!w.blocked(p.x, p.z) && clear(p.x, p.z, home.x, home.z)) { from = p; break; } }
    }
    const entity = w.addEntity('friend', FOLK[id].name, '🏡', group, from.x, from.z, .6); entity.id = 'folk:' + FOLK[id].who;
    const f: Folk = { id, entity, group, pieces, bundle: null, balloon: null, wish: '', goal: fresh ? home : null, rest: 1 + Math.random() * 3, stride: 0, turn: Math.PI * .1, wave: 0, met: fresh ? Infinity : 0, away: true, line: Math.floor(Math.random() * 3), hop: 0, talk: 0 };
    if (fresh) { f.bundle = piece('folk_bundle'); f.bundle.position.set(.16, .5, .04); group.add(f.bundle); }
    here.set(id, f);
  }
  function leave(id: LandId) { const f = here.get(id); if (!f) return; pop(f); here.delete(id); w.entities = w.entities.filter(e => e !== f.entity); f.group.removeFromParent(); }
  /** Says it now, over its head, and waves. */
  function say(id: LandId, text: string, joy = false) { const f = here.get(id); if (!f) return; f.wave = 2.4; f.goal = null; f.rest = Math.max(f.rest, 3); if (joy) f.hop = 1.6; f.met = time; f.talk = 4.5; quiet = time + 6; g.bubble(f.entity.id, text, at(f), false); }

  function frame(dt: number) {
    time += dt; if (!here.size) return;
    for (const f of here.values()) {
      const e = f.entity, p = f.pieces, dx = w.position.x - e.x, dz = w.position.z - e.z, far = Math.hypot(dx, dz), seen = far < SEEN && !w.interior; f.group.visible = seen; if (!seen) continue;
      // The explorer is close: stand still and look up. A newcomer walks home first.
      const close = far < 3.4 && !f.bundle; let walking = false;
      if (close) { f.goal = null; f.rest = Math.max(f.rest, 1.5); }
      if (f.goal) {
        const gx = f.goal.x - e.x, gz = f.goal.z - e.z, left = Math.hypot(gx, gz), step = PACE * (f.bundle ? 1.5 : 1) * dt; f.turn = nearer(f.turn, Math.atan2(gx, gz), Math.min(1, dt * 8));
        if (left <= step + .05) { f.goal = null; f.rest = 2.5 + Math.random() * 5; if (f.bundle) { f.bundle.removeFromParent(); f.bundle = null; f.met = 0; say(f.id, s.t(FOLK[f.id].moves), true); s.tone('rewardMedium'); } }
        else { e.x += gx / left * step; e.z += gz / left * step; walking = true; }
      } else {
        if (close || f.wave > 0) f.turn = nearer(f.turn, Math.atan2(dx, dz), Math.min(1, dt * 7));
        if ((f.rest -= dt) <= 0 && !close) stroll(f);
      }
      if (far > 8) f.away = true;
      if (close && f.away && time > quiet && time > f.met + 20 && s.modal() === '' && g.free()) { f.away = false; say(f.id, line(f.id, f.line++)); }

      // How it moves: arms and legs swing, the tail wags, a wave, a hop for joy.
      f.stride += dt * (walking ? 11 : 0); f.wave = Math.max(0, f.wave - dt); f.hop = Math.max(0, f.hop - dt); f.talk = Math.max(0, f.talk - dt);
      const swing = walking ? Math.sin(f.stride) * .75 : 0, breath = Math.sin(time * 2.2 + e.x), up = f.wave > 0 ? Math.min(1, f.wave * 4, (2.4 - f.wave) * 5 + .2) : 0;
      f.group.position.set(e.x, Math.abs(walking ? Math.sin(f.stride) * .05 : f.hop > 0 ? Math.sin(f.hop * 9) * .22 : 0), e.z); f.group.rotation.y = f.turn;
      p.leg.rotation.x = swing; p['leg-'].rotation.x = -swing; p['arm-'].rotation.set(swing, 0, -.3); p.arm.rotation.set(f.bundle ? -1.2 : -swing * (1 - up), 0, .3 + up * (1.95 + Math.sin(time * 13) * .28));
      p.body.scale.y = 1 + breath * .012; p.head.rotation.set(walking ? .04 : breath * .025, 0, Math.sin(time * .9 + e.z) * .05 + up * .08); p.head.position.y = JOINTS.head[1] + breath * .006; p.tail.rotation.y = Math.sin(time * (up || f.hop ? 12 : 3.2) + e.x) * (up || f.hop ? .4 : .16);

      const want = far < 18 && !f.bundle ? wish(f.id) : ''; if (want !== f.wish) { pop(f); f.wish = want; if (want && (f.balloon = balloon(want))) f.group.add(f.balloon); }
      if (f.balloon) { f.balloon.visible = !f.talk; f.balloon.position.set(0, 2.02 + Math.sin(time * 2.4) * .035, 0); }
    }
  }
  return { join, leave, say, frame, has: (id: LandId) => here.has(id), /** The land of this neighbour. */ of: (e: Entity) => { for (const f of here.values()) if (f.entity === e) return f.id; return null; }, /** The world was built again: its things are gone. */ reset() { for (const f of here.values()) pop(f); here.clear(); } };
}
