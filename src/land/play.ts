/**
 * The player's own land in play, after Start and in solo play: a glowing seed outside each gate, the trees that grow from
 * them, and the ground each one makes the explorer's own (land-save.ts has where, grow.ts the rules, ground.ts the look).
 * On that ground creatures stay out (safe-zone.ts `ownGround`), wild trees and rocks are gone and decorations may stand.
 * The trees are scenery like any other tree: they fade in front of the explorer, throw a shadow and cost a draw or two.
 * A giant one can get a tree house, in the same piece of scenery, and then a neighbour (homes.ts, folk.ts).
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Entity, Enemy } from '../world.ts';
import type { KitPart } from '../assets.ts';
import type { MapPlace } from '../maps/types.ts';
import { LAND_SPOTS, onLand, type LandId } from '../land-save.ts';
import { GROWTH_XP, HUNGER, LAST, SIZES, TREES, feed, foods, fruitCount, meal, plant, reachOf, ripeAt, worth, type Food } from './grow.ts';
import { BOARD, dressing, joined, lawn, mown, nameBoard, seedMesh } from './ground.ts';
import { BASKET, FOLK, HEARTS, HOUSE_XP, PILED, WISH_XP, build, grant, needs, pickings, today, wishOf, wishing } from './homes.ts';
import { neighbours } from './folk.ts';
import './land.css';

const IDS = Object.keys(LAND_SPOTS) as LandId[], SHAPES = ['seed', 'sprout', 'young', 'tall', 'giant'] as const;
const shape = (id: LandId, n: number) => n < 2 ? `land_${SHAPES[n]}` : `land_${id}_${SHAPES[n]}`;
/** How thick the trunk is to walk round, and how high the name hangs, for each size. */
const TRUNK = [0, .4, .45, .7, 1.35], LABEL = [1.5, 1, 2.2, 3, 3.6];
/** Seconds the land takes to spread and the tree to spring up. */
const SPREAD = 1.5;
const ease = (k: number) => 1 - (1 - k) ** 3, spring = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Where the stilts and the ladder of a house touch the ground, from the house: [x, z, radius]. */
const POSTS = [[-1.18, 1, .16], [1.18, 1, .16], [-.89, 1.6, .24]] as const;
const portrait = (id: LandId) => `<img src="${import.meta.env?.BASE_URL ?? '/'}assets/icons/folk/${FOLK[id].who}.webp" alt="" draggable="false">`;

interface Drawn { n: number; entity: Entity; meshes: T.Mesh[]; seed?: T.Mesh }

export function mount(s: GameServices) {
  const w = s.world, g = s.story, { rules } = g, t = s.t, { landKit, ownGround, homeMap, mapShade, mapPoint, toonMaterial, groundKeep } = s.home, { roadDistance, decor, fallbacks, zoneAt } = w.placeTools;
  const places = homeMap().data.places as MapPlace[], save = () => s.state(), size = (id: LandId) => save().land?.[id]?.n ?? 0;
  /** The land is shown on the player's own home world, alone; a mode or a visit has none. */
  const mine = () => landKit.ready && g.solo() && w.state === save() && w.planet === 'home' && !document.body.classList.contains('in-mode');
  const grass = toonMaterial({ vertexColors: true, map: mown(), transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }), plain = toonMaterial({ vertexColors: true }); grass.userData.sharedKit = plain.userData.sharedKit = true;
  let drawn: Partial<Record<LandId, Drawn>> = {}, root: T.Object3D | null = null, shown = false, clock = 0, time = 0, beat = 0, growing: { id: LandId; k: number; from: number; tree: T.Group } | null = null, open: LandId | null = null, look = '';
  let homes = false, rise: { id: LandId; k: number; cabin: T.Group } | null = null;
  const house = (id: LandId) => save().land?.[id]?.h;
  /** The piece of scenery of a tree, with what stands in it. */
  const model = (id: LandId) => {
    const home = homes && rise?.id !== id && house(id); if (!home) return shape(id, size(id));
    const lights = home.v >= HEARTS, type = `land_${id}_${lights ? 'lights' : 'home'}`; if (!decor[type]) furnish(type, id, lights); return type;
  };
  const cabin = (id: LandId) => landKit.mergedParts('home_cabin', { 'Land cloth': FOLK[id].roof })!;
  /** A tree with its house is one piece of scenery, made when there is such a house. */
  function furnish(type: string, id: LandId, lights: boolean) {
    const put = new T.Matrix4().makeTranslation(FOLK[id].at[0], 0, FOLK[id].at[1]), added = [...cabin(id), ...lights ? landKit.mergedParts('home_lights')! : []].map((p): KitPart => ({ ...p, matrix: put.clone().multiply(p.matrix) }));
    decor[type] = { kit: 'places' }; fallbacks.set(type, joined([...landKit.mergedParts(shape(id, LAST))!, ...added]));
  }
  const looks = () => save().name + save().color + IDS.map(model);
  const wishNow = (id: LandId) => wishOf(id, today(), save().level, { crops: rules.CROPS, items: rules.ITEMS });
  const folk = neighbours({
    s, material: plain, size, free: (_, x, z) => Math.hypot(x, z) > 20 && !w.blocked(x, z) && !ofPlace(x, z), wish: id => wishing(save().land?.[id], today()) ? wishNow(id).item : '',
    line(id, turn) {
      const item = wishing(save().land?.[id], today()) && wishNow(id).item, [x, z] = LAND_SPOTS[id], things = save().decorations.filter(d => Math.hypot(d.x - x, d.z - z) < reachOf(id, size(id)));
      if (item && turn % 2 === 0) return t('I dreamed of {item} last night. I woke up chewing.', { item: t(rules.ITEMS[item].name) });
      if (things.length && turn % 3 === 1) return t('I say good morning to this every day: {item}. It never answers.', { item: t(rules.ITEMS[things[turn % things.length].id].name) });
      return t(FOLK[id].chat[turn % FOLK[id].chat.length]);
    },
  });

  // ---- what the rest of the game asks: where the land is ----
  function claim(on: boolean) {
    ownGround.length = 0; for (let i = places.length - 1; i >= 0; i--) if (places[i].id.startsWith('land-')) places.splice(i, 1);
    if (on) for (const id of IDS) if (size(id)) {
      const [x, z] = LAND_SPOTS[id], r = reachOf(id, size(id)); ownGround.push({ x, z, r });
      places.push({ id: `land-${id}`, name: TREES[id].land, icon: house(id) ? '🏡' : TREES[id].icon, region: 'home', x, z, r, hint: 'Your own land: creatures stay out, and you may decorate it' });
    }
    mapShade.version++;
  }
  const inMine = (x: number, z: number) => onLand(save().land, x, z), ofPlace = (x: number, z: number) => places.some(p => !p.id.startsWith('land-') && Math.hypot(x - p.x, z - p.z) < p.r);
  /** The trees as scenery, and their trunks. */
  const trees = () => IDS.filter(id => size(id) && growing?.id !== id).map(id => ({ type: model(id), x: LAND_SPOTS[id][0], z: LAND_SPOTS[id][1], y: 0, rotation: 0, scale: 1, radius: TRUNK[size(id)] }));
  const posts = (ids = IDS.filter(house)) => ids.flatMap(id => POSTS.map(([x, z, r]) => ({ x: LAND_SPOTS[id][0] + FOLK[id].at[0] + x, z: LAND_SPOTS[id][1] + FOLK[id].at[1] + z, r })));
  /** Takes the wild scenery, and trees of a size before, off the land; true when anything went. */
  function clear() {
    const gone = w.decor.filter(p => p.type.startsWith('land_') || inMine(p.x, p.z) && !ofPlace(p.x, p.z)); if (!gone.length) return;
    const where = new Set([...gone.filter(p => p.radius > 0), ...posts(IDS)].map(p => `${p.x},${p.z}`));
    w.decor = w.decor.filter(p => !gone.includes(p)); w.obstacles = w.obstacles.filter(o => !where.has(`${o.x},${o.z}`));
  }
  /** A creature whose home the land has reached moves to the nearest free ground outside it, in the same region. */
  function moveOut(e: Enemy) {
    if (e.tutorial || e.boss) return;
    for (const land of ownGround) {
      if (Math.hypot(e.homeX - land.x, e.homeZ - land.z) > land.r + 1.5) continue;
      const out = Math.atan2(e.homeZ - land.z, e.homeX - land.x), region = zoneAt({ x: e.homeX, z: e.homeZ });
      search: for (let far = land.r + 3; far < land.r + 16; far += 2) for (let k = 0; k < 16; k++) {
        const a = out + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .39, x = land.x + Math.cos(a) * far, z = land.z + Math.sin(a) * far;
        if (Math.hypot(x, z) < 22 || zoneAt({ x, z }) !== region || ownGround.some(o => Math.hypot(x - o.x, z - o.z) < o.r + 1.5) || w.blocked(x, z)) continue;
        const inside = Math.hypot(e.x - land.x, e.z - land.z) < land.r + 1; e.homeX = x; e.homeZ = z; if (inside) { e.x = x; e.z = z; e.phase = 'idle'; } break search;
      }
    }
  }

  // ---- what is drawn ----
  /** Whether a flag or a flower may stand here: off the road, the village, other land, water, cliffs, and the things people use. */
  const free = (id: LandId) => (x: number, z: number) => Math.hypot(x, z) > 20 && roadDistance(x, z, undefined, 3) > 2.4 && !ofPlace(x, z)
    && !IDS.some(o => o !== id && size(o) && Math.hypot(x - LAND_SPOTS[o][0], z - LAND_SPOTS[o][1]) < reachOf(o, size(o)) - .2)
    && !w.obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.r + .35) && !w.entities.some(e => e.kind !== 'land' && Math.hypot(x - e.x, z - e.z) < e.radius + 1);
  function wipe(id: LandId) {
    const d = drawn[id]; if (!d) return; delete drawn[id]; w.entities = w.entities.filter(e => e !== d.entity); d.entity.mesh.removeFromParent();
    for (const m of d.meshes) { m.removeFromParent(); m.geometry.dispose(); const own = m.material as T.MeshBasicMaterial; if (m.name === 'land-name') { own.map?.dispose(); own.dispose(); } }
  }
  function draw(id: LandId) {
    wipe(id);
    const n = size(id), [x, z] = LAND_SPOTS[id], group = new T.Group(), box = new T.Mesh(new T.BoxGeometry(TRUNK[n] * 2 + .8, LABEL[n], TRUNK[n] * 2 + .8).translate(0, LABEL[n] / 2, 0)), meshes: T.Mesh[] = [];
    box.visible = false; group.add(box);
    const d: Drawn = { n, meshes, entity: w.addEntity('land', '', TREES[id].icon, group, x, z, n < 4 ? 1.1 : 1.7, IDS.indexOf(id)) }; drawn[id] = d;
    if (!n) { d.seed = seedMesh(landKit, plain); group.add(d.seed); }
    else {
      const board = nameBoard(save().name, TREES[id].icon);
      meshes.push(lawn(id, reachOf(id, n), grass, groundKeep('home')), dressing(id, reachOf(id, n), save().color, landKit, plain, free(id)));
      if (board) { board.position.set(x + BOARD[0], 1.12 * BOARD[2], z + BOARD[1] + .1 * BOARD[2]); board.scale.setScalar(BOARD[2]); meshes.push(board); }
      for (const m of meshes) { m.updateMatrix(); m.matrixAutoUpdate = false; w.root.add(m); }
    }
    sign(id);
  }
  /** The words over a tree say what a tap does. */
  function sign(id: LandId) { const e = drawn[id]?.entity, n = size(id); if (e) { const ripe = Date.now() >= ripeAt(save().land, id), home = house(id); e.name = !n ? 'Plant the seed' : ripe ? 'Pick the fruit' : n < LAST ? 'Feed the tree' : home ? 'Visit the tree house' : 'Build a tree house'; e.icon = !n ? '🌱' : ripe ? '🧺' : n < LAST ? '🥕' : home ? '🏡' : '🔨'; } }
  /** After a build of home, a change of save, or the kit's arrival. */
  function raise(fresh: boolean) {
    if (root !== w.root) { drawn = {}; growing?.tree.removeFromParent(); growing = null; folk.reset(); } rise?.cabin.removeFromParent(); rise = null; root = w.root; shown = mine(); claim(shown); look = looks();
    if (!shown) { for (const id of IDS) { wipe(id); folk.leave(id); } return; }
    const before = w.decor.length; clear(); const pieces = trees();
    if (pieces.length) { w.addPieces({ pieces, posts: posts() }); if (!fresh || w.decor.length !== before) w.refreshScenery(); }
    for (const e of w.enemies) moveOut(e); for (const id of IDS) draw(id); settle();
  }
  const lay = w.placePieces; w.placePieces = () => { const all = lay?.() ?? { pieces: [], posts: [] }; return landKit.ready && g.solo() && w.state === save() ? { pieces: [...all.pieces, ...trees()], posts: [...all.posts, ...posts()] } : all; };
  const built = w.onBuilt; w.onBuilt = () => { built?.(); if (landKit.ready) raise(true); };

  // ---- growing ----
  const petals = (id: LandId) => ({ n: 26, color: [...TREES[id].petals], speed: 4.2, up: 6.5, size: .2, life: 1.8, gravity: 5, y: 1.2 });
  function grow(id: LandId, from: number) {
    const [x, z] = LAND_SPOTS[id], n = size(id), tree = landKit.instance(shape(id, n))!; tree.position.set(x, 0, z); tree.scale.setScalar(.01);
    if (growing) { growing.k = 1; frame(0); }
    growing = { id, k: 0, from: reachOf(id, from) || 1, tree }; claim(true); clear(); w.addPieces({ pieces: trees(), posts: [] }); w.obstacle(x, z, TRUNK[n]); w.refreshScenery(); draw(id); w.root.add(tree);
    for (const o of IDS) if (o !== id && size(o)) draw(o); // flags of land that now touches give way
    for (const e of w.enemies) moveOut(e); w.resolveOverlap(w.position, w.obstacles, .36); frame(0);
    w.fx?.ring({ x, z }, { color: TREES[id].petals[1], from: 1, to: reachOf(id, n), life: SPREAD * .8, thick: .3 }); w.fx?.burst({ x, z }, petals(id)); w.playPose?.('cheer', 1.8); s.vibrate(30);
    s.tone(n > 1 ? 'rewardLarge' : 'rewardMedium'); s.showZone(TREES[id].land);
    s.toast(n === 1 ? t('This ground is yours now. Creatures stay out!') : t('Your land grew: {m} m round the tree', { m: Math.round(reachOf(id, n)) }), TREES[id].icon); if (n === LAST) s.toast(t('A giant tree! Somebody small would love to live in it.'), '🏡');
  }
  function frame(dt: number) {
    if (!growing) return; const { id, from, tree } = growing, k = growing.k = Math.min(1, growing.k + dt / SPREAD), to = reachOf(id, size(id)), wide = (from + (to - from) * ease(k)) / to;
    tree.scale.setScalar(Math.max(.01, spring(Math.min(1, k * 1.15))));
    for (const m of drawn[id]?.meshes ?? []) if (m.name !== 'land-name') { m.scale.set(wide, 1, wide); m.updateMatrix(); } else m.visible = k >= 1;
    if (k < 1) return;
    growing = null; w.decor = w.decor.concat(trees().filter(p => p.x === tree.position.x)); w.refreshScenery(); tree.removeFromParent(); w.fx?.burst({ x: tree.position.x, z: tree.position.z }, { ...petals(id), y: 2.4 });
  }

  // ---- the tree house and who lives in it ----
  /** Neighbours are where their houses are. */
  function settle() { for (const id of IDS) if (shown && homes && house(id) && rise?.id !== id) folk.join(id); else folk.leave(id); }
  /** The tree as it is now, without touching the ground round it. */
  function restyle() { w.decor = w.decor.map(p => { const id = p.type.startsWith('land_') && IDS.find(id => LAND_SPOTS[id][0] === p.x && LAND_SPOTS[id][1] === p.z); return id ? { ...p, type: model(id) } : p; }); w.refreshScenery(); look = looks(); }
  function raiseHouse(id: LandId) {
    let ok = false; if (!homes) return; const [x, z] = LAND_SPOTS[id], at = FOLK[id].at, group = new T.Group();
    g.change(() => { ok = build(save(), id, item => rules.pantry(save(), item), (item, n) => rules.usePantry(save(), item, n)); if (ok) rules.gainXp(save(), HOUSE_XP); }); s.closeDialog(); if (!ok) return;
    for (const p of cabin(id)) { const mesh = new T.Mesh(p.geometry, p.material); mesh.applyMatrix4(p.matrix); group.add(mesh); }
    group.position.set(x + at[0], 0, z + at[1]); w.root.add(group); rise = { id, k: 0, cabin: group }; look = looks(); w.obstacles.push(...posts([id])); claim(true); w.resolveOverlap(w.position, w.obstacles, .36); lift(0);
    w.playPose?.('cheer', 1.8); s.vibrate(30); s.tone('rewardLarge');
  }
  /** The house springs up in a cloud of dust, then its neighbour comes walking. */
  function lift(dt: number) {
    if (!rise) return; const { id, cabin } = rise, was = rise.k, k = rise.k = Math.min(1, was + dt / SPREAD); cabin.scale.set(1, Math.max(.01, spring(Math.min(1, k * 1.1))), 1);
    if (Math.floor(k * 5) > Math.floor(was * 5)) { s.tone('pop'); w.fx?.burst({ x: cabin.position.x + (Math.random() - .5) * 2, z: cabin.position.z + .6 }, { n: 9, color: ['#fff3d6', '#e8c88a', FOLK[id].roof], speed: 3, up: 3.4, size: .2, life: .9, gravity: 6, y: .5 + k * 2.6 }); }
    if (k < 1) return; rise = null; restyle(); cabin.removeFromParent(); sign(id); folk.join(id, true); s.toast(t('{name} is moving in!', { name: t(FOLK[id].name) }), '🏡');
  }
  /** The wish of the day is granted: a heart, some energy, now and then a present. */
  function please(id: LandId) {
    const wish = wishNow(id), name = t(FOLK[id].name); let got: ReturnType<typeof grant> = null;
    g.change(() => { got = grant(save(), id, today(), wish, (item, n) => rules.usePantry(save(), item, n)); if (!got) return; rules.gainXp(save(), WISH_XP); if (got.gift) rules.stowItem(save(), got.gift, 1); });
    const done = got as ReturnType<typeof grant>; if (!done) { dialog(id); return; } const best = done.more && done.hearts === HEARTS, e = drawn[id]?.entity;
    s.closeDialog(); s.tone(done.gift ? 'rewardLarge' : 'rewardMedium'); s.vibrate(20); folk.say(id, t(best ? FOLK[id].best : FOLK[id].thanks), true);
    s.toast(`${name}: ${'❤️'.repeat(done.hearts)} · ϟ +${wish.energy}`, '🏡');
    if (done.gift) s.toast(t('A present from {name}: {item}', { name, item: t(rules.ITEMS[done.gift].name) }), '🎁'); if (done.more && done.hearts === BASKET) s.toast(t('{name} hung up a basket: fruit piles up while you are away', { name }), '🧺');
    if (e) w.fx?.burst({ x: w.position.x, z: w.position.z }, { n: 16, color: ['#ff4f86', '#ff8fb8', '#ffd1e2'], speed: 2.4, up: 5, size: .2, life: 1.5, gravity: 2.6, y: 1.4 });
    if (best) { restyle(); w.fx?.burst({ x: LAND_SPOTS[id][0], z: LAND_SPOTS[id][1] + 3 }, { ...petals(id), n: 40, y: 3 }); }
  }

  // ---- the dialog ----
  const larder = () => foods(rules.ITEMS, id => rules.pantry(save(), id));
  const chip = (f: Food, button = true) => { const inner = `${g.mini(f.id)}<b>×${f.count}</b><small>+${button ? f.value : f.value * f.count}</small>`; return button ? `<button data-land="give" data-id="${f.id}" aria-label="${esc(t('Give one {item}: +{n} food', { item: t(rules.ITEMS[f.id].name), n: f.value }))}">${inner}</button>` : `<span>${inner}</span>`; };
  function dialog(id: LandId) {
    const n = size(id), tree = TREES[id], state = save().land?.[id], need = HUNGER[n as 0] - (state?.f ?? 0), list = n && n < LAST ? larder() : [], given = meal(list, need); open = id;
    const sizes = `<div class="land-sizes">${SIZES.slice(1).map((name, i) => `<span class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}"><i>${['🌱', '🌿', '🌳', '🏡'][i]}</i><b>${esc(t(name))}</b><small>${Math.round(reachOf(id, i + 1))} m</small></span>`).join('')}</div>`;
    const wait = ripeAt(save().land, id) - Date.now(), of = { count: fruitCount(n) * (n ? Math.max(1, pickings(state!, Date.now())) : 0), item: t(rules.ITEMS[tree.fruit].name) };
    const fruit = fruitCount(n) ? `<p class="land-fruit">${g.mini(tree.fruit)} ${esc(wait > 0 ? t('New fruit in {n} min: {count} × {item}', { n: Math.max(1, Math.ceil(wait / 60_000)), ...of }) : t('Ripe on the tree: {count} × {item}', of))}</p>` : '';
    const who = FOLK[id], face = (text: string) => `<div class="land-folk">${portrait(id)}<div><b>${esc(t(who.name))}</b><span>${esc(t(who.trait))}</span>${text}</div></div>`;
    const body = !n ? `<p class="intro">${esc(t('A warm seed from the hand of the giant. Plant it, and the ground around it becomes yours: creatures stay out, and you may decorate it.'))}</p>${sizes}<div class="button-row"><button class="primary" data-land="plant">🌱 ${esc(t('Plant it here'))}</button></div>`
      : n >= LAST ? face(state!.h ? `<span class="land-hearts" role="img" aria-label="${esc(t('Friendship: {n} of {max} hearts', { n: state!.h.v, max: HEARTS }))}">${'❤️'.repeat(state!.h.v)}${'🤍'.repeat(HEARTS - state!.h.v)}</span>` : '') + (state!.h ? wishCard(id) : plan(id)) + fruit
      : `${sizes}<div class="land-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${HUNGER[n]}" aria-valuenow="${state!.f}"><i style="width:${Math.round(state!.f / HUNGER[n] * 100)}%"></i><b>${state!.f} / ${HUNGER[n]} 🥕</b></div>`
        + (given.length ? `<div class="button-row"><button class="primary" data-land="feed">${esc(t('Feed it: +{n} food', { n: worth(given) }))}</button></div><div class="land-foods given">${given.map(f => chip(f, false)).join('')}</div>` : `<p class="intro">${esc(t('It is hungry. Bring crops, fish or anything tasty a creature drops.'))}</p>`)
        + `<p class="land-fruit">${portrait(id)} ${esc(t('{name} is waiting for this tree to be fully grown.', { name: t(who.name) }))}</p>` + fruit + (list.length ? `<h4>${esc(t('Or give one thing at a time'))}</h4><div class="land-foods">${list.map(f => chip(f)).join('')}</div>` : '');
    s.openDialog('land', !n ? 'A glowing seed' : state!.h ? 'The tree house' : tree.name, `<div class="land-page">${body}</div>`, t(n ? 'YOUR LAND' : 'NEW LAND'), !n ? '🌱' : state!.h ? '🏡' : tree.icon);
  }
  const thing = (item: string, count: number, note: string) => { const have = Math.min(count, rules.pantry(save(), item)); return `<span class="${have >= count ? 'ok' : ''}">${g.mini(item)}<b>${esc(t(rules.ITEMS[item].name))}</b><i>${have}/${count}</i>${note && have < count ? `<small>${esc(note)}</small>` : ''}</span>`; };
  /** What the house still needs. */
  function plan(id: LandId) {
    const all = needs(id), ready = homes && all.every(([item, n]) => rules.pantry(save(), item) >= n);
    return `<p class="intro">${esc(t('{name} would love to live in this tree. It only needs a house.', { name: t(FOLK[id].name) }))}</p><div class="land-needs">${all.map(([item, n, from]) => thing(item, n, t(from))).join('')}</div><div class="button-row"><button class="primary" data-land="build" ${ready ? '' : 'disabled'}>🔨 ${esc(t('Build the tree house'))}</button></div>`;
  }
  const found = (id: LandId, item: string) => { const type = rules.ITEMS[item].type; return type === 'crop' ? 'Grow it in your garden' : type === 'fish' ? 'It swims in the ponds' : item === TREES[id].fruit ? 'This tree bears it' : 'Creatures of the wilds drop it'; };
  /** The wish of today, and what the next heart brings. */
  function wishCard(id: LandId) {
    const v = house(id)!.v, wish = wishNow(id), next = v < 1 ? t('First heart: a present') : v < BASKET ? t('Heart {n}: a basket. Fruit piles up to {times} times while you are away', { n: BASKET, times: PILED }) : v < HEARTS ? t('Heart {n}: lanterns on the house and a big present', { n: HEARTS }) : t('Best friends!');
    return (wishing(save().land?.[id], today()) ? `<h4>${esc(t('Wish of the day'))}</h4><div class="land-needs">${thing(wish.item, wish.count, t(found(id, wish.item)))}</div><div class="button-row"><button class="primary" data-land="wish" ${rules.pantry(save(), wish.item) >= wish.count ? '' : 'disabled'}>❤️ ${esc(t('Grant the wish: ϟ +{n}', { n: wish.energy }))}</button></div>` : `<p class="intro">${esc(t('Full and happy. A new wish comes tomorrow.'))}</p>`) + `<p class="land-next">${esc(next)}</p>`;
  }
  /** Gives the food and shows what came of it: a fuller bar, or a bigger land. */
  function give(id: LandId, list: readonly Food[]) {
    const from = size(id); let grew = false, eaten = 0;
    g.change(() => { for (const f of list) if (rules.usePantry(save(), f.id, f.count)) eaten += f.count * f.value; if (eaten) grew = feed(save(), id, eaten, Date.now()); if (grew) rules.gainXp(save(), GROWTH_XP[size(id)]); });
    if (grew) { s.closeDialog(); grow(id, from); } else if (eaten) { s.tone('plant'); dialog(id); const [x, z] = LAND_SPOTS[id]; w.fx?.burst({ x, z }, { ...petals(id), n: 7, up: 4 }); }
  }
  document.addEventListener('click', event => {
    const button = (event.target as Element | null)?.closest?.<HTMLElement>('[data-land]'), id = open; if (!button || !id || s.modal() !== 'land' || !mine()) return;
    if (button.dataset.land === 'plant') { let ok = false; g.change(() => { ok = plant(save(), id); if (ok) rules.gainXp(save(), GROWTH_XP[1]); }); s.closeDialog(); if (ok) grow(id, 0); }
    else if (button.dataset.land === 'build') raiseHouse(id);
    else if (button.dataset.land === 'wish') please(id);
    else if (button.dataset.land === 'feed') give(id, meal(larder(), HUNGER[size(id) as 0] - (save().land?.[id]?.f ?? 0)));
    else { const f = larder().find(f => f.id === button.dataset.id); if (f) give(id, [{ ...f, count: 1 }]); }
  });
  const before = w.land; w.land = e => {
    const friend = e.kind === 'friend' && folk.of(e); if (friend) { dialog(friend); return true; }
    if (e.kind !== 'land') return before?.(e) ?? false;
    if (e.index === undefined || growing || rise) return true;
    const id = IDS[e.index], tree = save().land?.[id];
    if (tree && Date.now() >= ripeAt(save().land, id)) {
      const item = TREES[id].fruit, count = fruitCount(tree.n) * Math.max(1, pickings(tree, Date.now())); let put: string | false = false;
      g.change(() => { put = rules.stowItem(save(), item, count); if (put) tree.t = Date.now(); });
      if (put) { s.tone('harvest'); s.toast(`${t(rules.ITEMS[item].name)} ×${count}`, TREES[id].icon); w.fx?.burst({ x: e.x, z: e.z }, { ...petals(id), n: 12 }); sign(id); }
    } else dialog(id);
    return true;
  };

  // ---- the maps ----
  const under = mapShade.paint; mapShade.paint = ctx => {
    under?.(ctx); if (!shown) return; const one = mapPoint(1, 0).x - mapPoint(0, 0).x;
    for (const id of IDS) {
      const p = mapPoint(LAND_SPOTS[id][0], LAND_SPOTS[id][1]), n = size(id); ctx.beginPath(); ctx.arc(p.x, p.y, n ? reachOf(id, n) * one : 1.5, 0, Math.PI * 2);
      ctx.globalAlpha = n ? .8 : 1; ctx.fillStyle = n ? TREES[id].petals[0] : '#ffd23f'; ctx.fill(); ctx.globalAlpha = 1;
      for (const [width, color] of n ? [[2.4, '#fff'], [1, save().color]] as const : [[.8, '#a8481c']] as const) { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(); }
    }
  };

  s.onFrame(dt => {
    time += dt; frame(dt); lift(dt); folk.frame(dt);
    if (shown) for (const id of IDS) { const seed = drawn[id]?.seed; if (seed) { seed.position.y = .06 + Math.sin(time * 2.1 + LAND_SPOTS[id][0]) * .05; seed.rotation.y = time * .5; } }
    if ((clock -= dt) > 0) return; clock = .4;
    if (!landKit.ready) { if (!landKit.requested && g.solo()) void landKit.load().then(() => { if (!landKit.ready) return; for (const id of IDS) for (let n = 1; n < SIZES.length; n++) { const type = shape(id, n); decor[type] = { kit: 'places' }; fallbacks.set(type, landKit.mergedParts(type)!); } raise(false); }); return; }
    if (mine() !== shown || shown && (root !== w.root || look !== looks() || IDS.some(id => (drawn[id]?.n ?? 0) !== size(id)))) { if (!growing && !rise) raise(false); return; }
    if (!homes && IDS.some(id => size(id) === LAST)) { void landKit.also(s.home.KIT_FILES.landHomes); if (landKit.has('home_cabin')) { homes = true; if (shown && IDS.some(house)) { restyle(); settle(); } } }
    if (!shown) return;
    for (const id of IDS) {
      sign(id); const [x, z] = LAND_SPOTS[id], far = Math.hypot(w.position.x - x, w.position.z - z); if (far > 26 || w.interior) continue;
      if (!size(id) && ++beat % 4 === 0) w.fx?.ring({ x, z }, { color: '#ffe27a', from: .6, to: 2.6, life: 1.3, thick: .22 });
      if (!size(id)) w.fx?.burst({ x, z }, { n: 1, color: ['#ffe08a', '#ffb14a'], glow: true, speed: .4, up: 1.4, size: .12, life: 1.8, gravity: -.2, y: .8 });
      else if (size(id) > 1 && Math.random() < .5) w.fx?.burst({ x: x + (Math.random() - .5) * 5, z: z + (Math.random() - .5) * 4 }, { n: 1, color: [...TREES[id].petals], speed: .7, up: .2, size: .13, life: 3, gravity: .9, y: 2.6 + size(id) * .5 });
    }
  });
}
