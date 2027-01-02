// The night-light story away from home (docs/REDESIGN.md, "The story"): levels, the hunt, answers, the book, the films.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as M from '../src/model.ts';
import { rescue } from '../src/friends.ts';
import * as D from '../src/story/deeds.ts';
import * as S from '../src/story/scenes.ts';
import * as L from '../src/story/lines.ts';
import { BOOK, pageOf } from '../src/story/book.ts';
import { FILMS } from '../src/story/films.ts';

const upTo = (id: string) => D.DEEDS.slice(0, D.DEEDS.findIndex(d => d.id === id)).map(d => d.id);
const at = (id: string, level: number) => { const s = M.newGame(); s.level = level; s.tale!.done = upTo(id); s.tale!.seen = ['theft']; return s; };

test('a planet that is still too hard waits: the lands at home go first, then the tracker names the level', () => {
  D.landingLevels(id => M.PLANETS[id].level);
  try {
    const s = at('t1.fly', 3); assert.equal(D.currentDeed(s)!.id, 'c2.pepper', 'the canyon first'); s.level = M.PLANETS.toy.level; assert.equal(D.currentDeed(s)!.id, 't1.fly');
    const late = at('k1.fly', 5), d = D.currentDeed(late)!; assert.equal(d.id, 's.croc', 'a land at home is open to everybody'); late.tale!.done.push('s.croc', 's.mushking');
    assert.equal(D.currentDeed(late)!.id, 'k1.fly'); assert.equal(D.waitsFor(late, D.currentDeed(late)!), M.PLANETS.candy.level); assert.equal(D.deedTarget(late, D.currentDeed(late)!).kind, 'critter', 'something to get stronger on');
    // The planets come in the order of their levels, so nobody is sent back and forth.
    const levels = D.DEEDS.filter(x => 'fly' in x.finish).map(x => M.PLANETS[x.planet!].level); assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
    for (const x of D.DEEDS) if ('beat' in x.finish) assert.ok(M.PLANETS[x.planet!].bosses.includes(x.finish.beat), `${x.finish.beat} lives on ${x.planet}`);
  } finally { D.landingLevels(() => 1); }
});
test('whoever comes from before the planets starts at the soot, whatever is done already, and nothing is taken away', () => {
  const s = M.newGame(); s.level = 40; s.counters.harvests = 9; s.tale!.done = ['p.ember', 'p.weapon', 'p.gate', 'l.plant', 'c1.home', 'c2.home', 's.croc', 's.mushking', 'f.feast'];
  assert.equal(D.currentDeed(s)!.id, 'p.soot'); assert.deepEqual(S.owedScenes(s, 'p.soot', false).slice(0, 2), ['theft', 'dream'], 'the first night, told as last night'); assert.ok(s.tale!.done.includes('f.feast'));
});
test('a friend lost with an old save has to come home before the ends of the story are told again', () => {
  const s = M.newGame(); s.counters.harvests = 5; s.name = 'Mia'; s.tale!.done = D.DEEDS.map(d => d.id); s.tale!.notes = ['page-1', 'page-2', 'light'];
  const lost = M.newGame(); lost.counters.harvests = 5; lost.name = 'Mia'; delete (lost as { tale?: unknown }).tale; D.openTale(lost, D.keepTale(s));
  assert.ok(lost.tale!.notes.includes('page-2'), 'what was found stays found'); assert.ok(!lost.tale!.done.includes('c1.home')); assert.ok(!lost.tale!.done.includes('m.light')); assert.ok(lost.tale!.done.includes('p.soot'));
  rescue(lost, 'pepper'); assert.ok(D.currentDeed(lost));
});

test('a question waits for its answer, the answer is kept, and only its own lines follow', () => {
  for (const [say, yes, no] of [['lantern', 'IT STAYS ON!', 'Cross my heart'], ['stern', 'Cross my heart', 'IT STAYS ON!']]) {
    const s = M.newGame(), q = new S.SceneQueue(() => s), heard: string[] = []; q.add('nib-talk');
    for (let i = 0; i < 40; i++) { const p = q.tick(1, false); if (!p) { if (!q.busy) break; continue; } heard.push(...p.lines.map(l => l[1])); if (p.ask) { for (let k = 0; k < 90; k++) q.tick(1, false); assert.equal(q.tick(0, false), p, 'it does not turn by itself'); q.next(); assert.equal(q.tick(0, false), p, 'nor by a tap beside the buttons'); q.answer(say); } else q.next(); }
    assert.equal(s.tale!.choices.nib, say); assert.ok(heard.some(x => x.includes(yes)), say); assert.ok(!heard.some(x => x.includes(no)), say); assert.ok(s.tale!.seen.includes('nib-talk'));
  }
  const s = M.newGame(), q = new S.SceneQueue(() => s); q.add('nib-talk'); q.tick(0, false); q.skip(); assert.equal(s.tale!.choices.nib, 'lantern', 'skipped: the first answer');
  // Every condition names a question that is asked before it, and one of its answers.
  for (const [id, script] of Object.entries(L.SCRIPT as L.Script)) { const asked: Record<string, string[]> = {}; for (const x of script) if ('ask' in x) { asked[x.ask] = x.options.map(o => o[0]); assert.ok(x.options.length === 2 && x.options.every(o => o[1].length <= 34), `${id}: two short answers`); } else if (x[2]?.startsWith('done:')) assert.ok(D.DEEDS.some(d => d.id === x[2]!.slice(5)), `${id}: ${x[2]}`); else if (x[2]) { const [q, a] = x[2].split('='); assert.ok(asked[q]?.includes(a), `${id}: ${x[2]}`); } }
});
test('a scene that belongs at home waits until the explorer is there, and lets the others by', () => {
  const s = M.newGame(), q = new S.SceneQueue(() => s); s.planet = 'candy'; q.add('nib-home'); q.add('candy-land'); assert.equal(q.tick(0, false)!.scene, 'candy-land'); q.skip(); assert.equal(q.tick(5, false), null); assert.ok(q.has('nib-home'));
  s.planet = 'home'; assert.equal(q.tick(5, false)!.scene, 'nib-home');
});

test('the book: eight pages, each found by one deed, drawn and short', () => {
  assert.equal(BOOK.length, 8); const find = D.DEEDS.flatMap(d => 'find' in d.finish ? [d.finish.find] : []); assert.deepEqual(find, BOOK.map(p => p.id), 'in the order they are found');
  for (const p of BOOK) { assert.equal(pageOf(p.id), p); assert.equal(p.lines.length, 3); assert.ok(/^(<path [^<>]*\/>)+$/.test(p.art), p.id); assert.ok(L.SCRIPT[p.id].length, 'and somebody has something to say about it'); }
});
test('the films: every caption of the scene is shown once, and everybody in a shot is in the cast', () => {
  const people = readFileSync(new URL('../art/blender/kit/creatures_story.py', import.meta.url), 'utf8');
  for (const [id, film] of Object.entries(FILMS)) {
    const script = L.SCRIPT[id as L.SceneId]; assert.ok(S.isFilm(id as L.SceneId), id); assert.equal(film.shots.reduce((n, x) => n + (x.lines ?? 0), 0), script.length, id);
    const cast = new Set([...Object.keys(film.cast), ...Object.keys(film.friends ?? {}), ...film.hero ? ['hero'] : []]), placed = new Set(Object.keys(film.friends ?? {}).concat('hero'));
    for (const [type] of Object.values(film.cast)) assert.match(people, new RegExp(`^def ${type}\\(`, 'm'), type);
    for (const shot of film.shots) {
      assert.ok(shot.s >= 3 && shot.s <= 8); assert.ok((shot.moves?.length ?? 0) < 31, 'one bit each'); assert.ok(!shot.carried || cast.has('nib'));
      for (const m of shot.moves ?? []) { assert.ok(cast.has(m.who), `${id}: ${m.who}`); if (m.put) placed.add(m.who); assert.ok(placed.has(m.who) || m.hide, `${id}: ${m.who} moves before it stands anywhere`); assert.ok((m.at ?? 0) < shot.s); }
    }
    assert.ok(film.shots.some(x => x.dawn), 'it ends in the day'); assert.equal(film.shots.at(-1)!.dawn || film.shots.at(-1)!.night === 0, true);
  }
  assert.deepEqual(S.SCENES.filter(x => x.film).map(x => x.id).sort(), Object.keys(FILMS).sort());
});
test('the bodies of the story are in the build', () => {
  for (const file of ['creatures-night.glb', 'creatures-morning.glb']) { const url = new URL('../public/assets/models/' + file, import.meta.url); assert.ok(existsSync(url), file); assert.ok(readFileSync(url).byteLength < 100_000, file + ' is small'); }
});
