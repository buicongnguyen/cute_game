// Friends who come when they are called (src/story/call-rules.ts): who can come, how often, how much it is worth, and every word of it in both languages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../src/model.ts';
import { ENEMY_TYPES } from '../src/enemy-types.ts';
import { newTale } from '../src/tale-save.ts';
import { BIGS, CALL, SMALLS, Turns, bigs, holdOf, smalls } from '../src/story/call-rules.ts';
import { GROVES, GROWN, setGrove } from '../src/story/grove-rules.ts';
import { BIG_LINES, CAGE_LINES, CATCH_LINE, DODGED, GROVE_WORDS, LESSON_LINE, SIZE_NAMES, SMALL_LINES, WORDS } from '../src/story/call-lines.ts';
import VI from '../src/features-vi/calls.ts';
import VI_LAND from '../src/features-vi/land.ts';
import VI_STORY from '../src/features-vi/story.ts';
import { VI_PACK } from '../src/locales/vi-pack.ts';

const friend = (id: string, home = true) => ({ id, role: 'cook', home, gear: {}, since: 0, jobs: 0 }) as unknown as NonNullable<M.SaveState['friends']>[number];
const source = (file: string) => readFileSync(new URL(`../src/story/${file}`, import.meta.url), 'utf8');

test('who can come follows from the save: nobody at first, every friend at home, every big one that was calmed', () => {
  const s = M.newGame(); s.friends = []; assert.deepEqual([smalls(s), bigs(s)], [[], []]);
  s.friends = [friend('pepper'), friend('sprout', false)]; assert.deepEqual(smalls(s), ['pepper'], 'who still walks home does not come');
  s.friends = [friend('clover'), friend('sprout'), friend('pepper')]; assert.deepEqual(smalls(s), ['pepper', 'sprout', 'clover']);
  s.bosses = ['home:bear', 'toy:robot', 'home:treant', 'home:titan_turtle', 'nowhere:robot']; assert.deepEqual(bigs(s), ['bear', 'robot', 'treant'], 'in the order they were won');
  for (const [type, b] of Object.entries(BIGS)) { assert.equal(ENEMY_TYPES[type]?.name, b.name, type); assert.equal(ENEMY_TYPES[type].boss, true, type); }
  assert.deepEqual(Object.values(GROVES).map(g => g.boss).sort(), Object.keys(BIGS).sort(), 'every big friend has a place of its own');
});

test('a big friend holds a boss longer, the further its place has grown', () => {
  const s = M.newGame(); s.tale = newTale(); const seen = [holdOf(s, 'bear')]; for (let n = 1; n <= GROWN; n++) { setGrove(s, 'canyon', n); seen.push(holdOf(s, 'bear')); }
  assert.deepEqual(seen, [...CALL.hold]); assert.equal(holdOf(s, 'treant'), CALL.hold[0]); assert.equal(s.tale.notes.filter(n => n.startsWith('grove:canyon:')).length, 1, 'one note, replaced');
});

test('small friends take turns and rest; Pepper comes first when the explorer is hungry', () => {
  const t = new Turns(), all = [...SMALLS]; assert.equal(t.wait, 0); t.facing('boss-1'); assert.equal(t.wait, CALL.first, 'the player begins the fight'); t.tick(CALL.first); assert.equal(t.wait, 0);
  const came: string[] = []; for (let i = 0; i < 6; i++) { const id = t.next(all, 1)!; came.push(id); t.came(id); assert.equal(t.wait, CALL.rest); t.tick(CALL.rest); }
  assert.deepEqual(came, [...all, ...all]); assert.equal(t.next(all, CALL.hungry - .01), 'pepper'); assert.equal(t.next(['sprout'], .1), 'sprout'); assert.equal(t.next([], 1), null);
  t.came('pepper'); t.facing(null); assert.ok(t.wait <= CALL.idle, 'a long rest ends with the fight'); t.facing('boss-2'); t.tick(CALL.first); assert.equal(t.wait, 0, 'and a new fight starts with a friend ready');
});

test('a big friend comes once in a fight, at half the health, and never against itself', () => {
  const t = new Turns(), won = ['treant', 'bear', 'robot']; assert.equal(t.big(won, 'croc', .1), null, 'no boss fight'); t.facing('a'); assert.equal(t.big(won, 'croc', .4), null, 'not in the first seconds'); t.tick(CALL.first);
  assert.equal(t.big(won, 'croc', .51), null); assert.equal(t.big(won, 'croc', .5), 'robot', 'the newest first'); assert.equal(t.big(won, 'robot', .5), 'bear'); assert.equal(t.big(['robot'], 'robot', .1), null); assert.equal(t.big([], 'croc', .1), null);
  t.came('robot'); assert.equal(t.big(won, 'croc', .1), null, 'once'); t.facing('b'); t.tick(CALL.first); assert.equal(t.big(won, 'croc', .5), 'bear', 'then whoever has waited longest');
  assert.equal(t.catches(), true); assert.equal(t.catches(), false, 'caught once'); t.facing('c'); assert.equal(t.catches(), true); t.facing(null); assert.equal(t.catches(), false);
});

test('friends take at most their part of a boss and never the last blow', () => {
  const t = new Turns(), max = 1000; assert.equal(t.blow(.06, 500, max), 0, 'no fight, no blow'); t.facing('a'); let hp = max * .5, dealt = 0;
  for (let i = 0; i < 9; i++) { const n = t.blow(CALL.slam, hp, max); hp -= n; dealt += n; } assert.ok(Math.abs(dealt - CALL.cap * max) < 1e-6, `${dealt}`);
  t.facing('b'); assert.equal(t.blow(CALL.slam, 12, max), 11); assert.equal(t.blow(CALL.slam, 1, max), 0, 'the last blow is the player\'s');
});

test('every word is there in Vietnamese, and short enough for a bubble in a fight', () => {
  const vi: Record<string, string> = { ...VI_PACK, ...VI_STORY, ...VI_LAND, ...VI }, bubbles = [...SMALLS.flatMap(id => [...SMALL_LINES[id].come, SMALL_LINES[id].go, SMALL_LINES[id].idle]), ...DODGED, ...Object.values(BIG_LINES), ...Object.values(CAGE_LINES), CATCH_LINE, LESSON_LINE];
  const said = new Set<string>([...bubbles, ...SMALLS.flatMap(id => [SMALL_LINES[id].hit, SMALL_LINES[id].does]), ...WORDS, ...Object.values(GROVE_WORDS).flat(), ...SIZE_NAMES, ...Object.values(BIGS).map(b => b.name)]);
  for (const file of ['calls.ts', 'groves.ts']) for (const m of source(file).matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)) said.add(m[1].replaceAll("\\'", "'"));
  for (const name of ['Plant the seed', 'Pick its presents', 'Feed the tree', 'Visit the tree', 'A PLACE OF YOURS', 'A PRESENT FROM {name}', 'A glowing seed', 'BOOM!', 'Mushroom Forest', 'Redrock Canyon', 'Chomper Swamp', 'Blue Lake Meadow']) said.add(name);
  assert.deepEqual([...said].filter(x => !vi[x]), [], 'no Vietnamese for these'); assert.deepEqual(Object.keys(VI).filter(k => !said.has(k)), [], 'translated, but said nowhere');
  for (const line of bubbles) { assert.ok(line.length <= 56, `${line.length}: ${line}`); assert.ok(vi[line].length <= 62, `${vi[line].length}: ${vi[line]}`); }
  for (const [en, text] of Object.entries(VI)) assert.deepEqual((text.match(/\{\w+\}/g) ?? []).sort(), (en.match(/\{\w+\}/g) ?? []).sort(), en);
  assert.deepEqual(Object.keys(BIG_LINES).sort(), Object.keys(BIGS).sort());
});
