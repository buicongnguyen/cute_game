/**
 * The places that grow in the lands the player has won, in the world (rules: grove-rules.ts): a glowing seed from every big
 * one that is calm, the tree that comes of it, and the flowers round it. At home the tree is of the kind the player's own
 * land has there; on a planet it is that planet's own, already loaded tree, and the big one sits beside it as a visitor.
 * A tree is scenery like any other; its flowers are one mesh, made when the explorer comes near and freed when they leave.
 * Shown in solo play on the player's own save. Nothing here keeps creatures out: a guardian's friendly match stays one.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Entity } from '../world.ts';
import type { DecorPlacement } from '../biomes.ts';
import { brightKit, harshKit, type KitPart } from '../assets.ts';
import { terrainHeight } from '../environments.ts';
import { enemyScale } from '../enemy-types.ts';
import { Actor, loadBody } from './actor.ts';
import { BIGS } from './call-rules.ts';
import { BEARS, GROVES, GROVE_IDS, GROVE_REACH, GROVE_SPOTS, GROVE_XP, GROWN, bearsIn, feedGrove, groveNeed, groveSize, groveWon, larder, mealFor, pickGrove, plantGrove, worth, type GroveId } from './grove-rules.ts';
import { GROVE_WORDS, SIZE_NAMES } from './call-lines.ts';

/** Drawn no farther than ordinary creatures; sparks and rings from here on. */
const SEEN = 46, NEAR = 16, /** Seconds a tree takes to spring up. */ SPREAD = 1.4;
/** At home: the model of the land kit and its scale, by size. */
const HOME_LOOK = [['', 0], ['young', .62], ['young', 1.1], ['tall', 1]] as const;
/** On a planet: the kind of scenery that stands there anyway, its scale by size, and how thick its trunk is at scale 1. */
const AWAY_LOOK: Readonly<Partial<Record<GroveId, readonly [type: string, scales: readonly number[], trunk: number]>>> = {
  toy: ['toyblock', [0, .42, .55, .72], .9], candy: ['candy_tree', [0, .55, 1, 1.6], .35], jungle: ['jungletree', [0, .55, .9, 1.25], .5], ice: ['snow_pine', [0, .55, 1, 1.6], .45],
  ocean: ['palm', [0, .55, .9, 1.25], .35], lava: ['ash_tree', [0, .6, 1, 1.6], .35], cloud: ['cloudtree', [0, .55, 1, 1.5], .4], shadow: ['deadtree', [0, .6, 1, 1.5], .35],
};
/** Lost in the grass as a flower: white ones stand there instead. */
const GREENS = new Set(['#8fe06a', '#9be15d']);
/** These two rest on the wing: folded up on the ground they look fallen (as in cast.ts). */
const FLIES = new Set(['phoenix', 'leviathan']);
/** Where the visitor sits, from its tree: to the side and a little before it. */
const SEAT = [3.3, 1.7] as const;
const TAU = Math.PI * 2, ease = (k: number) => 1 - (1 - k) ** 3, spring = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type Spot = { x: number; z: number };
type Kit = GameServices['home']['landKit'];

/** Many small pieces as one mesh, their colours in the vertices (land/ground.ts has the like, in the land's own download). */
function gathered(pieces: Iterable<readonly [parts: readonly KitPart[], at: T.Matrix4, cloth: T.Color]>, material: T.Material) {
  const position: number[] = [], normal: number[] = [], color: number[] = [], index: number[] = [], m = new T.Matrix4(), turned = new T.Matrix3(), p = new T.Vector3();
  for (const [parts, at, cloth] of pieces) for (const part of parts) {
    const from = part.geometry.getAttribute('position'), normals = part.geometry.getAttribute('normal'), list = part.geometry.index, first = position.length / 3, tone = part.material.name === 'Land cloth' ? cloth : (part.material as T.MeshToonMaterial).color;
    m.multiplyMatrices(at, part.matrix); turned.getNormalMatrix(m);
    for (let i = 0; i < from.count; i++) { p.fromBufferAttribute(from, i).applyMatrix4(m); position.push(p.x, p.y, p.z); p.fromBufferAttribute(normals, i).applyMatrix3(turned).normalize(); normal.push(p.x, p.y, p.z); color.push(tone.r, tone.g, tone.b); }
    for (let i = 0, n = list?.count ?? from.count; i < n; i++) index.push(first + (list ? list.getX(i) : i));
  }
  const g = new T.BufferGeometry(); for (const [name, data] of [['position', position], ['normal', normal], ['color', color]] as const) g.setAttribute(name, new T.Float32BufferAttribute(data, 3)); g.setIndex(index); g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material); mesh.receiveShadow = true; mesh.raycast = () => {}; mesh.userData.environment = true; return mesh;
}
/** Flowers in rings round (0, 0), one colour a ring; the same ones every time. `free`: whether one may stand there. */
function flowerRing(id: GroveId, n: number, kit: Kit, material: T.Material, free: (x: number, z: number) => boolean) {
  let seed = id.length * 977 + id.charCodeAt(1); const random = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; }, up = new T.Vector3(0, 1, 0);
  const tones = BIGS[GROVES[id].boss].colors.map(c => new T.Color(GREENS.has(c) ? '#ffffff' : c)), pieces: [readonly KitPart[], T.Matrix4, T.Color][] = [], kinds = [kit.parts('land_flower_a') ?? [], kit.parts('land_flower_b') ?? []], reach = GROVE_REACH[n];
  for (let r = 1.35, ring = 0; r <= reach + .01; r += .83, ring++) for (let k = 0, count = Math.round(TAU * r / 1.02); k < count; k++) {
    const a = (k + (ring % 2) / 2 + (random() - .5) * .45) / count * TAU, far = r + (random() - .5) * .3, x = Math.cos(a) * far, z = Math.sin(a) * far, big = 1.25 + random() * .55, turn = random() * TAU; if (!free(x, z)) continue;
    pieces.push([kinds[(ring + k) % 2], new T.Matrix4().compose(new T.Vector3(x, 0, z), new T.Quaternion().setFromAxisAngle(up, turn), new T.Vector3(big, big, big)), tones[ring % tones.length]]);
  }
  const mesh = gathered(pieces, material); mesh.name = 'grove-flowers'; return mesh;
}

interface Place { id: GroveId; n: number; at: Spot; entity: Entity; seed?: T.Mesh; flowers?: T.Mesh; visitor?: Actor; seat?: Entity; asked?: boolean }

/** `called`: whether this big friend is out helping in a fight right now. */
export function mountGroves(s: GameServices, called: (type: string) => boolean = () => false) {
  const w = s.world, g = s.story, { rules } = g, t = s.t, { landKit, toonMaterial } = s.home, { decor, fallbacks } = w.placeTools, save = () => s.state();
  const plain = toonMaterial({ vertexColors: true }); plain.userData.sharedKit = true;
  let places: Place[] = [], root: T.Object3D | null = null, look = '', clock = 0, beat = 0, time = 0, pieces: DecorPlacement[] = [], growing: { p: Place; k: number; from: number; tree: T.Group } | null = null, open: GroveId | null = null, seedShape: T.BufferGeometry | null = null;
  const settled = new Map<GroveId, Spot>();

  const own = () => g.solo() && w.state === save() && !!save().tale && !document.body.classList.contains('in-mode'), mine = () => landKit.ready && own();
  /** The kit is fetched with the first place to show: a new explorer has none. */
  const due = () => own() && GROVE_IDS.some(id => GROVES[id].planet === w.planet && (groveWon(save(), id) || groveSize(save(), id)));
  const boss = (id: GroveId) => BIGS[GROVES[id].boss], here = () => mine() ? GROVE_IDS.filter(id => GROVES[id].planet === w.planet && (groveWon(save(), id) || groveSize(save(), id))) : [];
  const looks = () => here().map(id => id + groveSize(save(), id)).join();
  /** Where a place is: its wish, or the nearest dry, free and flat ground. Found once, before anything of its own stands there. */
  function spot(id: GroveId): Spot | null {
    if (GROVES[id].planet !== w.planet) return null; let at = settled.get(id); if (at) return at;
    const [x, z] = GROVE_SPOTS[id], layout = w.environment.layout, free = (px: number, pz: number) => !w.blocked(px, pz) && Math.abs(terrainHeight(layout, { x: px, z: pz })) < .05; at = { x, z };
    if (w.planet !== 'home') search: for (let r = 0; r < 9; r++) for (let i = 0; i < (r ? 12 : 1); i++) { // at home the wishes are checked by a test, and the scenery's own places are laid before anything can be asked here
      const a = i / 12 * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (Math.hypot(px, pz) < 6.5) continue;
      if ([[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].every(([dx, dz]) => free(px + dx, pz + dz)) && !w.entities.some(e => e.kind !== 'grove' && e.kind !== 'enemy' && Math.hypot(e.x - px, e.z - pz) < e.radius + 2)) { at = { x: px, z: pz }; break search; }
    }
    settled.set(id, at); return at;
  }

  // ---- the tree, as scenery ----
  const homeType = (id: GroveId, n: number) => `grove_${id}_${n}`, trunk = (id: GroveId, n: number) => AWAY_LOOK[id] ? AWAY_LOOK[id][1][n] * AWAY_LOOK[id][2] : [0, .3, .45, .65][n];
  function furnish() {
    for (const id of GROVE_IDS) if (GROVES[id].planet === 'home' && !decor[homeType(id, 1)]) for (let n = 1; n <= GROWN; n++) { const parts = landKit.mergedParts(`land_${id}_${HOME_LOOK[n][0]}`); if (parts) { decor[homeType(id, n)] = { kit: 'places' }; fallbacks.set(homeType(id, n), parts); } }
  }
  function trees(id: GroveId): DecorPlacement[] {
    const n = groveSize(save(), id), at = n ? spot(id) : null; if (!at) return []; const away = AWAY_LOOK[id], base = { x: at.x, z: at.z, y: 0, rotation: .4, radius: trunk(id, n) };
    if (!away) return [{ ...base, type: homeType(id, n), scale: HOME_LOOK[n][1] }];
    const [type, scales] = away, scale = scales[n]; if (id !== 'toy') return [{ ...base, type, scale, keep: true }];
    // No tree grows among toys: it is built, block on block, with a ball on top.
    const out: DecorPlacement[] = []; let y = 0, size = scale; for (let i = 0; i < n + 1; i++) { out.push({ ...base, type, scale: size, y, rotation: .4 + i * .55, radius: i ? 0 : base.radius }); y += size * BLOCK; size *= .84; }
    return [...out, { ...base, type: 'toyball', scale: size * 1.15, y, radius: 0 }];
  }
  /** Takes this module's trees and trunks out of the world's lists. */
  function clear() {
    if (!pieces.length) return; const gone = new Set<DecorPlacement>(pieces), trunks = new Set(pieces.map(p => `${p.x},${p.z}`)); pieces = [];
    w.decor = w.decor.filter(p => !gone.has(p)); w.obstacles = w.obstacles.filter(o => !trunks.has(`${o.x},${o.z}`));
  }
  function stand(but?: GroveId) { clear(); const all = here().flatMap(id => trees(id)), shown = all.filter(p => !but || p.x !== spot(but)!.x || p.z !== spot(but)!.z); pieces = shown; if (shown.length) w.addPieces({ pieces: shown, posts: [] }); }

  // ---- what is drawn near the explorer ----
  function wipe(p: Place) {
    for (const e of [p.entity, p.seat]) if (e) { w.entities = w.entities.filter(x => x !== e); e.mesh.removeFromParent(); }
    p.visitor?.root.removeFromParent(); bare(p);
  }
  const bare = (p: Place) => { if (p.flowers) { p.flowers.removeFromParent(); p.flowers.geometry.dispose(); delete p.flowers; } };
  /** Where a tap counts: one box for all, never drawn. */
  const block = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0); block.userData.sharedKit = true;
  const post = (wide: number, tall: number) => { const box = new T.Mesh(block), group = new T.Group(); box.scale.set(wide, tall, wide); box.visible = false; group.add(box); return group; };
  function put(id: GroveId) {
    const at = spot(id)!, n = groveSize(save(), id), group = post(1.6, 1.2 + n * .7), p: Place = { id, n, at, entity: w.addEntity('grove', '', '🌱', group, at.x, at.z, n ? .7 + trunk(id, n) * .6 : 1.1, GROVE_IDS.indexOf(id)) };
    places.push(p); sign(p); return p;
  }
  /** The seed is there while it can be seen, and only then in memory. */
  function glow(p: Place, near: boolean) {
    if (!near) { p.seed?.removeFromParent(); delete p.seed; return; } if (p.seed) return;
    seedShape ??= (() => { const shape = gathered([[landKit.parts('land_seed') ?? [], new T.Matrix4(), new T.Color('#fff')]], plain).geometry; shape.userData.sharedKit = true; return shape; })(); p.seed = new T.Mesh(seedShape, plain); p.seed.name = 'grove-seed'; p.seed.raycast = () => {}; p.entity.mesh.add(p.seed);
  }
  /** The words over it say what a tap does. */
  function sign(p: Place) { const ripe = !bearsIn(save(), p.id, Date.now()); [p.entity.icon, p.entity.name] = !p.n ? ['🌱', 'Plant the seed'] : ripe ? ['🧺', 'Pick its presents'] : p.n < GROWN ? ['🥕', 'Feed the tree'] : ['🌳', 'Visit the tree']; }
  const seatOf = (p: Place): Spot => ({ x: p.at.x + SEAT[0], z: p.at.z + SEAT[1] });
  function bloom(p: Place) {
    const sitting = w.planet !== 'home', free = (dx: number, dz: number) => { const x = p.at.x + dx, z = p.at.z + dz; return Math.abs(terrainHeight(w.environment.layout, { x, z })) < .05 && !(sitting && Math.hypot(dx - SEAT[0], dz - SEAT[1]) < 1.25) && (w.planet !== 'home' || w.placeTools.roadDistance(x, z, undefined, 3) > 2.2) && !w.obstacles.some(o => (o.x !== p.at.x || o.z !== p.at.z) && Math.hypot(x - o.x, z - o.z) < o.r + .3); };
    const mesh = p.flowers = flowerRing(p.id, p.n, landKit, plain, free); mesh.position.set(p.at.x, 0, p.at.z); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; w.root.add(mesh);
  }
  /** There is only one of each: who is in a fight, its own or the explorer's, does not sit by the tree as well. */
  const elsewhere = (type: string) => called(type) || w.enemies.some(e => e.boss && e.type === type && e.hp > 0 && e.phase !== 'idle' && e.phase !== 'return');
  /** The big one comes to sit by its tree. */
  function visit(p: Place) {
    if (p.asked || !p.n || w.planet === 'home') return; p.asked = true; const type = GROVES[p.id].boss, at = w.root;
    void loadBody(type).then(() => {
      if (w.root !== at || !places.includes(p)) return; const seat = seatOf(p), a = p.visitor = Actor.make(type, enemyScale(type, true) * .62); a.put(seat.x, seat.z, .3); a.calm = FLIES.has(type) ? 0 : 1; w.root.add(a.root);
      p.seat = w.addEntity('grove', boss(p.id).name, boss(p.id).icon, post(1.6, 1.8), seat.x, seat.z, .9, GROVE_IDS.indexOf(p.id)); p.seat.id += ':visitor';
    }).catch(() => { p.asked = false; });
  }
  /** Brings the world in line with the save. `but`: the tree that is just springing up, drawn by itself until it stands. */
  function raise(but?: GroveId) {
    const fresh = root !== w.root; if (fresh) { places = []; pieces = pieces.filter(p => w.decor.includes(p)); growing = null; root = w.root; } // the old ones went with the old world
    else for (const p of places.splice(0)) wipe(p);
    look = looks(); const before = pieces.length, laid = fresh && before > 0; if (!laid) { stand(but); if (before || pieces.length) w.refreshScenery(); }
    for (const id of here()) put(id);
  }
  // At home the trees are laid with the map's own pieces, so a build draws the scenery once.
  const lay = w.placePieces; w.placePieces = () => { const all = lay?.() ?? { pieces: [], posts: [] }; if (!mine()) return all; furnish(); pieces = here().flatMap(trees); return { pieces: [...all.pieces, ...pieces], posts: all.posts }; };
  const built = w.onBuilt; w.onBuilt = () => { built?.(); if (landKit.ready) { furnish(); raise(); } };

  // ---- growing ----
  const petals = (id: GroveId) => ({ n: 26, color: [...boss(id).colors], speed: 4.2, up: 6.5, size: .2, life: 1.8, gravity: 5, y: 1.2 });
  /** A planet's own models first: a stand-in is only there when a file has not come. */
  const partsOf = (type: string) => (brightKit.ready ? brightKit.mergedParts(type) : undefined) ?? (harshKit.ready ? harshKit.mergedParts(type) : undefined) ?? fallbacks.get(type) ?? [];
  function grow(id: GroveId, from: number) {
    if (growing) { growing.k = 1; spread(0); } raise(id); const p = places.find(p => p.id === id)!, tree = new T.Group(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (const piece of trees(id)) for (const part of partsOf(piece.type)) { const mesh = new T.Mesh(part.geometry, part.material); mesh.applyMatrix4(new T.Matrix4().compose(new T.Vector3(0, piece.y, 0), turn.setFromAxisAngle(up, piece.rotation), new T.Vector3(piece.scale, piece.scale, piece.scale)).multiply(part.matrix)); mesh.castShadow = true; mesh.raycast = () => {}; tree.add(mesh); }
    tree.userData.environment = true; tree.position.set(p.at.x, 0, p.at.z); w.root.add(tree); w.obstacle(p.at.x, p.at.z, trunk(id, p.n)); w.resolveOverlap(w.position, w.obstacles, .36); bloom(p); growing = { p, k: 0, from: GROVE_REACH[from] || .5, tree }; spread(0);
    w.fx?.ring(p.at, { color: boss(id).colors[0], from: 1, to: GROVE_REACH[p.n], life: SPREAD * .8, thick: .3 }); w.fx?.burst(p.at, petals(id)); w.playPose?.('cheer', 1.8); s.vibrate(30); s.tone(p.n === GROWN ? 'rewardLarge' : 'rewardMedium');
    s.toast(p.n === 1 ? t('It took root! There is something on it already.') : p.n < GROWN ? t('It grew! The flowers reach {m} m now.', { m: GROVE_REACH[p.n] }) : t('Fully grown! {name} could not be prouder.', { name: t(boss(id).name) }), boss(id).icon);
  }
  function spread(dt: number) {
    if (!growing) return; const { p, from, tree } = growing, k = growing.k = Math.min(1, growing.k + dt / SPREAD), to = GROVE_REACH[p.n], wide = (from + (to - from) * ease(k)) / to;
    tree.scale.setScalar(Math.max(.01, spring(Math.min(1, k * 1.15)))); if (p.flowers) { p.flowers.scale.set(wide, .2 + .8 * ease(k), wide); p.flowers.updateMatrix(); }
    if (k < 1) return; growing = null; w.obstacles = w.obstacles.filter(o => o.x !== p.at.x || o.z !== p.at.z); stand(); w.refreshScenery(); tree.removeFromParent(); w.fx?.burst(p.at, { ...petals(p.id), y: 2.4 });
  }

  // ---- the dialog ----
  const pantry = () => larder(rules.ITEMS, id => rules.pantry(save(), id)), bears = (id: GroveId) => t(rules.ITEMS[BEARS[id]].name);
  function dialog(id: GroveId) {
    const n = groveSize(save(), id), big = boss(id), name = t(big.name), need = groveNeed(save(), id), list = need ? pantry() : [], have = worth(list), meal = need ? mealFor(list, need) : null; open = id;
    const sizes = `<div class="grove-sizes">${SIZE_NAMES.slice(1).map((size, i) => `<span class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}"><i>${['🌿', '🌳', '🌸'][i]}</i><b>${esc(t(size))}</b><small>${g.mini(BEARS[id])}×${i + 1}</small></span>`).join('')}</div>`;
    const wait = bearsIn(save(), id, Date.now()), count = n || 1, line = `<p class="grove-line"><span>${big.icon}</span>${esc(t(GROVE_WORDS[id][1]))}</p>`;
    const body = !n ? `<p class="intro">${esc(t('{name} kept this seed for somebody kind. It grows into a {tree}.', { name, tree: t(GROVE_WORDS[id][0]) }))}</p>${sizes}<ul class="grove-gifts"><li>${g.mini(BEARS[id])} ${esc(t('It bears {item}, again and again', { item: bears(id) }))}</li><li><span>🌸</span> ${esc(t('Flowers spread round it as it grows'))}</li><li><span>${big.icon}</span> ${esc(t('The bigger it is, the longer {name} holds a boss for you', { name }))}</li></ul><div class="button-row"><button class="primary" data-grove="plant">🌱 ${esc(t('Plant it here'))}</button></div>`
      : sizes + (wait ? '' : `<div class="button-row"><button class="${meal ? 'soft-button' : 'primary'}" data-grove="pick">🧺 ${esc(t('Pick {count} × {item}', { count, item: bears(id) }))}</button></div>`)
        + (need ? `<div class="grove-bar" role="progressbar" aria-label="${esc(t('Food for the next size'))}" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${Math.min(have, need)}"><i style="width:${Math.round(Math.min(1, have / need) * 100)}%"></i><b>${Math.min(have, need)} / ${need} 🥕</b></div>${meal ? `<div class="button-row"><button class="primary" data-grove="feed">🥕 ${esc(t('Feed it'))}</button></div><div class="grove-meal">${meal.map(f => `<span>${g.mini(f.id)}<b>×${f.count}</b></span>`).join('')}</div>` : `<p class="intro">${esc(t('It is hungry. Bring raw crops or fish: it does not care for cooking.'))}</p>`}` : `<p class="intro">${esc(t('It is as big as it gets, and it knows it.'))}</p>`)
        + (wait ? `<p class="grove-next">${g.mini(BEARS[id])} ${esc(t('{count} × {item} in {n} min', { count, item: bears(id), n: wait }))}</p>` : '') + line;
    s.openDialog('grove', n ? GROVE_WORDS[id][0] : 'A glowing seed', `<div class="grove-page">${body}</div>`, t(n ? 'A PLACE OF YOURS' : 'A PRESENT FROM {name}', { name }), n ? big.icon : '🌱');
  }
  function pick(id: GroveId) {
    const p = places.find(p => p.id === id), count = groveSize(save(), id); if (!p || bearsIn(save(), id, Date.now())) return false; let put: 'bag' | 'chest' | false = false;
    g.change(() => { put = pickGrove(save(), id, Date.now(), (item, n) => rules.stowItem(save(), item, n)); }); const went = put as 'bag' | 'chest' | false;
    if (!went) { s.toast(t('No room in your bag or your chest. It stays on the tree for you.'), '🎒'); return true; }
    s.tone('harvest'); s.toast(went === 'chest' ? t('Your bag is full: {item} ×{count} went to your chest', { item: bears(id), count }) : `${bears(id)} ×${count}`, boss(id).icon); w.fx?.burst(p.at, { ...petals(id), n: 12 }); sign(p); return true;
  }
  document.addEventListener('click', event => {
    const what = (event.target as Element | null)?.closest?.<HTMLElement>('[data-grove]')?.dataset.grove, id = open; if (!what || !id || s.modal() !== 'grove' || !mine() || GROVES[id].planet !== w.planet) return;
    if (what === 'pick') { s.closeDialog(); pick(id); return; } const from = groveSize(save(), id); let ok = false;
    g.change(() => { ok = what === 'plant' ? plantGrove(save(), id) : feedGrove(save(), id, pantry(), (item, n) => rules.usePantry(save(), item, n)) > 0; if (ok) rules.gainXp(save(), GROVE_XP[groveSize(save(), id)]); });
    s.closeDialog(); if (ok) grow(id, from);
  });
  const before = w.land; w.land = e => {
    if (e.kind !== 'grove') return before?.(e) ?? false; const id = GROVE_IDS[e.index ?? -1]; if (!id || growing || !mine()) return true;
    if (e.id.endsWith(':visitor') || !pick(id)) dialog(id); return true;
  };

  return {
    frame(dt: number) {
      time += dt; spread(dt); const at = w.position;
      if (root === w.root && !w.interior) for (const p of places) {
        const far = Math.hypot(at.x - p.at.x, at.z - p.at.z), a = p.visitor; if (!p.n) glow(p, far < SEEN); if (p.seed) { p.seed.position.y = .06 + Math.sin(time * 2.1 + p.at.x) * .05; p.seed.rotation.y = time * .5; }
        if (a) { a.root.visible = far < SEEN && !elsewhere(GROVES[p.id].boss); if (p.seat) p.seat.mesh.visible = a.root.visible; if (a.root.visible) { a.watch = Math.hypot(at.x - a.x, at.z - a.z) < 9 ? at : null; a.step(dt, w.time); } }
      }
      if ((clock -= dt) > 0) return; clock = .4;
      if (!landKit.ready) { if (!landKit.requested && due()) void landKit.load(); return; } furnish();
      if (w.interior || growing) return; if (root !== w.root || look !== looks()) { raise(); return; }
      beat++;
      for (const p of places) {
        sign(p); const far = Math.hypot(at.x - p.at.x, at.z - p.at.z), { colors } = boss(p.id);
        if (p.n) { if (far < SEEN) { if (!p.flowers) bloom(p); visit(p); } else if (far > SEEN + 6) bare(p); } if (far > NEAR) continue;
        if (!p.n) { if (beat % 4 === 0) w.fx?.ring(p.at, { color: '#ffe27a', from: .6, to: 2.6, life: 1.3, thick: .22 }); w.fx?.burst(p.at, { n: 1, color: ['#ffe08a', colors[0]], glow: true, speed: .4, up: 1.4, size: .12, life: 1.8, gravity: -.2, y: .8 }); }
        else if (!bearsIn(save(), p.id, Date.now())) { if (beat % 3 === 0) w.fx?.burst(p.at, { n: 2, color: ['#fff3c4', colors[0]], glow: true, speed: .9, up: 1.2, size: .12, life: 1.6, gravity: -.1, y: 1 + p.n * .5 }); }
        else if (p.n > 1 && Math.random() < .3) w.fx?.burst({ x: p.at.x + (Math.random() - .5) * 4, z: p.at.z + (Math.random() - .5) * 3 }, { n: 1, color: [...colors], speed: .7, up: .2, size: .13, life: 3, gravity: .9, y: 2 + p.n * .5 });
      }
    },
    about(type: string): string {
      const id = GROVE_IDS.find(id => GROVES[id].boss === type); if (!id || !save().tale || !g.solo() || !groveWon(save(), id)) return ''; const n = groveSize(save(), id);
      return `<p class="grove-about"><span>${n ? '🌳' : '🌱'}</span>${esc(!n ? t('It left a glowing seed for you close by.') : !bearsIn(save(), id, Date.now()) ? t('Your {tree} close by has something for you: {count} × {item}', { tree: t(GROVE_WORDS[id][0]), count: n, item: bears(id) }) : n < GROWN ? t('Your {tree} close by could eat something.', { tree: t(GROVE_WORDS[id][0]) }) : t('Your {tree} close by is fully grown.', { tree: t(GROVE_WORDS[id][0]) }))}</p>`;
    },
    spot,
  };
}
/** How high a toy block is at scale 1 (m). */
const BLOCK = 1.5;
