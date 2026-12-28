/**
 * The looks of the ten story costumes' forty skills (combat.ts DISGUISE_KITS). Everything is a toy, a party trick or a
 * bedtime thing: a paper plane, toy blocks, a wind-up key, a bathtub, a snow globe. Solid parts are a few shared shapes;
 * everything that glows, smokes or splashes is a card (glow-cards.ts). The rules of skill-visuals.ts hold here too: no
 * bigger than what the cast hits, areas marked by rings and lines, nothing allocated that is not a number.
 */
import { DZ, orbit } from './combat.ts';
import type { Builder, LookContext, Painter, Shape } from './skill-visuals.ts';

const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** 0 to 1 in the first `s` seconds; 1 until the last `s` seconds, then down to 0. */
const come = (c: LookContext, s = .2) => clamp(c.a / s), go = (c: LookContext, s = .3) => clamp((c.life - c.a) / s);
const env = (c: LookContext, i = .2, o = .3) => come(c, i) * go(c, o);
/** Pieces at this graphics setting. */
const cnt = (c: LookContext, n: number) => Math.max(1, Math.ceil(n * c.n));
const hash = (i: number) => { const s = S(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** A little overshoot: things pop up like toys. */
const pop = (k: number) => { const q = clamp(k) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };

/** A place and a heading; parts are put in metres to its side, up and ahead. */
interface Spot { x: number; y: number; z: number; f: number }
const spot: Spot = { x: 0, y: 0, z: 0, f: 0 };
const from = (x: number, y: number, z: number, f: number) => { spot.x = x; spot.y = y; spot.z = z; spot.f = f; };
const px = (side: number, ahead: number) => spot.x + C(spot.f) * side + S(spot.f) * ahead, pz = (side: number, ahead: number) => spot.z - S(spot.f) * side + C(spot.f) * ahead;
const part = (p: Painter, kind: Shape, color: string, side: number, up: number, ahead: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => p.put(kind, color, px(side, ahead), spot.y + up, pz(side, ahead), sx, sy, sz, rx, spot.f + ry, rz);

/** Cartoon dust rolling out from a landing. */
function dust(p: Painter, c: LookContext, r: number, k: number, n = 8, color = '#efdcb8') {
  if (k <= 0 || k >= 1) return; for (let i = 0; i < cnt(c, n); i++) { const q = i * TAU / n + .4, d = r * (.4 + .42 * k), s = r * .13 * (1 + k) * (.8 + .5 * hash(i)); p.face('puff', color, c.x + S(q) * d, c.y + s * .6 + k * .35, c.z + C(q) * d, s, s, (1 - k) * .6, 0, hash(i)); }
}
/** Small bright pieces thrown out and up, falling again. `k` 0 to 1 is their flight. */
function throwOut(c: LookContext, i: number, n: number, reach: number, up: number, k: number, out: number[]) { const q = i / n * TAU + hash(i) * .9, d = reach * (.35 + .65 * hash(i + 9)) * (1 - (1 - k) ** 2); out[0] = c.x + S(q) * d; out[1] = c.y + .3 + up * (.5 + hash(i + 3)) * (k * 2.6 - k * k * 2.7); out[2] = c.z + C(q) * d; }
const at = [0, 0, 0];
const CONFETTI = ['#ff4b5c', '#ffc12e', '#2fb8ff', '#3fce5b', '#ff7ad0'];

// ---------------------------------------------------------------- Superhero
const capewhirl: Builder = (p, c) => {
  const f = env(c, .12, .3);
  for (let i = 0; i < 4; i++) { const h = .35 + i * .33, r = c.r * (.98 - i * .13), q = c.a * (13 - i) + i * 1.7; p.flat('slash', i % 2 ? '#ff8a3a' : '#ff2f45', c.x, c.y + h, c.z, r, r, q, f, .5, .62); p.face('spark', '#fff0b0', c.x + S(q + 1.4) * r * .93, c.y + h, c.z + C(q + 1.4) * r * .93, .34, .34, f); }
  p.flat('ring', '#ff5a5a', c.x, c.y, c.z, c.r, c.r, 0, f * .8, .1);
  for (let i = 0; i < cnt(c, 6); i++) { const k = (c.a * 1.6 + i / 6) % 1, q = i * 2.4 + c.a * 6, d = c.r * (.5 + .4 * k); p.face('puff', '#fff1dc', c.x + S(q) * d, c.y + .15 + k * .5, c.z + C(q) * d, .3 + .2 * k, undefined, (1 - k) * f * .8, 0, hash(i)); }
};
const paperplane: Builder = (p, c) => {
  const s = pop(c.a / .15) * go(c, .15), bob = S(c.a * 14) * .05; from(c.x, c.y + .1 + bob, c.z, c.f);
  for (const w of [-1, 1]) { // two folded wings with a red and a blue edge, and the keel under them
    part(p, 'tri', '#ffffff', w * .72 * s, .3, .1, .74 * s, 1, 2.15 * s, 0, -w * .33, w * .38); part(p, 'tri', w > 0 ? '#ff3b52' : '#2f9bff', w * 1.12 * s, .47, -.95 * s, .42 * s, 1, 1.05 * s, 0, -w * .33, w * .38);
    p.line(w > 0 ? '#c81e3c' : '#1f6fe0', px(0, 2.2 * s), spot.y + .1, pz(0, 2.2 * s), px(w * 1.85 * s, -1.85 * s), spot.y + .75, pz(w * 1.85 * s, -1.85 * s), .07, s, 0, 0);
  }
  part(p, 'tri', '#c9d6f5', 0, -.1, .1, .42 * s, 1, 2.1 * s, 0, 0, PI / 2);
  for (const side of [-1.05, 1.05, -.5, .5]) p.line('#dff1ff', px(side * 1.5, -4.2 * s), spot.y + .4, pz(side * 1.5, -4.2 * s), px(side * 1.5, -2), spot.y + .45, pz(side * 1.5, -2), .1, .8 * s, 1);
  for (let i = 0; i < cnt(c, 10); i++) { const k = (c.a * 2 + i / 10) % 1, side = (hash(i) - .5) * 2.4, q = c.a * 9 + i; p.turned('petal', CONFETTI[i % 5], px(side, -.8 - k * 3), spot.y + .5 + S(q) * .3 + k * .3, pz(side, -.8 - k * 3), .13, .09, q, i, q * .7, false, 1 - k); }
};
const comicpow: Builder = (p, c) => {
  const run = clamp(c.a / DZ.comicpow.delay), ahead = .8 + (c.r - .8) * run, back = clamp((c.a - .35) / .25), s = 1 - back; from(c.x, c.y + 1.05, c.z, c.f);
  if (s > 0) { // a big red boxing glove on a spring
    part(p, 'orb', '#ff2f45', 0, 0, ahead - .55, .8 * s, .72 * s, .86 * s); part(p, 'orb', '#ff5a68', -.62 * s, .12, ahead - .75, .36 * s, .34 * s, .5 * s); part(p, 'cyl', '#ffffff', 0, 0, ahead - 1.35, .56 * s, .42 * s, .56 * s, PI / 2); part(p, 'torus', '#ffc12e', 0, 0, ahead - 1.55, .5 * s, .5 * s, .5 * s, PI / 2);
    for (let i = 0; i < 7; i++) { const d = .5 + (ahead - 2.1) * i / 6; if (d < ahead - 1.6) part(p, 'torus', i % 2 ? '#c8d2e6' : '#eef3ff', 0, 0, d, .3 * s, .3 * s, .3 * s, PI / 2 + .25); }
    for (const [x, y] of [[-.9, .5], [.9, .5], [-.95, -.45], [.95, -.45]]) p.line('#fff3b0', px(x, ahead - 3.4 * run), spot.y + y, pz(x, ahead - 3.4 * run), px(x, ahead - .4), spot.y + y, pz(x, ahead - .4), .1, s, 1);
  }
  const b = clamp((c.a - DZ.comicpow.delay * .8) / .12), out = go(c, .22); if (b > 0) { const w = 1.55 * pop(b) * (.55 + .45 * out), x = px(0, c.r - 1), z = pz(0, c.r - 1);
    p.face('burst', '#ff4b2e', x, spot.y + .25, z, w * 1.12, w * 1.02, out, .2, .3, 1); p.face('burst', '#ffd23f', x, spot.y + .3, z, w * .84, w * .76, out, -.12, .7); p.flat('ring', '#ffd23f', x, c.y, z, w, w, 0, out, .16);
    for (let i = 0; i < cnt(c, 7); i++) { const q = i * .9 + .3, d = w * (.8 + (1 - out) * .3); p.face('star', CONFETTI[i % 5], x + S(q) * d, spot.y + .3 + C(q) * d * .75, z, .2 * out, undefined, 1, q); } }
};
const toyblock: Builder = (p, c) => {
  const land = DZ.blocktower.fall, k = clamp(c.a / land), h = 4.6 * (1 - k * k), after = c.a - land, q = after > 0 ? clamp(after / .25) : 0, squash = q > 0 && q < 1 ? 1 - .3 * S(q * PI) : 1, s = 1.35 * (.5 + .5 * k) * go(c, .16), y = c.y + h + s * squash / 2, roll = (1 - k) * 1.4;
  from(c.x, y, c.z, c.f); part(p, 'box', c.color, 0, 0, 0, s * (2 - squash), s * squash, s * (2 - squash), roll * .6, 0, roll);
  if (k >= 1) for (let i = 0; i < 4; i++) { const f = c.f + i * PI / 2, d = s / 2 + .03, w = s * .36; p.put('box', '#fff6e0', c.x + S(f) * (d - .02), y, c.z + C(f) * (d - .02), s * .78, s * .78 * squash, .04, 0, f); p.turned(i % 2 ? 'heart' : 'star', c.color, c.x + S(f) * (d + .03), y, c.z + C(f) * (d + .03), w, w * squash, 0, f, 0, true); }
  if (k < 1) { p.flat('ring', c.color, c.x, c.y, c.z, c.r * (1.15 - .15 * k), undefined, 0, k * .9, .12); p.line('#ffffff', c.x, y + 3, c.z, c.x, y + .6, c.z, .3, k * .7, 1); }
  else { dust(p, c, c.r, clamp(after / .5), 9, '#fff1d8'); if (after < .25) p.flat('ring', '#ffffff', c.x, c.y, c.z, c.r * clamp(after / .16), undefined, 0, 1 - after / .25, .3); }
};

// ---------------------------------------------------------------- Shadow ninja
const paperswap: Builder = (p, c) => {
  for (let i = 0; i < cnt(c, 7); i++) { const q = i * .9, d = c.r * (.25 + .5 * c.t), s = .55 * (1 - c.t * .4); p.face('puff', i % 2 ? '#7a63d8' : '#a996f5', c.x + S(q) * d, c.y + .5 + (i % 3) * .4 + c.t * .4, c.z + C(q) * d, s, s, 1 - c.t, 0, hash(i)); }
  for (let i = 0; i < cnt(c, 12); i++) { throwOut(c, i, 12, c.r, 1.6, c.t, at); const q = c.a * 8 + i * 2; p.put('tri', i % 3 ? '#ffffff' : '#c9b8ff', at[0], Math.max(c.y + .05, at[1] + .5), at[2], .16, 1, .2, q, i, q * .6); }
};
const moonthread: Builder = (p, c) => {
  const k = clamp(c.a / DZ.moonthread.delay), f = go(c, .3), dx = S(c.f), dz = C(c.f), n = 6, y = c.y + 1; let ax = c.x, ay = y, az = c.z;
  for (let i = 1; i <= n; i++) { const u = i / n * k, bx = c.x + dx * c.r * u, bz = c.z + dz * c.r * u, by = y - .35 * S(u * PI) + .05 * S(c.a * 9 + i); p.line('#6f8dff', ax, ay, az, bx, by, bz, .1, f, 0, .2); ax = bx; ay = by; az = bz; }
  const u = (c.a * 1.3) % 1; p.face('spark', '#ffffff', c.x + dx * c.r * u * k, y, c.z + dz * c.r * u * k, .3, undefined, f);
  if (k < 1) return; const x = c.x + dx * c.r, z = c.z + dz * c.r, w = .75 * pop((c.a - .2) / .2);
  for (let i = 0; i < 4; i++) p.turned('ring', i % 2 ? '#c4d2ff' : '#5b7bff', x, c.y + .35 + i * .35, z, w, w, .16 * (i % 2 ? 1 : -1), c.a * 2 + i, 0, false, f, .14);
  p.turned('heart', '#a9bcff', x - .22, c.y + 1.75, z, .26 * w, .26 * w, 0, 0, PI / 2, true, f); p.turned('heart', '#a9bcff', x + .22, c.y + 1.75, z, .26 * w, .26 * w, 0, 0, -PI / 2, true, f);
};
const moonslash: Builder = (p, c) => {
  const k = clamp(c.t * 1.7), f = 1 - c.t, q = c.f + k * 2.2;
  p.turned('slash', '#5470ff', c.x, c.y + .95, c.z, c.r, c.r, .5 * S(c.f), q, .5 * C(c.f), false, f, .42, .6); p.turned('slash', '#c9d6ff', c.x, c.y + .97, c.z, c.r * .92, c.r * .92, .5 * S(c.f), q, .5 * C(c.f), false, f, .34, .3);
  p.face('glow', '#a9c4ff', c.x, c.y + .9, c.z, c.r * .6 * f, undefined, f * .8); p.face('spark', '#ffffff', c.x, c.y + 1, c.z, .8 * f, undefined, f, c.f);
};

// ---------------------------------------------------------------- Archmage
const orbitstars: Builder = (p, c) => {
  const f = env(c, .3, .4), K = DZ.orbitstars; p.flat('ring', '#8f7bff', c.x, c.y, c.z, c.r, undefined, 0, f * .55, .06);
  for (let i = 0; i < K.count; i++) {
    for (let j = cnt(c, 7); j > 0; j--) { const o = orbit(i, K.count, c.a - j * .055, K.spin, c.r), s = 1 - j / 8; p.face('glow', i === 1 ? '#ff8ad8' : i ? '#7fd0ff' : '#ffc12e', c.x + o.x, c.y + .85, c.z + o.z, .42 * s, undefined, f * s * .8); }
    const o = orbit(i, K.count, c.a, K.spin, c.r), x = c.x + o.x, z = c.z + o.z, y = c.y + .9 + S(c.a * 5 + i * 2) * .1; p.face('rays', '#ffd86a', x, y, z, .95, undefined, f, 0, c.a * .3); p.face('star', i === 1 ? '#ff7ad0' : i ? '#4fbaff' : '#ffc92e', x, y, z, .56 * f, undefined, f, c.a * 2.4 + i);
  }
};
const page: Builder = (p, c) => {
  const big = c.r > 2, s = pop(c.a / .18) * go(c, .12) * (big ? .85 : .55), curl = big ? clamp((c.t - .7) / .3) : c.t; from(c.x, c.y + .06, c.z, c.f);
  for (const side of [-1, 1]) { const tilt = side * (.12 + curl * 1.1); part(p, 'box', '#fff3d6', side * .62 * s, .06 + Math.abs(S(tilt)) * .6 * s, 0, 1.2 * s, .05, 1.65 * s, 0, 0, tilt); if (!curl) for (let i = 0; i < 4; i++) part(p, 'box', '#6a55c8', side * .62 * s, .14 + Math.abs(S(tilt)) * .6 * s, (.5 - i * .33) * s, .8 * s, .02, .07, 0, 0, tilt); }
  part(p, 'box', '#7a4bd8', 0, .02, 0, 2.6 * s, .05, 1.85 * s);
  p.flat('rune', '#7a4bff', c.x, c.y + .02, c.z, big ? c.r * come(c, .3) : 1.2 * s, undefined, 0, go(c, .2) * .85, c.a * .12);
  for (let i = 0; i < cnt(c, 8); i++) { const k = (c.a * 1.5 + i / 8) % 1, q = i * 2.4; p.face(i % 2 ? 'spark' : 'note', i % 2 ? '#d8caff' : '#7a5cff', c.x + S(q) * .8, c.y + .3 + k * 1.8, c.z + C(q) * .8, .2, undefined, (1 - k) * s, S(c.a * 3 + i) * .4); }
};
const inkburst: Builder = (p, c) => {
  const k = clamp(c.t * 2), f = 1 - clamp((c.t - .4) / .6); p.flat('ring', '#7a5cff', c.x, c.y, c.z, c.r * (1 - (1 - k) ** 3), undefined, 0, f, .22);
  for (let i = 0; i < 6; i++) { const q = i * 1.05, d = c.r * (i ? .55 : 0) * k, s = c.r * (i ? .26 : .46) * k; p.flat('pool', '#4a35c8', c.x + S(q) * d, c.y + .01 * i, c.z + C(q) * d, s, s, q, f, hash(i), .8); }
  for (let i = 0; i < cnt(c, 12); i++) { throwOut(c, i, 12, c.r * .9, 1.7, c.t, at); if (at[1] > c.y) p.put('orb', i % 3 ? '#5a44e0' : '#a58bff', at[0], at[1], at[2], .19 * f); }
};
const upsidedown: Builder = (p, c) => {
  const f = env(c, .2, .25), fall = clamp((c.a - DZ.upsidedown.time) / .2); p.flat('swirl', '#8f2bf0', c.x, c.y, c.z, c.r * .98, undefined, 0, f * .75, -c.a * .5); p.flat('rune', '#b04bff', c.x, c.y + .02, c.z, c.r * .6, undefined, 0, f * .8, c.a * .06); p.flat('ring', '#c04bff', c.x, c.y + .03, c.z, c.r, undefined, 0, f, .07);
  for (let i = 0; i < cnt(c, 14); i++) { const q = i * 2.4, d = c.r * Math.sqrt((i + .5) / 14) * .92, k = fall ? 1 - fall : (c.a * .45 + hash(i)) % 1, x = c.x + S(q) * d, z = c.z + C(q) * d, y = c.y + .2 + k * 3; if (i % 3 === 0) p.put('rock', '#a06be0', x, y, z, .26 * f, .2 * f, .26 * f, c.a * 2 + i, i); else if (i % 3 === 1) p.face(i % 2 ? 'star' : 'bubble', i % 2 ? '#ffd23f' : '#ff7ae8', x, y, z, .3, undefined, f * S(k * PI)); else p.line('#ff8af0', x, y - .8, z, x, y + .8, z, .1, f * S(k * PI), fall ? 0 : 1); }
};
const DIPPER = [[-.78, .3], [-.42, .52], [-.08, .3], [.18, -.02], [.62, .06], [.74, -.48], [.26, -.56]];
const constellation: Builder = (p, c) => {
  const K = DZ.constellation, flash = c.a - K.delay, f = go(c, .45), h = 3.6; p.flat('ring', '#3f5bff', c.x, c.y, c.z, c.r, undefined, 0, come(c) * f, .06); p.flat('rune', '#4a63ff', c.x, c.y + .01, c.z, c.r * .5, undefined, 0, come(c) * f * .7, c.a * .05);
  let ox = 0, oz = 0; const down = flash > 0 ? clamp(flash / .12) : 0, y = c.y + h * (1 - down) + .5;
  DIPPER.forEach(([u, v], i) => { const on = clamp((c.a - i * K.delay / 9) / .12); if (on <= 0) return; const x = c.x + u * c.r * .95, z = c.z + v * c.r * .95; if (i) p.line('#7f9bff', ox, y, oz, ox + (x - ox) * on, y, oz + (z - oz) * on, .09, f); ox = x; oz = z;
    p.face('glow', '#5f7dff', x, y, z, .8 * pop(on), undefined, f); p.face('star', '#ffd23f', x, y, z, .52 * pop(on), undefined, f, c.a + i); if (flash > 0) p.line('#8fa6ff', x, y + h * f, z, x, c.y, z, .3 * f, f, 1); });
  if (flash > 0) { p.face('rays', '#cfdcff', c.x, c.y + 1.2, c.z, c.r * .5, undefined, f, 0, c.a * .2); for (let i = 0; i < cnt(c, 12); i++) { throwOut(c, i, 12, c.r, 1.6, clamp(flash / .6), at); p.face('spark', i % 2 ? '#ffffff' : '#ffe27a', at[0], at[1], at[2], .34 * f, undefined, f); } }
};

// ---------------------------------------------------------------- Sun knight
const sunlance: Builder = (p, c) => {
  const k = clamp(c.a / DZ.sunlance.delay), f = go(c, .3), w = DZ.sunlance.width / 2, y = c.y + .95; from(c.x, y, c.z, c.f); const x = px(0, c.r * k), z = pz(0, c.r * k);
  p.turned('lane', '#ffc12e', px(0, c.r * k / 2), c.y, pz(0, c.r * k / 2), w, c.r * k / 2, 0, c.f, 0, false, f); p.line('#ff7a12', c.x, y, c.z, x, y, z, w * (.7 + .4 * f), f, 0, 0); p.line('#ffb31e', c.x, y, c.z, x, y, z, w * .72, f, 0, .1); p.line('#fff0a0', c.x, y, c.z, x, y, z, w * .34 * f, f, 0, .3);
  p.face('rays', '#ffb52e', px(0, .6), y, pz(0, .6), 1.15 * f, undefined, f, 0, c.a * .5); p.face('burst', '#ffc12e', x, y, z, .75 * k * f, undefined, f, c.a * 3, .2);
  for (let i = 0; i < cnt(c, 12); i++) { const d = c.r * ((i + .5) / 12) * k, q = c.a * 12 + i * .8; p.face('spark', '#fff6c8', px(S(q) * w * .8, d), y + C(q) * w * .8, pz(S(q) * w * .8, d), .24, undefined, f); }
};
const sunleap: Builder = (p, c) => {
  const f = env(c, .08, .12); p.face('rays', '#ffb52e', c.x, c.y + 1, c.z, 1.9, undefined, f, 0, c.a * .4); p.face('glow', '#ffb52e', c.x, c.y + .9, c.z, 1.35, undefined, f * .8); from(c.x, c.y, c.z, c.f);
  for (let i = 0; i < 6; i++) { const side = (i - 2.5) * .3, len = 2.4 + hash(i) * 1.6; p.line(i % 2 ? '#ffe27a' : '#ff9a1e', px(side, -len), c.y + .5 + (i % 3) * .4, pz(side, -len), px(side, -.3), c.y + .55 + (i % 3) * .4, pz(side, -.3), .14, f, 1); }
};
const sunbanner: Builder = (p, c) => {
  const s = pop(c.a / .3), f = go(c, .4); from(c.x + C(c.f) * 1.1, c.y, c.z - S(c.f) * 1.1, c.f);
  part(p, 'cyl', '#b9783c', .9, 1.45 * s, 0, .07, 2.9 * s, .07); part(p, 'orb', '#ffc12e', .9, 2.95 * s, 0, .19); for (let i = 0; i < 6; i++) { const u = i / 6, wave = S(c.a * 5 - u * 5) * .1 * (.4 + u); part(p, 'box', i % 2 ? '#ff9a1e' : '#ffb52e', .9 - (.12 + u * 1.25), 2.25 * s, wave, .23, 1.15 * s, .05, 0, C(c.a * 5 - u * 5) * .35); }
  const sx = px(.2, S(c.a * 5 - 2.6) * .07 + .08), sz = pz(.2, S(c.a * 5 - 2.6) * .07 + .08); p.turned('star', '#fff3b8', sx, c.y + 2.25 * s, sz, .4 * s, .4 * s, 0, c.f, 0, true, f, .2, 1);
  p.flat('ring', '#ffc12e', c.x, c.y, c.z, c.r * come(c, .3), undefined, 0, f, .08); p.flat('rays', '#ffb52e', c.x, c.y + .02, c.z, c.r * .5, undefined, 0, f * .55, c.a * .06);
  const beat = c.a % 1; p.flat('ring', '#ffe9a0', c.x, c.y + .02, c.z, c.r * beat, undefined, 0, f * (1 - beat) * .8, .16);
  for (let i = 0; i < cnt(c, 12); i++) { const k = (c.a * .5 + hash(i)) % 1, q = i * 2.4, d = c.r * Math.sqrt((i + .5) / 12) * .94; p.face(i % 3 ? 'spark' : 'glow', '#ffe27a', c.x + S(q) * d, c.y + .1 + k * 2, c.z + C(q) * d, .22, undefined, f * S(k * PI)); }
};
const sunrise: Builder = (p, c) => {
  const K = DZ.sunrise, up = pop(c.a / .5), f = go(c, .4), y = c.y + 2.9 * up, beat = c.a - .2;
  p.face('rays', '#ffb01e', c.x, y, c.z, 3.1 * up, undefined, f, 0, c.a * .15); p.face('burst', '#ff9a1e', c.x, y, c.z, 1.35 * up, undefined, f, c.a * .8, .1, 1); p.face('glow', '#ffd84a', c.x, y, c.z, 1.25 * up, undefined, f, 0, 0, 0, .3);
  for (let i = 0; i < K.rings; i++) { const k = (beat - i * K.gap) / .5; if (k <= 0 || k >= 1) continue; const e = 1 - (1 - k) ** 2; p.flat('ring', i % 2 ? '#ff9a1e' : '#ffd23f', c.x, c.y + .02 * i, c.z, c.r * e, undefined, 0, 1 - k * .8, .22); for (let j = 0; j < cnt(c, 8); j++) { const q = j / 8 * TAU + i * .4, d = c.r * e * .92; p.line('#ffe9a0', c.x + S(q) * d * .75, c.y + .25, c.z + C(q) * d * .75, c.x + S(q) * d, c.y + .3, c.z + C(q) * d, .16, 1 - k, 1); } }
  p.flat('ring', '#ffc12e', c.x, c.y, c.z, c.r, undefined, 0, f * .7, .05); for (let i = 0; i < 3; i++) p.face('puff', '#fff3e0', c.x + (i - 1) * 1.1, y - 1 * up, c.z + .35, .55, .4, f, 0, hash(i));
};

// ---------------------------------------------------------------- Battle robot
/** A toothed wheel lying flat at the spot. */
const gear = (p: Painter, color: string, side: number, up: number, ahead: number, r: number, turn: number, rx = 0) => { part(p, 'torus', color, side, up, ahead, r * .72, r * .72, r * .72, rx, turn); for (let i = 0; i < 4; i++) part(p, 'box', color, side, up, ahead, r * 2, r * .3, r * .3, rx, turn + i * PI / 4); };
const windup: Builder = (p, c) => {
  const f = env(c, .2, .3), turn = c.a * 5; from(c.x, c.y, c.z, c.f); // a big brass key turning in the back
  part(p, 'cyl', '#d99a2e', 0, 2.45, 0, .13 * f, .7 * f, .13 * f); for (const s of [-1, 1]) part(p, 'torus', '#ffc24a', s * .42 * C(turn) * f, 3 * f, -s * .42 * S(turn) * f, .4 * f, .5 * f, .4 * f, PI / 2, turn);
  p.flat('ring', '#ffb52e', c.x, c.y, c.z, c.r * .85, undefined, 0, f, .1); for (let i = 0; i < 4; i++) { const q = c.a * 1.6 + i * PI / 2; from(c.x + S(q) * 1.35, c.y + .5 + .15 * S(c.a * 4 + i), c.z + C(q) * 1.35, 0); gear(p, ['#ffc12e', '#ff5a3a', '#2fb8ff', '#5fd45a'][i], 0, 0, 0, .46 * f, c.a * 4 * (i % 2 ? 1 : -1)); }
  for (let i = 0; i < cnt(c, 4); i++) { const k = (c.a * 1.3 + i / 4) % 1; from(c.x, c.y, c.z, c.f); p.face('puff', '#ffffff', px(i % 2 ? .35 : -.35, -.6 - k * .7), c.y + 1.5 + k * .8, pz(i % 2 ? .35 : -.35, -.6 - k * .7), .16 + .24 * k, undefined, (1 - k) * f, 0, hash(i)); }
  for (let i = 0; i < 3; i++) if (hash(Math.floor(c.a * 12) + i * 7) > .6) { const q = hash(i + Math.floor(c.a * 12)) * TAU; p.face('spark', '#bff0ff', c.x + S(q) * .8, c.y + .6 + hash(i) * .9, c.z + C(q) * .8, .4, undefined, f); }
};
const magnet: Builder = (p, c) => {
  const f = env(c, .1, .25), half = Math.acos(DZ.magnethands.cone) / PI; from(c.x, c.y + .75, c.z, c.f);
  for (const s of [-1, 1]) { part(p, 'box', '#ff2f45', s * .5, .2, .95, .3 * f, .3 * f, .8 * f); part(p, 'box', '#f4f8ff', s * .5, .2, 1.5, .31 * f, .31 * f, .32 * f); } part(p, 'box', '#ff2f45', 0, .2, .5, 1.3 * f, .3 * f, .32 * f);
  for (let i = 0; i < 5; i++) { const k = (c.a * 2.4 + i / 5) % 1, r = c.r * (1 - k * .82); p.flat('slash', i % 2 ? '#2f9bff' : '#ff3b52', c.x, c.y + .25 + k * .6, c.z, r, r, c.f, f * S(k * PI) * .85, half, .12); }
  for (let i = 0; i < cnt(c, 10); i++) { const k = (c.a * 2 + hash(i)) % 1, q = c.f + (hash(i + 4) - .5) * half * TAU * .8, a = c.r * (1 - k * .9), b = Math.max(.8, a - 1.3); p.line('#8fdcff', c.x + S(q) * a, c.y + .5 + .5 * k, c.z + C(q) * a, c.x + S(q) * b, c.y + .55 + .5 * k, c.z + C(q) * b, .07, f * S(k * PI), 1); }
};
const WAGONS = ['#ff2f45', '#2fb8ff', '#ffc12e', '#3fce5b'];
const toytrain: Builder = (p, c) => {
  const K = DZ.toytrain, f = env(c, .25, .35); p.flat('ring', '#8a5a3a', c.x, c.y, c.z, c.r + .34, undefined, 0, f, .03, 0, 0); p.flat('ring', '#8a5a3a', c.x, c.y, c.z, c.r - .22, undefined, 0, f, .03, 0, 0);
  for (let i = 0; i < cnt(c, 22); i++) { const q = i / 22 * TAU; p.put('box', '#c98a4a', c.x + S(q) * c.r, c.y - .03, c.z + C(q) * c.r, .16, .05, .85 * f, 0, q); }
  for (let i = 0; i < K.cars; i++) {
    const q = c.a * K.spin - i * K.space, s = f, bob = Math.abs(S(c.a * 14 + i)) * .05; from(c.x + S(q) * c.r, c.y + bob, c.z + C(q) * c.r, q + PI / 2); const col = WAGONS[i];
    for (const x of [-.36, .36]) for (const z of [-.38, .38]) part(p, 'cyl', '#3a3f5c', x * s, .2 * s, z * s, .2 * s, .12 * s, .2 * s, 0, 0, PI / 2);
    if (i) { part(p, 'box', col, 0, .55 * s, 0, .82 * s, .5 * s, 1.05 * s); part(p, 'orb', i === 2 ? '#ff7ad0' : i === 1 ? '#ffd84a' : '#b46bff', 0, .88 * s, .1 * s, .34 * s); part(p, 'orb', '#fff6e0', .1 * s, .85 * s, -.28 * s, .26 * s); }
    else { part(p, 'cyl', col, 0, .62 * s, .25 * s, .36 * s, .85 * s, .36 * s, PI / 2); part(p, 'box', '#ffc12e', 0, .8 * s, -.35 * s, .8 * s, .95 * s, .5 * s); part(p, 'box', '#2f6bff', 0, 1.32 * s, -.35 * s, .98 * s, .1 * s, .68 * s); part(p, 'cyl', '#3a3f5c', 0, 1.12 * s, .48 * s, .13 * s, .45 * s, .13 * s); part(p, 'orb', '#ffe27a', 0, .64 * s, .72 * s, .18 * s);
      for (let j = 0; j < cnt(c, 5); j++) { const k = (c.a * 1.2 + j / 5) % 1, a = q - k * 1.1; p.face('puff', '#ffffff', c.x + S(a) * c.r, c.y + 1.4 + k * .9, c.z + C(a) * c.r, .2 + .4 * k, undefined, (1 - k) * f, 0, hash(j)); } }
  }
};

// ---------------------------------------------------------------- Tyrannosaur
const stomp: Builder = (p, c) => {
  const k = clamp(c.t * 2.4), f = go(c, .35); p.flat('crack', '#7a4a24', c.x, c.y, c.z, c.r * .95 * (1 - (1 - k) ** 3), undefined, 0, f, hash(c.x + c.z)); p.flat('ring', c.color, c.x, c.y + .02, c.z, c.r * (1 - (1 - k) ** 2), undefined, 0, 1 - k * .75, .24);
  p.flat('pool', '#8a5530', c.x, c.y + .01, c.z, c.r * .22, c.r * .26, c.f, f * .8, .2, .8); for (const s of [-.55, 0, .55]) p.flat('pool', '#8a5530', c.x + S(c.f + s) * c.r * .36, c.y + .01, c.z + C(c.f + s) * c.r * .36, c.r * .1, c.r * .13, c.f + s, f * .8, .5, .8); // a big footprint
  dust(p, c, c.r, c.t, 9); for (let i = 0; i < cnt(c, 9); i++) { throwOut(c, i, 9, c.r * .9, 1.8, c.t, at); if (at[1] > c.y) p.put('rock', i % 2 ? '#c98a4a' : '#8fce5a', at[0], at[1], at[2], .17, .14, .17, c.a * 7 + i, i); }
};
const tailspring: Builder = (p, c) => {
  const k = S(clamp(c.t) * PI), f = go(c, .1); from(c.x, c.y - .1, c.z, c.f); for (let i = 0; i < 6; i++) part(p, 'torus', i % 2 ? '#ffd23f' : '#5fcf4a', 0, .12 + i * (.1 + .16 * k), -.35, .42 * f, .3, .42 * f, .2 * (i % 2 ? 1 : -1));
  for (let i = 0; i < 5; i++) { const side = (i - 2) * .4; p.line('#d8ffb0', px(side, -2.6 - hash(i)), c.y + .4 + (i % 2) * .5, pz(side, -2.6 - hash(i)), px(side, -.6), c.y + .6 + (i % 2) * .5, pz(side, -.6), .1, f * .9, 1); }
};
const BABY = ['#6fd45a', '#ffb23a', '#4fc0ff', '#ff86b8'];
const stampede: Builder = (p, c) => {
  const K = DZ.stampede; p.turned('lane', '#ffb01e', c.x + S(c.f) * c.r / 2, c.y, c.z + C(c.f) * c.r / 2, K.width / 2, c.r / 2, 0, c.f, 0, false, env(c, .15, .4) * .6);
  for (let row = 0; row < K.rows; row++) {
    const run = (c.a - .1 - row * K.gap) * K.speed; if (run < -.6 || run > c.r + .4) continue; const s = clamp((run + .6) / 1) * clamp((c.r + .4 - run) / .8);
    for (let j = 0; j < 3; j++) {
      const side = (j - 1) * 2.3 + (row % 2 ? .6 : -.6), q = c.a * 17 + row * 2 + j, hop = Math.abs(S(q)) * .28; from(c.x + S(c.f) * run + C(c.f) * side, c.y + hop, c.z + C(c.f) * run - S(c.f) * side, c.f + S(q) * .12); const col = BABY[(row + j) % 4];
      part(p, 'orb', col, 0, .5 * s, 0, .4 * s, .42 * s, .52 * s); part(p, 'orb', col, 0, .98 * s, .42 * s, .37 * s, .34 * s, .4 * s); part(p, 'orb', '#fff3d6', 0, .86 * s, .66 * s, .27 * s, .2 * s, .25 * s); part(p, 'cone', col, 0, .5 * s, -.7 * s, .24 * s, .7 * s, .24 * s, -PI / 2);
      for (const e of [-1, 1]) { part(p, 'cyl', col, e * .2 * s, .14 * s, S(q + (e > 0 ? PI : 0)) * .22 * s, .12 * s, .32 * s, .12 * s); p.face('glow', '#1c2440', px(e * .2 * s, .74 * s), spot.y + 1.08 * s, pz(e * .2 * s, .74 * s), .08 * s, undefined, 1, 0, 0, 0, 0); }
      if (row % 2 === 0 || j === 1) p.face('puff', '#f3e2c0', px(0, -.9), c.y + .2, pz(0, -.9), .34 * s, undefined, .8, 0, hash(row * 3 + j));
    }
  }
};

// ---------------------------------------------------------------- Flower fairy
const pollen: Builder = (p, c) => {
  const f = env(c, .4, .6); p.flat('ring', '#ffc92e', c.x, c.y, c.z, c.r, undefined, 0, f * .8, .07);
  for (let i = 0; i < cnt(c, 9); i++) { const q = i * 2.4 + c.a * .35, d = c.r * .72 * Math.sqrt((i + .5) / 9), s = .75 + .15 * S(c.a * 1.7 + i); p.face('puff', i % 3 ? '#ffb81a' : '#ffe27a', c.x + S(q) * d, c.y + .45 + .2 * S(c.a + i), c.z + C(q) * d, s, s * .8, f * .6, 0, hash(i)); }
  for (let i = 0; i < cnt(c, 26); i++) { const k = (c.a * .35 + hash(i)) % 1, q = i * 2.4 + c.a * .7, d = c.r * Math.sqrt((i + .5) / 26) * .95; p.face(i % 4 ? 'glow' : 'spark', i % 3 ? '#ffd23f' : '#ffffff', c.x + S(q) * d, c.y + .15 + k * 1.9, c.z + C(q) * d, i % 4 ? .17 : .28, undefined, f * S(k * PI)); }
  for (let i = 0; i < cnt(c, 6); i++) { const q = i * 1.05 - c.a * .5, d = c.r * .8; p.turned('leaf', i % 2 ? '#ff9ac8' : '#ffffff', c.x + S(q) * d, c.y + .6 + .4 * S(c.a * 2 + i), c.z + C(q) * d, .1, .2, c.a * 3 + i, q, c.a * 2, false, f); }
};
const tulip: Builder = (p, c) => {
  const g = pop(c.a / .22), f = go(c, .3), open = clamp((c.a - .1) / .25), h = 1.35 * g * (.4 + .6 * f); p.put('cyl', '#3fae4a', c.x, c.y + h / 2, c.z, .09, h, .09);
  for (const s of [-1, 1]) p.turned('leaf', '#5fcf5a', c.x + s * .32, c.y + h * .4, c.z, .2 * g, .6 * g, 0, 0, -s * .6, true, f);
  for (let i = 0; i < 6; i++) { const q = i * PI / 3, tilt = .15 + .75 * open, d = .24 + .3 * open; p.put('orb', i % 2 ? '#ff4f9a' : '#ff8ac0', c.x + S(q) * d * f, c.y + h + .38 * f, c.z + C(q) * d * f, .26 * g * f, .52 * g * f, .12 * g * f, tilt, q); }
  p.face('glow', '#ffe27a', c.x, c.y + h + .35, c.z, .7 * open, undefined, f); p.flat('ring', '#ff7ab8', c.x, c.y, c.z, c.r * (1 - (1 - clamp(c.t * 2.2)) ** 3), undefined, 0, 1 - c.t, .18);
  for (let i = 0; i < cnt(c, 14); i++) { throwOut(c, i, 14, c.r * .95, 1.5, clamp(c.t * 1.2), at); p.turned('leaf', i % 3 ? '#ff7ab8' : '#fff0f8', at[0], Math.max(c.y + .05, at[1]), at[2], .13, .24, c.a * 5 + i, i, c.a * 3, false, f); }
};
const lullaby: Builder = (p, c) => {
  const f = env(c, .15, .5); for (let i = 0; i < 3; i++) { const k = (c.a * .9 + i / 3) % 1; p.flat('ring', i % 2 ? '#ff5ad0' : '#7a5cff', c.x, c.y + .02 * i, c.z, c.r * k, undefined, 0, f * (1 - k), .22); } p.flat('ring', '#8f6bff', c.x, c.y, c.z, c.r, undefined, 0, f * .8, .05);
  for (let i = 0; i < 5; i++) { const q = i * TAU / 5 + c.a * .5, swing = S(c.a * 9 + i) * .4, x = c.x + S(q) * 1.35, z = c.z + C(q) * 1.35, y = c.y + 2; p.put('cone', '#ffd23f', x, y, z, .3 * f, .5 * f, .3 * f, swing, q); p.put('torus', '#ffb02e', x - S(q) * swing * .22, y - .24 * f, z - C(q) * swing * .22, .28 * f, .28 * f, .28 * f, swing, q); p.put('orb', '#ff8a4a', x - S(q) * swing * .4, y - .34 * f, z - C(q) * swing * .4, .18 * f * .6); }
  for (let i = 0; i < cnt(c, 12); i++) { const k = (c.a * .7 + hash(i)) % 1, q = i * 2.4, d = c.r * (.2 + .72 * k); p.face('note', i % 3 ? '#9a7cff' : '#ff8ad8', c.x + S(q) * d, c.y + 1.2 + S(k * PI) * 1 + .15 * S(c.a * 5 + i), c.z + C(q) * d, .3, undefined, f * S(k * PI), S(c.a * 4 + i) * .35); }
  for (let i = 0; i < cnt(c, 6); i++) { const q = i * 1.05 + .5, d = c.r * .7; p.face('star', '#ffe9a0', c.x + S(q) * d, c.y + 2.2 + .15 * S(c.a * 3 + i), c.z + C(q) * d, .2 * f, undefined, f, S(c.a * 2 + i) * .5); }
};
const garden: Builder = (p, c) => {
  const f = go(c, .5); p.flat('ring', '#6fdc5a', c.x, c.y, c.z, c.r * come(c, .4), undefined, 0, f, .07);
  for (let i = 0; i < 5; i++) { const o = orbit(i, 5, 0, 0, c.r * .8), g = pop((c.a - i * .06) / .35) * f, x = c.x + o.x, z = c.z + o.z, sway = S(c.a * 2 + i) * .07, h = 1.7 * g; if (g <= 0) continue; p.put('cyl', '#3fae4a', x, c.y + h / 2, z, .08, h, .08, 0, 0, sway);
    for (const s of [-1, 1]) p.turned('leaf', '#5fcf5a', x + s * .3, c.y + h * .45, z, .17 * g, .42 * g, 0, 0, -s * .9, true); for (let j = 0; j < 9; j++) { const a = j * TAU / 9 + sway * 3; p.face('leaf', j % 2 ? '#ffb01e' : '#ffd23f', x - sway + S(a) * .44 * g, c.y + h + .1 + C(a) * .44 * g, z, .17 * g, .3 * g, 1, -a); } p.face('petal', '#7a3f1c', x - sway, c.y + h + .1, z + .05, .3 * g); p.face('petal', '#a8622e', x - sway, c.y + h + .1, z + .06, .17 * g); }
  for (let i = 0; i < cnt(c, 16); i++) { const q = i * 2.4 + 1, d = c.r * Math.sqrt((i + .5) / 16) * .92, g = pop((c.a - i * .03) / .3) * f, x = c.x + S(q) * d, z = c.z + C(q) * d; if (g <= 0) continue; if (i % 2) { p.face('petal', ['#ff7ab8', '#ffffff', '#b48bff'][i % 3], x, c.y + .32 * g, z, .19 * g); p.face('petal', '#ffd23f', x, c.y + .32 * g, z + .02, .08 * g); } else p.turned('leaf', '#6fdc5a', x, c.y + .2 * g, z, .1 * g, .3 * g, 0, i, .3 * S(i), true); }
  for (let i = 0; i < 4; i++) { const q = c.a * .8 + i * 1.6, d = c.r * (.35 + .15 * i), flap = .5 + S(c.a * 16 + i) * .6, x = c.x + S(q) * d, y = c.y + 1 + .35 * S(c.a * 2 + i), z = c.z + C(q) * d, col = ['#ff8ad8', '#7fd0ff', '#ffb23a', '#c08bff'][i]; p.turned('leaf', col, x + .1, y, z, .13, .2, 0, q, flap, false, f); p.turned('leaf', col, x - .1, y, z, .13, .2, 0, q, -flap, false, f); }
  for (let i = 0; i < cnt(c, 10); i++) { const k = (c.a * .5 + hash(i)) % 1, q = i * 2.4, d = c.r * (.2 + .7 * hash(i + 5)); p.face('spark', '#b8ff9a', c.x + S(q) * d, c.y + .2 + k * 1.8, c.z + C(q) * d, .22, undefined, f * S(k * PI)); }
};

// ---------------------------------------------------------------- Pirate captain
/** A yellow bath duck at the spot. */
const duck = (p: Painter, side: number, up: number, ahead: number, s: number) => { part(p, 'orb', '#ffd23f', side, up, ahead, .3 * s, .24 * s, .38 * s); part(p, 'orb', '#ffd23f', side, up + .3 * s, ahead + .2 * s, .21 * s); part(p, 'cone', '#ff8a2a', side, up + .28 * s, ahead + .43 * s, .1 * s, .18 * s, .08 * s, PI / 2); };
const bathtub: Builder = (p, c) => {
  const s = pop(c.a / .12) * go(c, .12); from(c.x, c.y - .1 + S(c.a * 20) * .04, c.z, c.f); part(p, 'orb', '#ffffff', 0, .45, .1, .95 * s, .5 * s, 1.35 * s); part(p, 'torus', '#ff9ac0', 0, .7, .1, .84 * s, .55 * s, 1.2 * s); part(p, 'cyl', '#3fb4ff', 0, .78, .1, .84 * s, .08, 1.2 * s); for (let i = 0; i < 6; i++) p.face('bubble', '#e8f8ff', px((i % 2 ? .5 : -.5) * s, (i - 2.5) * .36 * s), c.y + .95 + .06 * S(c.a * 9 + i), pz((i % 2 ? .5 : -.5) * s, (i - 2.5) * .36 * s), .2 * s); part(p, 'cyl', '#ffc12e', 0, 1, 1.3 * s, .07, .5 * s, .07); part(p, 'orb', '#ffc12e', 0, 1.25 * s, 1.25 * s, .18); duck(p, .45 * s, .85, .9 * s, .9 * s);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) p.line(i % 2 ? '#ffffff' : '#5fc8ff', px(side * (1.4 + i * .1), -2.2 - i * .3), c.y + .1 + i * .08, pz(side * (1.4 + i * .1), -2.2 - i * .3), px(side * .8, .6), c.y + .25, pz(side * .8, .6), .16, s * .9, 1);
  for (let i = 0; i < cnt(c, 9); i++) { const k = (c.a * 2 + i / 9) % 1, side = (hash(i) - .5) * 1.8; p.face('bubble', '#bff0ff', px(side, .6 - k * 2.6), c.y + .8 + k * 1.1 * hash(i + 2), pz(side, .6 - k * 2.6), .13 + .13 * hash(i), undefined, s * (1 - k * .6)); }
};
const splash: Builder = (p, c) => {
  const k = clamp(c.t * 1.6), f = go(c, .35), up = S(clamp(c.t * 1.25) * PI); p.flat('ring', '#3fb4ff', c.x, c.y, c.z, c.r * (1 - (1 - k) ** 2), undefined, 0, 1 - c.t, .2); p.flat('pool', '#2f9bff', c.x, c.y + .01, c.z, c.r * .48 * k, undefined, 0, f * .85, .4, .55);
  for (let i = 0; i < cnt(c, 12); i++) { const q = i / 12 * TAU, d = c.r * (.25 + .4 * k), h = 1.5 * up * (.7 + .5 * hash(i)); p.line(i % 2 ? '#4fc0ff' : '#c9f0ff', c.x + S(q) * d * .8, c.y, c.z + C(q) * d * .8, c.x + S(q) * d * 1.15, c.y + h, c.z + C(q) * d * 1.15, .17, f, 1); }
  for (let i = 0; i < cnt(c, 12); i++) { throwOut(c, i, 12, c.r * .95, 1.6, c.t, at); if (at[1] > c.y) p.face(i % 3 ? 'glow' : 'bubble', i % 3 ? '#8fdcff' : '#e8faff', at[0], at[1], at[2], .2, undefined, f, 0, 0, 0, .2); }
};
/** A treasure chest at the spot; `open` 0 to 1 lifts the lid. */
const chest = (p: Painter, s: number, open: number, tumble = 0) => { part(p, 'box', '#b8692e', 0, .32 * s, 0, 1.05 * s, .6 * s, .72 * s, tumble); part(p, 'box', '#d9853a', 0, (.72 + .2 * open) * s, -.3 * open * s, 1.1 * s, .3 * s, .76 * s, tumble - open * 1.2); for (const x of [-.38, .38]) part(p, 'box', '#ffc12e', x * s, .4 * s, 0, .12 * s, .8 * s, .8 * s, tumble); part(p, 'box', '#ffe27a', 0, .52 * s, .37 * s, .22 * s, .26 * s, .1 * s, tumble); };
const treasure: Builder = (p, c) => {
  const k = c.t, x = c.x + S(c.f) * c.r * k, z = c.z + C(c.f) * c.r * k, h = 1 + 9 * k * (1 - k) - k; from(x, c.y + h, z, c.f); chest(p, 1, 0, k * TAU);
  for (let i = 1; i < 8; i++) { const q = k - i * .05; if (q < 0) break; p.face(i % 2 ? 'spark' : 'glow', '#ffd23f', c.x + S(c.f) * c.r * q, c.y + 1.4 + 9 * q * (1 - q) - q, c.z + C(c.f) * c.r * q, .34 * (1 - i / 9), undefined, 1 - i / 9); } p.flat('ring', '#ffc12e', c.x + S(c.f) * c.r, c.y, c.z + C(c.f) * c.r, DZ.treasure.radius * (1.1 - .1 * k), undefined, 0, k * .9, .1);
};
const coins: Builder = (p, c) => {
  const f = go(c, .3); from(c.x, c.y, c.z, c.f + PI); chest(p, pop(c.a / .15) * f, clamp(c.a / .2)); p.face('rays', '#ffb52e', c.x, c.y + 1, c.z, Math.min(1.5, c.r * .48), undefined, f * .9, 0, c.a * .3); p.flat('ring', '#ffc12e', c.x, c.y, c.z, c.r * (1 - (1 - clamp(c.t * 2)) ** 3), undefined, 0, 1 - c.t, .2);
  for (let i = 0; i < cnt(c, 18); i++) { throwOut(c, i, 18, c.r * .92, 2.2, clamp(c.t * 1.15), at); p.put('cyl', i % 4 ? '#ffc12e' : '#ff5a7a', at[0], Math.max(c.y + .06, at[1]), at[2], .19 * f, .06, .19 * f, c.a * 9 + i, i); if (i % 3 === 0) p.face('spark', '#fff6c8', at[0], Math.max(c.y + .1, at[1]) + .15, at[2], .34, undefined, f * Math.abs(S(c.a * 9 + i))); }
};
const whirlpool: Builder = (p, c) => {
  const f = env(c, .3, .4); p.flat('pool', '#1f8ae8', c.x, c.y, c.z, c.r, undefined, 0, f * .8, .3, .3); p.flat('swirl', '#1470e0', c.x, c.y + .03, c.z, c.r * .97, undefined, 0, f, c.a * .55); p.flat('swirl', '#6fd8ff', c.x, c.y + .06, c.z, c.r * .8, undefined, 0, f * .8, c.a * .8, 1); p.flat('ring', '#3fb4ff', c.x, c.y + .02, c.z, c.r, undefined, 0, f, .09); p.face('glow', '#0f6ac8', c.x, c.y + .1, c.z, .8, .4, f, 0, 0, 0, 0);
  for (let i = 0; i < cnt(c, 12); i++) { const k = (c.a * .45 + i / 12) % 1, q = i * 2.4 + c.a * 2 + k * 5, d = c.r * (.95 - .85 * k); p.face('puff', '#ffffff', c.x + S(q) * d, c.y + .15 + .15 * (1 - k), c.z + C(q) * d, .32 * (1 - k * .5), undefined, f * .85 * S(k * PI), 0, hash(i)); }
  for (let i = 0; i < 2; i++) { const q = c.a * (2.2 + i * .5) + i * PI, d = c.r * (.62 - .2 * i); from(c.x + S(q) * d, c.y + .08, c.z + C(q) * d, q + PI / 2); if (i) { part(p, 'box', '#b8692e', 0, .1, 0, .34 * f, .12, 1 * f, .15); } else duck(p, 0, .22, 0, 1.1 * f); }
  for (let i = 0; i < cnt(c, 8); i++) { const k = (c.a * 1.1 + hash(i)) % 1, q = i * 1.9 + c.a * 3; p.face('glow', '#bff0ff', c.x + S(q) * c.r * .5 * (1 - k), c.y + .2 + k * 1.4, c.z + C(q) * c.r * .5 * (1 - k), .16, undefined, f * (1 - k), 0, 0, 0, .2); }
};
const tentacle: Builder = (p, c) => {
  const rise = DZ.kraken.rise, up = pop(c.a / (rise * .75)), slam = clamp((c.a - rise * .8) / (rise * .2)), sink = go(c, .3), n = 9; p.flat('pool', '#2f8ae0', c.x, c.y, c.z, 1.05 * come(c), undefined, 0, sink * .85, hash(c.x), .5); p.flat('ring', '#6fcfff', c.x, c.y + .01, c.z, c.r, undefined, 0, come(c) * sink * .7, .06); from(c.x, c.y - .2, c.z, c.f);
  let h = 0, d = -.9 * (1 - slam) - .2, q = -.35 + slam * .5; for (let i = 0; i < n; i++) { const u = i / n, w = (.42 - .034 * i) * sink; q += (.14 + slam * .2) + .1 * S(c.a * 6 + i * .7) * (1 - slam); const len = .42 * up * sink; h += C(q) * len; d += S(q) * len; part(p, 'orb', i % 2 ? '#a05af0' : '#8f48e0', 0, Math.max(.05, h), d, w, w * .95, w); if (i % 2) part(p, 'orb', '#ffb0e0', 0, Math.max(.05, h - w * .55 * S(q)), d + w * .62 * C(q), w * .42, w * .42, w * .2); if (u > .9 && slam < 1) p.face('spark', '#ffffff', px(0, d), spot.y + h + .4, pz(0, d), .3, undefined, sink); }
};

// ---------------------------------------------------------------- Vampire count
const splat: Builder = (p, c) => {
  const k = clamp(c.t * 3.5), f = go(c, .35); p.flat('ring', '#ff6a4a', c.x, c.y, c.z, c.r * k, undefined, 0, 1 - c.t, .2); p.flat('pool', '#ff2f1e', c.x, c.y + .01, c.z, c.r * .5 * pop(k), undefined, hash(c.x) * 6, f, hash(c.z), .95);
  for (let i = 0; i < cnt(c, 7); i++) { const q = i * .9 + .2, d = c.r * (.6 + .2 * hash(i)) * k, s = .12 + .14 * hash(i + 1); p.flat('pool', '#ff4632', c.x + S(q) * d, c.y + .01, c.z + C(q) * d, s, s * 1.5, q, f, hash(i), 1); }
  for (let i = 0; i < cnt(c, 9); i++) { throwOut(c, i, 9, c.r * .8, 1.3, c.t, at); if (at[1] > c.y) p.put('orb', i % 3 ? '#ff3b2a' : '#ffe27a', at[0], at[1], at[2], i % 3 ? .18 * f : .1); } p.turned('leaf', '#4fc84a', c.x, c.y + .1, c.z, .16 * f, .4 * f, 0, 1, 0);
};
const cocoon: Builder = (p, c) => {
  const open = clamp((c.a - c.life + .18) / .18), s = pop(c.a / .15) * (1 + open * .5), f = 1 - open; from(c.x, c.y, c.z, c.f + S(c.a * 30) * .05 * f); part(p, 'orb', '#8f1630', 0, .95, 0, .85 * s * f, 1.05 * s * f, .8 * s * f); for (const e of [-1, 1]) { part(p, 'orb', '#c01f42', e * .3, .95, .12, .56 * s * f, 1.02 * s * f, .76 * s * f, 0, e * .3); part(p, 'cone', '#5a0f28', e * .35, 1.95, -.05, .22 * f, .6 * f, .12 * f, 0, 0, -e * .3); }
  part(p, 'orb', '#ffd23f', 0, 1.35, .84, .15 * f); for (let i = 0; i < 3; i++) p.flat('slash', i % 2 ? '#ff8aa8' : '#ff3b5e', c.x, c.y + .4 + i * .5, c.z, 1.25, undefined, c.a * (7 + i) + i * 2, .8 * (1 - open), .4, .3);
  for (let i = 0; i < cnt(c, 7); i++) { const k = (c.a * .9 + i / 7) % 1, q = i * 2.4 + c.a * 2; p.face('heart', '#ff5a7a', c.x + S(q) * 1, c.y + .3 + k * 1.9, c.z + C(q) * 1, .17, undefined, S(k * PI) * f, S(c.a * 4 + i) * .4); }
};
const roses: Builder = (p, c) => {
  const k = clamp(c.t * 2), f = go(c, .3); p.flat('ring', '#ff5a7a', c.x, c.y, c.z, c.r * (1 - (1 - k) ** 3), undefined, 0, 1 - c.t, .16); p.face('glow', '#ff8aa0', c.x, c.y + .8, c.z, c.r * .4 * (1 - c.t), undefined, (1 - c.t) * .8);
  for (let i = 0; i < cnt(c, 16); i++) { throwOut(c, i, 16, c.r * .95, 1.5, clamp(c.t * 1.1), at); p.turned('leaf', i % 3 ? '#ff2f55' : '#ff9ab0', at[0], Math.max(c.y + .05, at[1]), at[2], .15, .22, c.a * 5 + i, i, c.a * 4, false, f); }
};
const mist: Builder = (p, c) => { const f = env(c, .3, .6); for (let i = 0; i < cnt(c, 7); i++) { const q = i * 2.4 + c.a * .5, d = c.r * .62 * Math.sqrt((i + .4) / 7), s = (.72 + .12 * S(c.a * 2 + i)) * (.7 + .3 * come(c, .4)); p.face('puff', i % 3 ? '#9a5cf0' : '#d08aff', c.x + S(q) * d, c.y + .3 + (i % 3) * .16, c.z + C(q) * d, s, s * .72, f * .5, 0, hash(i)); } p.flat('ring', '#9a5cff', c.x, c.y, c.z, c.r, undefined, 0, f * .7, .06); if (c.a % .5 < .25) p.face('spark', '#ffffff', c.x + S(c.x * 9 + Math.floor(c.a * 2)) * c.r * .6, c.y + .8, c.z + C(c.z * 7) * c.r * .6, .26, undefined, f); };
const waltz: Builder = (p, c) => {
  const f = env(c, .4, .5), n = 12, beat = ((c.a - .3) / DZ.midnightwaltz.gap % 1 + 1) % 1; p.flat('rune', '#ff1f5e', c.x, c.y, c.z, c.r * .7, undefined, 0, f * .8, c.a * .03); p.flat('ring', '#ffc12e', c.x, c.y + .02, c.z, c.r, undefined, 0, f, .06);
  for (let i = 0; i < n; i++) { const q = i / n * TAU, g = pop((c.a - i * .03) / .3) * f, x = c.x + S(q) * c.r * .95, z = c.z + C(q) * c.r * .95, h = .62 * g; p.put('cyl', '#fff3dc', x, c.y + h / 2, z, .12 * g, h, .12 * g); const fl = .3 + .05 * S(c.a * 13 + i * 3) + .1 * (1 - beat); p.face('glow', '#ff9a2e', x, c.y + h + .2, z, fl * 1.5, undefined, f); p.face('leaf', '#ffe27a', x, c.y + h + .2, z, fl * .42, fl * .8, f); }
  for (let i = 0; i < 2; i++) { const q = c.a * 1.7 + i * PI, x = c.x + S(q) * 1.9, z = c.z + C(q) * 1.9; from(x, c.y, z, c.a * 3.4); part(p, 'cone', i ? '#3a3f8a' : '#ff5a8a', 0, .75, .3, .55 * f, 1.4 * f, .5 * f); part(p, 'orb', '#ffe8d8', 0, 1.6, .3, .27 * f); part(p, 'cone', i ? '#ff8ab0' : '#4a4fa8', 0, .75, -.35, .5 * f, 1.4 * f, .45 * f); part(p, 'orb', '#ffe8d8', 0, 1.62, -.35, .27 * f); } // two pairs of dolls dancing
  for (let i = 0; i < cnt(c, 9); i++) { const k = (c.a * .4 + hash(i)) % 1, q = i * 2.4 + c.a * .4, d = c.r * (.3 + .55 * hash(i + 2)); p.face('note', i % 2 ? '#ffc12e' : '#ff5a7a', c.x + S(q) * d, c.y + .6 + k * 2.2, c.z + C(q) * d, .28, undefined, f * S(k * PI), S(c.a * 3 + i) * .3); }
};

// ---------------------------------------------------------------- Snowman
const sled: Builder = (p, c) => {
  const s = pop(c.a / .12) * go(c, .12); from(c.x, c.y - .08, c.z, c.f); for (const x of [-.42, .42]) { part(p, 'box', '#b8692e', x * s, .1, .1, .1, .12, 2.1 * s); part(p, 'torus', '#b8692e', x * s, .3, 1.15 * s, .22 * s, .2 * s, .22 * s, 0, 0, PI / 2); } for (let i = 0; i < 4; i++) part(p, 'box', i % 2 ? '#ffffff' : '#ff2f45', (i - 1.5) * .27 * s, .3, 0, .24 * s, .08, 1.7 * s);
  for (let i = 0; i < cnt(c, 10); i++) { const k = (c.a * 3 + i / 10) % 1, side = i % 2 ? 1 : -1; p.face('puff', '#ffffff', px(side * (.6 + k * .8), .3 - k * 2.4), c.y + .15 + .5 * S(k * PI), pz(side * (.6 + k * .8), .3 - k * 2.4), .2 + .22 * k, undefined, (1 - k) * s, 0, hash(i)); } for (const x of [-.45, .45]) p.line('#dff6ff', px(x, -3.4), c.y + .1, pz(x, -3.4), px(x, -.6), c.y + .1, pz(x, -.6), .14, s, 1);
};
const icepath: Builder = (p, c) => {
  const f = env(c, .15, .8), w = DZ.sled.width; p.turned('lane', '#2fa8ff', c.x, c.y - .05, c.z, w, c.r, 0, c.f, 0, false, f); p.turned('lane', '#bfeaff', c.x, c.y - .03, c.z, w * .55, c.r * .97, 0, c.f, 0, false, f * .7); from(c.x, c.y, c.z, c.f);
  for (let i = 0; i < cnt(c, 9); i++) { const d = ((i + .5) / 9 * 2 - 1) * c.r, side = (hash(i) - .5) * w * 1.5; p.face('spark', '#ffffff', px(side, d), c.y + .15, pz(side, d), .36, undefined, f * Math.max(0, S(c.a * 4 + i * 1.7))); if (i % 2) p.face('flake', '#dff6ff', px(-side, d), c.y + .5 + .2 * S(c.a * 2 + i), pz(-side, d), .24, undefined, f, c.a + i); }
};
const snowangel: Builder = (p, c) => {
  const k = pop(c.a / .3), f = go(c, .5); from(c.x, c.y, c.z, c.f); p.flat('ring', '#3fb8ff', c.x, c.y, c.z, c.r * (1 - (1 - clamp(c.a / .35)) ** 3), undefined, 0, f, .08);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = c.f + s * (.75 + i * .33 + .12 * S(c.a * 7)), l = c.r * (.4 - .03 * i) * k; p.flat('petal', i % 2 ? '#a9e4ff' : '#ffffff', c.x + S(q) * l, c.y + .02 + i * .006, c.z + C(q) * l, .5 * k, l, q, f * .92); } // two wings swept into the snow
  p.flat('petal', '#ffffff', px(0, .75), c.y + .06, pz(0, .75), .42 * k, undefined, 0, f); p.flat('leaf', '#ffffff', px(0, -.55), c.y + .05, pz(0, -.55), .6 * k, 1.15 * k, c.f, f); p.flat('ring', '#ffd23f', px(0, 1.35), c.y + .5, pz(0, 1.35), .42 * k, .3 * k, c.f, f, .3);
  for (let i = 0; i < cnt(c, 16); i++) { throwOut(c, i, 16, c.r * .95, 1.8, clamp(c.t * 1.3), at); p.face('flake', i % 3 ? '#ffffff' : '#8fdcff', at[0], Math.max(c.y + .2, at[1]), at[2], .24 + .1 * hash(i), undefined, f, c.a * 2 + i); } for (let i = 0; i < cnt(c, 8); i++) { const q = i / 8 * TAU, d = c.r * .86, h = .7 * k * f; p.put('cone', i % 2 ? '#bff0ff' : '#e8fbff', c.x + S(q) * d, c.y + h / 2, c.z + C(q) * d, .16, h, .16, C(q) * .3, 0, -S(q) * .3); }
};
const snowglobe: Builder = (p, c) => {
  const K = DZ.snowglobe, f = env(c, .3, .35), shake = clamp((c.a - K.time + .5) / .4), s = c.r * pop(c.a / .3) * (.9 + .1 * f); p.face('bubble', '#6fd0ff', c.x, c.y + s * .3, c.z, s, s * .82, f * .8, 0, .6); p.flat('ring', '#3fb8ff', c.x, c.y, c.z, s, undefined, 0, f, .07); p.flat('pool', '#e6f6ff', c.x, c.y - .03, c.z, s * .98, undefined, 0, f * .9, .4, .25); p.flat('ring', '#c98a4a', c.x, c.y - .02, c.z, s * .97, undefined, 0, f, .05);
  from(c.x + 1.7, c.y, c.z - 1.6, .4); const g = pop((c.a - .15) / .3) * f; part(p, 'box', '#ff8a5a', 0, .4 * g, 0, 1 * g, .8 * g, .9 * g); part(p, 'cone', '#ffffff', 0, 1.1 * g, 0, .92 * g, .75 * g, .92 * g); part(p, 'box', '#ffe27a', 0, .4 * g, .46 * g, .26 * g, .34 * g, .04); for (let i = 0; i < 3; i++) { from(c.x - 1.9 + i * .9, c.y, c.z - 1.9 + (i % 2) * .8, 0); for (let j = 0; j < 3; j++) part(p, 'cone', j < 2 ? '#3fb06a' : '#ffffff', 0, (.5 + j * .5) * g, 0, (.62 - j * .16) * g, .75 * g, (.62 - j * .16) * g); }
  for (let i = 0; i < cnt(c, 46); i++) { const d = c.r * .92 * Math.sqrt((i + .5) / 46), q = i * 2.4 + c.a * (.4 + shake * 7), top = c.r * .6 * Math.sqrt(Math.max(.05, 1 - (d / c.r) ** 2)), k = shake > 0 ? (hash(i) + c.a * 2.2) % 1 : 1 - (c.a * .28 + hash(i)) % 1; p.face(i % 3 ? 'flake' : 'glow', i % 2 ? '#ffffff' : '#6fc4ff', c.x + S(q) * d, c.y + .1 + k * top, c.z + C(q) * d, i % 3 ? .2 : .13, undefined, f, c.a + i); }
};

export const OWN_LOOKS: Record<string, Builder> = {
  capewhirl, paperplane, comicpow, toyblock, paperswap, moonthread, moonslash, orbitstars, page, inkburst, upsidedown, constellation, sunlance, sunleap, sunbanner, sunrise, windup, magnet, toytrain,
  stomp, tailspring, stampede, pollen, tulip, lullaby, garden, bathtub, splash, treasure, coins, whirlpool, tentacle, splat, cocoon, roses, mist, waltz, sled, icepath, snowangel, snowglobe,
};
/** The looks that stay with their explorer, and the seconds of those a hit draws (combat.ts area). */
export const OWN_FOLLOW = ['capewhirl', 'paperplane', 'orbitstars', 'sunleap', 'windup', 'magnet', 'toytrain', 'tailspring', 'bathtub', 'cocoon', 'sled'];
export const OWN_LIFE: Record<string, number> = { stomp: .75, inkburst: .8, splash: .75, coins: 1, splat: .9, roses: .8 };
