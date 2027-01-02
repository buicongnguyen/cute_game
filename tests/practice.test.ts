import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.ts';
import * as P from '../src/practice-rules.ts';
import { applyGameAction } from '../src/actions.ts';
import { skillCooldown, skillLevel, skillLevels } from '../src/upgrades.ts';
import { BASE_SKILLS } from '../src/combat.ts';
import { MOVE_SKILLS } from '../src/moves.ts';
import { YARD, inSafeZone, keepsOff, ownGround } from '../src/safe-zone.ts';
import { HOME } from '../src/maps/home.ts';
import { HOME_CREATURES } from '../src/maps/home-spawns.ts';
import { LAND_SPOTS } from '../src/land-save.ts';
import { EXERCISES, LEAD, beatTimes, reach } from '../src/practice/exercises.ts';
import { Round, WINDOW } from '../src/practice/beat.ts';
import { EYE_H, EYE_W, MotionEye, SHAKEN, ZONE_SHARE } from '../src/practice/motion.ts';

const NOON = 20_000 * 86_400_000 + 43_200_000, MIN = 60_000;
const act = (s: M.SaveState, index: number, score: number, now: number) => applyGameAction(s, { type: 'practiceDone', payload: { index, score } }, { now, random: () => .5 }) as P.PracticeResult;

test('a good first round gives the first level of the skill that was trained, and only of that one', () => {
  const s = M.newGame('A', M.COLORS[0]), energy = s.energy, got = act(s, 2, 15, NOON);
  assert.equal(got.up, true); assert.equal(got.level, 1); assert.deepEqual(skillLevels(s), [0, 0, 1, 0]); assert.equal(got.points, 30, 'the first rounds of a day count double'); assert.equal(P.practicePoints(s, 2), 10, 'what is left over starts the next bar');
  assert.equal(s.energy, energy, 'for nothing'); assert.equal(skillLevel(s, 2), 1); assert.ok(M.attack(s, NOON + 1000) > M.attack(s, NOON + 10 * MIN), 'and warm muscles hit harder for a while');
});

test('three rounds a day count double, and the next day three more', () => {
  const s = M.newGame('A', M.COLORS[0]); s.skillLevels = [2, 2, 2, 2]; const points = [0, 1, 2, 3].map(i => act(s, i, 10, NOON + i * MIN).points);
  assert.deepEqual(points, [20, 20, 20, 10]); assert.equal(P.freshRounds(s, NOON + 9 * MIN), 0); assert.equal(P.freshRounds(s, NOON + 24 * 60 * MIN), 3); assert.equal(act(s, 0, 10, NOON + 24 * 60 * MIN).points, 20);
});

test('training never goes past the highest level, and the bench and the yard share the levels', () => {
  const s = M.newGame('A', M.COLORS[0]); let rounds = 0, now = NOON; while (skillLevel(s, 0) < 5 && rounds < 200) { now += MIN; act(s, 0, 20, now); rounds++; }
  assert.equal(skillLevel(s, 0), 5); assert.ok(rounds > 20 && rounds < 40, `a perfect player needs ${rounds} rounds for all five levels`);
  const more = act(s, 0, 20, now + MIN); assert.equal(more.up, false); assert.equal(more.points, 0); assert.equal(more.need, 0); assert.equal(skillLevel(s, 0), 5); assert.ok(skillCooldown(s, 1, 4, false) === 4, 'the other skills stay as they were');
});

test('a round is refused when it is too quick, impossible, or not at home; a refused one changes nothing', () => {
  const s = M.newGame('A', M.COLORS[0]); act(s, 0, 9, NOON); const before = JSON.stringify(s);
  assert.throws(() => act(s, 1, 20, NOON + P.ROUND_MS - 1), /breath/); for (const [index, score] of [[4, 10], [0, 21]]) assert.throws(() => act(s, index, score, NOON + MIN)); for (const bad of [-1, 2.5, NaN]) assert.throws(() => act(s, 0, bad, NOON + MIN));
  assert.equal(JSON.stringify(s), before); s.planet = 'forest' as M.PlanetId; assert.throws(() => act(s, 0, 10, NOON + MIN)); s.planet = 'home'; assert.ok(act(s, 0, 10, NOON - 5 * MIN), 'a clock set back does not lock the yard');
});

test('the record survives a reload; a broken one is cleaned, and an old save has none', () => {
  const s = M.newGame('A', M.COLORS[0]); act(s, 3, 12, Date.now() - MIN); const back = M.parseSave(JSON.stringify(s))!; assert.deepEqual(back.practice, s.practice); assert.deepEqual(back.skillLevels, s.skillLevels);
  const bad = { ...JSON.parse(JSON.stringify(s)), practice: { p: [1e9, -4, 'x'], b: [99, 3.5], d: 1e12, n: -1, t: 9e15 } }, clean = M.parseSave(JSON.stringify(bad))!.practice!;
  assert.deepEqual(clean.p, [280, 0, 0, 0]); assert.deepEqual(clean.b, [20, 0, 0, 0]); assert.ok(clean.t! <= Date.now()); assert.equal(M.parseSave(JSON.stringify(M.newGame('B', M.COLORS[0])))!.practice, undefined);
});

test('the yard is safe ground for everybody at home, clear of the land the trees can win and of every creature', () => {
  assert.ok(inSafeZone(YARD, 'home')); assert.ok(!inSafeZone(YARD, 'forest')); assert.ok(!inSafeZone({ x: YARD.x, z: YARD.z - YARD.r - 1 }, 'home'));
  ownGround.push(YARD); try { assert.equal(keepsOff({ x: YARD.x, z: YARD.z - 9 }, { x: YARD.x, z: YARD.z - 5 }), false); } finally { ownGround.length = 0; }
  const place = HOME.places.find(p => p.id === 'practice-yard')!; assert.deepEqual([place.x, place.z, place.r], [YARD.x, YARD.z, YARD.r]);
  for (const [x, z, sizes] of Object.values(LAND_SPOTS)) assert.ok(Math.hypot(x - YARD.x, z - YARD.z) > sizes.at(-1)! + YARD.r, 'no land grows into it');
  for (const [index, type, x, z] of HOME_CREATURES) assert.ok(Math.hypot(x - YARD.x, z - YARD.z) > YARD.r + 4, `${type} ${index} lives beside the yard`);
  for (const e of EXERCISES) assert.ok(Math.hypot(...e.at) < YARD.r - 1.5, 'every mat lies inside');
});

test('each exercise trains the skill in its slot, by the name the game gives it', () => {
  for (let i = 0; i < 3; i++) { assert.equal(EXERCISES[i].skill, BASE_SKILLS[i].name); assert.equal(EXERCISES[i].skillIcon, BASE_SKILLS[i].icon); assert.equal(EXERCISES[i].skill, MOVE_SKILLS[i].name); }
  for (const e of EXERCISES) { const beats = beatTimes(e.pace, P.BEATS); assert.ok(beats.at(-1)! * 1000 > P.ROUND_MS, 'a real round is never refused as too quick'); assert.ok(Math.abs(beats[0] - e.pace[0] * (LEAD + 1)) < 1e-9); beats.forEach((b, i) => { if (i > 1) assert.ok(b - beats[i - 1] <= beats[i - 1] - beats[i - 2] + 1e-9, 'it gets quicker, never slower'); }); assert.ok(beats.at(-1)! - beats.at(-2)! > WINDOW.button.good * 1.9, 'two beats never claim the same press'); assert.ok(e.camPace[1] > WINDOW.camera.good * 1.5); }
});

test('presses are judged by the nearest open beat; a press too many costs nothing, a missed beat ends the row', () => {
  const r = new Round([1, 2, 3, 4]); assert.equal(r.hit(.5), null); assert.deepEqual(r.hit(1.05), { beat: 0, grade: 'perfect' }); assert.equal(r.hit(1.1), null, 'one beat, one press'); assert.deepEqual(r.hit(1.8), { beat: 1, grade: 'good' }); assert.equal(r.streak, 2);
  assert.deepEqual(r.pass(3.1), []); assert.deepEqual(r.pass(3.3), [2]); assert.equal(r.streak, 0); assert.equal(r.best, 2); assert.equal(r.done, false); r.hit(4); assert.equal(r.done, true); assert.equal(r.score, 3);
  const perfect = new Round(beatTimes(EXERCISES[0].pace, P.BEATS)); for (const b of perfect.beats) perfect.hit(b); assert.equal(perfect.score, P.BEATS);
});

test('a repetition is out at once and back before the next beat', () => { for (const gap of [.46, .78, 1.05]) { assert.equal(reach(-1, gap), 0); assert.ok(reach(.13, gap) > .9); assert.ok(reach(gap * .95, gap) < .02); } });

test("the camera's eye sees a movement where it is, and is not fooled by light or a shaken camera", () => {
  const frame = (fill: (x: number, y: number) => number) => { const out = new Uint8ClampedArray(EYE_W * EYE_H * 4); for (let y = 0; y < EYE_H; y++) for (let x = 0; x < EYE_W; x++) { const v = fill(x / EYE_W, y / EYE_H), i = (y * EYE_W + x) * 4; out[i] = out[i + 1] = out[i + 2] = v; out[i + 3] = 255; } return out; };
  const room = (x: number, y: number) => 90 + 40 * Math.sin(x * 9) * Math.cos(y * 7), [left, right] = EXERCISES[0].zones[0], eye = new MotionEye(); eye.feed(frame(room)); assert.equal(eye.share, 0, 'the first picture has nothing to compare with');
  eye.feed(frame((x, y) => x < .3 && y < .35 ? 230 : room(x, y))); assert.ok(eye.in(left) > ZONE_SHARE, 'a hand in the left corner'); assert.equal(eye.in(right), 0, 'and none in the right one');
  const light = new MotionEye(); light.feed(frame(room)); light.feed(frame((x, y) => room(x, y) + 60)); assert.ok(light.in(left) < ZONE_SHARE, 'a lamp is no movement'); light.feed(frame((x, y) => room(x, y) + 60 + (Math.round(x * 48) % 2 ? 6 : -6))); assert.ok(light.in(left) < ZONE_SHARE, 'nor is a grainy picture');
  const shaken = new MotionEye(); shaken.feed(frame((x, y) => (Math.round(x * 12) + Math.round(y * 9)) % 2 ? 220 : 30)); shaken.feed(frame((x, y) => (Math.round(x * 12) + Math.round(y * 9)) % 2 ? 30 : 220)); assert.ok(shaken.share > SHAKEN); assert.equal(shaken.in(left), 0);
});
