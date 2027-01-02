/**
 * The talk bar: a portrait, a name and at most two short lines, a tap to go on and a Skip. It lies wherever nothing the
 * player needs is: never over the stick, the skills, Attack, the tracker, the maps or a button (`findSpot` measures them
 * each time a page is put up), and if it can, not over the explorer either.
 * Enter, Space and F go on, Escape skips; none of them reaches the game while a page is up.
 */
import './story.css';

export interface Box { left: number; top: number; right: number; bottom: number }
const hits = (a: Box, b: Box, gap = 4) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
/**
 * Where a bar of one of `sizes` (widest first; each with the height it needs) fits on the screen without touching a
 * `hard` box: as low as possible, in the middle if it can. `soft` (the explorer) is given up last. Null: nowhere.
 */
export function findSpot(view: { width: number; height: number }, sizes: readonly { width: number; height: number }[], hard: readonly Box[], soft: readonly Box[] = []): Box | null {
  for (const keep of soft.length ? [[...hard, ...soft], hard] : [hard]) for (const { width, height } of sizes) {
    const mid = (view.width - width) / 2, xs = [mid]; for (let d = 12; mid - d >= 6; d += 12) xs.push(mid - d, mid + d);
    for (let bottom = view.height - 8; bottom - height >= 6; bottom -= 6) for (const left of xs) {
      const box = { left, top: bottom - height, right: left + width, bottom };
      if (!keep.some(b => hits(box, b))) return box;
    }
  }
  return null;
}
/** What the bar must never cover. */
const KEEP_CLEAR = '.skills > button, .attack-pad, .jump-pad, #movement-joystick, .home-button, .pair-swap, #context-prompt button, #reel-button, #fish-hint, #quick-eat, .quick-eat-pick, .tracker-panels > *, #tracker-chip, .minimap, .top-actions button, .player-card, #boss-bar, #target-frame, #placement-bar, #touch-controls, #keys-guide';

export interface TalkPage { key: string; name: string; face: string; icon: string; lines: readonly string[]; more: boolean; said: string; /** What the player can say: the page waits for one. */ ask?: readonly (readonly [answer: string, text: string])[] }
export interface TalkBar { /** False: the screen has no room for it now (every spot would cover a control); nothing is shown, ask again later. */ show(page: TalkPage | null): boolean; face(url: string): void; /** Moves the bar when something it must not cover has come up since. */ settle(): void; readonly open: boolean }

export function mountTalkBar(o: { hud: HTMLElement; next(): void; skip(): void; answer(id: string): void; t(text: string): string; hero(): Box }): TalkBar {
  const bar = document.createElement('section'); bar.id = 'talk-bar'; bar.className = 'talk-bar'; bar.hidden = true; bar.dataset.beat = 'line';
  bar.innerHTML = '<button type="button" class="talk-next"><span class="talk-face" aria-hidden="true"><i></i><img alt="" hidden></span><span class="talk-words" aria-live="polite"><b class="talk-name"></b><span class="talk-lines"></span></span><span class="talk-more" aria-hidden="true">▸</span></button><button type="button" class="talk-skip"></button><span class="talk-ask" hidden></span>';
  o.hud.append(bar);
  const q = <T extends HTMLElement>(s: string) => bar.querySelector<T>(s)!, img = q<HTMLImageElement>('img'), next = q('.talk-next'), skip = q('.talk-skip');
  let key = '', upAt = 0;
  // A press that was meant for the game a moment ago must not turn a page nobody has seen yet.
  const fresh = () => performance.now() - upAt < 350;
  next.addEventListener('click', () => { if (!fresh()) onward(); }); skip.addEventListener('click', () => o.skip());
  const taken = () => { const out: Box[] = []; o.hud.querySelectorAll<HTMLElement>(KEEP_CLEAR).forEach(el => { const b = el.getBoundingClientRect(); if (b.width > 1 && b.height > 1 && getComputedStyle(el).visibility !== 'hidden') out.push(b); }); return out; };
  q('.talk-ask').addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-say]'); if (b && !fresh()) o.answer(b.dataset.say!); });
  let asked = false;
  /** A small screen: first the Skip under the face, then one line at a time. False when it is as small as it gets. */
  let one = false, words: readonly string[] = [], line = 0;
  function tighten() {
    if (!bar.classList.contains('tight')) { bar.classList.add('tight'); return true; }
    if (one || words.length < 2) return false;
    one = true; line = 0; write(); return true;
  }
  function write() { q('.talk-lines').replaceChildren(...(one ? [words[line]] : words).map(text => { const p = document.createElement('span'); p.textContent = text; return p; })); }
  /** Goes on: to the page's other line when they come one at a time, else the caller's next page. */
  const onward = () => { if (one && line + 1 < words.length) { line++; upAt = performance.now(); write(); place(); } else if (!asked) o.next(); };
  /** How far the portrait stands up out of the bar (story.css `.talk-face`). */
  const rise = () => bar.classList.contains('tight') || q('.talk-face').classList.contains('plain') ? 0 : 22;
  function place(): boolean {
    if (bar.hidden) return true;
    const view = { width: innerWidth, height: innerHeight }, sizes: { width: number; height: number }[] = [];
    for (const width of [460, 400, 340, 290, 250]) { const w = Math.min(width, view.width - 12); if (sizes.at(-1)?.width === w) continue; bar.style.width = w + 'px'; sizes.push({ width: w, height: bar.offsetHeight + rise() }); }
    const at = findSpot(view, sizes, taken(), [o.hero()]); if (!at && tighten()) return place();
    if (at) put(at); return !!at;
  }
  function put(at: Box) {
    bar.style.width = at.right - at.left + 'px'; bar.style.left = at.left + 'px'; bar.style.top = at.top + rise() + 'px';
    document.body.style.setProperty('--talk-top', at.top + 'px'); // the small notices move up over the bar (story.css)
  }
  // A turned phone: no room now means it steps off and comes again later, never that it lies outside the screen.
  addEventListener('resize', () => requestAnimationFrame(() => { if (!bar.hidden && !place()) api.show(null); }));
  // First in line for the keyboard: while a page is up these keys are the bar's.
  addEventListener('keydown', e => {
    if (bar.hidden || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement | null)?.matches?.('input,textarea,select')) return;
    const go = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyF', out = e.code === 'Escape';
    if (!go && !out) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    const say = (document.activeElement as HTMLElement | null)?.dataset?.say;
    if (out || document.activeElement === skip && e.code !== 'KeyF') o.skip(); else if (fresh()) return; else if (asked && !(one && line + 1 < words.length)) o.answer(say ?? q<HTMLElement>('[data-say]').dataset.say!); else onward();
  }, true);
  const api: TalkBar = {
    get open() { return !bar.hidden; },
    settle() { const mine = bar.getBoundingClientRect(); if (!bar.hidden && taken().some(b => hits(mine, b, 0))) { bar.classList.remove('tight'); if (!place()) this.show(null); } },
    show(page) {
      if (!page) { if (!bar.hidden) { bar.hidden = true; key = ''; document.body.classList.remove('talking'); } return true; }
      if (page.key === key && !bar.hidden) return true;
      key = page.key; upAt = performance.now(); bar.dataset.beatId = page.key;
      q('.talk-name').textContent = page.name; q('.talk-name').hidden = !page.name; q('.talk-face i').textContent = page.icon;
      words = page.lines; one = false; line = 0; bar.classList.remove('tight'); write();
      asked = !!page.ask; const ask = q('.talk-ask'); ask.hidden = !asked; ask.replaceChildren(...(page.ask ?? []).map(([id, text]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.say = id; b.textContent = text; return b; })); bar.classList.toggle('asking', asked);
      this.face(page.face); skip.textContent = o.t('Skip'); skip.setAttribute('aria-label', o.t('Skip the talk')); next.setAttribute('aria-label', `${page.said} ${o.t('Go on')}`);
      bar.classList.toggle('last', !page.more); bar.hidden = false; document.body.classList.add('talking'); bar.classList.remove('in'); void bar.offsetWidth; bar.classList.add('in');
      return place() || !this.show(null);
    },
    face(url) { if (img.getAttribute('src') !== url) { if (url) img.src = url; else img.removeAttribute('src'); } img.hidden = !url; q('.talk-face').classList.toggle('plain', !url); },
  };
  return api;
}
