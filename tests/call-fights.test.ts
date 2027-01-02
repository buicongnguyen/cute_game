// Friends who come when called (src/story/call-rules.ts) never make a fight harder: a small part of the comparison that
// CALLS=1 node --experimental-strip-types promo/fight-sim.mts prints for every boss.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CALL_FIGHTS, callFight } from '../promo/fight-sim.mts';
import { CALL } from '../src/story/call-rules.ts';

/** Seed 7: two friends strike the bear while it is on its knees, where every blow counts for a quarter more. */
const SEEDS = [1, 2, 7], mean = (list: number[]) => list.reduce((a, n) => a + n, 0) / list.length;
for (const boss of ['treant', 'bear']) test(`calling friends makes the fight with the ${boss} no longer and no harder`, () => {
  const alone = SEEDS.map(seed => callFight(boss, 'single', seed)), helped = SEEDS.map(seed => callFight(boss, 'single', seed, CALL_FIGHTS[boss].calls));
  for (const r of helped) {
    assert.ok(r.won); assert.ok(Object.values(r.called!).some(n => n > 0), 'somebody came'); assert.ok(r.friends! > 0);
    assert.ok(r.friends! <= CALL.cap + 1e-9, `friends took ${(r.friends! * 100).toFixed(1)}% of the boss, at most ${CALL.cap * 100}%`); assert.equal(r.friendWon, false, 'the last blow is the player\'s');
  }
  const seconds = [alone, helped].map(l => mean(l.map(r => r.seconds))), taken = [alone, helped].map(l => mean(l.map(r => r.taken)));
  assert.ok(seconds[1] <= seconds[0], `${seconds[0].toFixed(1)} s alone, ${seconds[1].toFixed(1)} s with friends`);
  assert.ok(taken[1] <= taken[0] + Math.max(.1, taken[0] * .05), `${taken[0].toFixed(2)} of full health lost alone, ${taken[1].toFixed(2)} with friends`);
});
test('a friend who strikes alone never ends a fight', () => {
  // Barley at the treant: in these fights her hay comes when it is on its knees and nearly beaten.
  for (const seed of [6, 8]) assert.equal(callFight('treant', 'single', seed, ['clover']).friendWon, false);
});
