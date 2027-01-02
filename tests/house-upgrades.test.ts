// The cottage grows (src/house-upgrades.ts, src/features/cottage.ts): levels, prices, secrets, dust sheets, the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three';
import { ITEMS } from '../src/content.ts';
import { newGame, parseSave, type SaveState } from '../src/model.ts';
import { applyGameAction } from '../src/actions.ts';
import { freshStart } from '../src/first-run.ts';
import { createGltfLoader } from '../src/assets.ts';
import { ACTIVITIES, activity, cooldownLeft, decorPlacements, ownActivity, parseHouse, useActivity, type ActivityId } from '../src/house-activities.ts';
import { DUSTY, MAX_PIECE_LEVEL, PIECES, SECRETS, atLevel, canUpgradePiece, dusty, found, pieceCost, pieceLevel, secretReady } from '../src/house-upgrades.ts';
import { FURNITURE, roomAt } from '../src/house.ts';
import { HouseView, houseKit } from '../src/house-view.ts';
import { DRESS, FINDS, cardHtml, cottageLook, findsHtml, gains } from '../src/features/cottage.ts';
import VI from '../src/features-vi/cottage.ts';
import { VI_PACK } from '../src/locales/vi-pack.ts';

const MIN = 60000, now = 50_000_000;
const act = (s: SaveState, type: string, id: string, at = now) => applyGameAction(s, { type, payload: { id } }, { now: at, random: () => .5 });
const rich = () => { const s = newGame(); s.energy = 50_000; for (const id of ['leather', 'bone', 'sap', 'mint', 'radish', 'honey', 'starshard']) s.chest[id] = 200; return s; };
const t = (text: string, p: Record<string, string | number> = {}) => text.replace(/\{(\w+)\}/g, (_, k) => String(p[k]));
const words = { t, mini: () => '', have: () => 9, name: (id: string) => id };

test('level 1, and so every old save, is exactly the plan', () => {
  const s = newGame(); for (const a of ACTIVITIES) { assert.equal(ownActivity(s, a.id), a, a.id); assert.equal(atLevel(a, 1), a); }
  assert.equal(parseSave(JSON.stringify(s))!.house, undefined, 'nothing is written into a save that did nothing');
  const old = { used: { tea: now - MIN }, paintings: 2 }; assert.deepEqual(parseHouse(old, now), old);
  const look = cottageLook(s); assert.deepEqual([look.list, look.paints, look.still], [[], {}, []]);
  for (const id of ['trophies', 'stove', 'duck', 'radio', 'globe']) assert.equal(atLevel(activity(id)!, 5), activity(id), 'no levels there');
});

test('each level is at least as good as the one before, better in something, and stays within modest caps', () => {
  for (const id of PIECES) {
    const plan = activity(id)!, value = (l: number) => { const a = atLevel(plan, l); return a.xpShare ?? Object.entries(a.buff!).find(([k]) => k !== 'time')![1]!; };
    for (let l = 2; l <= MAX_PIECE_LEVEL; l++) {
      const a = atLevel(plan, l - 1), b = atLevel(plan, l);
      assert.ok(value(l) >= value(l - 1) && (b.buff?.time ?? 0) >= (a.buff?.time ?? 0) && b.cooldownMin! <= a.cooldownMin!, `${id} ${l}`);
      assert.ok(gains(id, l - 1, t).length > 0, `${id} ${l} changes nothing`);
      assert.deepEqual(Object.keys(b.buff ?? {}).sort(), Object.keys(plan.buff ?? {}).sort());
    }
    assert.ok(value(5) <= value(1) * 1.7 && (atLevel(plan, 5).buff?.time ?? 0) <= 390 && atLevel(plan, 5).cooldownMin! >= plan.cooldownMin! * .75, id);
  }
});

test('prices rise gently and name things of the home garden and wilds', () => {
  for (const id of PIECES) {
    let last = 0;
    for (let l = 1; l < MAX_PIECE_LEVEL; l++) { const c = pieceCost(id, l); assert.ok(c.energy > last && c.energy <= 750); last = c.energy; for (const [item, n] of Object.entries(c.materials)) { assert.ok(ITEMS[item], item); assert.ok(n! > 0 && n! <= 8); } assert.equal(c.materials.starshard, l === 4 ? 1 : undefined); }
  }
});

test('an upgrade pays once, works at once, and stops at level 5; short of anything it changes nothing', () => {
  const s = rich(), energy = s.energy;
  assert.deepEqual(act(s, 'houseUpgrade', 'tea'), { id: 'tea', level: 2 });
  assert.equal(s.energy, energy - 80); assert.equal(s.chest.mint, 198);
  act(s, 'houseUpgrade', 'tea'); act(s, 'houseUpgrade', 'tea'); act(s, 'houseUpgrade', 'tea'); assert.equal(pieceLevel(s, 'tea'), 5);
  const before = JSON.stringify(s); assert.throws(() => act(s, 'houseUpgrade', 'tea')); assert.equal(JSON.stringify(s), before);
  const r = useActivity(s, 'tea', now)!; assert.equal(r.buff!.haste, .2); assert.equal(s.buffs.haste!.expiresAt, now + 240_000);
  assert.equal(cooldownLeft(s, 'tea', now), 4 * MIN);
  const poor = newGame(); poor.energy = 79; poor.bag.leather = 2; assert.equal(canUpgradePiece(poor, 'sofa'), false); assert.throws(() => act(poor, 'houseUpgrade', 'sofa'), /more energy or materials/); assert.equal(poor.bag.leather, 2);
  for (const id of ['radio', 'constructor', '__proto__', 'bench']) assert.throws(() => act(rich(), 'houseUpgrade', id));
  const away = rich(); away.planet = 'candy'; assert.throws(() => act(away, 'houseUpgrade', 'sofa'), /at home/);
});

test('each secret waits for its moment, pays once and stays found', () => {
  const s = rich(); for (const x of SECRETS) { assert.ok(activity(x.at), x.id); assert.equal(secretReady(s, x), false, x.id); assert.throws(() => act(s, 'houseFind', x.id)); }
  act(s, 'houseUpgrade', 'sofa'); const energy = s.energy; act(s, 'houseFind', 'key'); assert.equal(s.energy, energy + 60); assert.ok(found(s, 'key')); assert.throws(() => act(s, 'houseFind', 'key'), /Nothing is waiting/);
  s.bosses = ['home:treant', 'candy:cake']; act(s, 'houseFind', 'scarf'); act(s, 'houseFind', 'wrappers'); assert.equal(s.bag.sugar, 2);
  assert.throws(() => act(s, 'houseFind', 'cows')); s.friends = [{ id: 'clover', role: 'farm', rescuedAt: 1, gear: {}, home: true }]; act(s, 'houseFind', 'cows');
  assert.throws(() => act(s, 'houseFind', 'drawer')); for (const id of PIECES) while (pieceLevel(s, id) < 3) act(s, 'houseUpgrade', id);
  for (const id of ['tin', 'letter', 'duckling', 'drawer']) act(s, 'houseFind', id);
  const back = parseSave(JSON.stringify(s))!; assert.equal(back.house!.finds!.length, SECRETS.length); assert.deepEqual(back.house!.levels, s.house!.levels);
  // The sum of all finds stays far below the price of the levels they ask for.
  assert.ok(SECRETS.reduce((n, x) => n + x.energy, 0) < 1000);
});

test('a find is not lost when the bag is full: it goes to the chest', () => {
  const s = rich(); act(s, 'houseUpgrade', 'tea'); let n = 0; for (const id of Object.keys(ITEMS)) if (id !== 'honey' && n++ < 200) s.bag[id] = 1;
  const honey = s.chest.honey!; act(s, 'houseFind', 'tin'); assert.equal((s.bag.honey ?? 0) + s.chest.honey!, honey + 1); assert.ok(found(s, 'tin'));
});

test('an edited or unknown value is dropped and gives nothing', () => {
  for (const raw of [5, 'x', [], { levels: 7 }, { levels: { sofa: 6, tea: 2.5, bed: '4', fire: -1, bath: 1, sink: null, hack: 3, toString: 3 } }, { finds: 'key', dust: 'sofa' }, { finds: ['nope', 3, null], dust: ['bed', 'stove', {}] }]) assert.equal(parseHouse(raw, now), undefined, JSON.stringify(raw));
  assert.deepEqual(parseHouse({ levels: { sofa: 5 }, finds: ['key', 'key'], dust: ['sofa', 'sofa'] }, now), { levels: { sofa: 5 }, finds: ['key'], dust: ['sofa'] });
  const s = newGame(); s.house = { levels: { sofa: 99 } }; assert.equal(pieceLevel(s, 'sofa'), 5); s.house.levels!.sofa = NaN; assert.equal(pieceLevel(s, 'sofa'), 1);
});

test('dust sheets are for new games only, hide nothing that is needed, and come off in one tap or by using the piece', () => {
  assert.equal(newGame().house, undefined); const s = freshStart(rich()); assert.deepEqual(s.house!.dust, [...DUSTY]);
  for (const id of ['bed', 'stove', 'workbench', 'bench', 'wardrobe', 'mirror', 'globe', 'fire'] as ActivityId[]) assert.ok(!dusty(s, id), id);
  const energy = s.energy; act(s, 'houseClean', 'sofa'); assert.ok(!dusty(s, 'sofa')); assert.equal(s.energy, energy, 'no pay: a sheet put back by hand earns nothing'); assert.throws(() => act(s, 'houseClean', 'sofa'));
  assert.ok(useActivity(s, 'tea', now)); assert.ok(!dusty(s, 'tea'), 'an older page, which knows no sheets, still works');
  for (const id of DUSTY) if (dusty(s, id)) act(s, 'houseClean', id); assert.equal(s.house!.dust, undefined);
  const look = cottageLook(freshStart(newGame())); assert.deepEqual(look.still, [...DUSTY]); assert.ok(look.paints.sofa['*']);
});

test('every level shows: a new look each, all of it in the kit, in the right room, and still two draws', async () => {
  const bytes = await readFile(new URL('../public/assets/models/house.glb', import.meta.url)), gltf = await createGltfLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, '');
  Object.assign(houseKit, { loadScene: async () => gltf.scene, loading: null }); await houseKit.load();
  const s = newGame(), view = new HouseView(), at = (l: number) => { s.house = { levels: Object.fromEntries(PIECES.map(p => [p, l])) }; return cottageLook(s); };
  for (const id of PIECES) { assert.equal(DRESS[id].length, 4); for (const d of DRESS[id]) { assert.ok(d.add?.length || d.paint, id); const kit = { sofa: 'sofa', fire: 'fireplace', tea: 'kettle', easel: 'easel', bed: 'bed', bath: 'bathtub', sink: 'sink' }[id], names = new Set(houseKit.parts(kit)!.map(p => p.material.name)); for (const m of Object.keys(d.paint ?? {})) assert.ok(names.has(m), `${kit} has no ${m}`); } }
  const look = at(5); for (const p of look.list) { assert.ok(houseKit.has(p.kit), p.kit); assert.ok(roomAt(p), p.kit); }
  for (const id of PIECES) { const own = look.list.filter(p => { const f = FURNITURE.find(q => q.kit === { sofa: 'sofa', fire: 'fireplace', tea: 'kettle', easel: 'easel', bed: 'bed', bath: 'bathtub', sink: 'sink' }[id])!; return Math.hypot(p.x - f.x, p.z - f.z) < 2.1; }); assert.ok(own.length, id); }
  view.setDecor('five' + look.sig, [...decorPlacements(s), ...look.list], look); assert.equal(view.staticDraws, 2);
  let triangles = 0; view.root.traverse(o => { if (o instanceof T.Mesh) triangles += o.geometry.getAttribute('position').count / 3; }); assert.ok(triangles < 60_000, `${triangles} triangles with everything at level 5`);
});

test('the card: level, gain and price; the find button only when something is ready', () => {
  const s = rich(); let html = cardHtml(s, 'sofa', words); assert.match(html, /data-cottage="upgrade"/); assert.match(html, /lasts 1\.5 → 2 min/); assert.doesNotMatch(html, /data-cottage="find"/); assert.match(html, /rattles/);
  act(s, 'houseUpgrade', 'sofa'); html = cardHtml(s, 'sofa', words); assert.match(html, /data-cottage="find"/); assert.match(html, /\+3 → \+4 regeneration/);
  assert.equal(cardHtml(s, 'stove', words), ''); assert.match(cardHtml(s, 'diary', words), /locked drawer/); assert.doesNotMatch(cardHtml(s, 'diary', words), /upgrade/);
  s.house!.dust = ['bath']; assert.equal(cardHtml(s, 'bath', words), ''); assert.match(findsHtml(s, t), /0\/8/);
});

test('every word is there in Vietnamese', async () => {
  const has = (text: string) => assert.ok(VI[text] ?? VI_PACK[text], `no Vietnamese: ${text}`);
  assert.deepEqual(Object.keys(FINDS).sort(), SECRETS.map(x => x.id).sort()); for (const [, ...texts] of Object.values(FINDS)) texts.forEach(has);
  const source = await readFile(new URL('../src/features/cottage.ts', import.meta.url), 'utf8');
  for (const m of source.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)) has(m[1]);
  for (const m of source.match(/const CLEANED[\s\S]*?\n};/)![0].matchAll(/: '([^']+)'/g)) has(m[1]);
  has('Nothing is waiting there right now.'); for (const k of ['regeneration', 'defence', 'attack speed', 'movement speed', 'luck', 'experience']) has(k);
  const spare = new Set([...Object.keys(VI)].filter(k => !source.includes(k.replace(/'/g, "\\'")) && !source.includes(k))); assert.deepEqual([...spare], [], 'phrases nobody uses');
});
