/**
 * When a scene (lines.ts SCRIPT) is shown, and the queue that shows them one at a time. Pure: the talk bar draws what
 * `tick` returns. A scene is shown once per save; it waits while a fight, a dialog or anything else is on, and a fight
 * that breaks in only hides it. Its id is noted when it is over or skipped, so one cut short by a reload comes again.
 */
import type { SaveState } from '../model.ts';
import { SCRIPT, type Ask, type Line, type SceneId, type Script } from './lines.ts';

/** 'deed': its deed has become the current one. 'done': it was finished. 'visit': its place was reached. 'free': its cage was opened. */
export type SceneOn = 'deed' | 'done' | 'visit' | 'free';
/** `film`: shown as pictures (films.ts), its lines under them. `home`: it waits until the explorer is home. */
export interface Scene { id: SceneId; on: SceneOn; deed: string; film?: true; home?: true }
const scene = (id: SceneId, on: SceneOn, deed: string, how?: 'film' | 'home'): Scene => ({ id, on, deed, ...(how === 'film' && { film: true }), ...(how === 'home' && { home: true }) });
/** A planet's four usual moments: the call to go there, the first look round, the page found, its big one calmed. */
const planet = (key: string, call: SceneId, land: SceneId, page: SceneId, foe: string, calm: SceneId) => [scene(call, 'deed', key + '.fly'), scene(land, 'done', key + '.fly'), scene(page, 'done', key + '.page'), scene(calm, 'done', `${key}.${foe}`)];
export const SCENES: readonly Scene[] = [
  scene('theft', 'deed', 'p.ember', 'film'), scene('ember-out', 'deed', 'p.ember'), scene('first-coal', 'done', 'p.ember'), scene('weapon', 'deed', 'p.weapon'), scene('fence', 'deed', 'p.gate'), scene('fence-saved', 'done', 'p.gate'), scene('soot', 'deed', 'p.soot'), scene('page-1', 'done', 'p.soot'), scene('seeds', 'deed', 'l.plant'), scene('own-ground', 'done', 'l.plant'),
  scene('come-see', 'deed', 'c1.pepper'),  scene('sprout-missing', 'done', 'c1.pepper'), scene('camp', 'done', 'c1.camp'), scene('get-strong', 'deed', 'c1.strong'), scene('soup-wanted', 'deed', 'c1.soup'), scene('soup-ready', 'done', 'c1.soup'),
  scene('hollow', 'visit', 'c1.treant'), scene('treant-calm', 'done', 'c1.treant'), scene('sprout-free', 'free', 'c1.home'), scene('sprout-home', 'done', 'c1.home'), scene('hungry-tree', 'deed', 'l.grow'), scene('neighbour', 'done', 'l.home'),
  ...planet('t1', 'rocket', 'toy-land', 'page-2', 'robot', 'robot-calm'), scene('thief', 'visit', 't1.nib'), scene('caught', 'done', 't1.nib'),
  scene('barley-missing', 'done', 'c2.pepper'), scene('cart', 'done', 'c2.cart'), scene('cake-wanted', 'deed', 'c2.cake'), scene('cake-ready', 'done', 'c2.cake'), scene('get-stronger', 'deed', 'c2.strong'),
  scene('den', 'visit', 'c2.bear'), scene('bear-calm', 'done', 'c2.bear'), scene('barley-free', 'free', 'c2.home'), scene('barley-home', 'done', 'c2.home'),
  ...planet('k1', 'sweet', 'candy-land', 'page-3', 'cake', 'cake-calm'), scene('nib-talk', 'done', 'k1.nib'), scene('nib-home', 'done', 'k1.nib', 'home'),
  scene('swamp-cold', 'deed', 's.croc'), scene('lagoon', 'visit', 's.croc'), scene('croc-calm', 'done', 's.croc'),
  ...planet('j1', 'green', 'jungle-land', 'page-4', 'gorilla', 'gorilla-calm'),
  scene('meadow-cold', 'deed', 's.mushking'), scene('court', 'visit', 's.mushking'), scene('mushking-calm', 'done', 's.mushking'),
  ...planet('i1', 'frost', 'ice-land', 'page-5', 'yeti', 'yeti-calm'),
  scene('feast-ready', 'deed', 'f.feast'), scene('feast', 'done', 'f.feast'), scene('voice', 'deed', 'o1.fly', 'home'),
  ...planet('o1', 'after-feast', 'ocean-land', 'page-6', 'leviathan', 'leviathan-calm'),
  ...planet('v1', 'stove', 'lava-land', 'page-7', 'golem', 'golem-calm'),
  ...planet('w1', 'count', 'cloud-land', 'page-8', 'phoenix', 'phoenix-calm'),
  scene('under', 'deed', 'd1.fly'), scene('night-land', 'done', 'd1.fly'), scene('wick', 'done', 'd1.wick'), scene('mum', 'done', 'd1.lord'),
  scene('last-supper', 'deed', 'm.light', 'home'), scene('morning', 'done', 'm.light', 'film'), scene('after', 'done', 'm.light'),
];
export const isFilm = (id: SceneId | null) => !!id && SCENES.some(x => x.id === id && x.film);
const done = (s: SaveState, deed: string) => !!s.tale?.done.includes(deed);
/** The scenes for this moment, in order; most have one or none. */
export const scenesFor = (on: SceneOn, deed: string): SceneId[] => SCENES.filter(x => x.on === on && x.deed === deed).map(x => x.id);
export const sceneFor = (on: SceneOn, deed: string): SceneId | null => scenesFor(on, deed)[0] ?? null;
/** The scenes after deeds.ts advance: what each finished deed says, then the opening of the deed that is now the current one. */
export function scenesAfter(finished: readonly { deed: { id: string }; swept?: true }[], current: string | null): SceneId[] {
  const ids = finished.flatMap(f => f.swept ? [] : scenesFor('done', f.deed.id));
  return finished.length && current ? [...ids, ...scenesFor('deed', current)] : ids;
}
/**
 * What a page that just loaded still owes: scenes cut short by a reload, and the opening of the deed the player is on.
 * `current` is that deed's id; `changed` is openTale's answer (the save is from before the story). Whoever was past the
 * first deed before the story had its opening film sees it once, as last night.
 */
export function owedScenes(s: SaveState, current: string | null, changed: boolean): SceneId[] {
  const seen = s.tale?.seen ?? [], late = !seen.includes('theft') && done(s, 'p.ember'), out: SceneId[] = [...late ? ['theft' as const] : [], ...changed ? ['changed' as const] : late ? ['dream' as const] : []];
  // Only what the last finished deed left: an older gap (a swept deed) is no longer news.
  const last = s.tale?.done.at(-1);
  for (const x of SCENES) if (!seen.includes(x.id) && !out.includes(x.id) && (x.on === 'done' && x.deed === last || x.on === 'deed' && x.deed === current)) out.push(x.id);
  return out;
}

/** Seconds a page of the bar stays when nobody taps: time to read it. */
export const pageSeconds = (lines: readonly string[]) => Math.min(9, Math.max(3.5, 1.5 + lines.join('').length * .055));
export const LINES_PER_PAGE = 2;
/** A breath between two scenes, in seconds. */
const GAP = .7;
/** `scene`: null for a passing remark (`say`), which no save remembers. */
export interface Page { scene: SceneId | null; lines: readonly Line[]; page: number; pages: number; /** The page waits for an answer. */ ask?: Ask }

const asks = (x: Line | Ask): x is Ask => !Array.isArray(x);
/** A scene's pages: one speaker each, at most LINES_PER_PAGE lines; a question ends its page. Lines for another answer than the one in `choices`, or for a deed not among `finished`, are left out. */
export function pagesOf(all: Script[string], choices: Readonly<Record<string, string>> = {}, finished: readonly string[] = []): { lines: Line[]; ask?: Ask }[] {
  const out: { lines: Line[]; ask?: Ask }[] = [];
  for (const x of all) {
    const last = out.at(-1);
    if (asks(x)) { if (last) last.ask = x; continue; }
    if (x[2]?.startsWith('done:')) { if (!finished.includes(x[2].slice(5))) continue; } else if (x[2]) { const [question, answer] = x[2].split('='); if (choices[question] !== answer) continue; }
    if (last && !last.ask && last.lines.length < LINES_PER_PAGE && last.lines[0][0] === x[0]) last.lines.push(x); else out.push({ lines: [x] });
  }
  return out;
}

export class SceneQueue {
  private save: () => SaveState;
  private waiting: (SceneId | readonly Line[])[] = [];
  private page = 0; private left = 0; private gap = 0;
  private view: Page | null = null;
  /** Told once when a scene is over or skipped: the save has changed, store it. */
  onDone: (id: SceneId | null) => void = () => {};
  constructor(save: () => SaveState) { this.save = save; }

  /** Puts a scene in line; false when it was seen, is waiting, or its moment has passed. */
  add(id: SceneId | null | undefined): boolean {
    if (!id || this.waiting.includes(id) || !this.fresh(id)) return false;
    this.waiting.push(id); return true;
  }
  /** A passing remark: said once, in turn, and forgotten. Not twice in line. */
  say(...lines: Line[]) { if (!this.waiting.some(w => typeof w !== 'string' && w[0][1] === lines[0][1])) this.waiting.push(lines); }
  /** The page to show now, or null. `busy`: a fight, a dialog, the cottage, a flight, a mode, or a fallen hero. Same object until the page turns. */
  tick(dt: number, busy: boolean, read: (text: string) => string = x => x): Page | null {
    this.gap = Math.max(0, this.gap - dt);
    if (busy || this.gap) return null;
    // A scene whose moment passed while it waited is dropped, but never one that has begun.
    while (this.waiting.length && !this.view && !this.page && !this.fresh(this.waiting[0])) this.waiting.shift();
    // One that is told at home lets the others by.
    if (!this.view && !this.page) { const at = this.waiting.findIndex(w => this.here(w)); if (at < 0) return null; if (at) this.waiting.unshift(...this.waiting.splice(at, 1)); }
    const id = this.waiting[0]; if (!id) return null;
    if (!this.view) {
      const choices = this.save().tale?.choices ?? {}, pages = pagesOf(typeof id === 'string' ? SCRIPT[id] : id, choices, this.save().tale?.done), { lines, ask } = pages[this.page];
      this.view = { scene: typeof id === 'string' ? id : null, lines, page: this.page, pages: pages.length, ...(ask && !choices[ask.ask] && { ask }) }; this.left = pageSeconds(lines.map(l => read(l[1])));
    } else if (!this.view.ask && (this.left -= dt) <= 0) { this.next(); return this.tick(0, false, read); }
    return this.view;
  }
  private here(w: SceneId | readonly Line[]) { return typeof w !== 'string' || this.save().planet === 'home' || !SCENES.some(x => x.id === w && x.home); }
  /** The player's answer to the page's question, kept for good. */
  answer(text: string) { const ask = this.view?.ask, tale = this.save().tale; if (!ask) return; if (tale) tale.choices[ask.ask] ??= text; delete this.view!.ask; this.next(); }
  /** The page is not read yet: its film is on its way. */
  hold() { this.left = 9; }
  /** A tap: the next page, or the end of the scene. */
  next() { if (!this.view || this.view.ask) return; if (this.view.page + 1 < this.view.pages) { this.page++; this.view = null; } else this.skip(); }
  /** Ends the scene that is on. */
  skip() {
    if (!this.view) return;
    const id = this.waiting.shift()!, tale = this.save().tale; if (tale && typeof id === 'string') for (const x of SCRIPT[id]) if (asks(x)) tale.choices[x.ask] ??= x.options[0][0]; // skipped: the first answer
    this.view = null; this.page = 0; this.gap = GAP;
    const seen = this.save().tale?.seen, scene = typeof id === 'string' ? id : null; if (scene && seen && !seen.includes(scene)) seen.push(scene);
    this.onDone(scene);
  }
  /** Ends a scene whose deed the player has finished under its words. */
  expire() { if (this.view && !this.fresh(this.waiting[0])) this.skip(); }
  /** Another save came into play. */
  clear() { this.waiting = []; this.view = null; this.page = 0; this.gap = 0; }
  get playing() { return this.view?.scene ?? null; }
  /** Something is on or in line. */
  get busy() { return this.waiting.length > 0; }
  /** This scene is on or in line. */
  has(id: SceneId) { return this.waiting.includes(id); }

  private fresh(id: SceneId | readonly Line[]) {
    if (typeof id !== 'string') return true;
    const s = this.save(), x = SCENES.find(y => y.id === id);
    return !s.tale?.seen.includes(id) && !(x && x.on !== 'done' && !x.film && done(s, x.deed));
  }
}

/** A caged friend's call: how often, and which. Deals through its list, so nothing repeats at once. */
export const CALL_EVERY_S = 9, CALL_LOW = 1 / 3;
export function pickCall(calls: { gift: string; any: readonly string[]; low: readonly string[] }, turn: number, share: number, gift: boolean): string {
  if (gift && turn === 0) return calls.gift;
  const list = share < CALL_LOW ? calls.low : calls.any; return list[turn % list.length];
}
