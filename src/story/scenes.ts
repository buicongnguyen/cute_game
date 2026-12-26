/**
 * When a scene (lines.ts SCRIPT) is shown, and the queue that shows them one at a time. Pure: the talk bar draws what
 * `tick` returns. A scene is shown once per save; it waits while a fight, a dialog or anything else is on, and a fight
 * that breaks in only hides it. Its id is noted when it is over or skipped, so one cut short by a reload comes again.
 */
import type { SaveState } from '../model.ts';
import { SCRIPT, type Line, type SceneId } from './lines.ts';

/** 'deed': its deed has become the current one. 'done': it was finished. 'visit': its place was reached. 'free': its cage was opened. */
export type SceneOn = 'deed' | 'done' | 'visit' | 'free';
export interface Scene { id: SceneId; on: SceneOn; deed: string }
const scene = (id: SceneId, on: SceneOn, deed: string): Scene => ({ id, on, deed });
export const SCENES: readonly Scene[] = [
  scene('ember-out', 'deed', 'p.ember'), scene('first-coal', 'done', 'p.ember'), scene('weapon', 'deed', 'p.weapon'), scene('fence', 'deed', 'p.gate'), scene('fence-saved', 'done', 'p.gate'), scene('seeds', 'deed', 'l.plant'), scene('own-ground', 'done', 'l.plant'),
  scene('come-see', 'deed', 'c1.pepper'),  scene('sprout-missing', 'done', 'c1.pepper'), scene('camp', 'done', 'c1.camp'), scene('get-strong', 'deed', 'c1.strong'), scene('soup-wanted', 'deed', 'c1.soup'), scene('soup-ready', 'done', 'c1.soup'),
  scene('hollow', 'visit', 'c1.treant'), scene('treant-calm', 'done', 'c1.treant'), scene('sprout-free', 'free', 'c1.home'), scene('sprout-home', 'done', 'c1.home'), scene('hungry-tree', 'deed', 'l.grow'), scene('neighbour', 'done', 'l.home'),
  scene('barley-missing', 'done', 'c2.pepper'), scene('cart', 'done', 'c2.cart'), scene('cake-wanted', 'deed', 'c2.cake'), scene('cake-ready', 'done', 'c2.cake'), scene('get-stronger', 'deed', 'c2.strong'),
  scene('den', 'visit', 'c2.bear'), scene('bear-calm', 'done', 'c2.bear'), scene('barley-free', 'free', 'c2.home'), scene('barley-home', 'done', 'c2.home'),
  scene('swamp-cold', 'deed', 's.croc'), scene('lagoon', 'visit', 's.croc'), scene('croc-calm', 'done', 's.croc'),
  scene('meadow-cold', 'deed', 's.mushking'), scene('court', 'visit', 's.mushking'), scene('mushking-calm', 'done', 's.mushking'),
  scene('feast-ready', 'deed', 'f.feast'), scene('feast', 'done', 'f.feast'),
];
const done = (s: SaveState, deed: string) => !!s.tale?.done.includes(deed);
/** The one scene for this moment, or null. */
export const sceneFor = (on: SceneOn, deed: string): SceneId | null => SCENES.find(x => x.on === on && x.deed === deed)?.id ?? null;
/** The scenes after deeds.ts advance: what each finished deed says, then the opening of the deed that is now the current one. */
export function scenesAfter(finished: readonly { deed: { id: string }; swept?: true }[], current: string | null): SceneId[] {
  const ids = finished.map(f => f.swept ? null : sceneFor('done', f.deed.id));
  if (finished.length && current) ids.push(sceneFor('deed', current));
  return ids.filter(id => id !== null);
}
/**
 * What a page that just loaded still owes: scenes cut short by a reload, and the opening of the deed the player is on.
 * `current` is that deed's id; `changed` is openTale's answer (the save is from before the story).
 */
export function owedScenes(s: SaveState, current: string | null, changed: boolean): SceneId[] {
  const seen = s.tale?.seen ?? [], out: SceneId[] = changed ? ['changed'] : [];
  // Only what the last finished deed left: an older gap (a swept deed) is no longer news.
  const last = s.tale?.done.at(-1);
  for (const x of SCENES) if (!seen.includes(x.id) && (x.on === 'done' && x.deed === last || x.on === 'deed' && x.deed === current)) out.push(x.id);
  return out;
}

/** Seconds a page of the bar stays when nobody taps: time to read it. */
export const pageSeconds = (lines: readonly string[]) => Math.min(9, Math.max(3.5, 1.5 + lines.join('').length * .055));
export const LINES_PER_PAGE = 2;
/** A breath between two scenes, in seconds. */
const GAP = .7;
/** `scene`: null for a passing remark (`say`), which no save remembers. */
export interface Page { scene: SceneId | null; lines: readonly Line[]; page: number; pages: number }

/** A scene's pages: one speaker each, at most LINES_PER_PAGE lines. */
export function pagesOf(all: readonly Line[]): (readonly Line[])[] {
  const out: Line[][] = [];
  for (const line of all) { const last = out.at(-1); if (last && last.length < LINES_PER_PAGE && last[0][0] === line[0]) last.push(line); else out.push([line]); }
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
    const id = this.waiting[0]; if (!id) return null;
    if (!this.view) {
      const pages = pagesOf(typeof id === 'string' ? SCRIPT[id] : id), lines = pages[this.page];
      this.view = { scene: typeof id === 'string' ? id : null, lines, page: this.page, pages: pages.length }; this.left = pageSeconds(lines.map(l => read(l[1])));
    } else if ((this.left -= dt) <= 0) { this.next(); return this.tick(0, false, read); }
    return this.view;
  }
  /** A tap: the next page, or the end of the scene. */
  next() { if (!this.view) return; if (this.view.page + 1 < this.view.pages) { this.page++; this.view = null; } else this.skip(); }
  /** Ends the scene that is on. */
  skip() {
    if (!this.view) return;
    const id = this.waiting.shift()!; this.view = null; this.page = 0; this.gap = GAP;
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
    return !s.tale?.seen.includes(id) && !(x && x.on !== 'done' && done(s, x.deed));
  }
}

/** A caged friend's call: how often, and which. Deals through its list, so nothing repeats at once. */
export const CALL_EVERY_S = 9, CALL_LOW = 1 / 3;
export function pickCall(calls: { gift: string; any: readonly string[]; low: readonly string[] }, turn: number, share: number, gift: boolean): string {
  if (gift && turn === 0) return calls.gift;
  const list = share < CALL_LOW ? calls.low : calls.any; return list[turn % list.length];
}
