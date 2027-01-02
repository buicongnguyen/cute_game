import test from 'node:test';
import assert from 'node:assert/strict';
import { SCRIPT, AFTER_DEFEAT, OLD_NEWS, type Line } from '../src/story/lines.ts';
import { HAPPY, TURNS, WORRIED, moodOf } from '../src/story/moods.ts';
import { tellSpot } from '../src/friend-crew.ts';

const said = [...Object.values(SCRIPT).flat().filter((x): x is Line => Array.isArray(x)).map(l => l[1]), ...AFTER_DEFEAT, OLD_NEWS];

test('moods: every scene named is a real one, in one list only, and every turn begins exactly one line', () => {
  for (const id of [...WORRIED, ...HAPPY]) assert.ok(id in SCRIPT, id);
  for (const id of WORRIED) assert.ok(!HAPPY.has(id), id);
  for (const [begins] of TURNS) assert.equal(said.filter(text => text.startsWith(begins)).length, 1, begins);
});

test('moods: bad news worries, good news delights, the rest is calm', () => {
  assert.equal(moodOf('barley-missing', 'One chair is still empty.'), 'worry');
  assert.equal(moodOf('sprout-free', 'Free! Thank you, boss!'), 'joy');
  assert.equal(moodOf('weapon', 'First, something to hold.'), 'calm');
  assert.equal(moodOf(null, 'Anything else.'), 'calm');
  assert.equal(moodOf('count', 'Then it is simple. You do not let a child cry'), 'calm');
});

test('a friend with something to tell stands beside the explorer, on the side it comes from, never in front or behind', () => {
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, hero = { x: 3, z: -2 }, from = { x: hero.x + Math.sin(a) * 9, z: hero.z + Math.cos(a) * 9 }, at = tellSpot(hero, from);
    assert.ok(Math.abs(Math.hypot(at.x - hero.x, at.z - hero.z) - 1.55) < 1e-6); assert.ok(Math.abs(at.x - hero.x) > 1.3);
    if (Math.abs(from.x - hero.x) > .01) assert.equal(Math.sign(at.x - hero.x), Math.sign(from.x - hero.x));
  }
});
