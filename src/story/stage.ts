/**
 * The part of the story that is seen, not read (a chunk of its own, asked for as soon as the story plays): the cast in the
 * world (cast.ts), the keeper's book (book.ts), and the films (films.ts). A film is played in the world itself: the
 * camera is moved, bodies are put on the ground, and the night is the same light the cold places have. While it is on an
 * open dialog lies over the screen, so the game rests; a tap goes on, Skip ends it.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { FriendId } from '../friends-state.ts';
import { Actor, loadBody } from './actor.ts';
import { Cast, type CastHost } from './cast.ts';
import { mountCalls } from './calls.ts';
import { mountGroves } from './groves.ts';
import { BOOK, pageOf } from './book.ts';
import { FILMS, type Film, type Move, type Shot } from './films.ts';
import { SPEAKERS, type Line } from './lines.ts';
import { pageSeconds } from './scenes.ts';
import { creatureKit } from '../creature-art.ts';
import { outlinesEnabled, setOutlinesEnabled } from '../outline.ts';

const ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The film's lens is told for a wide screen; on a phone held upright it takes in more height, so the sides are not lost. */
const lens = (fov: number, aspect: number) => { const half = Math.tan(fov * Math.PI / 360), wide = half * 1.6; return Math.min(76, 2 * Math.atan(Math.max(half, wide * .74 / aspect)) * 180 / Math.PI); };

/** How high the chin of each is (m): the portrait camera (hero-portrait.ts) frames a part called `head` from there up. */
const CHIN = { nib: .33, wick: .74 } as const;

export type StageHost = Omit<CastHost, 's' | 'found'> & { /** After a film: the explorer goes on. */ over(): void };
export function mountStage(s: GameServices, host: StageHost) {
  const w = s.world, { t } = s, esc = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const cast = new Cast({ ...host, s, found: id => { s.tone('discover'); openPage(id); } }), calls = mountCalls(s, cast), groves = mountGroves(s, type => calls.large?.type === type);

  // ---- the book
  const art = (id: string) => `<svg class="book-art" viewBox="0 0 240 120" aria-hidden="true">${pageOf(id)?.art ?? ''}</svg>`;
  const sheet = (id: string) => { const p = pageOf(id)!, n = BOOK.indexOf(p) + 1; return `<article class="book-page">${art(id)}${p.lines.map(l => `<p>${esc(t(l))}</p>`).join('')}<footer>${p.icon} ${n}/${BOOK.length}</footer></article>`; };
  function openPage(id: string) { if (pageOf(id)) s.openDialog('book', "The keeper's book", `${sheet(id)}<div class="button-row"><button class="primary" data-action="close">${esc(t('Close the book'))}</button></div>`, t('A TORN PAGE'), pageOf(id)!.icon); }
  /** The pages found so far, for the Journal; and the films seen, to see again. */
  function shelf(has: (note: string) => boolean, seen: (id: string) => boolean) {
    const pages = BOOK.filter(p => has(p.id)), films = Object.keys(FILMS).filter(seen);
    return (pages.length ? `<details class="story-done"><summary>📖 ${esc(t("The keeper's book"))} · ${pages.length}/${BOOK.length}</summary>${pages.map(p => sheet(p.id)).join('')}</details>` : '')
      + (films.length ? `<div class="story-films">${films.map(id => `<button class="soft-button" data-film="${id}">🎬 ${esc(t(id === 'theft' ? 'The first night' : 'The morning'))}</button>`).join('')}</div>` : '');
  }

  // ---- films
  let on: { film: Film; lines: readonly Line[]; shot: number; line: number; at: number; long: number; moved: number; actors: Map<string, Actor>; done(): void; was: { fov: number; near: number; far: number; boarded: boolean; x: number; z: number; face: number; zoom: number; ink: boolean }; breath: number; rise: Map<Actor, { from: number; to: number }> } | null = null, screen: HTMLDialogElement | null = null, root: unknown = null;
  const eye = new T.Vector3(), look = new T.Vector3(), coal = new T.Group(); let waiting: string | null = null;
  const need = (film: Film) => Promise.all([...new Set(Object.values(film.cast).map(c => c[0]))].map(loadBody));
  const loaded = new Set<string>();
  /** Starts a film; false when it can not be shown (the talk bar tells it then). `wait` while its bodies are on their way. */
  function play(id: string, lines: readonly Line[], done: () => void): boolean | 'wait' {
    const film = FILMS[id]; if (!film || w.planet !== 'home' || !w.night || !w.look || w.interior || !w.camera) return false;
    if (!loaded.has(id)) { if (waiting !== id) { waiting = id; void need(film).then(() => { loaded.add(id); }); } return 'wait'; }
    if (!Object.values(film.cast).every(c => creatureKit.has(c[0]))) return false;
    const fog = w.scene.fog as T.Fog, actors = new Map(Object.entries(film.cast).map(([name, [type, size]]) => { const a = Actor.make(type, size); a.root.visible = false; w.root.add(a.root); return [name, a] as const; }));
    on = { film, lines, shot: -1, line: 0, at: 0, long: 0, moved: 0, actors, done, breath: 1, rise: new Map(), was: { fov: w.camera.fov, near: fog.near, far: fog.far, boarded: w.boarded, x: w.position.x, z: w.position.z, face: w.facing, zoom: w.zoom, ink: outlinesEnabled() } }; root = w.root;
    cast.hidden = true; setOutlinesEnabled(false); fog.near = 95; fog.far = 330; w.viewReach = 150; w.boarded = !film.hero; w.destination = null; w.route = [];
    if (film.hero) { [w.position.x, w.position.z, w.facing] = film.hero; } if (film.friends && w.story) w.story.seats = Object.fromEntries(Object.entries(film.friends).map(([who, [x, z, face]]) => [who, { x, z, face, pose: 'idle' }])) as Partial<Record<FriendId, never>>;
    const lit = s.home.emberKit.instance('hand_coal_lit'); coal.clear(); if (lit) { new T.Box3().setFromObject(lit).getCenter(lit.position).negate(); coal.add(lit); coal.scale.setScalar(.2); }
    document.body.classList.add('in-film'); show(); s.audio.duck('music', 4, 60); next(); return true;
  }
  function show() {
    screen ??= Object.assign(document.createElement('dialog'), { className: 'story-film', innerHTML: '<button type="button" class="film-next"><span class="film-words" aria-live="polite"><b></b><span></span></span></button><button type="button" class="film-skip"></button>' });
    if (!screen.isConnected) {
      document.querySelector('#app')!.append(screen); screen.addEventListener('cancel', e => { e.preventDefault(); end(); });
      screen.querySelector('.film-next')!.addEventListener('click', () => { if (on && on.at > .5) next(); }); screen.querySelector('.film-skip')!.addEventListener('click', end);
    }
    screen.querySelector('.film-skip')!.textContent = t('Skip'); screen.setAttribute('aria-label', t('The story')); if (!screen.open) screen.showModal(); screen.querySelector<HTMLElement>('.film-next')!.focus();
  }
  function next() {
    if (!on) return; if (++on.shot >= on.film.shots.length) return end();
    const shot = on.film.shots[on.shot], said = on.lines.slice(on.line, on.line += shot.lines ?? 0), text = said.map(l => t(l[1]));
    on.at = 0; on.moved = 0; on.rise.clear(); on.long = Math.max(shot.s, text.length ? pageSeconds(text) + .4 : 0);
    if (screen) { const [who, words] = Array.from(screen.querySelectorAll<HTMLElement>('.film-words > *')); who.textContent = said[0] ? t(SPEAKERS[said[0][0]]) : ''; who.hidden = !who.textContent; words.textContent = text.join(' '); screen.classList.toggle('told', said[0]?.[0] === 'story'); }
    if (shot.tone) s.tone(shot.tone); if (shot.shake) w.fx?.shake(shot.shake); if (shot.breath !== undefined) on.breath = shot.breath;
    if (w.hand && shot.coal !== undefined) s.home.lightHand(w.hand, shot.coal);
    if (shot.spark) w.fx?.burst({ x: shot.spark[0], y: shot.spark[1], z: shot.spark[2] }, { n: 26, color: ['#ffd36a', '#ff9fc4', '#fff3c4', '#ffb14a'], glow: true, speed: 3, up: 5, size: .16, life: 1.3, gravity: 4, y: 0 });
    frame(0);
  }
  function act(m: Move, shot: Shot) {
    if (m.who === 'hero' && m.put) { [w.position.x, w.position.z] = m.put; w.facing = m.put[2] ?? w.facing; return; }
    const seat = w.story?.seats?.[m.who as FriendId]; if (seat) { if (m.put) { [seat.x, seat.z] = m.put; seat.face = m.put[2] ?? seat.face; } if (m.act) seat.pose = m.act === 'wave' ? 'cheer' : 'idle'; return; }
    const a = on!.actors.get(m.who); if (!a) return; a.root.visible = !m.hide; if (m.hide) return;
    if (m.put) a.put(m.put[0], m.put[1], m.put[2], m.put[3] ?? 0); if (m.go) a.go(...m.go); if (m.act) a.act = m.act; if (m.calm !== undefined) a.calm = m.calm; if (m.tilt !== undefined) a.tilt = m.tilt;
    if (m.watch !== undefined) a.watch = typeof m.watch === 'string' ? on!.actors.get(m.watch) ?? null : m.watch ? { x: m.watch[0], z: m.watch[1] } : null;
    if (m.rise !== undefined) on!.rise.set(a, { from: a.y, to: m.rise }); void shot;
  }
  function end() {
    const f = on; if (!f) return; on = null; const fog = w.scene.fog as T.Fog;
    for (const a of f.actors.values()) a.root.removeFromParent(); coal.removeFromParent();
    w.night!.k = 0; w.night!.ring = 0; w.night!.lamp = undefined; fog.near = f.was.near; fog.far = f.was.far; w.camera.fov = f.was.fov; w.camera.updateProjectionMatrix(); w.boarded = f.was.boarded; w.cameraFocus = null; w.position.x = f.was.x; w.position.z = f.was.z; w.facing = f.was.face; if (f.film.friends && w.story) w.story.seats = undefined;
    w.cameraTarget.copy(w.position); w.resize(); // the usual camera, view and shadow box
    if (w.hand) s.home.lightHand(w.hand, s.home.warmPlaces(s.state()).village);
    setOutlinesEnabled(f.was.ink); document.body.classList.remove('in-film'); if (screen?.open) screen.close(); cast.hidden = false; s.audio.duck('music', 1, .1); f.done(); host.over();
  }
  function frame(dt: number) {
    const f = on; if (!f) return; if (root !== w.root) return end();
    const shot = f.film.shots[f.shot]; f.at += dt; if (f.at >= f.long) return next();
    const k = Math.min(1, f.at / f.long), e = ease(k), night = w.night!, dawn = shot.dawn ? Math.max(0, f.at - .4) : 0;
    shot.moves?.forEach((m, i) => { if (!(f.moved & 1 << i) && f.at >= (m.at ?? 0)) { f.moved |= 1 << i; act(m, shot); } });
    // Morning runs over the land from the hand; what is left of the night goes with it.
    night.k = dawn > 2.6 ? 0 : shot.night ?? 0; night.lit = shot.lit ?? true; night.lamp = shot.lamp; night.ring = dawn > 0 && dawn <= 2.6 ? .1 + 150 * (dawn / 2.6) ** 2 : 0;
    for (const [a, r] of f.rise) a.y = mix(r.from, r.to, ease(Math.min(1, k * 1.5)));
    for (const [name, a] of f.actors) if (a.root.visible) { a.step(dt, w.time); if (name === 'bo') a.root.scale.y = a.size * (1 + Math.sin(w.time * 1.1) * .022 * f.breath); }
    if (shot.carried) { const n = f.actors.get('nib')!; if (coal.parent !== w.root) w.root.add(coal); coal.position.set(n.x + Math.sin(n.face) * .36, .34, n.z + Math.cos(n.face) * .36); } else coal.removeFromParent();
    const c = w.camera, from = shot.from, to = shot.to ?? from, at = shot.lookTo ?? shot.look;
    eye.set(mix(from[0], to[0], e), mix(from[1], to[1], e), mix(from[2], to[2], e)); look.set(mix(shot.look[0], at[0], e), mix(shot.look[1], at[1], e), mix(shot.look[2], at[2], e));
    w.cameraTarget.copy(look); w.cameraFocus = look; w.viewOffset.copy(eye).sub(look); w.viewReach = 150;
    const fov = lens(shot.fov ?? 38, c.aspect); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
  }
  return {
    /** A portrait for the talk bar; '' while the body is not there. */
    face(who: 'nib' | 'wick') { if (!creatureKit.has(who)) { void loadBody(who); return ''; } return s.story.shot(() => { const a = Actor.make(who), head = new T.Group(), up = CHIN[who] + .13; a.root.userData.environment = false; a.step(.01, 1); head.name = 'head'; head.position.y = up; a.root.position.y = -up; head.add(a.root); return new T.Group().add(head); }); },
    cast, calls, groves, play, shelf, openPage, end, get on() { return !!on; }, get shot() { return on ? on.shot : -1; },
    frame(dt: number) { cast.frame(dt); groves.frame(dt); frame(dt); },
  };
}
export type Stage = ReturnType<typeof mountStage>;
