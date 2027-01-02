/**
 * The story in play (docs/REDESIGN.md, phase 2): the rules of src/story/ on the page, after Start and in solo play.
 * - The main tracker shows the deed, its pointer leads there, and the maps carry a star (seam.ts, asked by main.ts).
 * - Scenes wait for a quiet moment and are spoken on the talk bar; Settings can send them to News instead.
 * - What there is to see of it (Nib, the pages, the films) is stage.ts, a chunk of its own.
 * - The guardians keep their wounds, rest once calmed and can be asked for a friendly match (story/calm.ts).
 * - A finished deed is paid through the game's own `change`, so levels, saving and the HUD follow.
 * The save is only ever changed in here through `s.story.change`.
 */
import type { GameServices } from '../game-services.ts';
import type { Entity, Enemy } from '../world.ts';
import { FRIEND_IDS, type Friend, type FriendId } from '../friends-state.ts';
import type { SaveState } from '../model.ts';
import type { StoryGoal } from './seam.ts';
import type { Stage } from './stage.ts';
import { addSettingsRow } from '../settings-extras.ts';
import { inFight } from '../fight-state.ts';
import { AFTER_DEFEAT, CALLS, OLD_NEWS, REMATCH, SCRIPT, SPEAKERS, VISITS, type Line, type SceneId } from './lines.ts';
import { dayLine, today } from './days.ts';
import { moodOf } from './moods.ts';
import type { Mood } from '../assets.ts';
import { Feast } from './feast.ts';
import { CHAPTER_NAMES, CROPS_FOR_MEAL, DEEDS, ENDING, advance, beaten, chapterOpen, deedProgress, deedTarget, due, keepTale, landingLevels, leadDeed, makeMeal, mealWanted, openTale, placesOnMap, storyDeed, soonRipe, talk, taleKey, visit, waitsFor, warmBeds, type DeedDone, type Speaker } from './deeds.ts';
import { SceneQueue, CALL_EVERY_S, isFilm, owedScenes, pickCall, sceneFor, scenesAfter, scenesFor, type Page } from './scenes.ts';
import { gifted, isGuardian } from './guardians.ts';
import { Guardians, GUARDIAN_ICON } from './calm.ts';
import { mountTalkBar } from './talk-bar.ts';
import { GUARDIANS, REGIONS, isWarm, type Region } from '../warmth.ts';
import { LAND_SPOTS, type LandId } from '../land-save.ts';

const ICONS: Record<Speaker, string> = { story: '🔥', pepper: '🍳', sprout: '🌱', clover: '🐄', nib: '🧦', wick: '🕯️', bo: '🌙', ...GUARDIAN_ICON } as Record<Speaker, string>;
/** The friend each cage holds, by the guardian beside it. */
const HELD = { treant: 'sprout', bear: 'clover' } as const;
/** The approach to a guardian is spoken this far out, before it wakes; until it is said (or this many seconds passed) it sees only this far. */
const HAIL = { from: 25, sight: 6.5, seconds: 14 } as const;
const REGION_NAMES = { forest: 'Mushroom Forest', canyon: 'Redrock Canyon', swamp: 'Chomper Swamp', meadow: 'Blue Lake Meadow' } as const;
/** The banner of a guardian's place once it is calm. */
const CALM_HINTS: Readonly<Record<string, readonly [Region, string]>> = {
  'sprout-hollow': ['forest', 'The Ancient Treant rests here, warm at last'], 'bear-den': ['canyon', 'King Bear sleeps here, warm at last'],
  'croc-lagoon': ['swamp', 'The Crocodile King has his hot bath back'], 'mushroom-court': ['meadow', 'The Mushroom King takes his hat off to you'],
};
/** A friend at home says the day's line this near (m). */
const DAY_NEAR = 3.4;
const esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function mount(s: GameServices) {
  const w = s.world, g = s.story, { rules } = g, t = s.t, hud = document.querySelector<HTMLElement>('#hud'); if (!hud) return;
  placesOnMap(s.home.homeMap().data.places.map(p => p.id)); landingLevels(id => rules.PLANETS[id].level);
  const save = () => s.state(), at = () => ({ online: !g.solo(), mode: document.body.classList.contains('in-mode') });
  /** The story is told: solo, on the player's own save. */
  const told = () => g.solo() && w.state === save();
  const spoken = () => s.pref('story-talk', 'on') !== 'off';
  // The banner of a guardian's place says how it is now.
  const banners = s.home.homeMap().data.places.flatMap(p => { const calm = CALM_HINTS[p.id]; return calm ? [{ place: p as { hint: string }, cold: p.hint, region: calm[0], calm: calm[1] }] : []; });
  const guardians = new Guardians(w, save, at), queue = new SceneQueue(save);
  let known: SaveState | null = null, clock = 0, cropCount = 0, stored = '', fallen = 0, callClock = 3, callTurn = 0, asked = -9999, cramped = 0, held: { scene: SceneId; until: number } | null = null, foe: Enemy | null = null, hail: { e: Enemy; sight: number; until: number } | null = null, gifts = false, opened = 0;
  let feast: Feast | null = null, stage: Stage | null = null, lastDeed: string | null | undefined, lastStory: string | null = null, filming = '', filmed = new Set<string>();
  const note = (text: string) => g.change(() => { const notes = save().tale!.notes; if (!notes.includes(text)) notes.push(text); });
  /** What there is to see of the story; without it the words go on, and it is asked for again. */
  const loadStage = (wait: number) => void import('./stage.ts').then(m => {
    stage = m.mountStage(s, { deed: () => told() && known ? storyDeed(save()) : null, done: id => told() && !!save().tale?.done.includes(id), has: x => !!save().tale?.notes.includes(x), note, tell: id => { queue.add(id); }, telling: id => queue.has(id), hello: who => dayLine(who, today()), over: () => { cramped = performance.now() + 300; } });
  }).catch(error => { console.error(error); setTimeout(() => loadStage(Math.min(60_000, wait * 2)), wait); });
  loadStage(8000);

  // ---- the player's crops, for Pepper's pot ----
  const stock = () => Object.keys(rules.CROPS).flatMap(id => [id, 'cooked_' + id]).map(id => ({ id, count: rules.pantry(save(), id) })).filter(x => x.count > 0).sort((a, b) => (rules.ITEMS[a.id]?.sell ?? 0) - (rules.ITEMS[b.id]?.sell ?? 0));
  const countCrops = () => mealWanted(save()) ? stock().reduce((n, x) => n + x.count, 0) : 0;

  // ---- faces ----
  const faces = new Map<string, string>();
  function face(who: Speaker, mood: Mood = 'calm'): string {
    if (who === 'story' || who === 'bo' || isGuardian(who)) return '';
    if (who === 'nib' || who === 'wick') { let url = faces.get(who) ?? ''; if (!url) { try { url = stage?.face(who) ?? ''; } catch { /* the emoji stands in */ } if (url.length > 4000) faces.set(who, url); else url = ''; } return url; }
    const own = save().friends?.find(f => f.id === who), friend: Friend = own ?? { id: who as FriendId, role: who === 'clover' ? 'farm' : who === 'sprout' ? 'garden' : 'cook', rescuedAt: 0, gear: {}, look: 'girl-chibi-none-bare' };
    const key = who + mood + JSON.stringify(friend.gear) + friend.look + (friend.grown ?? 0), known = faces.get(key); if (known !== undefined) return known;
    let url = ''; try { url = g.face(friend, mood); } catch { /* the emoji stands in */ }
    if (url.length > 4000) faces.set(key, url); else url = ''; // a face is over 10 KB; less means its parts have not arrived: the emoji stands in, and the next line asks again
    return url;
  }

  // ---- the talk bar ----
  const bar = mountTalkBar({
    hud, t, next: () => { queue.next(); turn(0); }, answer: id => { queue.answer(id); s.tone('pop'); turn(0); }, skip: () => { queue.skip(); turn(0); },
    hero: () => { const p = w.screen(w.position.x, 1, w.position.z); return { left: p.x - 34, right: p.x + 34, top: p.y - 52, bottom: p.y + 44 }; },
  });
  const name = (who: Speaker) => who === 'story' ? '' : t(SPEAKERS[who]);
  let shown: Page | null = null, pages = 0;
  const feels = (page: Page) => moodOf(page.scene, page.lines[0][1]);
  /** Shows the page the queue is at, or puts the bar away. */
  function turn(dt: number) {
    const busy = !told() || !g.free() || inFight(w.enemies, w.position.x, w.position.z) || performance.now() < fallen || performance.now() < cramped;
    if (stage?.on) return;
    let page = queue.tick(dt, busy, t);
    if (page && isFilm(page.scene) && !filmed.has(page.scene!)) { // shown as a film; told on the bar when that can not be
      const id = page.scene!, begun = stage?.play(id, SCRIPT[id] as readonly Line[], () => { queue.skip(); }) ?? 'wait'; bar.show(null); shown = null;
      if (begun === 'wait') { if (!filming) { filming = id; setTimeout(() => { filming = ''; if (!stage?.on) filmed.add(id); }, 12_000); } queue.hold(); return; }
      if (begun) return; filmed.add(id);
    }
    while (page && !spoken()) { quietly(page); queue.next(); page = queue.tick(0, false, t); }
    if (page === shown && !!page === bar.open) return;
    shown = page; if (w.story) w.story.speaker = undefined;
    if (!page) { bar.show(null); return; }
    const who = page.lines[0][0], lines = page.lines.map(l => t(l[1]));
    if (!bar.show({ key: `${page.scene ?? lines[0]}:${page.page}`, name: name(who), face: face(who, feels(page)), icon: ICONS[who], lines, more: page.page + 1 < page.pages, said: `${name(who)} ${lines.join(' ')}`, ...(page.ask && { ask: page.ask.options.map(([id, text]) => [id, t(text)] as const) }) })) { later(); return; }
    if (page.page === 0) { s.tone(page.scene ? 'open' : 'pop'); s.audio.duck('music', 6, 2.5); }
    if (w.story && save().friends?.some(f => f.id === who)) w.story.speaker = { id: who as FriendId, mood: feels(page), page: ++pages, seconds: 1 + lines.join('').length * .045 };
    const seat = w.story?.seats?.[who as FriendId]; if (seat && page.scene === 'feast') seat.cheer = 1.6;
  }
  /** No room on the screen just now: the scene waits a second, like for a dialog. */
  function later() { cramped = performance.now() + 1000; shown = null; if (w.story) w.story.speaker = undefined; }
  /** Story talk is off: the same words as a line at the top and an entry in News. */
  function quietly(page: Page) {
    const who = page.lines[0][0], text = page.lines.map(l => t(l[1])).join(' ');
    s.toast(text, ICONS[who]); if (page.scene) g.note({ icon: ICONS[who], title: name(who) || t('The story'), text });
  }

  // ---- a save comes into play ----
  function open() {
    known = save(); lastDeed = undefined; opened = performance.now(); held = null; w.holdWarmth = false; queue.clear(); guardians.built(); foe = null; hail = null;
    if (!told()) { shown = null; if (w.story) w.story.speaker = undefined; bar.show(null); return; }
    let kept: string | null = null; try { kept = localStorage.getItem(taleKey(g.saveKey())); } catch { /* no storage: nothing kept */ }
    const fresh = !save().tale; let changed = false;
    if (fresh) g.change(() => { changed = openTale(save(), kept); });
    stored = '';
    for (const id of owedScenes(save(), leadDeed(save())?.id ?? null, changed)) queue.add(id);
    guardians.built();
  }
  /** Holds the colour back until this scene's first words are on the bar (features/warmth-view.ts waits for it), a few seconds at most. */
  function hold(scene: SceneId) { if (!spoken()) return; w.holdWarmth = true; held = { scene, until: performance.now() + 7000 }; }
  function release() { if (held && (performance.now() > held.until || shown?.scene === held.scene || save().tale?.seen.includes(held.scene))) { held = null; w.holdWarmth = false; } }
  /** The browser's own copy of the record, once the save itself is stored (nothing else writes it). */
  function keep() {
    const copy = keepTale(save()); if (copy === stored) return;
    try { const raw = localStorage.getItem(g.saveKey()); if (!raw?.includes(`"savedAt":${save().savedAt}`)) return; localStorage.setItem(taleKey(g.saveKey()), copy); stored = copy; } catch { stored = copy; }
  }

  // ---- deeds ----
  function finish() {
    let done: DeedDone[] = []; g.change(() => { done = advance(save(), pay); }); if (!done.length) return;
    const last = done[done.length - 1], sum = (k: 'energy' | 'xp' | 'potions') => done.reduce((n, d) => n + d[k], 0), potions = sum('potions');
    s.toast(`${t(last.deed.title)} ✓ · ϟ +${sum('energy')} · +${sum('xp')} EXP${potions ? ` · 🧪 ×${potions}` : ''}`, '🔥');
    for (const { deed } of done) if (deed.gift) s.toast(t(rules.ITEMS[deed.gift].name), '🎁');
    s.tone(last.deed.sweeps || last.deed.gift ? 'rewardLarge' : 'rewardMedium');
    queue.expire();
    let old = false;
    for (const id of scenesAfter(done, leadDeed(save())?.id ?? null)) {
      // Done before the story came to it (a boss beaten early): its scene would play far from its place, so it is only noted.
      const finish = done.find(d => sceneFor('done', d.deed.id) === id)?.deed.finish;
      if (finish && ('calm' in finish || 'home' in finish) && performance.now() - opened < 4000) { old = true; save().tale!.seen.push(id); } else queue.add(id);
    }
    // A planet's big one, beaten before the story came to it, is back for its words.
    for (const { deed, swept } of done) if (!swept && 'beat' in deed.finish && deed.planet === w.planet) { const scene = sceneFor('done', deed.id); if (scene && queue.has(scene)) stage?.cast.calmedNear(deed.finish.beat, scene); }
    if (old) queue.say(['pepper', OLD_NEWS]);
    if (last.deed.id === 'f.feast' && feast) { feast.over = true; feast.toast(); }
    guardians.sync();
  }
  const pay = { gainXp: rules.gainXp, xpNeeded: rules.xpNeeded, give: rules.stowItem };

  /** Pepper, or the stone hand in her place: the deed's talk, or the meal. True when that was what the player came for. */
  function ask(who: 'pepper' | 'hand'): boolean {
    if (!told()) return false;
    let heard = false; const deed = storyDeed(save()); if (!deed) return false;
    if ('talk' in deed.finish) { g.change(() => { heard = talk(save(), who); }); if (heard) { asked = performance.now(); s.tone('success'); finish(); turn(0); } return heard; }
    const meal = mealWanted(save()); if (!meal) return false;
    const used: string[] = []; let made: string | null = null;
    if (countCrops() >= CROPS_FOR_MEAL) g.change(() => { made = makeMeal(save(), stock(), (id, n) => { const ok = rules.usePantry(save(), id, n); if (ok) used.push(`${n} ${t(rules.ITEMS[id].name)}`); return ok; }); });
    if (!made) { queue.say(['pepper', 'Not enough crops yet, boss. Any three will do, and the beds are right there!']); turn(0); return true; }
    asked = performance.now(); s.tone('success'); s.toast(t('Into the pot: {crops}', { crops: used.join(', ') }), '🍲');
    w.fx?.burst({ x: w.position.x, z: w.position.z }, { n: 18, color: ['#ffb347', '#fff3d6'], glow: true, size: .13, speed: 3, up: 5, y: 1.2 });
    finish(); turn(0); return true;
  }

  // ---- pointing ----
  const spot = (x: number, z: number, radius: number) => ({ id: 'story-spot', kind: 'story', name: '', icon: '', x, z, radius } as unknown as Entity);
  /** Where the deed leads from here. */
  function lead(): StoryGoal | null {
    const st = save(), deed = leadDeed(st); if (!deed) return null;
    const owns = !st.gear.weapon && Object.keys(st.bag).some(id => (st.bag[id] ?? 0) > 0 && rules.ITEMS[id]?.slot === 'weapon' && rules.ITEMS[id]?.weapon?.kind !== 'rod');
    const goal = deedTarget(st, deed, owns, cropCount), find = (test: (e: Entity) => boolean) => w.entities.find(test), go = (target: Entity | undefined, label: string, isSpot?: true): StoryGoal | null => target ? { place: 'story', target, label, ...(isSpot && { spot: isSpot }) } : null;
    const hand = () => go(find(e => e.kind === 'well'), '🔥 The stone hand');
    switch (goal.kind) {
      case 'plot': {
        const now = Date.now(); let ripe = -1, empty = -1, best = Infinity, near = Infinity;
        st.plots.forEach((p, i) => { const b = rules.bedPosition(st, i), d = Math.hypot(b.x - w.position.x, b.z - w.position.z); if (p.crop) { if (rules.cropProgress(p, now) >= 1 && d < best) { best = d; ripe = i; } } else if (d < near) { near = d; empty = i; } });
        const growing = 'harvests' in deed.finish ? st.plots.filter(p => p.crop).length : soonRipe(st, now), i = ripe >= 0 ? ripe : growing + cropCount >= ('harvests' in deed.finish ? 1 : CROPS_FOR_MEAL) ? -1 : empty; // enough will be ripe in a moment: nothing to walk to
        return i < 0 ? 'meal' in deed.finish ? meanwhile(st) : null : go(find(e => e.kind === 'plot' && e.index === i), i === ripe ? '🧺 Ripe! Harvest here' : s.touch() ? '🌱 Tap a bed to plant' : '🌱 Click a bed to plant');
      }
      case 'rocket': return go(find(e => e.kind === 'travel'), deed.planet ? `🚀 ${t('Fly to {planet}', { planet: t(rules.PLANETS[deed.planet].name) })}` : '🚀 Fly home');
      case 'page': case 'nib': case 'wick': { const at = stage?.cast.goal(deed); return at ? go(spot(at.x, at.z, 1.2), goal.kind === 'page' ? '📜 A torn page' : goal.kind === 'wick' ? '🕯️ Somebody is sitting there' : 'catch' in deed.finish ? '🧦 Stop, thief!' : '🧦 Somebody is groaning', true) : null; }
      case 'foe': { const e = w.enemies.find(x => x.type === goal.id && x.hp > 0); return e ? { place: 'enemy' as 'story', target: e, label: '' } : go(spot(w.enemies.find(x => x.type === goal.id)?.homeX ?? 0, w.enemies.find(x => x.type === goal.id)?.homeZ ?? -60, 6), '⏳ It will be back in a moment', true); }
      case 'shop': return go(find(e => e.kind === 'shop'), '🗡️ Buy or craft here');
      case 'upgrade': return go(find(e => e.kind === 'upgrade'), '💎 The wishing crystal');
      case 'bag': return { place: 'bag' as 'story', target: null as unknown as Entity, label: '' };
      case 'critter': { const e = prey(); return e && { place: 'enemy' as 'story', target: e, label: '' }; }
      case 'friend': return go(find(e => e.id === 'friend:' + goal.id), '💬 Pepper is here') ?? hand();
      case 'hand': return hand();
      case 'tree': { // the nearest seed; to feed, the nearest tree that is planted; for a house, a giant one
        const house = 'house' in deed.finish, plant = 'land' in deed.finish && deed.finish.land < 2, trees = w.entities.filter(e => { const tree = st.land?.[Object.keys(LAND_SPOTS)[e.index!] as LandId]; return e.kind === 'land' && (house ? tree?.n === 4 : plant === !tree); }), far = (e: Entity) => Math.hypot(e.x - w.position.x, e.z - w.position.z);
        return go(trees.sort((a, b) => far(a) - far(b))[0], house ? '🔨 Build a treehouse' : plant ? '🌱 Plant the seed' : '🥕 Feed the tree');
      }
      case 'cage': return go(find(e => e.kind === 'cage' && (e as Entity & { index?: number }).index === (goal.id === 'sprout' ? 0 : 1)), '🗝️ Open the cage') ?? go(spot(goal.x, goal.z, 2), '🗝️ Open the cage', true);
      case 'boss': { const e = w.enemies.find(x => x.type === goal.id); return go(spot(e?.homeX ?? goal.x, e?.homeZ ?? goal.z, 6), '❄️ Somebody cold is here', true); }
      case 'place': return goal.id === 'village' ? go(spot(0, goal.z - 6, 6), '🏡 Home', true) : go(spot(goal.x, goal.z, 3), `📍 ${s.home.homeMap().data.places.find(p => p.id === goal.id)?.name ?? ''}`, true);
    }
  }
  /** Slow crops for the pot get the warmth of the stone hand. */
  function warm(st: SaveState) {
    const beds = warmBeds(st, cropCount, Date.now()); if (!beds.length) return;
    g.change(() => {});
    if (Math.hypot(w.position.x, w.position.z) < 30) s.toast(t('The stone hand warms the beds. Crops for the pot are nearly ripe!'), '🔥');
    for (const i of beds) { const b = rules.bedPosition(st, i); w.fx?.burst(b, { n: 8, color: ['#ffb347', '#fff3d6'], glow: true, size: .12, speed: 1.4, up: 2.6, y: .4, life: 1.4, gravity: -.2 }); }
  }
  /** Pepper's crops are growing (some twenty seconds): the crystal if a rank can be paid, else a creature to chase. */
  function meanwhile(st: SaveState): StoryGoal | null {
    const crystal = w.entities.find(e => e.kind === 'upgrade');
    if (crystal && (['health', 'attack', 'defense'] as const).some(kind => rules.upgradeCost(st, kind) <= st.energy)) return { place: 'story', target: crystal, label: '💎 Upgrade while they grow' };
    const e = prey(); return e && { place: 'enemy' as 'story', target: e, label: '' };
  }
  /** The nearest creature worth chasing. */
  function prey() { let best: Enemy | null = null, d = 90; for (const e of w.enemies) if (e.hp > 0 && !e.boss && !e.definition?.titan) { const far = Math.hypot(e.x - w.position.x, e.z - w.position.z) - (e.tutorial ? 1000 : 0); if (far < d) { d = far; best = e; } } return best; }
  const NEAR: Record<string, number> = { plot: 2.6, enemy: 4, cage: 3, land: 3 };

  w.story = {
    tracker() {
      if (!told() || !known) return null;
      const st = save(), deed = leadDeed(st);
      if (!deed) return { icon: '🔥', title: t(ENDING.title), task: t(ENDING.title), count: '', chapter: '✓', part: 1 };
      const level = waitsFor(st, deed); if (level) return { icon: ICONS[deed.speaker], title: t(deed.title), task: t('Reach level {n}', { n: level }), count: `${st.level}/${level}`, chapter: t(CHAPTER_NAMES[deed.chapter]), part: st.level / level };
      const p = deedProgress(st, deed, cropCount);
      return { icon: ICONS[deed.speaker], title: t(deed.title), task: p.need > 1 ? `${p.have}/${p.need} ${t(deed.goal)}` : t(deed.goal), count: `${p.have}/${p.need}`, chapter: t(CHAPTER_NAMES[deed.chapter]), part: p.have / p.need };
    },
    target(walk) {
      if (!told() || !known) return undefined;
      const goal = lead(); if (!goal || !goal.target) return goal;
      const d = Math.hypot(goal.target.x - w.position.x, goal.target.z - w.position.z);
      return walk || d > (goal.spot ? goal.target.radius + 2 : NEAR[goal.target.kind] ?? 5) ? goal : null;
    },
    mark() { if (!told() || !known) return null; const goal = lead(), deed = leadDeed(save()); return goal?.target ? { x: goal.target.x, z: goal.target.z, name: deed ? t(deed.goal) : '' } : null; },
    tap(e) {
      if (!told()) return false;
      if (stage?.cast.tap(e)) return true;
      if (e.kind === 'well' && storyDeed(save())?.id === 'm.light') { note('light'); finish(); turn(0); return true; }
      const calm = guardians.of(e); if (calm) { meet(calm); return true; }
      if (e.id === 'friend:pepper') { if (performance.now() - asked < 1200) return true; /* the same press, or its echo */ return ask('pepper'); }
      // The hand's own page tells what is next; it only speaks for Pepper while she is not about.
      return e.kind === 'well' && !w.entities.some(x => x.id === 'friend:pepper') && ask('hand');
    },
    fell() {
      if (!told()) return; const hurt = foe; g.change(() => guardians.fell());
      if (hurt && hurt.hp > 0) { queue.say(['pepper', AFTER_DEFEAT[(save().counters.kills + save().level) % AFTER_DEFEAT.length]]); fallen = performance.now() + 600; }
      foe = null;
    },
    tells(what) {
      if (!told() || !known) return false;
      if (what === 'gift') { queue.add('first-coal'); hold('first-coal'); return true; }
      const region = REGIONS.find(r => GUARDIANS[r].boss === what || GUARDIANS[r].friend === what); return !!region && chapterOpen(region);
    },
    page: dialog => dialog === 'journal' ? journal() : hand(),
  };

  // ---- calm guardians ----
  function meet(e: Enemy) {
    const type = e.type as keyof typeof VISITS, ready = guardians.ready(e, Date.now());
    s.openDialog('guardian', SPEAKERS[type], `<p class="intro">${esc(t(VISITS[type][0]))}</p><p>${esc(t(VISITS[type][1]))}</p>${stage?.groves.about(type) ?? ''}<div class="button-row"><button class="primary" data-story="match" ${ready ? '' : 'disabled'}>${esc(t(ready ? REMATCH : 'It is still catching its breath'))}</button><button class="soft-button" data-action="close">${esc(t('Not now'))}</button></div>`, t('A CALM GUARDIAN'), GUARDIAN_ICON[type]);
    meeting = e;
  }
  let meeting: Enemy | null = null;
  document.addEventListener('click', event => {
    const what = (event.target as Element | null)?.closest?.<HTMLElement>('[data-story]')?.dataset.story; if (!what) return;
    if (what === 'match' && s.modal() === 'guardian' && meeting) { s.closeDialog(); guardians.rematch(meeting); s.tone('go'); s.toast(t('A friendly match! It pulls its punches about as well as you do.'), GUARDIAN_ICON[meeting.type!]); meeting = null; }
    else if (what === 'go') { s.closeDialog(); document.querySelector<HTMLElement>('#quest-summary')?.click(); }
    else if (what === 'ask') { s.closeDialog(); ask('hand'); }
  });
  // A film seen before, once more.
  document.addEventListener('click', event => { const id = (event.target as Element | null)?.closest?.<HTMLElement>('[data-film]')?.dataset.film as SceneId | undefined; if (!id || !stage) return; s.closeDialog(); const again = (left: number) => { const begun = stage!.play(id, SCRIPT[id] as readonly Line[], () => {}); if (begun === 'wait' && left) setTimeout(() => again(left - 1), 300); else if (!begun) s.toast(t('The film can only be shown at home.'), '🎬'); }; again(20); });

  // ---- pages ----
  function card(button: string): string {
    const st = save(), deed = leadDeed(st);
    if (!deed) return `<div class="story-now"><i>🔥</i><strong>${esc(t(ENDING.title))}</strong><p>${esc(t(ENDING.reason))}</p></div>`;
    const p = waitsFor(st, deed) ? { have: st.level, need: waitsFor(st, deed) } : deedProgress(st, deed, cropCount), reward = `ϟ ${deed.reward[0]}${deed.reward[2] ? ` · 🧪 ×${deed.reward[2]}` : ''} · EXP`;
    return `<div class="story-now"><i>${ICONS[deed.speaker]}</i><strong>${esc(t(deed.title))}</strong><p>${esc(t(deed.reason))}</p><p><b>${p.have}/${p.need} ${esc(waitsFor(st, deed) ? t('Reach level {n}', { n: p.need }) : t(deed.goal))}</b> · ${reward}</p>${button}</div>`;
  }
  const lands = () => `<div class="story-lands">${REGIONS.map(r => `<span class="${isWarm(save(), r) ? 'warm' : ''}">${isWarm(save(), r) ? '☀️' : '❄️'} ${esc(t(REGION_NAMES[r]))}<br>${esc(t(isWarm(save(), r) ? 'Warm' : 'Cold'))}</span>`).join('')}</div>`;
  function journal(): string {
    if (!told()) return '';
    const done = DEEDS.filter(d => save().tale?.done.includes(d.id));
    return `<div class="story-page">${card(`<button class="primary" data-story="go">${esc(t('Show me the way'))}</button>`)}${lands()}${done.length ? `<details class="story-done"><summary>${esc(t('What you have done so far ({n})', { n: done.length }))}</summary><ul>${done.map(d => `<li>${ICONS[d.speaker]} ${esc(t(d.title))}</li>`).join('')}</ul></details>` : ''}${stage?.calls.row() ?? ''}${stage?.shelf(id => !!save().tale?.notes.includes(id), id => !!save().tale?.seen.includes(id)) ?? ''}<h3>${esc(t('Side goals'))}</h3></div>`;
  }
  function hand(): string {
    if (!told()) return '';
    const deed = storyDeed(save()), asks = deed && ('talk' in deed.finish || mealWanted(save()));
    return `<div class="story-page"><p class="intro">${esc(t(isWarm(save(), 'village') ? 'A coal glows in the palm. The village is warm.' : 'The palm is cold. Harvest something, and it may wake up.'))}</p>${lands()}${card(asks ? `<button class="primary" data-story="ask">${esc(t('talk' in deed.finish ? 'Tell Pepper you are here' : 'Hand over three crops'))}</button>` : `<button class="primary" data-story="go">${esc(t('Show me the way'))}</button>`)}</div>`;
  }

  // ---- the fight: calls from the cage, and hailing before it ----
  function fight(dt: number) {
    const st = save(); foe = null;
    for (const e of w.enemies) if (e.boss && e.hp > 0 && isGuardian(e.type) && e !== guardians.playing && e.phase !== 'idle' && e.phase !== 'return' && Math.hypot(e.x - w.position.x, e.z - w.position.z) < 30) { foe = e; break; }
    if (!foe) { callClock = 1.2; callTurn = 0; return; }
    const held = HELD[foe.type as keyof typeof HELD]; if (!held || st.friends?.some(f => f.id === held)) return;
    if ((callClock -= dt) > 0) return; callClock = CALL_EVERY_S;
    const calls = CALLS[foe.type as keyof typeof CALLS], cage = w.entities.find(e => e.kind === 'cage' && e.index === (held === 'sprout' ? 0 : 1)); if (!cage) return;
    const first = !gifts && gifted(st, foe.type!); if (first) gifts = true;
    const spotAt = { x: cage.x, z: cage.z }; g.bubble('cage:' + held, `${name(held)}: ${t(pickCall(calls, first ? 0 : ++callTurn, foe.hp / foe.maxHp * (foe.part ?? 1), first))}`, () => spotAt); s.tone('pop');
  }
  /** Walking up to a guardian whose approach has a scene: it dozes until the words are said, so they are not lost to the fight. */
  function approach() {
    const deed = storyDeed(save()), scene = deed && sceneFor('visit', deed.id);
    if (hail && (w.time > hail.until || !hail.e.definition || !queue.has(sceneFor('visit', deed?.id ?? '') ?? 'hollow') || hail.e.hp < hail.e.maxHp)) { if (hail.e.definition) hail.e.definition = { ...hail.e.definition, sight: hail.sight }; hail = null; }
    if (!scene || !deed || !('calm' in deed.finish) || save().tale?.seen.includes(scene) || hail) return;
    const type = GUARDIANS[deed.finish.calm].boss, e = w.enemies.find(x => x.type === type); if (!e?.definition || Math.hypot(e.x - w.position.x, e.z - w.position.z) > HAIL.from) return;
    if (queue.add(scene)) { hail = { e, sight: e.definition.sight, until: w.time + HAIL.seconds }; e.definition = { ...e.definition, sight: HAIL.sight }; }
  }

  /** The first time a day that a friend at home meets the explorer: its line of the day, once chapter 1 is over. */
  let quiet = 0; // one bubble at a time: friends often stand together
  function hello(st: SaveState) {
    if (!st.tale?.done.includes('c1.home') || w.time < quiet || foe || queue.busy || bar.open || !g.free()) return;
    for (const id of FRIEND_IDS) {
      const e = w.entities.find(x => x.id === 'friend:' + id); if (!e || Math.hypot(e.x - w.position.x, e.z - w.position.z) > DAY_NEAR) continue;
      const day = today(), key = `${day}:${id}`, said = s.pref('story-day').split(','); if (said.includes(key)) continue;
      quiet = w.time + 9; s.setPref('story-day', [...said.filter(k => k.startsWith(day + ':')), key].join()); g.bubble(id, t(dayLine(id, day)), () => ({ x: e.x, z: e.z })); return;
    }
  }

  s.on('creatureDefeat', ({ enemy }) => {
    // A planet's big one counts once the story has landed there; it comes back at peace for its scene.
    const theirs = told() && DEEDS.find(d => 'beat' in d.finish && d.planet === w.planet && d.finish.beat === enemy.type);
    if (theirs && save().tale?.done.includes(theirs.id.split('.')[0] + '.fly') && !save().tale!.done.includes(theirs.id)) { const type = enemy.type!, at = { x: enemy.x, z: enemy.z }; queueMicrotask(() => { note(beaten(w.planet, type)); const scene = sceneFor('done', theirs.id); if (scene) stage?.cast.calmed(type, at.x, at.z, scene); }); }
    if (!told() || !isGuardian(enemy.type)) return;
    const region = REGIONS.find(r => GUARDIANS[r].boss === enemy.type)!; if (enemy !== guardians.playing && chapterOpen(region)) hold(`${enemy.type}-calm` as SceneId);
    // The save learns of it right after this event; the guardian kneels on the next frame instead of blinking out.
    queueMicrotask(() => { const again = guardians.beaten(enemy, Date.now()); guardians.sync(0); if (again) s.toast(t('Good match! You both needed that.'), GUARDIAN_ICON[enemy.type!]); });
  });
  s.on('rescue', ({ id }) => { if (!told()) return; queueMicrotask(() => { for (const deed of ['c1.home', 'c2.home']) if ((deed === 'c1.home') === (id === 'sprout') && id !== 'pepper' && chapterOpen(deed === 'c1.home' ? 'forest' : 'canyon')) queue.add(sceneFor('free', deed)); }); });
  const built = w.onBuilt; w.onBuilt = () => { built?.(); hail = null; if (known === save()) guardians.built(); };
  queue.onDone = () => g.change(() => {});

  s.onFrame(dt => {
    if (told()) stage?.frame(dt);
    if (known !== save() || known && told() && !save().tale) open();
    if (told()) guardians.frame(dt);
    clock += dt;
    if (clock >= .2) {
      const step = clock; clock = 0;
      if (told() && !document.hidden) {
        const st = save(); cropCount = countCrops();
        for (const b of banners) b.place.hint = st.tale?.settled.includes(GUARDIANS[b.region].boss) ? b.calm : b.cold;
        // Pepper in the middle of her beds: while a deed wants her, she comes before the bed under her feet.
        const cook = w.entities.find(e => e.id === 'friend:pepper') as (Entity & { awaited?: boolean }) | undefined; if (cook) { const f = storyDeed(st)?.finish; cook.awaited = !!f && ('talk' in f || 'meal' in f && cropCount >= CROPS_FOR_MEAL); }
        // A deed that comes up without the one before it being finished (a level gained) has its opening too; the rocket knows the way to its planet.
        const id = leadDeed(st)?.id ?? null, now = storyDeed(st), story = now?.id ?? null;
        // Whoever leaves the land's deed on the tracker and plays on hears the story's own openings all the same.
        if (id !== lastDeed || story !== lastStory) { const opens = id !== lastDeed ? id : story; if (lastDeed !== undefined && opens) for (const x of scenesFor('deed', opens)) queue.add(x); lastDeed = id; lastStory = story; const to = now?.planet; if (to && !waitsFor(st, now) && !st.discovered.includes(to)) g.change(() => { st.discovered.push(to); }); }
        const before = st.tale?.notes.length ?? 0; if (!w.interior && w.planet === 'home') { visit(st, w.position.x, w.position.z); approach(); fight(step); hello(st); }
        if (mealWanted(st) && w.planet === 'home') warm(st);
        const dine = storyDeed(st)?.id === 'f.feast';
        if (dine) feast ??= new Feast(s);
        feast?.tick(step, dine || queue.has('feast'));
        if (due(st).length) finish(); else if ((st.tale?.notes.length ?? 0) !== before) g.change(() => {});
        keep();
        if (shown && bar.open) { bar.face(face(shown.lines[0][0], feels(shown))); bar.settle(); if (!bar.open) later(); } // the model may have arrived meanwhile
      }
    }
    if (queue.busy || bar.open) turn(dt);
    if (held) release();
  });
  addSettingsRow('comfort', () => `<div class="settings-row"><div><strong>Story talk</strong><small>Off: the story's lines wait in News instead</small></div><button class="toggle ${spoken() ? 'on' : ''}" role="switch" aria-checked="${spoken()}" aria-label="Story talk" data-story-talk></button></div>`, root => {
    const b = root?.querySelector<HTMLElement>('[data-story-talk]'); if (b) b.onclick = () => { s.setPref('story-talk', spoken() ? 'off' : 'on'); s.tone('click'); b.classList.toggle('on', spoken()); b.setAttribute('aria-checked', String(spoken())); turn(0); };
  });
  open();
  if (import.meta.env?.DEV) Object.assign(globalThis, { __story: { queue, guardians, lead, bar, get stage() { return stage; }, turn } });
}
