// The seventeen disguise kits, all of our own design: the ten story costumes play with toys, paper, food and the sky; the six
// uniforms have kits that fit the outfit; the dawn star dancer has its own file (tests/dawnstar.test.ts). Every effect runs
// and has a look that DisguiseFx draws, and the tooltips state the numbers the simulation uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CombatSimulation, DISGUISE_KITS, DISGUISE_LOOKS, DZ, orbit, type CombatEffect, type CombatTarget } from '../src/combat.ts';
import { DISGUISES } from '../src/content.ts';
import { DISGUISE_INFO, skillDescription } from '../src/skill-info.ts';
import { skillSound } from '../src/skill-sounds.ts';
import { LOOKS } from '../src/skill-visuals.ts';
import { DisguiseFx } from '../src/disguise-fx.ts';
import { makeSummon } from '../src/summon-art.ts';
import { lookOf } from '../src/shot-art.ts';
import { setLanguage, t } from '../src/i18n.ts';

/** The ten story costumes: [skill, icon, cooldown] in slots 1-4. */
const STORY: Record<string, [string, string, number][]> = {
  dz_superhero: [['Cape whirl', '🧣', 6], ['Paper plane', '✈️', 5], ['Comic pow', '💥', 7], ['Toy block tower', '🏗️', 12]],
  dz_ninja: [['Paper cranes', '🦢', 7], ['Paper doll swap', '🎎', 9], ['Moon thread', '🧵', 8], ['Crescent dance', '🌒', 14]],
  dz_mage: [['Star orbit', '🪐', 10], ['Turn the page', '📖', 6], ['Upside down', '🙃', 10], ['Constellation', '🌌', 14]],
  dz_knight: [['Sun lance', '🔆', 6], ['Sun leap', '🌞', 7], ['Sun banner', '🚩', 14], ['Sunrise', '🌄', 15]],
  dz_mecha: [['Flying gears', '⚙️', 6], ['Magnet hands', '🧲', 8], ['Wind-up', '🔑', 10], ['Choo-choo train', '🚂', 15]],
  dz_dino: [['Bone boomerang', '🦴', 6], ['Tail spring', '🦘', 8], ['Big stomps', '👣', 10], ['Baby stampede', '🦖', 17]],
  dz_fairy: [['Pollen cloud', '🌼', 10], ['Tulip hop', '🌷', 8], ['Lullaby bells', '🔔', 14], ['Secret garden', '🌻', 17]],
  dz_pirate: [['Treasure toss', '💰', 8], ['Bathtub boat', '🛁', 7], ['Whirlpool', '🌀', 12], ["Kraken's hug", '🐙', 16]],
  dz_vampire: [['Tomato toss', '🍅', 6], ['Cape cocoon', '🧥', 11], ['Evening mist', '🌫️', 10], ['Midnight waltz', '🕯️', 16]],
  dz_snowman: [['Carrot darts', '🥕', 6], ['Sled ride', '🛷', 7], ['Snow angel', '👼', 11], ['Snow globe', '🔮', 16]],
};
const UNIFORMS = ['dz_army', 'dz_navy', 'dz_aodai', 'dz_aodai_man', 'dz_usa', 'dz_vietnam'];

function arena(extra: Partial<CombatTarget>[] = []) {
  const p = { x: 0, z: 0 }, effects: CombatEffect[] = [], hits: { id: string; amount: number; stun: number; critical: boolean }[] = [], statuses: { id: string; kind: string; d: number }[] = [];
  const targets: CombatTarget[] = [{ id: 'a', x: 0, z: 3, hp: 1e6, maxHp: 1e6, radius: .5, facing: Math.PI }, { id: 'b', x: 1.5, z: 5, hp: 1e6, maxHp: 1e6, radius: .5 }, { id: 'c', x: -1, z: 8, hp: 1e6, maxHp: 1e6, radius: .5 }, ...extra.map((e, i) => ({ id: 'x' + i, x: 0, z: 0, hp: 1e6, maxHp: 1e6, radius: .5, ...e }))];
  let facing = 0, healed = 0;
  const sim = new CombatSimulation({ position: () => p, facing: () => facing, face: a => { facing = a; }, targets: () => targets, weapon: () => ({ kind: 'fist' }), stats: () => ({ attack: 10, critChance: 0, maxHp: 100 }),
    move: (x, z) => { p.x += x; p.z += z; }, moveTarget: (tg, x, z) => { tg.x = x; tg.z = z; }, hit: (tg, h) => { hits.push({ id: tg.id, amount: h.amount, stun: h.stun, critical: h.critical }); return h.amount; },
    effect: e => effects.push(e), status: (tg, kind, d) => statuses.push({ id: tg.id, kind, d }), heal: f => { healed += f; } }, () => .5);
  const run = (seconds: number) => { for (let i = 0; i < seconds * 40; i++) sim.update(.025); };
  return { sim, p, effects, hits, statuses, targets, run, healed: () => healed };
}

test('all 17 disguises have exactly four skills, a kit entry, a description, a sound and an icon each', () => {
  assert.equal(Object.keys(DISGUISES).length, 17);
  for (const [id, d] of Object.entries(DISGUISES)) {
    assert.equal(d.skills.length, 4, id); assert.equal(DISGUISE_KITS[id]?.length, 4, id); assert.equal(DISGUISE_INFO[id]?.length, 4, id);
    d.skills.forEach((s, i) => { assert.ok(s.name && s.icon && s.cd > 0, `${id} ${i}`); assert.ok(skillDescription(i, { disguise: id }).length > 10); assert.ok(skillSound(i, id)); });
    assert.equal(new Set(d.skills.map(s => s.name)).size, 4, `${id} has four different skills`);
  }
});

test('the ten story costumes: names, icons and cooldowns, slot by slot, and a big fourth skill', () => {
  for (const [id, rows] of Object.entries(STORY)) {
    assert.deepEqual(DISGUISES[id].skills.map(s => [s.name, s.icon, s.cd]), rows, id);
    const cds = rows.map(r => r[2]); assert.ok(cds.every(cd => cd >= 5 && cd <= 18) && cds[3] >= 12 && cds[3] === Math.max(...cds), `${id} cooldowns ${cds}`);
  }
  const all = Object.values(DISGUISE_KITS).flat(); assert.equal(new Set(all).size, all.length, 'no two costumes share a skill');
  // Everything these ten do is a toy, a party trick or a bedtime thing.
  for (const id of Object.keys(STORY)) for (const text of [...DISGUISE_INFO[id], ...DISGUISES[id].skills.map(s => s.name)]) assert.doesNotMatch(text, /\b(blood|missile|rocket|bomb|devour|kill|gun|laser|sheep)/i, text);
});

test('the six uniforms have their own kits', () => {
  for (const id of UNIFORMS) {
    const cds = DISGUISES[id].skills.map(s => s.cd);
    assert.ok(cds.every(cd => cd >= 5 && cd <= 18), `${id} cooldowns ${cds}`);
    assert.ok(cds[3] >= 14 && cds[3] === Math.max(...cds), `${id}: slot 4 is the big one`);
  }
  // No real-weapon wording on the toy soldier.
  for (const text of [...DISGUISE_INFO.dz_army, ...DISGUISES.dz_army.skills.map(s => s.name)]) assert.doesNotMatch(text, /rifle|gun turret|rocket|grenade|missile|bullet/i, text);
});

test('every kit skill runs, resets cleanly, and each look it emits is drawn', () => {
  const fx = new DisguiseFx({ ground: () => 0, explorerAt: () => null }), seen = new Set<string>();
  for (const [id, kit] of Object.entries(DISGUISE_KITS)) kit.forEach((effect, slot) => {
    const a = arena(); assert.equal(a.sim.disguise(id, slot), true, `${id} ${effect}`); a.run(9);
    assert.ok(a.effects.length || a.hits.length || a.statuses.length || a.healed() > 0, `${id} ${effect} has an observable result`);
    for (const e of a.effects) { assert.ok(Number.isFinite(e.x) && Number.isFinite(e.z) && Number.isFinite(e.radius), `${id} ${effect}`); if (e.look) seen.add(e.look); }
    a.sim.reset(); assert.equal(a.sim.projectiles.length, 0); assert.equal(a.sim.allies.length, 0); assert.deepEqual(a.sim.statuses, {});
  });
  for (const look of seen) if (look !== 'shock') { assert.ok(LOOKS[look], look); assert.equal(fx.play({ look: look as CombatEffect['look'], kind: 'cast', x: 0, z: 0, radius: 3, color: '#ffffff' }), true, look); }
  for (const look of ['flare', 'parachute', 'whistle', 'ribbon', 'fan', 'lantern', 'kite', 'ink', 'dragondance', 'starshield', 'torch', 'firework', 'bamboo', 'drum', 'bigstar']) {
    assert.ok((DISGUISE_LOOKS as readonly string[]).includes(look)); assert.ok(seen.has(look), `${look} is emitted by its skill`);
  }
  // The summons have hit points and are drawn by their models.
  for (const kind of ['doll', 'lighthouse', 'sandbag'] as const) { const model = makeSummon(kind); assert.equal(model.name, 'summon-' + kind); }
  assert.equal(lookOf('cork'), 'cork');
});

test('tooltip numbers match the simulation: each "×N damage within R m" hits for ×N and draws an R m ring', () => {
  let checked = 0;
  for (const [id, list] of Object.entries(DISGUISE_INFO)) list.forEach((_, slot) => {
    const text = skillDescription(slot, { disguise: id });
    for (const [, dmg, r] of text.matchAll(/×([\d.]+) damage (?:each )?(?:within|in a) ([\d.]+) m/g)) {
      const a = arena([{ x: 4, z: 0 }, { x: -3, z: -3 }, { x: -2.5, z: 3 }]); a.sim.disguise(id, slot); a.run(9);
      const want = Math.round(10 * Number(dmg));
      assert.ok(a.hits.some(h => h.amount === want), `${id} ${slot}: no ×${dmg} hit (${[...new Set(a.hits.map(h => h.amount))]})`);
      assert.ok(a.effects.some(e => Math.abs(e.radius - Number(r)) < 1e-9), `${id} ${slot}: no ${r} m effect`);
      checked++;
    }
  });
  assert.ok(checked >= 17, `checked ${checked}`);
});

/** Hits of `a` that were `n` × attack 10, rounded. */
const blows = (a: ReturnType<typeof arena>, power: number, id?: string) => a.hits.filter(h => h.amount === Math.round(10 * power) && (!id || h.id === id)).length;
const cast = (id: string, slot: number, extra?: Partial<CombatTarget>[]) => { const a = arena(extra); assert.equal(a.sim.disguise(id, slot), true, `${id} ${slot}`); return a; };

test('superhero: the cape shields while it whirls, the plane carries, the punch flies in a line, the blocks fall one behind the other', () => {
  const whirl = cast('dz_superhero', 0); assert.equal(whirl.sim.statuses.invuln, 1.5); whirl.run(1.6); assert.equal(blows(whirl, .65, 'a'), 5); assert.equal(blows(whirl, .65, 'c'), 0, 'eight metres away');
  const plane = cast('dz_superhero', 1); plane.run(.8); assert.ok(Math.abs(plane.p.z - 14) < .01, `flew ${plane.p.z}`); assert.equal(blows(plane, 1.3, 'a'), 1);
  const pow = cast('dz_superhero', 2); assert.equal(pow.hits.length, 0, 'a short wind-up'); pow.run(.3); assert.deepEqual(pow.hits.map(h => [h.id, h.amount, h.stun]), [['a', 30, .8], ['b', 30, .8]]);
  const tower = cast('dz_superhero', 3); assert.equal(tower.sim.defenseBonus, 60); tower.run(2); assert.equal(tower.effects.filter(e => e.look === 'toyblock').length, 5); assert.ok(blows(tower, 2, 'c') >= 1, 'the fourth block reaches eight metres'); tower.run(4.1); assert.equal(tower.sim.defenseBonus, 0);
});

test('shadow ninja: cranes find their creature, the paper doll stays behind, the thread ties, the crescents share themselves out', () => {
  const cranes = cast('dz_ninja', 0); assert.equal(cranes.sim.projectiles.length, 6); cranes.run(2); assert.equal(blows(cranes, 1), 6, 'every crane arrives');
  const swap = cast('dz_ninja', 1); assert.equal(swap.sim.allies[0].kind, 'doll'); assert.deepEqual([swap.sim.allies[0].x, swap.sim.allies[0].z], [0, 0]); assert.equal(swap.sim.speedBonus, .3); swap.run(.3); assert.ok(Math.abs(swap.p.z - 7) < .01); assert.ok(swap.sim.statuses.stealth > 3, 'hidden');
  swap.sim.disguise('dz_ninja', 2); swap.run(.3); assert.equal(swap.hits[0].amount, Math.round(10 * 1.8 * 2.5), 'the first blow from hiding'); assert.equal(swap.hits[1].amount, 18, 'only the first');
  const thread = cast('dz_ninja', 2); thread.run(.3); assert.deepEqual(thread.hits.map(h => [h.amount, h.stun]), [[18, 1.8], [18, 1.8], [18, 1.8]]);
  const moon = cast('dz_ninja', 3); assert.ok(moon.sim.statuses.invuln > 1); moon.run(1.5); assert.equal(blows(moon, 1.7), 8);
  const empty = arena(); empty.targets.length = 0; assert.equal(empty.sim.disguise('dz_ninja', 2), false, 'nobody near: nothing is spent'); assert.equal(empty.sim.disguise('dz_ninja', 3), false);
});

test('archmage: stars circle, the page leaves ink behind, a creature hangs upside down, the constellation comes down last', () => {
  const stars = cast('dz_mage', 0); stars.run(6.1); assert.ok(blows(stars, .8, 'a') >= 4, `${blows(stars, .8, 'a')} hits`); assert.equal(blows(stars, .8, 'c'), 0);
  const s = orbit(0, 3, .5, DZ.orbitstars.spin, 2.8); assert.ok(Math.abs(Math.hypot(s.x, s.z) - 2.8) < 1e-9, 'the picture and the hit use one circle');
  const page = arena([{ x: 1, z: 0 }]); page.sim.disguise('dz_mage', 1); assert.ok(Math.abs(Math.hypot(page.p.x, page.p.z) - 8) < .01); assert.ok(page.sim.statuses.invuln >= .6); page.run(.7); assert.equal(blows(page, 1.2, 'x0'), 1, 'the ink lands where the page was turned'); assert.ok(page.statuses.some(t => t.id === 'x0' && t.kind === 'slow' && t.d === 3));
  const up = cast('dz_mage', 2); assert.ok(up.statuses.filter(t => t.kind === 'stun' && t.d === 2.5).length >= 2); assert.equal(blows(up, 2), 0); up.run(2.6); assert.ok(blows(up, 2) >= 2, 'they come down');
  const sky = cast('dz_mage', 3); sky.run(.9); assert.equal(sky.hits.length, 0); sky.run(.2); assert.equal(blows(sky, 4), 3); assert.equal(sky.hits[0].stun, 1.2);
});

test('sun knight: lance, leap, a banner to stand under, a sunrise that dazzles and heals', () => {
  const lance = cast('dz_knight', 0); lance.run(.2); assert.ok(blows(lance, 2.8, 'a') === 1 && blows(lance, 2.8, 'b') === 0, 'a narrow beam');
  const leap = cast('dz_knight', 1); leap.run(.6); assert.ok(Math.abs(leap.p.z - 8) < .01); assert.equal(blows(leap, 2.2, 'c'), 1); assert.equal(blows(leap, 2.2, 'a'), 0, 'only where it lands');
  const banner = cast('dz_knight', 2); banner.run(.1); assert.equal(banner.sim.defenseBonus, 60); banner.run(8); assert.ok(Math.abs(banner.healed() - 8 * .03) < 1e-9, `healed ${banner.healed()}`); assert.equal(banner.sim.defenseBonus, 0);
  const away = cast('dz_knight', 2); away.run(.1); away.p.z = 9; away.run(3); assert.ok(away.healed() < .07, 'only under the banner');
  const rise = cast('dz_knight', 3); rise.run(1.5); assert.equal(blows(rise, 1.3, 'a'), 4); assert.ok(rise.statuses.some(t => t.kind === 'blind' && t.d === 2.5)); assert.ok(Math.abs(rise.healed() - .12) < 1e-9);
});

test('battle robot: gears come back, magnets pull, the key winds up, the train circles', () => {
  const gears = cast('dz_mecha', 0); gears.run(2.5); assert.equal(blows(gears, 1.2, 'a'), 6, 'all three pass so near, out and home again'); assert.equal(gears.sim.projectiles.length, 0, 'caught');
  const magnet = cast('dz_mecha', 1); magnet.run(.3); assert.ok(Math.abs(Math.hypot(magnet.targets[0].x, magnet.targets[0].z) - 2.3) < .01, 'pulled close'); assert.equal(blows(magnet, 2.4), 3); assert.equal(magnet.hits[0].stun, 1.2);
  const key = cast('dz_mecha', 2); assert.equal(key.sim.speedBonus, .35); assert.equal(key.sim.defenseBonus, 60); key.run(1); assert.equal(key.hits[0].amount, Math.round(10 * .55 * 1.3), 'sparks, 30% stronger while wound up');
  const train = cast('dz_mecha', 3, [{ x: 4.2, z: 0 }]); assert.ok(Math.abs(train.healed() - .3) < 1e-9); train.run(6.1); assert.ok(blows(train, 1.3, 'x0') >= 2, 'met at every round');
});

test('tyrannosaur: bone, tail spring, three stomps, a stampede of little ones', () => {
  const bone = cast('dz_dino', 0); bone.run(2.5); assert.equal(blows(bone, 1.8, 'a'), 2);
  const tail = cast('dz_dino', 1); tail.run(.6); assert.ok(Math.abs(tail.p.z - 9) < .01); assert.equal(blows(tail, 1.8, 'c'), 1);
  const stomp = cast('dz_dino', 2); assert.ok(Math.abs(stomp.healed() - .12) < 1e-9); stomp.run(1.1); assert.deepEqual(stomp.hits.filter(h => h.id === 'a').map(h => [h.amount, h.stun]), [[10, 0], [10, 0], [10, 1.8]]);
  const herd = cast('dz_dino', 3); herd.run(3.6); assert.equal(blows(herd, 1.2, 'a'), 6); assert.equal(blows(herd, 1.2, 'c'), 6);
});

test('flower fairy: pollen, a tulip at each end of the hop, bells that put to sleep, a garden with sunflowers', () => {
  const pollen = cast('dz_fairy', 0); pollen.run(5.1); assert.equal(blows(pollen, .4, 'a'), 10); assert.ok(Math.abs(pollen.healed() - .3) < 1e-9, `healed ${pollen.healed()}`);
  const hop = cast('dz_fairy', 1, [{ x: 0, z: 1.5 }, { x: 1, z: 9 }]); hop.run(.6); assert.ok(blows(hop, 1.3, 'x0') === 1 && blows(hop, 1.3, 'x1') === 1);
  const bells = cast('dz_fairy', 2, [{ x: 2, z: 2, boss: true }]); assert.ok(bells.statuses.some(t => t.id === 'a' && t.kind === 'stun' && t.d === 4)); assert.ok(bells.statuses.some(t => t.id === 'x0' && t.kind === 'slow'), 'a boss is only drowsy'); assert.equal(bells.hits.length, 0, 'nobody is hurt'); assert.ok(Math.abs(bells.healed() - .15) < 1e-9);
  const garden = cast('dz_fairy', 3); garden.run(9); assert.ok(blows(garden, .5) >= 12, 'the sunflowers shoot by themselves'); assert.ok(Math.abs(garden.healed() - 16 * .045) < 1e-9, `healed ${garden.healed()}`);
});

test('pirate captain: treasure marks, the bathtub splashes, the whirlpool gathers, the kraken hugs', () => {
  const chest = cast('dz_pirate', 0); chest.run(.6); assert.equal(blows(chest, 2.5, 'a'), 1); assert.ok(chest.sim.marked.has('a')); chest.sim.disguise('dz_knight', 0); chest.run(.2); assert.equal(chest.hits.at(-1)!.amount >= 28, true); assert.ok(chest.hits.some(h => h.amount === 42), 'marked creatures take half as much again');
  const tub = cast('dz_pirate', 1); tub.run(.6); assert.equal(blows(tub, 1.8, 'a'), 1); assert.ok(tub.statuses.some(t => t.id === 'c' && t.kind === 'slow' && t.d === 2));
  const pool = cast('dz_pirate', 2); pool.run(3.8); assert.ok(pool.targets.slice(0, 2).every(t => Math.hypot(t.x, t.z - 3) < .6), 'gathered in the middle'); assert.equal(blows(pool, .5, 'a'), 7);
  const kraken = cast('dz_pirate', 3); kraken.run(2); assert.equal(kraken.effects.filter(e => e.look === 'tentacle').length, 6); assert.ok(blows(kraken, 1.5, 'a') >= 3); assert.ok(kraken.hits.every(h => h.stun === .8));
});

test('vampire count: tomatoes mend, the cape cocoon opens in roses, mist follows the walk, a waltz of eight beats', () => {
  const tomato = cast('dz_vampire', 0); tomato.run(1.2); assert.ok(blows(tomato, 1.7) >= 3); assert.ok(Math.abs(tomato.healed() - .06) < .0401 && tomato.healed() > .05, `healed ${tomato.healed()}: never more than 6% in one second`);
  const cape = cast('dz_vampire', 1); assert.equal(cape.sim.statuses.invuln, 1.6); assert.ok(Math.abs(cape.healed() - .2) < 1e-9); cape.run(1.7); assert.equal(blows(cape, 3, 'a'), 1);
  const mist = cast('dz_vampire', 2); assert.equal(mist.sim.speedBonus, .45); for (let i = 0; i < 40; i++) { mist.p.z = i * .12; mist.sim.update(.1); } assert.ok(mist.effects.filter(e => e.look === 'mist').length >= 9); assert.ok(blows(mist, .6, 'a') >= 3, 'the trail stings'); assert.ok(blows(mist, .6, 'a') <= 9, 'clouds that overlap do not add up');
  const waltz = cast('dz_vampire', 3); waltz.run(6.2); assert.equal(blows(waltz, 1, 'a'), 8); assert.ok(Math.abs(waltz.healed() - .24) < 1e-9);
});

test('snowman: carrots, a sled that leaves ice, a snow angel, a globe that bursts at the end', () => {
  const carrots = cast('dz_snowman', 0); assert.equal(carrots.sim.projectiles.length, 3); carrots.run(1); assert.equal(blows(carrots, 1.5, 'a'), 3, 'all three so near');
  const sled = arena([{ x: .5, z: 6 }]); sled.sim.disguise('dz_snowman', 1); sled.run(.6); assert.ok(Math.abs(sled.p.z - 11) < .01); sled.run(1); assert.ok(sled.statuses.some(t => t.id === 'x0' && t.kind === 'slow' && t.d === 1), 'the ice stays');
  const angel = cast('dz_snowman', 2); assert.equal(blows(angel, 1.4, 'a'), 1); assert.ok(angel.statuses.some(t => t.id === 'a' && t.kind === 'stun' && t.d === 2.5)); assert.ok(Math.abs(angel.healed() - .15) < 1e-9);
  const globe = cast('dz_snowman', 3); globe.run(3.9); assert.equal(blows(globe, 3), 0); globe.run(.2); assert.ok(blows(globe, 3, 'a') === 1 && blows(globe, .45, 'a') === 8);
});

test('uniform behaviours: cover, whistle, lighthouse, torch, flare', () => {
  const bag = arena(); bag.sim.disguise('dz_army', 1); assert.equal(bag.sim.defenseBonus, 60); bag.p.z = 5; assert.equal(bag.sim.defenseBonus, 0, 'cover only behind the sandbags');
  const whistle = arena(); whistle.sim.disguise('dz_navy', 2); assert.equal(whistle.statuses.filter(s => s.kind === 'stun' && s.d === 2.5).length, 3);
  const light = arena(); light.sim.disguise('dz_navy', 3); assert.equal(light.sim.allies[0].kind, 'lighthouse'); light.run(2.1); for (const id of ['a', 'b', 'c']) assert.ok(light.hits.some(h => h.id === id), `beam swept over ${id}`);
  assert.ok(light.statuses.some(s => s.kind === 'blind'));
  const torch = arena(); torch.sim.disguise('dz_usa', 2); assert.ok(torch.healed() > 0); torch.sim.disguise('dz_army', 0); torch.run(1); assert.ok(torch.hits.some(h => h.amount === Math.round(10 * 1.2 * 1.3)), 'the torch adds 30% damage');
  const flare = arena(); flare.sim.disguise('dz_army', 2); flare.run(.6); assert.ok(flare.sim.marked.has('a')); assert.ok(flare.statuses.some(s => s.id === 'a' && s.kind === 'blind' && s.d === 4));
});

test('every description reads in Vietnamese', () => {
  setLanguage('vi');
  try { for (const [id, list] of Object.entries(DISGUISE_INFO)) list.forEach((_, i) => { const text = skillDescription(i, { disguise: id }); assert.doesNotMatch(text, /\b(damage|enemies|enemy|within|seconds?|ahead)\b/, `${id} ${i}: ${text}`); assert.notEqual(t(DISGUISES[id].skills[i].name), DISGUISES[id].skills[i].name, `${id} ${i} name`); }); }
  finally { setLanguage('en'); }
});
