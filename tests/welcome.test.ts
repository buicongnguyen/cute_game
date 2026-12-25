import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.ts';
import * as F from '../src/friends.ts';
import { applyGameAction } from '../src/actions.ts';
import { slotKey, PROFILE_SLOTS } from '../src/profiles.ts';

test('a new game offers the welcome: Pepper joins, and the 10,000 energy only if taken', () => {
  const a = M.newGame(), b = M.newGame();
  assert.equal(a.welcome, 'pending');
  assert.equal(applyGameAction(a, { type: 'welcomeStart', payload: { take: true } }), true);
  assert.equal(a.energy, 10_000); assert.equal(a.welcome, 'done');
  const pepper = F.friendOf(a, 'pepper')!; assert.ok(pepper.home && pepper.role === 'cook');
  assert.equal(applyGameAction(b, { type: 'welcomeStart', payload: { take: false } }), true);
  assert.equal(b.energy, 0); assert.ok(F.friendOf(b, 'pepper'));
  assert.throws(() => applyGameAction(a, { type: 'welcomeStart', payload: { take: true } }), 'only once');
  assert.equal(a.energy, 10_000);
});

test('saves from before the welcome never see it; the offer survives a save round trip while pending', () => {
  const old = JSON.parse(JSON.stringify(M.newGame())); delete old.welcome;
  assert.equal(M.parseSave(JSON.stringify(old))!.welcome, 'done');
  assert.equal(M.parseSave(JSON.stringify(M.newGame()))!.welcome, 'pending');
});

test('three profile slots; the first keeps the original save key', () => {
  assert.equal(PROFILE_SLOTS, 3); assert.equal(slotKey(0), M.SAVE_KEY);
  assert.equal(new Set([0, 1, 2].map(slotKey)).size, 3);
});

test('a new explorer is a tall girl; helpers are girls who start small and grow with time and jobs', async () => {
  const s = M.newGame(); assert.equal(s.looks!.style, 'girl-tall-none-bare'); assert.deepEqual(s.looks!.owned, ['tall']);
  assert.equal(M.parseSave(JSON.stringify(s))!.looks!.style, 'girl-tall-none-bare');
  const old = JSON.parse(JSON.stringify(s)); delete old.looks; assert.equal(M.parseSave(JSON.stringify(old))!.looks, undefined, 'older saves keep the default hero');
  F.welcomeStart(s, false); const p = F.friendOf(s, 'pepper')!; assert.equal(p.look, 'girl-chibi-none-bare'); assert.equal(F.friendStage(p), 0);
  const { friendHeight } = await import('../src/growth.ts'); assert.ok(friendHeight(0) < friendHeight(1) && friendHeight(1) < friendHeight(2));
  s.bosses = ['home:treant']; assert.ok(F.rescue(s, 'sprout')); assert.equal(F.friendOf(s, 'sprout')!.look, 'girl-chibi-none-bare');
});

test('a uniform in the outfit slot brings its own fighting skill in place of the weapon special', async () => {
  const { UNIFORM_SPECIAL } = await import('../src/uniform-skills.ts'); const { SPECIALS } = await import('../src/combat.ts');
  const s = M.newGame(); assert.equal(M.weaponStats(s).special, 'fist');
  for (const [outfit, special] of Object.entries(UNIFORM_SPECIAL)) {
    assert.ok(M.ITEMS[outfit] && SPECIALS[special], outfit);
    s.gear.outfit = outfit; assert.equal(M.weaponStats(s).special, special, outfit);
    s.gear.disguise = 'dz_ninja'; assert.notEqual(M.weaponStats(s).special, special, 'a disguise has its own skills'); delete s.gear.disguise;
  }
  assert.equal(Object.keys(UNIFORM_SPECIAL).length, 6);
  delete s.gear.outfit; assert.equal(M.weaponStats(s).special, 'fist');
});

test('the gift is no offer at the start any more: Pepper brings it after the first harvest (FIX-PLAN 4.6)', async () => {
  const { readFileSync } = await import('node:fs');
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /welcomeDialog|settleWelcome|welcome-take|welcome-pass/, 'no lottery dialog at the start');
  assert.match(main, /if\(gift&&state\.welcome==='done'&&type\.startsWith\('harvest'\)&&!world\.story\?\.tells\('gift'\)\)pepperGift\(\);/, 'her thank-you follows the harvest that settled it');
  assert.equal(F.WELCOME_ENERGY, 10_000);
  const { TESTER_ENERGY } = await import('../src/tester.ts'); assert.equal(TESTER_ENERGY, 1_000_000, 'the tester gift is untouched');
});

// ---- AAA-PLAN WP24: "1 day in a row" ----
test('the check-in streak reads "1 day in a row" and "5 days in a row", in the Journal and on the welcome-back card', async () => {
  const P = await import('../src/progression.ts'), { readFileSync } = await import('node:fs');
  assert.equal(P.streakText(1), '1 day in a row'); assert.equal(P.streakText(2), '2 days in a row'); assert.equal(P.streakText(5), '5 days in a row'); assert.equal(P.streakText(0), '0 days in a row');
  const now = Date.now(), s = M.newGame(), login = () => P.progressEntries(s, 'daily', now).find(e => e.id.endsWith(':login'))!;
  assert.equal(P.claimProgress(s, 'daily', login().id, now), true); assert.equal(s.progression.login.streak, 1); assert.equal(login().description, '1 day in a row');
  s.progression.login.streak = 12; assert.equal(login().description, '12 days in a row');
  const card = readFileSync(new URL('../src/welcome-back.ts', import.meta.url), 'utf8');
  assert.ok(card.includes('<b>$' + '{e(streakText(f.streak))}</b>'), 'the card uses the same words');
  for (const file of ['../src/welcome-back.ts', '../src/progression.ts']) assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /consecutive days/);
  // Vietnamese has no plural: both phrases read naturally, and the old key is gone.
  const { VI_GAMEPLAY } = await import('../src/locales/vi-gameplay.ts');
  assert.equal(VI_GAMEPLAY['{count} days in a row'], '{count} ngày liên tiếp'); assert.equal(VI_GAMEPLAY['1 day in a row'], '1 ngày liên tiếp'); assert.equal(VI_GAMEPLAY['{count} consecutive days'], undefined);
});
test('News tells the truth about the Greenhouse: planned, not in progress (English and Vietnamese)', async () => {
  const { readFileSync } = await import('node:fs');
  const news = JSON.parse(readFileSync(new URL('../public/news.json', import.meta.url), 'utf8')), g = news.upcoming.find((e: { id: string }) => e.id === 'soon-greenhouse');
  assert.deepEqual(g.status, { en: 'Planned', vi: 'Dự kiến' });
  for (const e of news.upcoming) assert.notEqual(e.status.en, 'In progress', e.id + ': nothing on the list is being built this round');
});
