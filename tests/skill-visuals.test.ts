import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { CombatSimulation, DISGUISE_KITS, DISGUISE_LOOKS, DZ, type CombatEffect, type CombatTarget } from '../src/combat.ts';
import { DISGUISE_INFO } from '../src/skill-info.ts';
import { DisguiseFx, MAX_PER_CAST } from '../src/disguise-fx.ts';
import { CARD, type CardKind } from '../src/glow-cards.ts';
import * as VISUALS from '../src/skill-visuals.ts';
import { CombatView, TRAIL_GROW } from '../src/combat-view.ts';
import { BEAM_OPACITY } from '../src/summon-art.ts';

const { BLAST_CORE, BLAST_POP, LOOKS, LOOK_LIFE } = VISUALS;
const host = { ground: () => 0, explorerAt: () => null };
function arena() {
  const p = { x: 0, z: 0 }, effects: CombatEffect[] = [];
  const targets: CombatTarget[] = [{ id: 'a', x: 0, z: 2, hp: 1e6, maxHp: 1e6, radius: .5 }, { id: 'b', x: 4, z: 8, hp: 1e6, maxHp: 1e6, radius: .5 }];
  const sim = new CombatSimulation({ position: () => p, facing: () => 0, face: () => {}, targets: () => targets, weapon: () => ({ kind: 'fist' }), stats: () => ({ attack: 10, critChance: 0 }),
    move: (x, z) => { p.x += x; p.z += z; }, moveTarget: (t, x, z) => { t.x = x; t.z = z; }, hit: (t, h) => { t.hp -= h.amount; return h.amount; }, effect: e => effects.push(e), status: () => {}, heal: () => {} }, () => .5);
  return { sim, effects };
}

const solids = (fx: DisguiseFx) => fx.root.children.filter(c => c instanceof T.InstancedMesh) as T.InstancedMesh[];

test('every look has a builder and a sane life', () => {
  for (const look of DISGUISE_LOOKS) assert.equal(typeof LOOKS[look], 'function', look);
  for (const [look, life] of Object.entries(LOOK_LIFE)) { assert.ok(LOOKS[look], look); assert.ok(life > 0 && life <= 12); }
});

test('every look an emitted effect carries is drawn by DisguiseFx', () => {
  const seen = new Set<string>();
  const run = (go: (s: CombatSimulation) => void) => { const a = arena(); go(a.sim); for (let i = 0; i < 400; i++) a.sim.update(.025); for (const e of a.effects) if (e.look) seen.add(e.look); };
  for (let i = 0; i < 3; i++) run(s => s.skill(i, 'fist'));
  for (const id of ['volley', 'anchor', 'lotus', 'dragon', 'eagle', 'goldstar', 'wave', 'tsunami', 'magma', 'thunder', 'bonk', 'whirl', 'starfall', 'inferno', 'laser']) run(s => s.special(id));
  for (const id of Object.keys(DISGUISE_INFO)) for (let slot = 0; slot < 4; slot++) run(s => s.disguise(id, slot));
  const fx = new DisguiseFx(host, VISUALS);
  for (const look of seen) if (look !== 'shock') assert.equal(fx.play({ look, kind: 'cast', x: 0, z: 0, radius: 3, color: '#ffffff' } as CombatEffect), true, look);
  for (const look of ['anchor', 'bolt', 'rainbow', 'shield', 'blast', 'surf', 'lotus', 'crater', 'rush', 'capewhirl', 'constellation', 'toytrain', 'garden', 'snowglobe']) assert.ok(seen.has(look), `${look} is emitted by combat`);
});

test('each look stays within the per-cast budget at every moment and paints finite transforms', () => {
  const fx = new DisguiseFx(host, VISUALS);
  for (const look of DISGUISE_LOOKS) for (const radius of [1, 4, 10]) {
    fx.clear(); fx.play({ look, kind: 'cast', x: 1, z: 2, radius, color: '#88ccff', duration: 2, facing: 1 });
    for (let i = 0; i < 40; i++) { fx.update(.05); assert.ok(fx.maxPainted <= MAX_PER_CAST, `${look} ${radius}`); }
    for (const b of solids(fx)) for (const v of b.instanceMatrix.array.slice(0, b.count * 16)) assert.ok(Number.isFinite(v), look);
    for (const v of fx.cards.data.slice(0, fx.cards.count * 17)) assert.ok(Number.isFinite(v), look);
  }
});

test('repeated casts are pooled: batches and geometry never grow and everything is released', () => {
  const fx = new DisguiseFx(host, VISUALS), geos = fx.root.children.map(c => (c as T.Mesh).geometry), children = fx.root.children.length;
  for (let round = 0; round < 30; round++) for (const look of DISGUISE_LOOKS) { fx.play({ look, kind: 'cast', x: round, z: 0, radius: 5, color: '#ffffff', duration: .3 }); fx.update(.1); }
  assert.ok(fx.count <= 48);
  fx.update(20); assert.equal(fx.count, 0); assert.ok(fx.root.children.every(c => !c.visible)); assert.equal(fx.cards.count, 0); assert.ok(solids(fx).every(b => b.count === 0));
  assert.equal(fx.root.children.length, children); assert.deepEqual(fx.root.children.map(c => (c as T.Mesh).geometry), geos);
});

test('low density paints fewer instances', () => {
  let density = 1; const fx = new DisguiseFx({ ...host, density: () => density }, VISUALS);
  fx.play({ look: 'mist', kind: 'cast', x: 0, z: 0, radius: 5, color: '#fff', duration: 5 }); const full = fx.maxPainted;
  density = .25; fx.update(.01); assert.ok(fx.maxPainted < full);
});

// ---- Drawn size against hit size (the attack-visual audit of 2026-10-11): an effect must not look bigger than what it hits.
/** Cards whose picture is a line or a rim: they may be as wide as the hit (so may a pool that is clear in the middle). */
const OUTLINES = new Set<CardKind>(['ring', 'rune', 'swirl', 'crack', 'slash', 'lane', 'bubble']);
/** How much of a card its picture fills, where it fades out before the edge. */
const SEEN: Partial<Record<CardKind, number>> = { glow: .6, rays: .6, spark: .6, puff: .87, streak: .8 };
const KIND = Object.keys(CARD) as CardKind[], fx = new DisguiseFx(host, VISUALS), corner = new T.Vector3(), matrix = new T.Matrix4();
/**
 * Plays a look through the real DisguiseFx and returns, over its whole life: `all` the furthest any piece reaches from
 * the cast centre (m, on the ground plane), `side` how far to the side its pieces sit, and `fill` the widest single piece that is
 * not an outline (its half-width). Pieces under 12 cm (sparkles) are ignored. `from`/`to` limit the moments looked at
 * (shares of its life).
 */
function drawnSize(look: string, radius: number, life: number, from = 0, to = 1) {
  let all = 0, fill = 0, side = 0;
  fx.clear(); fx.play({ look: look as CombatEffect['look'], kind: 'cast', x: 0, z: 0, radius, color: '#ffffff', duration: life, facing: 0 });
  for (let i = 0; i < 120; i++) {
    const t = i / 120; if (i) fx.update(life / 120); if (t < from || t > to) continue;
    const point = (x: number, z: number, cx: number, cz: number, outline: boolean) => { all = Math.max(all, Math.hypot(x, z)); side = Math.max(side, Math.abs(cx)); if (!outline) fill = Math.max(fill, Math.hypot(x - cx, z - cz)); };
    for (let c = 0; c < fx.cards.count; c++) {
      const d = fx.cards.data.subarray(c * 17, c * 17 + 17), mode = Math.floor(d[13] / 64), kind = KIND[Math.round(d[13] - mode * 64)], s = SEEN[kind] ?? 1, outline = OUTLINES.has(kind) || kind === 'pool' && d[16] < .35;
      if (mode === 1) { const w = Math.max(d[3], d[7]) * s; if (w * 2 >= .12) for (let k = 0; k < 8; k++) point(d[0] + Math.sin(k * Math.PI / 4) * Math.min(w, d[3]), d[2] + Math.cos(k * Math.PI / 4) * Math.min(w, d[3]), d[0], d[2], outline); }
      else if (mode === 2) for (const e of [-1, 1]) point(d[0] + d[3] * e, d[2] + d[5] * e, d[0], d[2], true); // a streak is a line
      else if (Math.max(Math.hypot(d[3], d[4], d[5]), Math.hypot(d[6], d[7], d[8])) * 2 * s >= .12) for (let k = 0; k < 16; k++) { const a = Math.sin(k * Math.PI / 8) * s, b = Math.cos(k * Math.PI / 8) * s; point(d[0] + d[3] * a + d[6] * b, d[2] + d[5] * a + d[8] * b, d[0], d[2], outline); }
    }
    for (const mesh of solids(fx)) { mesh.geometry.computeBoundingBox(); const box = mesh.geometry.boundingBox!; for (let n = 0; n < mesh.count; n++) {
      mesh.getMatrixAt(n, matrix); const e = matrix.elements; if (Math.max(...[0, 4, 8].map(o => Math.hypot(e[o], e[o + 1], e[o + 2]))) * (mesh.name === 'box' ? 1 : 2) < .12) continue;
      const round = mesh.name !== 'box' && mesh.name !== 'tri'; // eight corners of a box; for a round shape the points of its middle circle in all three planes
      if (!round) for (let k = 0; k < 8; k++) { corner.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).applyMatrix4(matrix); point(corner.x, corner.z, e[12], e[14], false); }
      else for (let k = 0; k < 16; k++) { const a = Math.sin(k * Math.PI / 8), b = Math.cos(k * Math.PI / 8); for (const at of [[a, 0, b], [0, a, b], [a, b, 0]]) { corner.set(at[0] * box.max.x, at[1] > 0 ? at[1] * box.max.y : -at[1] * box.min.y, at[2] * box.max.z).applyMatrix4(matrix); point(corner.x, corner.z, e[12], e[14], mesh.name === 'dome' || mesh.name === 'torus'); } }
    } }
  }
  fx.clear(); return { all, fill, side };
}
/** Every look effect the seventeen kits emit in nine seconds of fighting three creatures, once per look and radius. */
function kitLooks() {
  const out: Array<{ id: string; skill: string; look: string; radius: number; life: number }> = [];
  for (const [id, kit] of Object.entries(DISGUISE_KITS)) kit.forEach((skill, slot) => {
    const p = { x: 0, z: 0 }, seen = new Set<string>(); let facing = 0;
    const targets: CombatTarget[] = [{ id: 'a', x: 1.4, z: -1.9, hp: 1e9, maxHp: 1e9, radius: .7 }, { id: 'b', x: -2.8, z: -4.1, hp: 1e9, maxHp: 1e9, radius: .7 }, { id: 'c', x: 1, z: -7.4, hp: 1e9, maxHp: 1e9, radius: .7 }];
    const sim = new CombatSimulation({ position: () => p, facing: () => facing, face: a => { facing = a; }, targets: () => targets, weapon: () => ({ kind: 'fist' }), stats: () => ({ attack: 10, maxHp: 100, critChance: 0 }),
      move: (x, z) => { p.x += x; p.z += z; }, moveTarget: () => {}, hit: () => {}, status: () => {}, heal: () => {},
      effect: e => { if (!e.look || !LOOKS[e.look]) return; const key = e.look + e.radius.toFixed(2); if (seen.has(key)) return; seen.add(key); out.push({ id, skill, look: e.look, radius: e.radius, life: e.duration ?? LOOK_LIFE[e.look] ?? .6 }); } }, () => .5);
    assert.equal(sim.disguise(id, slot), true, `${id} ${skill}`); for (let i = 0; i < 540; i++) sim.update(1 / 60);
  });
  return out;
}
/**
 * Looks whose cast radius is a length or a nominal size, not a hit radius, with the furthest each may reach instead:
 * a chain or beam to the creature plus the ring on it, a dash and the landing at its end, things that trail behind or
 * fly in, and the casts that sit ahead of the explorer.
 */
const OWN_REACH: Record<string, (radius: number) => number> = {
  rush: () => 8, ribbon: () => DZ.ribbon.speed * DZ.ribbon.time, surf: r => r * 1.15, bolt: r => r + 1.35,
  bamboo: r => r + DZ.bamboo.radius * 1.15, lantern: r => 4 + r * .5, kite: () => 3, starshield: () => DZ.starshield.radius * 1.15,
  // The body rides on these, with speed lines behind it; what they hit is the lane of the dash and the landing.
  paperplane: () => 5, sunleap: () => 4, tailspring: () => 4, bathtub: () => 4, sled: () => 4,
  // The thread is as long as the way to its creature and is tied round it; the chest flies to where its ring already waits.
  moonthread: r => r + 1.2, treasure: r => r + DZ.treasure.radius * 1.12, orbitstars: r => r + DZ.orbitstars.size,
};
test('no kit effect is drawn past what it hits: within 15% of its radius (half a metre for the small ones)', () => {
  const casts = kitLooks(); assert.ok(casts.length > 60, 'the kits emit their looks');
  for (const e of casts) {
    const drawn = drawnSize(e.look, e.radius, e.life).all, most = OWN_REACH[e.look]?.(e.radius) ?? Math.max(e.radius * 1.15, e.radius + .5);
    assert.ok(drawn <= most + 1e-6, `${e.id} ${e.skill}: ${e.look} reaches ${drawn.toFixed(2)} m, its ${e.radius.toFixed(2)} m cast allows ${most.toFixed(2)} m`);
  }
});
test('no area cast of 3 m or more paints a filled floor or dome: only its outline rings may be that wide', () => {
  for (const e of kitLooks()) if (e.radius >= 3 && !OWN_REACH[e.look]) {
    const { fill } = drawnSize(e.look, e.radius, e.life);
    assert.ok(fill <= e.radius * .5, `${e.id} ${e.skill}: ${e.look} has a filled piece ${fill.toFixed(2)} m in radius on a ${e.radius} m cast`);
  }
});
test('a blast is a quick pop and a thin shockwave at the hit radius, not a fireball dome', () => {
  for (const radius of [2, 5]) {
    const whole = drawnSize('blast', radius, .8), after = drawnSize('blast', radius, .8, (BLAST_POP + .01) / .8, 1);
    assert.ok(whole.all <= radius * 1.001, 'the shockwave stops at the hit radius'); assert.ok(whole.fill <= Math.min(1.3, radius * BLAST_CORE) + .05, 'the fire core is a third of the radius at most');
    assert.ok(BLAST_POP <= .25 && after.fill <= .55, 'after a quarter second only small smoke puffs are left');
  }
});
test('a wave ride is one narrow crest over its corridor, and a shield hugs the explorer', () => {
  const side = (radius: number) => drawnSize('surf', radius, .6).side;
  assert.ok(side(DZ.surfride.speed * DZ.surfride.time) <= 2.2, 'the ride stays within the 1.2 m + creature corridor'); assert.ok(side(13) > 5, 'the five-shot wave fan stays wide');
  assert.ok(drawnSize('shield', 2.3, 4).all <= 2);
});
test('a dash trail and the lighthouse beam stay light', () => {
  assert.ok(TRAIL_GROW <= .25 && BEAM_OPACITY <= .25);
  const view = new CombatView(new T.Scene()); view.effect({ kind: 'trail', x: 0, z: 0, radius: .7, color: '#e9fbff' }); view.update(.2, []);
  const cards = (view as unknown as { cards: { count: number; data: Float32Array } }).cards; assert.equal(cards.count, 1); assert.ok(cards.data[3] > .7 && cards.data[3] <= .7 * (1 + TRAIL_GROW) + 1e-6, 'one small puff');
});
