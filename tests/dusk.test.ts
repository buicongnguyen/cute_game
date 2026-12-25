// The dusk of the cold places and the stone hand (docs/REDESIGN.md, phase 2): dusk.ts, features/warmth-view.ts, hand.ts, ember-hand.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import * as M from '../src/model.ts';
import { World } from '../src/world.ts';
import { DuskLight, startDusk } from '../src/dusk.ts';
import { HAND, HAND_CLEAR, offHand, roundHand } from '../src/hand.ts';
import { homeMap } from '../src/maps/bake.ts';
import { warmPlaces } from '../src/warmth.ts';
import { coldField, FRIEND_LAMPS, glowField, lampStands, LAND, mapGlows, paint, SWEEP, sweepReach } from '../src/features/warmth-view.ts';
import { postFor } from '../src/friend-crew.ts';

const load = (name: string) => M.parseSave(readFileSync(new URL(`../promo/${name}.json`, import.meta.url), 'utf8'))!;
const reload = (s: M.SaveState) => M.parseSave(JSON.stringify(s))!;
function built(state: M.SaveState, planet: M.PlanetId = 'home') {
  const w = Object.assign(Object.create(World.prototype), { state, scene: new T.Scene(), camera: new T.PerspectiveCamera(40, 4 / 3, .5, 300), root: new T.Group(), player: new T.Group(), companion: new T.Group(), position: new T.Vector3(), cameraTarget: new T.Vector3(), ring: new T.Object3D(), marker: new T.Object3D(), particles: [], enemyShots: [], remotePlayers: new Map() }) as World;
  w.build(planet); return w;
}
const cell = (field: Float32Array, x: number, z: number) => field[Math.floor(z + 148) * 296 + Math.floor(x + 148)];

test('the dusk is part of the shader every toon material shares, and reads its numbers from one light', () => {
  const chunk = T.ShaderChunk.lights_fragment_begin;
  for (const piece of ['if(ambientLightColor.b<.0)', 'directLight.color=mix(', 'irradiance+=mix(', '?duskGlow:ambientLightColor']) assert.ok(chunk.includes(piece), piece);
  // The shader's own arithmetic (dusk.ts) on what the light carries.
  const read = (l: DuskLight) => { const pack = Math.floor(-l.color.b / 1000), edge = Math.floor(l.color.g / 1000 + .5); return { strength: pack / 100, ring: -l.color.b - pack * 1000, edge: edge / 10, x: l.color.r, z: l.color.g - edge * 1000 }; };
  assert.deepEqual(read(new DuskLight().ring(-98, -40, 30, 1, 1)), { strength: 1, ring: 30, edge: 1, x: -98, z: -40 });
  assert.deepEqual(read(new DuskLight().ring(4, 120, 9000, .5, .3)), { strength: .5, ring: 997, edge: .3, x: 4, z: 120 });
  assert.equal(read(new DuskLight().even(1)).ring, 999); assert.equal(new DuskLight().even(0, 0).visible, false, 'no strength: the light is off, and the shader does what it did');
});

test('the first frame: blue everywhere in a new game, blue beyond the fence with a warm village, none in a warm world', () => {
  const start = (s: M.SaveState) => { const sky = new T.Color('#bfe6ff'), fog = new T.Fog('#bfe6ff'); return { light: startDusk(s, sky, fog), sky: sky.getHexString(), fog: fog.color.getHexString() }; };
  const fresh = start(load('save-new')), mid = start(load('save-mid')), late = start(load('save-late'));
  assert.equal(fresh.light.visible, true); assert.equal(fresh.light.color.r, 1); assert.notEqual(fresh.sky, 'bfe6ff'); assert.equal(fresh.fog, fresh.sky);
  assert.equal(mid.light.visible, true); assert.equal(mid.light.color.r, 0); assert.equal(mid.sky, 'bfe6ff');
  assert.equal(late.light.visible, false); assert.equal(late.sky, 'bfe6ff');
});

test('only the home world has the light, in its own root: a mode that puts up another root has no dusk', () => {
  const home = built(load('save-new')); assert.equal(home.dusk!.parent, home.root);
  let lights = 0; built(load('save-new'), 'candy').scene.traverse(o => { if (o instanceof T.AmbientLight) lights++; }); assert.equal(lights, 0);
});

test('the land grid: warm inside the fence, blue in the wilds, about ten metres between them; a warm forest leaves the others blue', () => {
  const none = warmPlaces(load('save-new')), village = { ...none, village: true }, forest = { ...village, forest: true };
  const cold = coldField(homeMap(), none), v = coldField(homeMap(), village), f = coldField(homeMap(), forest);
  assert.ok(cold.every(k => k > .999));
  assert.ok(cell(v, 0, 0) < .001); assert.ok(cell(v, -15, 0) < .02); assert.ok(cell(v, -30, 0) > .98); assert.ok(cell(v, -98, 11) > .999);
  assert.ok(cell(f, -98, 11) < .001); assert.ok(cell(f, -42, 2) < .001); assert.ok(cell(f, 60, 5) > .999); assert.ok(cell(f, 0, -60) > .999);
  let steepest = 0; for (let x = 12; x < 34; x++) steepest = Math.max(steepest, Math.abs(cell(v, x + 1, .5) - cell(v, x, .5))); assert.ok(steepest < .25, `no hard line: ${steepest}`);
  const data = new Uint8Array(LAND * LAND * 4); paint(data, 1, v); assert.equal(data[((4 + 148) * LAND + 2 + 148) * 4 + 1], 0); assert.equal(data[((4 + 148) * LAND + 2 + 100) * 4 + 1], 255);
});

test('lamplight falls at the bridge, the camp and the heart tree', () => {
  const field = glowField(mapGlows(homeMap()));
  for (const [x, z] of [[-45.4, 2], [-38.6, 2], [-73.2, -21.6], [-98, -1.4]]) assert.ok(cell(field, x, z) > .4, `${x},${z}: ${cell(field, x, z)}`);
  assert.equal(cell(field, 60, 60), 0);
});

test('the sweep crosses the view in its two and a half seconds and then the whole world', () => {
  assert.equal(sweepReach(0), 0); assert.ok(sweepReach(.5) > 3 && sweepReach(1.2) > 11 && sweepReach(1.2) < 16); assert.ok(Math.abs(sweepReach(SWEEP) - 32) < 1e-9); assert.ok(sweepReach(SWEEP + 1.4) > 300);
});

test('the hand stands at the heart of the village under its old kind (well), and everyone who arrives stands beside it', () => {
  const w = built(load('save-new')), well = w.entities.filter(e => e.kind === 'well');
  assert.equal(well.length, 1); assert.deepEqual([well[0].x, well[0].z], [HAND.x, HAND.z]); assert.ok(w.obstacles.some(o => o.x === HAND.x && o.z === HAND.z && o.r === HAND.r));
  assert.ok(Math.hypot(w.position.x, w.position.z) > HAND.r + .5);
  for (const [, x, z] of FRIEND_LAMPS) { const d = Math.hypot(x, z); assert.ok(d > HAND.r + .4 && d + .36 <= HAND_CLEAR, 'a lamp stands beside the stone, on the ground kept free'); assert.ok(Math.abs(x) > .95 && Math.abs(z) > .95, 'off the paths'); }
});

test('friends walk round the hand, pets and dogs slide off it', () => {
  const walk = (from: { x: number; z: number }, to: { x: number; z: number }) => { const a = { ...from }; for (let i = 0; i < 4000; i++) { const g = roundHand(a, to), d = Math.hypot(g.x - a.x, g.z - a.z); if (g === to && d < .05) return true; const s = Math.min(.03, d); a.x += (g.x - a.x) / (d || 1) * s; a.z += (g.z - a.z) / (d || 1) * s; assert.ok(Math.hypot(a.x, a.z) > HAND.r + .3, `inside the stone at ${a.x},${a.z}`); } return false; };
  assert.ok(walk(postFor('pepper'), { x: 0, z: -5.2 })); assert.ok(walk({ x: 0, z: -5.2 }, postFor('pepper'))); assert.ok(walk({ x: -6, z: .3 }, { x: 6, z: -.2 })); assert.ok(walk({ x: 0, z: 8 }, { x: 0, z: -5.2 }));
  const p = { x: .2, z: .1 }; offHand(p); assert.ok(Math.hypot(p.x, p.z) >= HAND.r + .34); const q = { x: 0, z: 0 }; offHand(q); assert.ok(Math.hypot(q.x, q.z) >= HAND.r); const far = { x: 5, z: 5 }; offHand(far); assert.deepEqual(far, { x: 5, z: 5 });
});

test('a save with beds and decorations where the hand is now: the beds move with their crops, the decorations go to the bag, or the chest', () => {
  const id = Object.keys(M.ITEMS).find(i => M.ITEMS[i].type === 'decor')!, count = (s: M.SaveState) => (s.bag[id] ?? 0) + (s.chest[id] ?? 0) + s.decorations.filter(d => d.id === id).length;
  const old = () => { const s = M.newGame(); s.plots.push({ crop: 'carrot', plantedAt: 77, x: 1.5, z: 1.5, level: 2 } as M.Plot); s.plots[4] = { ...s.plots[4], crop: 'radish', plantedAt: 5, x: -1.4, z: -1.4 }; s.decorations.push({ uid: 'decor-1', id, x: .5, z: .4, rotation: 0 }, { uid: 'decor-2', id, x: -2, z: 1, rotation: 0 }, { uid: 'decor-3', id, x: 6, z: 12, rotation: 0 }); s.nextDecorationId = 4; return s; };
  const free = old(), had = count(free), a = reload(free);
  assert.equal(a.plots.length, 10); for (const p of a.plots) assert.ok(Math.hypot(Math.max(0, Math.abs(p.x!) - M.BED_HALF), Math.max(0, Math.abs(p.z!) - M.BED_HALF)) >= HAND_CLEAR - 1e-9, `${p.x},${p.z}`);
  assert.deepEqual([a.plots[9].crop, a.plots[9].plantedAt, a.plots[9].level], ['carrot', 77, 2]); assert.deepEqual([a.plots[4].crop, a.plots[4].plantedAt], ['radish', 5]);
  assert.deepEqual(a.decorations.map(d => d.uid), ['decor-3']); assert.equal(a.bag[id], 2); assert.equal(count(a), had);
  // Bag and chest both full: the chest takes them past its limit rather than losing them.
  const full = old(); for (const k of Object.keys(M.ITEMS)) if (k !== id && !M.addItem(full, k)) break; full.chest = { wood: 120 }; const b = reload(full);
  assert.equal(b.bag[id], undefined); assert.equal(b.chest[id], 2); assert.equal(b.chest.wood, 120); assert.equal(count(b), had);
  // Loading again changes nothing more.
  assert.deepEqual([a, b].map(x => x.inbox!.filter(n => n.title === 'The stone hand moved in').map(n => n.params!.n)), [[had - 1], [had - 1]], 'told once in News');
  assert.equal(reload(b).inbox!.length, b.inbox!.length); assert.equal(reload(M.newGame()).inbox, undefined, 'nothing to tell');
  const again = reload(b); assert.deepEqual(again.plots, b.plots); assert.deepEqual(again.chest, b.chest); assert.deepEqual(again.decorations, b.decorations);
});

test('each friend\'s lamp has its stand in its place and a cap of its own colour, in one geometry', () => {
  const one = new T.BoxGeometry(.4, .2, .4).translate(0, 1.47, 0), n = one.getAttribute('position').count; one.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(.3), 3));
  const all = lampStands(one), at = all.getAttribute('position'), color = all.getAttribute('color'), tones = new Set<string>();
  assert.equal(at.count, n * FRIEND_LAMPS.length); assert.equal(all.index!.count, one.index!.count * FRIEND_LAMPS.length);
  FRIEND_LAMPS.forEach(([, x, z], j) => { let mx = 0, mz = 0; for (let i = j * n; i < (j + 1) * n; i++) { mx += at.getX(i) / n; mz += at.getZ(i) / n; } assert.ok(Math.abs(mx - x) < 1e-5 && Math.abs(mz - z) < 1e-5); tones.add([0, 1, 2].map(c => color.getComponent(j * n, c).toFixed(3)).join()); });
  assert.equal(tones.size, FRIEND_LAMPS.length);
});
