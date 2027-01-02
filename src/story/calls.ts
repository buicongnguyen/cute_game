/**
 * Friends who come when they are called (rules: call-rules.ts, words: call-lines.ts). One button with a face, always there
 * once Pepper has joined: a press brings whoever it shows, into the fight that is on, on any world. A friend of the village
 * runs in, does the one thing she is good at, cheers and runs off; once in a boss fight, when half the work is done, the
 * button turns gold and the last big one the player calmed comes crashing in. Somebody always catches the explorer once.
 * Solo play only: online the server settles every fight. The villagers are drawn by friend-crew.ts (`world.ally.friend`),
 * the big ones here, and nobody is there who was not called, so a fight without a call costs what it always did.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Enemy } from '../world.ts';
import type { FriendId } from '../friends-state.ts';
import type { FriendPose } from '../friend-view.ts';
import type { AllySeam } from './seam.ts';
import type { Cast } from './cast.ts';
import { toonMaterial } from '../toon.ts';
import { terrainHeight } from '../environments.ts';
import { enemyScale } from '../enemy-types.ts';
import { modelShot, type IconAim } from '../icons.ts';
import { STAGGER } from '../boss-stagger.ts';
import { Actor } from './actor.ts';
import { BIGS, CALL, SMALLS, Turns, bigs, holdOf, smalls } from './call-rules.ts';
import { BIG_LINES, CAGE_LINES, CATCH_LINE, DODGED, LESSON_LINE, SMALL_LINES } from './call-lines.ts';
import './calls.css';

type Spot = { x: number; z: number };
type Why = 'fight' | 'idle' | 'catch';
/** How far a boss and an ordinary creature may be for help to come (m), and how fast friends run (m/s). */
const BOSS_NEAR = 26, NEAR = 11, RUN = 10;
const GOLD = ['#ffe14d', '#fff7a8', '#ffffff'], SOUP = ['#ffb14a', '#fff3c4'], PINK = ['#ff4f7d', '#ffd1e2', '#7ed957'], HAY = ['#ffd76a', '#f2a640'];
/** A big friend's picture: the whole body, but for the long and the wide ones (crocodile, sea dragon, phoenix) the front half, so that the face can be seen. */
const portrait: IconAim = (cam, holder) => {
  holder.rotation.y = -.5; holder.updateMatrixWorld(true); const box = new T.Box3().setFromObject(holder), c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()), long = Math.max(size.x, size.z), wide = long > size.y * 1.45;
  const far = (wide ? size.y * .78 : Math.max(size.y, long) * .62) / Math.tan(T.MathUtils.degToRad(15)), ahead = wide ? size.z * .2 : 0; c.x -= Math.sin(.5) * ahead; c.z += Math.cos(.5) * ahead;
  cam.fov = 30; cam.updateProjectionMatrix(); cam.position.set(c.x, c.y + Math.sin(.45) * far, c.z + Math.cos(.45) * far); cam.lookAt(c);
};
const ICON: Record<FriendId, string> = { pepper: '🍳', sprout: '🌱', clover: '🐄' };
const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const angryAt = (e: Enemy) => e.phase !== 'idle' && e.phase !== 'return';

// ---- what they carry: simple shapes, one draw each, in the material of the flags and flowers ----
let stuff: T.Material | null = null;
function solid(parts: readonly (readonly [T.BufferGeometry, string])[]) {
  const at: number[] = [], up: number[] = [], paint: number[] = [], c = new T.Color();
  for (const [g, color] of parts) { const flat = g.index ? g.toNonIndexed() : g, p = flat.getAttribute('position'), n = flat.getAttribute('normal'); c.set(color); for (let i = 0; i < p.count; i++) { at.push(p.getX(i), p.getY(i), p.getZ(i)); up.push(n.getX(i), n.getY(i), n.getZ(i)); paint.push(c.r, c.g, c.b); } flat.dispose(); g.dispose(); }
  const g = new T.BufferGeometry(); for (const [name, data] of [['position', at], ['normal', up], ['color', paint]] as const) g.setAttribute(name, new T.Float32BufferAttribute(data, 3)); g.userData.sharedKit = true;
  if (!stuff) { stuff = toonMaterial({ vertexColors: true }); stuff.userData.sharedKit = true; }
  const mesh = new T.Mesh(g, stuff); mesh.castShadow = true; mesh.raycast = () => {}; mesh.userData.environment = true; return mesh;
}
const MAKE: Record<FriendId, () => T.Mesh> = {
  pepper: () => solid([[new T.CylinderGeometry(.42, .36, .1, 20).rotateX(Math.PI / 2).translate(0, .62, 0), '#3b3f55'], [new T.CylinderGeometry(.34, .34, .03, 20).rotateX(Math.PI / 2).translate(0, .62, .06), '#6b7390'], [new T.CylinderGeometry(.05, .06, .5, 8).translate(0, .05, 0), '#e2513c']]),
  sprout: () => solid([[new T.SphereGeometry(.5, 18, 14).scale(1, 1.1, 1), '#ff3f78'], [new T.ConeGeometry(.2, .5, 12).rotateX(Math.PI).translate(0, -.68, 0), '#fff0f4'], ...[-.5, 0, .5].map(a => [new T.SphereGeometry(.15, 10, 8).scale(.8, 2, .35).translate(0, .3, 0).rotateZ(a).translate(0, .5, 0), '#59c93c'] as const)]),
  clover: () => solid([[new T.CylinderGeometry(.42, .42, .8, 16).rotateZ(Math.PI / 2), '#ffcf4d'], ...[-.24, .24].map(x => [new T.CylinderGeometry(.435, .435, .07, 16).rotateZ(Math.PI / 2).translate(x, 0, 0), '#e2513c'] as const), ...[-.41, .41].map(x => [new T.CylinderGeometry(.24, .24, .02, 14).rotateZ(Math.PI / 2).translate(x, 0, 0), '#ffe79a'] as const)]),
};

/** Whoever helps brings their own light: in the blue dusk round a cold guardian a friend would be one shadow more. The same shader, a copy of the colour settings. */
const lit = new WeakMap<T.Material, T.Material>();
function glow(root: T.Object3D, on: boolean) {
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.name === 'outline' || o.userData.outline) return;
    if (!on) { if (o.userData.unlit) { o.material = o.userData.unlit; delete o.userData.unlit; } return; }
    const m = o.material as T.MeshToonMaterial; if (o.userData.unlit || !m.emissive) return; let bright = lit.get(m);
    if (!bright) { bright = m.clone(); (bright as T.MeshToonMaterial).emissive.lerp(new T.Color('#ffb070'), .3); bright.userData.sharedKit = true; lit.set(m, bright); }
    o.userData.unlit = m; o.material = bright;
  });
}
interface Small { id: FriendId; why: Why; e: Enemy | null; t: number; from: Spot; stand: Spot; drop: boolean; run: number; act: number; beats: [number, () => void][]; prop: T.Mesh | null; fly: { from: T.Vector3; to: () => T.Vector3; t: number; time: number; high: number; land(): void } | null; bell: boolean; hop: number; lit?: T.Object3D }
interface Large { type: string; e: Enemy; a: Actor; t: number; size: number; from: Spot; to: Spot; hitAt: number; hit: boolean; hold: number; holdFor: number; said: boolean }

export function mountCalls(s: GameServices, cast: Cast) {
  const w = s.world, g = s.story, { aid } = s, t = s.t, save = () => s.state(), turns = new Turns(), hud = document.querySelector<HTMLElement>('#hud .skills');
  let root: unknown = null, small: Small | null = null, large: Large | null = null, boss: Enemy | null = null, calm = 0, wish = false, caught = false, cage = false, known: unknown = null, look = '', faced = '', beat = 0, turnOfWords = 0, live = false;
  const props = new Map<FriendId, T.Mesh>();
  const seam: AllySeam = { friend: null, press, catches };
  /** Solo play on the player's own save, out in the world. */
  const mine = () => g.solo() && w.state === save() && !!save().tale;
  const open = () => !w.interior && !w.boarded && !document.body.classList.contains('in-mode') && !document.body.classList.contains('in-film') && save().hp > 0;

  // ---- who is fought ----
  const far = (e: Enemy) => Math.hypot(e.x - w.position.x, e.z - w.position.z) - e.radius;
  /** Friends do not touch the giants many metres tall, nor the lesson of the first fight. */
  const fair = (e: Enemy) => e.hp > 0 && !e.driver && !e.definition?.titan && !e.tutorial;
  const lesson = () => w.enemies.some(e => e.tutorial && e.hp > 0);
  function findBoss(dt: number) {
    const on = (e: Enemy) => fair(e) && e.boss && far(e) < BOSS_NEAR && (angryAt(e) || w.time - (e.lastHitAt ?? -99) < 4);
    if (boss && w.enemies.includes(boss) && on(boss)) { calm = 0; return; }
    // A boss that only turned round for a moment is the same fight.
    if (boss && boss.hp > 0 && w.enemies.includes(boss) && (calm += dt) < 5) return;
    boss = w.enemies.find(on) ?? null; calm = 0; cage = false; turns.facing(boss?.id ?? null);
    const next = boss && bigs(save()).reverse().find(x => x !== boss!.type); if (next) cast.body(next); // its body is fetched while there is time
  }
  const creature = (): Enemy | null => { let best: Enemy | null = null; for (const e of w.enemies) if (fair(e) && !e.boss && e.mesh.visible && far(e) < NEAR && (angryAt(e) || w.selected === e) && (!best || far(e) < far(best))) best = e; return best; };

  // ---- where they stand ----
  const ground = (p: Spot) => Math.max(0, terrainHeight(w.environment.layout, p)), free = (x: number, z: number) => !w.blocked(x, z) && terrainHeight(w.environment.layout, { x, z }) > -.24;
  /** A free spot `r` from the middle, as near to this direction as there is one. */
  function spot(at: Spot, r: number, a: number): Spot & { ok: boolean } {
    for (let i = 0; i < 12; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .32, x = at.x + Math.sin(b) * r, z = at.z + Math.cos(b) * r; if (free(x, z)) return { x, z, ok: true }; }
    return { x: w.position.x + .9, z: w.position.z + .5, ok: false };
  }
  const top = (e: Enemy) => new T.Vector3(e.x, e.mesh.position.y + Math.min(2.6, w.modelHeight(e) * .55), e.z);
  const say = (who: string, text: string, at: () => Spot & { y?: number }) => g.bubble('ally:' + who, t(text), at, false);

  // ---- a blow of theirs ----
  function strike(e: Enemy, share: number, word: string, colors: readonly string[]) {
    if (!w.enemies.includes(e) || e.hp <= 0) return; const at = top(e);
    // On its knees a boss takes more: it loses what the limits allow, no more. Ordinary creatures a friend may finish, as pets do.
    const amount = e.boss ? turns.blow(share, e.hp, e.maxHp) / ((e.stagger?.until ?? 0) > w.time ? STAGGER.vulnerable : 1) : CALL.small * aid.attack();
    if (amount > 0) aid.strike(e, amount); w.fx?.text({ x: at.x, y: at.y, z: at.z }, t(word), 'crit big callout'); w.fx?.burst({ x: at.x, y: at.y, z: at.z }, { n: 16, color: [...colors], speed: 5, up: 4, size: .18, life: .8, y: 0 }); w.fx?.shake(.22);
  }
  function heal(share: number, from: Spot) { w.fx?.orbs({ x: from.x, z: from.z }, 9, SOUP[0], () => w.position, () => s.tone('coin')); const before = s.health(); aid.heal(share); const more = Math.round((s.health() - before) * 100); if (more > 0) w.fx?.text({ x: w.position.x, y: 2.2, z: w.position.z }, `+${more}% ❤️`, 'item'); }

  // ---- a friend of the village ----
  function call(id: FriendId, why: Why, e: Enemy | null) {
    const hero = w.position, away = e ? Math.atan2(hero.x - e.x, hero.z - e.z) : w.facing + .8;
    const stand = why !== 'fight' || !e ? spot(hero, 1.5, w.facing + (why === 'catch' ? .5 : .8)) : id === 'pepper' ? spot(e, e.radius + 1, away + .8) : id === 'sprout' ? spot(hero, 1.7, away - 1.5) : spot(e, Math.max(5, e.radius + 2.8), away + 1.5);
    const back = e ? Math.atan2(stand.x - e.x, stand.z - e.z) : Math.atan2(stand.x - hero.x, stand.z - hero.z), start = why === 'catch' ? { x: stand.x, z: stand.z } : { x: stand.x + Math.sin(back + .35) * 8, z: stand.z + Math.cos(back + .35) * 8 }, drop = why === 'catch' || !stand.ok || !free(start.x, start.z);
    const run = why === 'catch' ? .22 : drop ? .5 : Math.hypot(start.x - stand.x, start.z - stand.z) / RUN, lines = SMALL_LINES[id], at = () => ({ x: seam.friend?.x ?? stand.x, y: 2.3 + (seam.friend?.y ?? 0), z: seam.friend?.z ?? stand.z });
    small = { id, why, e, t: 0, from: start, stand, drop, run, act: why === 'idle' ? 1.9 : why === 'catch' ? 1.5 : id === 'clover' ? CALL.bell + .2 : 1.25, beats: [], prop: null, fly: null, bell: false, hop: 0 };
    seam.friend = { id, x: start.x, z: start.z, y: 0, face: 0, pose: 'walk', t: 0 }; turns.came(id, why === 'idle');
    w.fx?.ring({ x: drop ? stand.x : start.x, z: drop ? stand.z : start.z }, { color: '#ffe14d', from: .3, to: 1.8, life: .45, thick: .3 }); w.fx?.burst({ x: start.x, z: start.z }, { n: 12, color: GOLD, glow: true, speed: 3, up: 4, size: .15, life: .7 }); s.tone(why === 'idle' ? 'pop' : 'go'); s.vibrate(18);
    const beats = small.beats; say(id, why === 'catch' ? CATCH_LINE : why === 'idle' ? lesson() ? LESSON_LINE : lines.idle : lines.come[turnOfWords++ % 2], at);
    if (why === 'catch') { beats.push([run, () => { heal(CALL.caught, stand); w.fx?.ring({ x: hero.x, z: hero.z }, { color: '#ff8fb8', from: .4, to: 3.2, life: .6, thick: .3 }); s.tone('powerReady'); }]); return; }
    if (why === 'idle' || !e) return;
    const prop = small.prop = props.get(id) ?? MAKE[id](); props.set(id, prop); (w.root as T.Object3D).add(prop); prop.visible = false;
    if (id === 'pepper') beats.push([run + .4, () => strike(e, CALL.pan, lines.hit, SOUP)], [run + .7, () => { heal(CALL.soup, stand); aid.shield(CALL.shield); w.fx?.ring({ x: hero.x, z: hero.z }, { color: SOUP[0], from: .4, to: 2.6, life: .6, thick: .3 }); }]);
    else {
      const radish = id === 'sprout';
      beats.push([run + .38, () => { const p = prop.position.clone(); small!.fly = { from: p, to: () => top(e), t: 0, time: .42, high: 2.2, land() { strike(e, radish ? CALL.radish : CALL.hay, lines.hit, radish ? PINK : HAY); if (radish) aid.mark(e.id); } }; s.tone('swing'); }]);
      if (!radish) { beats.push([run, () => { small!.bell = true; }]); for (let i = 1; i < CALL.bell / .8; i++) beats.push([run + .2 + i * .8, () => { if (!seam.friend) return; w.fx?.ring({ x: seam.friend.x, z: seam.friend.z }, { color: '#ffd23f', from: .4, to: 3, life: .5, thick: .16 }); w.fx?.text({ x: seam.friend.x, y: 2, z: seam.friend.z }, '🔔', 'callout'); s.tone('coin'); }]); }
    }
  }
  /** Barley stands in for the explorer while her bell rings, but never in the way of a headlong run: whoever is run into stops it. */
  const running = (e: Enemy | null) => !!e && (e.signature?.skill === 'ram' || e.phase === 'charge');
  const decoys = w.localDecoys; w.localDecoys = () => { const all = decoys?.() ?? [], f = seam.friend; return small?.bell && f && !running(small.e) ? [...all, { id: -7, kind: 'friend', x: f.x, z: f.z, r: .4, hp: 1, maxHp: 1, taunt: true, life: 1 }] : all; };
  const hurt = w.onDecoyDamage; w.onDecoyDamage = (owner, id, ...rest) => { if (owner !== null || id !== -7) return hurt?.(owner, id, ...rest); if (small && small.hop <= 0 && seam.friend) { small.hop = .5; const f = seam.friend; say('clover', DODGED[turnOfWords++ % DODGED.length], () => ({ x: f.x, z: f.z })); s.tone('jump'); } };
  function stepSmall(dt: number) {
    const c = small, f = seam.friend; if (!c || !f) return; if (f.root && !c.lit) { c.lit = f.root; glow(f.root, true); } const was = c.t; c.t += dt; for (const [at, run] of c.beats) if (at > was && at <= c.t || at === 0 && was === 0) run();
    const hero = w.position, acting = c.run + c.act, out = acting + .75, gone = out + (c.drop ? .35 : .8), toFoe = c.e && c.e.hp > 0 ? c.e : hero, face = (p: Spot) => Math.atan2(p.x - f.x, p.z - f.z), base = ground(c.stand);
    const pose = (name: FriendPose, since: number) => { if (f.pose !== name) f.pose = name; f.t = Math.max(0, c.t - since); };
    c.hop = Math.max(0, c.hop - dt);
    if (c.t < c.run) { const k = c.t / c.run; if (c.drop) { f.x = c.stand.x; f.z = c.stand.z; f.y = base + 6 * (1 - k * k); f.face = face(c.why === 'catch' ? hero : toFoe); pose('cheer', 0); } else { f.x = c.from.x + (c.stand.x - c.from.x) * k; f.z = c.from.z + (c.stand.z - c.from.z) * k; f.y = base; f.face = Math.atan2(c.stand.x - c.from.x, c.stand.z - c.from.z); pose('walk', 0); } }
    else if (c.t < acting) {
      f.x = c.stand.x; f.z = c.stand.z; f.y = base + Math.sin(Math.PI * Math.min(1, c.hop * 2)) * .9; if (was < c.run) w.fx?.burst({ x: f.x, z: f.z }, { n: 9, color: ['#fff3d6', '#e8c88a'], speed: 2.6, up: 1.6, size: .16, life: .5, y: .15 });
      f.face = face(c.why === 'fight' ? toFoe : hero); if (c.why === 'fight' && c.t < c.run + 1.1) pose('bonk', c.run); else pose(c.bell ? 'glad' : c.why === 'catch' ? 'cheer' : 'talk', c.run);
    } else if (c.t < out) { if (was < acting) { c.bell = false; if (c.why === 'fight') say(c.id, SMALL_LINES[c.id].go, () => ({ x: f.x, z: f.z })); } f.y = base; f.face = face(hero); pose('cheer', acting); }
    else if (c.t < gone) { const k = (c.t - out) / (gone - out); if (c.drop) f.y = base + 7 * k * k; else { f.x = c.stand.x + (c.from.x - c.stand.x) * k; f.z = c.stand.z + (c.from.z - c.stand.z) * k; f.face = Math.atan2(c.from.x - c.stand.x, c.from.z - c.stand.z); pose('walk', out); } }
    else { w.fx?.burst({ x: f.x, y: f.y, z: f.z }, { n: 12, color: GOLD, glow: true, speed: 2.6, up: 3, size: .14, life: .7 }); endSmall(); return; }
    carry(c, f, dt);
  }
  /** The pan, the radish or the hay: over the friend's head, down with the arms, or through the air. */
  function carry(c: Small, f: NonNullable<AllySeam['friend']>, dt: number) {
    const p = c.prop; if (!p) return; const tall = 1.75 * (f.root?.scale.x ?? .7), in01 = c.t - c.run, pan = c.id === 'pepper', fly = c.fly;
    if (fly) { const k = Math.min(1, (fly.t += dt) / fly.time), to = fly.to(); p.position.lerpVectors(fly.from, to, k); p.position.y += Math.sin(Math.PI * k) * fly.high; p.rotation.x += dt * 14; p.scale.setScalar(1 + .35 * k); if (k >= 1) { c.fly = null; p.visible = false; c.prop = null; p.removeFromParent(); fly.land(); } return; }
    p.visible = c.t < c.run + (pan ? 1.1 : .4); if (!p.visible) return;
    const up = Math.min(1, Math.max(0, in01) * 4.5 + (pan ? 0 : 1)), down = pan ? Math.max(0, Math.min(1, (in01 - .34) * 9)) : 0, a = -2.9 * up + 2.1 * down, arm = tall * .32, high = tall * .62, out = Math.sin(-a) * arm + (pan ? .12 : 0), lift = high - Math.cos(a) * arm + (pan ? 0 : .72);
    p.position.set(f.x + Math.sin(f.face) * out, f.y + lift, f.z + Math.cos(f.face) * out); p.rotation.set(pan ? a + Math.PI : 0, f.face, 0, 'YXZ'); p.scale.setScalar(pan ? 1 : .85);
  }
  function endSmall() { if (small?.lit) glow(small.lit, false); small?.prop?.removeFromParent(); small = null; seam.friend = null; }

  // ---- a big one ----
  function summon(type: string, e: Enemy) {
    const big = BIGS[type], size = enemyScale(type, true) * .78, hero = w.position, near = e.radius + 1.3 + size * .5;
    // Beside the boss on the screen (the camera looks along -z), on the side the explorer is not on: seen whole, and never over the warning of an attack.
    const left = hero.x > e.x ? -1 : 1, hand = free(e.x + left * near, e.z + .6) ? left : -left;
    const a = Actor.make(type, size), to = { x: e.x + hand * near, z: e.z + .6 };
    const from = big.way === 'run' || big.way === 'wing' ? { x: to.x + hand * 13, z: to.z + 1.5 } : to;
    a.put(from.x, from.z, Math.atan2(e.x - from.x, e.z - from.z)); a.root.visible = false; glow(a.root, true); (w.root as T.Object3D).add(a.root); large = { type, e, a, t: 0, size, from, to, hitAt: big.way === 'run' ? .85 : big.way === 'wing' ? .9 : big.way === 'rise' ? .95 : .7, hit: false, hold: holdOf(save(), type), holdFor: 0, said: false };
    turns.came(type); w.fx?.text({ x: hero.x, y: .1, z: hero.z + 2.4 }, t('BIG FRIEND!'), 'crit big callout'); w.fx?.ring({ x: to.x, z: to.z }, { color: big.colors[0], from: 3.4, to: .8, life: large.hitAt, thick: .3 }); w.fx?.burst({ x: to.x, z: to.z }, { n: 16, color: [...big.colors], glow: true, speed: 3, up: 6, size: .2, life: large.hitAt }); s.tone('roar'); s.vibrate([20, 40, 60]);
  }
  function stepLarge(dt: number) {
    const c = large; if (!c) return; const { a, e, hitAt } = c, big = BIGS[c.type], base = ground(c.to), was = c.t; c.t += dt; a.root.visible = true;
    const k = Math.min(1, c.t / hitAt), leave = hitAt + 2.1, done = leave + .6, hero = w.position;
    if (k < 1) {
      a.air = big.way !== 'run';
      if (big.way === 'drop') { a.x = c.to.x; a.z = c.to.z; a.y = base + 13 * (1 - k * k); }
      else if (big.way === 'rise') { a.x = c.to.x; a.z = c.to.z; a.y = base + (k < .3 ? -3 * c.size * (1 - k / .3) : Math.sin(Math.PI * (k - .3) / .7) * 3.4); if (was === 0) w.fx?.burst({ x: c.to.x, z: c.to.z }, { n: 26, color: [...big.colors], speed: 5, up: 8, size: .24, life: .9 }); }
      else { a.x = c.from.x + (c.to.x - c.from.x) * k; a.z = c.from.z + (c.to.z - c.from.z) * k; a.y = base + (big.way === 'wing' ? 7 * (1 - k) ** 1.5 + .6 : Math.abs(Math.sin(k * 9)) * .25); a.face = Math.atan2(c.to.x - c.from.x, c.to.z - c.from.z); if (Math.floor(c.t * 12) > Math.floor(was * 12)) w.fx?.burst({ x: a.x, z: a.z }, { n: 3, color: [...big.colors], speed: 1.6, up: 2, size: .2, life: .6, y: .2 }); }
    } else if (c.t < leave) {
      a.y = base + (big.way === 'wing' ? .6 : 0); a.air = big.way === 'wing'; a.watch = c.t < hitAt + 1.2 && e.hp > 0 ? e : hero; a.act = c.t < hitAt + 1.1 ? 'reach' : 'wave';
      if (!c.hit) {
        c.hit = true; c.holdFor = 2.5; strike(e, CALL.slam, 'BOOM!', big.colors); w.fx?.shake(.6); for (const [to, life] of [[5, .5], [8, .75]] as const) w.fx?.ring({ x: a.x, z: a.z }, { color: big.colors[to > 5 ? 1 : 0], from: .8, to, life, thick: .34 });
        w.fx?.burst({ x: a.x, z: a.z }, { n: 30, color: [...big.colors], speed: 7, up: 7, size: .24, life: 1.2 }); s.tone('boom'); s.vibrate(90); say(c.type, BIG_LINES[c.type], () => ({ x: a.x, y: .1, z: a.z + 2.3 }));
      }
    } else if (c.t < done) { a.air = true; a.y = base + 12 * ((c.t - leave) / .6) ** 2; } else { endLarge(); return; }
    // It holds the boss, but never cuts an attack of the boss's own short: the moment after that one is worth more to the player.
    if (c.hit && c.holdFor > 0 && e.hp > 0) { c.holdFor -= dt; if (!e.signature && (e.phase === 'chase' || e.phase === 'idle')) { c.holdFor = 0; e.stun = Math.max(e.stun, c.hold); w.fx?.text({ ...top(e) }, '💫', 'callout'); } }
    a.step(dt, w.time);
  }
  function endLarge() { if (!large) return; w.fx?.burst({ x: large.a.x, y: large.a.y, z: large.a.z }, { n: 22, color: [...BIGS[large.type].colors], glow: true, speed: 3, up: 3, size: .2, life: 1 }); large.a.root.removeFromParent(); large = null; }

  // ---- calling ----
  const left = () => boss ? boss.hp / boss.maxHp : 1;
  /** The big friend the button offers now; its body must have come. */
  const gold = () => { const type = boss && turns.big(bigs(save()), boss.type, left()); return type && cast.body(type) ? type : null; };
  function press() {
    if (!seam || !live || !open() || !g.solo()) return;
    if (small || large) { wish = true; return; } // one at a time: the next one is on the way
    const big = gold(); if (big) { summon(big, boss!); paint(true); return; }
    const ids = smalls(save()), e = boss ?? creature(), id = turns.next(ids, s.health()); if (!id) return;
    if (turns.wait > 0) { button?.classList.remove('no'); void button?.offsetWidth; button?.classList.add('no'); return; }
    call(id, e && !lesson() ? 'fight' : 'idle', e); paint(true);
  }
  /** The explorer would fall: once in a boss fight somebody is there. Called in the middle of a blow (main.ts), so the show starts with the next frame. */
  function catches() { if (!live || !open() && save().hp > 0 || !boss || !smalls(save()).length || !turns.catches()) return false; aid.shield(CALL.safe); caught = true; return true; }
  /** The prisoner beside a cold guardian helps too, once: what she saved of her supper. */
  function fromTheCage() {
    const who = boss?.type === 'treant' ? 'sprout' : boss?.type === 'bear' ? 'clover' : null; if (cage || !who || left() > .4 || save().friends?.some(f => f.id === who)) return;
    const at = w.entities.find(e => e.kind === 'cage' && e.index === (who === 'sprout' ? 0 : 1)); cage = true; if (!at) return; say('cage', CAGE_LINES[who], () => at); heal(.2, at);
  }

  // ---- the button ----
  let button: HTMLButtonElement | null = null; const faces = new Map<string, string>();
  /** Who it is and what they wear: new clothes ask for a new picture. */
  const faceKey = (id: string) => { const f = save().friends?.find(x => x.id === id); return id + (f ? JSON.stringify(f.gear) + (f.look ?? '') : ''); };
  function face(id: string) {
    const f = save().friends?.find(x => x.id === id), key = faceKey(id); let url = faces.get(key); if (url) return url;
    url = f ? g.face(f) : cast.body(id) ? modelShot(() => { const a = Actor.make(id, 1); a.step(.01, 1); return new T.Group().add(a.root); }, portrait) : ''; if (url) faces.set(key, url); return url;
  }
  const nameOf = (id: string) => t(Object.hasOwn(BIGS, id) ? BIGS[id].name : id === 'clover' ? 'Barley' : id === 'pepper' ? 'Pepper' : 'Sprout');
  function paint(now = false) {
    const ids = live ? smalls(save()) : []; if (!ids.length || !hud) { if (button) button.hidden = true; document.body.classList.remove('can-call'); return; }
    if (!button) { button = document.createElement('button'); button.id = 'ally-call'; button.className = 'ally-call'; button.innerHTML = '<i aria-hidden="true"></i><img alt="" draggable="false" hidden><b aria-hidden="true"></b><kbd></kbd>'; button.addEventListener('click', press); button.addEventListener('animationend', () => button!.classList.remove('no', 'new')); hud.append(button); }
    button.hidden = false; document.body.classList.add('can-call');
    const big = gold(), id = big ?? small?.id ?? turns.next(ids, s.health())!, wait = big ? 0 : turns.wait, busy = !!small || !!large, state = busy ? 'busy' : big ? 'gold' : wait > 0 ? 'rest' : boss || creature() ? 'live' : 'quiet', part = wait > 0 ? 1 - Math.min(1, wait / CALL.rest) : 1;
    button.style.setProperty('--full', part.toFixed(2)); const label = t('Call {name}', { name: nameOf(id) }), who = faceKey(id), key = `${who}|${state}|${Math.ceil(wait)}|${label}|${!big || !!cast.body(big)}`; if (key === look && !now) return; look = key; button.dataset.state = state;
    button.querySelector('b')!.textContent = wait > 0 && !busy ? String(Math.ceil(wait)) : ''; const hotkey = aid.key(), hint = hotkey ? `${label} · ${hotkey}` : label; if (button.title !== hint) { button.setAttribute('aria-label', label); button.title = hint; button.querySelector('kbd')!.textContent = hotkey; }
    if (faced !== who) { const url = face(id), img = button.querySelector('img')!; button.querySelector('i')!.textContent = Object.hasOwn(BIGS, id) ? BIGS[id].icon : ICON[id as FriendId]; img.hidden = !url; if (url) { img.src = url; faced = who; } else faced = ''; }
  }
  /** Somebody new answers the call: said once, kept as one note. */
  function greet() {
    const ids = smalls(save()), all = [...ids, ...bigs(save())], notes = save().tale!.notes, seen = Number(notes.find(n => n.startsWith('allies:'))?.slice(7) ?? 0); if (all.length <= seen || !ids.length) return;
    const first = !seen && all.length > 1, newest = ids.length > 1 && all.length - seen === 1 && !bigs(save()).length ? ids[ids.length - 1] : bigs(save()).at(-1) ?? ids[ids.length - 1];
    g.change(() => { const tale = save().tale!; tale.notes = [`allies:${all.length}`, ...tale.notes.filter(n => !n.startsWith('allies:'))]; });
    s.toast(first || !seen ? t('Your friends come when you call now: press the face!') : t('{name} comes when you call now!', { name: nameOf(newest) }), Object.hasOwn(BIGS, newest) ? BIGS[newest].icon : ICON[newest as FriendId]); s.tone('rewardMedium'); button?.classList.add('new');
  }
  /** For the Journal: everybody who comes, and where somebody is still waiting. */
  function row() {
    if (!mine()) return ''; const here = smalls(save()), won = bigs(save()), { PLANETS } = g.rules, place = (b: { planet: string }, type: string) => b.planet === 'home' ? { treant: 'Mushroom Forest', bear: 'Redrock Canyon', croc: 'Chomper Swamp', mushking: 'Blue Lake Meadow' }[type]! : PLANETS[b.planet as keyof typeof PLANETS].name;
    const one = (id: string, icon: string, on: boolean, words: string) => `<li class="${on ? '' : 'dark'}">${on && face(id) ? `<img src="${face(id)}" alt="">` : `<i aria-hidden="true">${icon}</i>`}<span><b>${on ? esc(nameOf(id)) : '? ? ?'}</b><small>${esc(words)}</small></span></li>`;
    const rows = [...SMALLS.map(id => one(id, ICON[id], here.includes(id), here.includes(id) ? t(SMALL_LINES[id].does) : t('Somebody is in a cage here: {place}', { place: t(id === 'sprout' ? 'Mushroom Forest' : id === 'clover' ? 'Redrock Canyon' : PLANETS.toy.name) }))),
      ...Object.entries(BIGS).map(([type, b]) => one(type, b.icon, won.includes(type), won.includes(type) ? `${t(BIG_LINES[type])} · ${t('holds them for {n} seconds', { n: holdOf(save(), type) })}` : t('Somebody is cold here: {place}', { place: t(place(b, type)) })))];
    return `<details class="story-done ally-list"><summary>📣 ${esc(t('Friends who come when you call'))} · ${here.length + won.length}/${SMALLS.length + Object.keys(BIGS).length}</summary><p>${esc(t('A big friend: once in a boss fight, when half the work is done'))}</p><ul>${rows.join('')}</ul></details>`;
  }

  function stop() { endSmall(); if (large) { large.a.root.removeFromParent(); large = null; } boss = null; wish = caught = false; turns.facing(null); }
  s.onFrame(dt => {
    const on = mine(); if (on !== live) { live = on; w.ally = on ? seam : undefined; if (!on) stop(); paint(true); } if (!on) return;
    if (root !== w.root || known !== save()) { root = w.root; known = save(); stop(); faced = ''; }
    if (!open()) { if (small || large || boss) stop(); } else if (!aid.paused()) {
      turns.tick(dt); findBoss(dt);
      if (caught) { caught = false; if (!small) call(smalls(save()).includes('pepper') ? 'pepper' : smalls(save())[0], 'catch', boss); else heal(CALL.caught, small.stand); }
      // The first time of all nobody has to know about the button: Pepper comes by herself, in the fight with the first guardian.
      if (boss?.type === 'treant' && !small && !large && turns.wait === 0 && !w.perfPin && (s.health() < CALL.burst.health || left() < CALL.burst.boss) && !save().tale!.notes.includes('help:first') && !bigs(save()).length && smalls(save()).includes('pepper')) { g.change(() => { save().tale!.notes.unshift('help:first'); }); call('pepper', 'fight', boss); button?.classList.add('new'); }
      if (boss) fromTheCage(); stepSmall(dt); stepLarge(dt);
      if (wish && !small && !large) { wish = false; if (gold()) press(); }
    }
    if ((beat -= dt) > 0) return; beat = .15; paint(); if (open() && g.free() && !boss && !document.body.classList.contains('talking')) greet();
  });
  const api = { row, get small() { return small; }, get large() { return large; }, get turns() { return turns; }, call, summon, press, face, body: (type: string) => !!cast.body(type) };
  Object.assign(globalThis, { __calls: api }); return api;
}
export type Calls = ReturnType<typeof mountCalls>;
