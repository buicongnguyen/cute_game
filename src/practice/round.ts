/**
 * One round at the Practice Yard, seen and heard: the camera comes down in front of the explorer, a ring closes on the beat,
 * and a press (or a movement in front of the player's own camera) makes the explorer do the exercise. Nothing here decides
 * what a round is worth: beat.ts judges, practice-rules.ts pays.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import { YARD } from '../safe-zone.ts';
import { BEATS, type PracticeResult } from '../practice-rules.ts';
import { EXERCISES, LEAD, beatTimes, pose, reach, type Body } from './exercises.ts';
import { Round, type Grade } from './beat.ts';
import { ZONE_SHARE, openCamera, type Webcam } from './motion.ts';
import { esc } from './play.ts';

export type Mode = 'button' | 'camera';
export interface RoundHost { skill(index: number): { name: string; icon: string }; level(index: number): number; finish(index: number, score: number): Promise<PracticeResult | undefined>; /** Back to the yard's window. */ again(index: number): void }
const WORDS: Record<Grade, string> = { perfect: 'Perfect!', good: 'Good!', miss: 'Missed' };
/** What Pepper says to a score: from, words. */
const PEPPER: readonly (readonly [number, string])[] = [[20, 'Not one beat missed! Are you made of carrots?'], [17, 'My soup spoon tapped along the whole time.'], [13, 'That looked almost easy. Almost.'], [8, 'Good! The mat is warm now, too.'], [0, 'I counted along. We were both a little late.']];
/** A tune that climbs with the streak (half steps over the first note), so that a good run sounds like one. */
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

interface Running { index: number; mode: Mode; round: Round; beats: number[]; state: 'ready' | 'count' | 'play' | 'card'; zero: number; drummed: number; kick: number; side: number; gap: number; tired: number; flags: Set<number>; flagged: number; misses: number; cheer: number; head?: { node: T.Object3D; y: number }; was: { fov: number; near: number; far: number; facing: number }; root: T.Object3D }

export function mountRound(s: GameServices, host: RoundHost) {
  const w = s.world, { t } = s, eye = new T.Vector3(), look = new T.Vector3(), $ = <E extends HTMLElement>(name: string) => screen.querySelector<E>(name)!;
  let on: Running | null = null, cam: Webcam | null = null, token = 0;
  const screen = Object.assign(document.createElement('dialog'), { className: 'yard-round', innerHTML:
    `<div class="yr-top"><b class="yr-name"></b><span class="yr-pips" aria-hidden="true">${'<i></i>'.repeat(BEATS)}</span><button type="button" class="yr-quit">✕</button></div>
    <div class="yr-cam" hidden><span class="yr-say"></span><i class="yr-bubble"></i><i class="yr-bubble"></i></div>
    <p class="yr-word" aria-live="polite"></p><p class="yr-streak"></p>
    <button type="button" class="yr-hit"><i class="yr-ring"></i><span class="yr-core"></span><small></small></button>
    <div class="yr-card" hidden></div>` });

  // ---- what is heard: a drum on every beat, a note for every hit
  function sound(kind: 'kick' | 'hat' | 'note', when = 0, pitch = 0) {
    if (s.audio.rest) return; const bus = s.audio.bus('sfx'), ctx = s.audio.ctx; if (!bus || !ctx) return;
    const at = Math.max(ctx.currentTime, when), gain = ctx.createGain(), osc = ctx.createOscillator(), long = kind === 'kick' ? .16 : kind === 'hat' ? .035 : .24;
    osc.type = kind === 'kick' ? 'sine' : kind === 'hat' ? 'square' : 'triangle'; osc.frequency.setValueAtTime(kind === 'kick' ? 150 : kind === 'hat' ? 5200 : 392 * 2 ** (pitch / 12), at); if (kind === 'kick') osc.frequency.exponentialRampToValueAtTime(46, at + .12);
    gain.gain.setValueAtTime(kind === 'kick' ? .7 : kind === 'hat' ? .05 : .32, at); gain.gain.exponentialRampToValueAtTime(.001, at + long); osc.connect(gain).connect(bus); osc.start(at); osc.stop(at + long + .02); osc.onended = () => gain.disconnect();
  }
  /** Drums are set a little ahead on the sound clock, so a slow frame is not heard. */
  function drum(f: Running, now: number) {
    const ctx = s.audio.ctx; if (!ctx) return; const all = [...Array.from({ length: LEAD }, (_, i) => f.beats[0] - (LEAD - i) * f.gap), ...f.beats];
    while (f.drummed < all.length && all[f.drummed] < now + .15) { const at = ctx.currentTime + all[f.drummed] - now; if (at > ctx.currentTime - .05) { sound('kick', at); sound('hat', at + f.gap / 2); } f.drummed++; }
  }

  // ---- the explorer
  const part = (name: string) => w.player.getObjectByName(name) as T.Object3D | undefined;
  const idle = w.heroExtras; w.heroExtras = (m, dt) => {
    idle?.(m, dt); const f = on; if (!f) return; const leg = part('leg-left'), arm = part('arm-left'), body: Body = { armL: arm, armR: part('arm-right'), legL: leg, legR: part('leg-right'), head: part('head'), leg: (leg?.position.y ?? .5) * (w.player.scale.y || 1), arm: .4 * (w.player.scale.y || 1), shoulder: (arm?.position.y ?? 1) * (w.player.scale.y || 1) };
    // The rack is for later: both hands are free.
    for (const name of ['hand-right', 'hand-left']) { const hand = part(name); if (hand) hand.visible = false; }
    f.tired = Math.max(0, f.tired - dt * 1.6); f.kick += dt; f.cheer = Math.max(0, f.cheer - dt);
    if (f.cheer > 0) pose(0, m, body, .5 + .5 * Math.sin(f.cheer * 13), 0, 0, w.time); else pose(f.index, m, body, reach(f.kick, f.gap), f.side, f.tired, w.time);
    m.lift += .1; const head = part('head'); if (head) { f.head ??= { node: head, y: head.position.y }; if (f.head.node === head) head.position.y = f.head.y - .1; } // on the mat; and from this low the neck would look long
  };
  function rep(f: Running, grade: Grade) {
    if (grade === 'miss') { f.tired = 1; return; } f.kick = 0; f.side = 1 - f.side;
    w.fx?.burst({ x: w.position.x, z: w.position.z }, { n: grade === 'perfect' ? 9 : 4, color: grade === 'perfect' ? ['#ffe14d', '#fff7a8', EXERCISES[f.index].color] : ['#fff3d6', '#e8c992'], glow: grade === 'perfect', speed: 2.6, up: 3, size: .12, life: .5, y: grade === 'perfect' ? 1 : .1 });
  }

  // ---- the view
  const tall = () => innerHeight > innerWidth;
  function view(f: Running) {
    const c = w.camera, e = EXERCISES[f.index], x = YARD.x + e.at[0], z = YARD.z + e.at[1], upright = tall(), filmed = f.mode === 'camera' && f.state !== 'card';
    // Upright, the lower part of the screen is the button's (or the upper part the player's own picture).
    look.set(x + (upright ? 0 : filmed ? -1.3 : f.state === 'card' ? 1 : .35), upright ? filmed ? 1.95 : f.state === 'card' ? -.1 : .74 : .95, z); eye.set(look.x + .1, look.y + 1.15, z + 5.3);
    w.cameraTarget.copy(look); w.cameraFocus = look; w.viewOffset.copy(eye).sub(look); w.viewReach = 120; const fov = upright ? 50 : 42; if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
  }

  // ---- a round
  async function start(index: number, mode: Mode) {
    if (on) end(); const mine = ++token, e = EXERCISES[index]; let note = '';
    if (mode === 'camera') { const got = await openCamera(); if (mine !== token) { got?.stop(); return; } if (!got) { note = t('No camera here. The button works just as well!'); mode = 'button'; } else cam = got;
      // The browser's question leaves the game running: whoever walked off, fights or flies by the time it is answered is left alone.
      if (!s.story.free() || Math.hypot(w.position.x - YARD.x, w.position.z - YARD.z) > YARD.r + 3) { stopCamera(); return; } }
    if (w.planet !== 'home' || w.interior || document.hidden) { stopCamera(); return; }
    const fog = w.scene.fog as T.Fog, pace = mode === 'camera' ? e.camPace : e.pace, beats = beatTimes(pace, BEATS);
    on = { index, mode, round: new Round(beats, mode), beats, state: mode === 'camera' ? 'ready' : 'count', zero: performance.now(), drummed: 0, kick: 9, side: 1, gap: pace[0], tired: 0, flags: new Set(), flagged: -1, misses: 0, cheer: 0, root: w.root, was: { fov: w.camera.fov, near: fog.near, far: fog.far, facing: w.facing } };
    w.destination = null; w.route = []; w.position.x = YARD.x + e.at[0] - Math.sin(e.turn) * e.back; w.position.z = YARD.z + e.at[1] - Math.cos(e.turn) * e.back; w.facing = e.turn; fog.near = 70; fog.far = 220;
    if (!screen.isConnected) document.querySelector('#app')!.append(screen); if (!screen.open) screen.showModal();
    document.body.classList.add('in-film', 'in-practice'); s.audio.duck('music', 9, 60);
    screen.dataset.mode = mode; screen.style.setProperty('--mat', e.color); $('.yr-name').textContent = `${e.icon} ${t(e.name)}`; $('.yr-quit').setAttribute('aria-label', t('Stop training')); $('.yr-core').textContent = e.icon; $('.yr-hit small').textContent = t(s.touch() ? 'Tap on the beat' : 'Click or press Space on the beat');
    $('.yr-card').hidden = true; $('.yr-hit').hidden = mode === 'camera'; $('.yr-cam').hidden = mode !== 'camera'; word(''); $('.yr-streak').textContent = note; screen.querySelectorAll<HTMLElement>('.yr-pips i').forEach(pip => { pip.className = ''; });
    if (cam) { $('.yr-cam').prepend(cam.video); $('.yr-cam').classList.add('waiting'); $('.yr-say').innerHTML = `${esc(t('Step back until I can see your head and your arms.'))}<button type="button" class="yr-ready">${esc(t("I'm ready"))}</button>`; $('.yr-ready').focus(); }
    else $('.yr-hit').focus();
    view(on);
  }
  function word(text: string, grade = '') { const p = $('.yr-word'); p.textContent = text; p.className = `yr-word ${grade}`; if (text) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; } }
  const clock = (f: Running) => (performance.now() - f.zero) / 1000;
  function graded(f: Running, beat: number, grade: Grade) {
    screen.querySelectorAll<HTMLElement>('.yr-pips i')[beat].className = grade; word(t(WORDS[grade]), grade); const streak = f.round.streak; $('.yr-streak').textContent = streak > 2 ? t('{n} in a row!', { n: streak }) : '';
    rep(f, grade); f.misses = grade === 'miss' ? f.misses + 1 : 0;
    if (grade !== 'miss') { const step = LADDER[Math.min(LADDER.length - 1, Math.floor((streak - 1) / 2))]; sound('note', 0, step); if (grade === 'perfect') sound('note', 0, step + 7); s.vibrate(grade === 'perfect' ? 18 : 9); const hit = $('.yr-hit'); hit.classList.remove('hit'); void hit.offsetWidth; hit.classList.add('hit'); }
    if (f.mode === 'camera') $('.yr-say').textContent = f.misses >= 4 ? t('I can not see you move. More light, or come a little closer.') : t(EXERCISES[f.index].say);
  }
  function press() { const f = on; if (!f || f.mode !== 'button' || f.state !== 'play' && f.state !== 'count') return; const hit = f.round.hit(clock(f) - .02); if (hit) graded(f, hit.beat, hit.grade); }
  /** A movement where the bubbles are is the press. */
  function watch(f: Running, now: number) {
    if (!cam?.look(performance.now())) return; const beat = f.round.at(now); if (beat < 0) return; if (f.flagged !== beat) { f.flagged = beat; f.flags.clear(); }
    const zones = EXERCISES[f.index].zones[beat % EXERCISES[f.index].zones.length]; zones.forEach((zone, i) => { if (cam!.eye.in(zone) >= ZONE_SHARE) f.flags.add(i); }); if (f.flags.size < zones.length) return;
    const hit = f.round.hit(now); if (hit) graded(f, hit.beat, hit.grade);
  }
  function bubbles(f: Running, now: number) {
    const next = f.round.next, zones = next < 0 ? [] : EXERCISES[f.index].zones[next % EXERCISES[f.index].zones.length], left = next < 0 ? 9 : f.beats[next] - now, near = Math.max(0, Math.min(1, 1 - left / f.gap));
    screen.querySelectorAll<HTMLElement>('.yr-bubble').forEach((b, i) => { const zone = zones[i], show = !!zone && left < f.gap; b.hidden = !show; if (!show) return; b.style.left = `${(zone[0] + zone[2]) * 50}%`; b.style.top = `${(zone[1] + zone[3]) * 50}%`; b.style.transform = `translate(-50%,-50%) scale(${.35 + .65 * near})`; b.classList.toggle('now', Math.abs(left) < .3); });
  }
  async function card(f: Running) {
    f.state = 'card'; const score = f.round.score, k = host.skill(f.index), mine = token, paid = await host.finish(f.index, score); if (on !== f || mine !== token) return;
    stopCamera(); $('.yr-hit').hidden = $('.yr-cam').hidden = true; word(''); $('.yr-streak').textContent = '';
    const stars = score >= 18 ? 3 : score >= 12 ? 2 : score >= 5 ? 1 : 0, need = paid && paid.need, most = paid && !paid.up && need ? need : 1, from = paid && !paid.up && need ? paid.from / most * 100 : 0, to = paid ? need ? paid.to / need * 100 : 100 : 0;
    const box = $('.yr-card'); box.innerHTML = `<div class="yr-stars" role="img" aria-label="${esc(t('{n} of 3 stars', { n: stars }))}">${[1, 2, 3].map(n => `<i class="${n <= stars ? 'on' : ''}">★</i>`).join('')}</div><h2>${score} / ${BEATS}${paid?.record && score ? ` <small>${esc(t('New best!'))}</small>` : ''}</h2><p class="yr-pepper">${esc(t('Pepper'))}: “${esc(t(PEPPER.find(([min]) => score >= min)![1]))}”</p>`
      + (paid ? `<div class="yr-skill${paid.up ? ' up' : ''}"><b>${k.icon} ${esc(paid.up ? t('{skill} is now level {n}!', { skill: t(k.name), n: paid.level }) : `${t(k.name)} · ${t('Level {n}', { n: paid.level })}`)}</b><span class="yard-bar"><i style="width:${from}%"></i><em>${need ? `${paid.to} / ${need}` : esc(t('Highest level'))}</em></span>${paid.points ? `<small>+${paid.points}${paid.fresh ? ` · ${esc(t('double today'))}` : ''}</small>` : ''}</div><p class="yr-warm">🔥 ${esc(t('Warm muscles: +10% attack for 3 minutes'))}</p>` : '')
      + `<div class="yr-buttons"><button type="button" class="yr-more">${esc(t('Again'))}</button><button type="button" class="yr-done">${esc(t('Done'))}</button></div>`;
    box.hidden = false; $(score ? '.yr-done' : '.yr-more').focus({ preventScroll: true }); requestAnimationFrame(() => requestAnimationFrame(() => { const fill = box.querySelector<HTMLElement>('.yard-bar i'); if (fill) fill.style.width = `${to}%`; }));
    if (paid?.up) { f.cheer = 2.4; s.tone('levelUp'); s.vibrate([30, 40, 60]); w.fx?.burst({ x: w.position.x, z: w.position.z }, { n: 40, color: ['#ffe14d', '#fff7a8', '#ff8fb8', EXERCISES[f.index].color], glow: true, speed: 4, up: 7, size: .18, life: 1.6, y: 1 }); } else { if (stars > 1) f.cheer = 1.2; s.tone(stars > 1 ? 'rewardMedium' : 'rewardSmall'); }
  }
  function stopCamera() { cam?.stop(); cam?.video.remove(); cam = null; }
  function end() {
    token++; stopCamera(); const f = on; if (!f) return; on = null; const fog = w.scene.fog as T.Fog; fog.near = f.was.near; fog.far = f.was.far; w.camera.fov = f.was.fov; w.camera.updateProjectionMatrix(); w.cameraFocus = null; w.facing = 0;
    if (f.head) f.head.node.position.y = f.head.y; for (const name of ['hand-right', 'hand-left']) { const hand = part(name); if (hand) hand.visible = true; } for (const name of ['arm-left', 'arm-right']) part(name)?.scale.set(1, 1, 1); for (const name of ['leg-left', 'leg-right', 'head']) part(name)?.rotation.set(0, 0, 0);
    w.cameraTarget.copy(w.position); w.resize(); document.body.classList.remove('in-film', 'in-practice'); if (screen.open) screen.close(); s.audio.duck('music', 1, .1);
  }

  screen.addEventListener('cancel', event => { event.preventDefault(); end(); });
  screen.addEventListener('pointerdown', event => { const target = event.target as Element; if (target.closest('.yr-quit,.yr-card,.yr-ready')) return; event.preventDefault(); press(); });
  screen.addEventListener('keydown', event => { const f = on; if (!f || event.repeat || f.state === 'card' || f.state === 'ready' || (event.target as Element).closest('.yr-quit') && event.code !== 'Space') return; if (['Space', 'Enter', 'KeyF', 'KeyJ', 'ArrowDown', 'ArrowUp'].includes(event.code)) { event.preventDefault(); press(); } event.stopPropagation(); });
  screen.addEventListener('click', event => {
    const target = event.target as Element, f = on; if (!f) return;
    if (target.closest('.yr-quit')) { end(); } else if (target.closest('.yr-ready')) { f.state = 'count'; f.zero = performance.now() + 2600; $('.yr-cam').classList.remove('waiting'); $('.yr-say').textContent = t(EXERCISES[f.index].say); s.tone('click'); }
    else if (target.closest('.yr-more')) { s.tone('click'); void start(f.index, f.mode); } else if (target.closest('.yr-done')) { const index = f.index; end(); s.tone('close'); host.again(index); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) end(); }); addEventListener('pagehide', () => end());

  let padDown = true;
  return {
    start, end, press, get on() { return !!on; }, get state() { return on?.state ?? ''; }, get round() { return on?.round; }, get time() { return on ? clock(on) : 0; },
    frame(_dt: number) {
      const f = on; if (!f) return; if (f.root !== w.root || w.planet !== 'home') { end(); return; } view(f); if (f.state === 'card') return; if (f.state === 'ready') { bubbles(f, -9); return; }
      const now = clock(f), pads = globalThis.navigator?.getGamepads?.() ?? [], down = [...pads].some(p => p?.buttons.slice(0, 8).some(b => b.pressed)); if (down && !padDown) press(); padDown = down; drum(f, now);
      if (f.state === 'count') { const left = Math.ceil((f.beats[0] - now) / f.gap) - 1; if (left <= 0) { f.state = 'play'; word(t('Go!'), 'go'); } else { const text = left > 9 ? '' : `${left}`; if ($('.yr-word').textContent !== text) word(text, 'count'); } }
      const next = f.round.next; if (next >= 0) { const gap = next ? f.beats[next] - f.beats[next - 1] : f.gap, near = Math.max(0, Math.min(1, 1 - (f.beats[next] - now) / gap)); f.gap = gap; $('.yr-ring').style.transform = `scale(${2.15 - 1.15 * near})`; $('.yr-ring').style.opacity = `${.25 + .75 * near}`; $('.yr-hit').classList.toggle('now', Math.abs(f.beats[next] - now) < .12); }
      if (f.mode === 'camera') { watch(f, now); bubbles(f, now); }
      for (const beat of f.round.pass(now)) graded(f, beat, 'miss');
      if (f.round.done && now > f.beats[BEATS - 1] + .7) void card(f);
    },
  };
}
