/**
 * What the player sees of warm and cold places (docs/REDESIGN.md, phase 2), after Start: the land grid the dusk shader reads
 * (dusk.ts), with the blue round the homes of the cold guardians, the sky and the fog for the explorer's place, and the sweep
 * of colour when a place turns warm.
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { HomePlace } from '../warmth.ts';
import { HOME_DRESS } from '../maps/home-dress.ts';
import type { BakedMap } from '../maps/bake.ts';

/** Width and height of the texture: 296 m of land with 2 columns either side, under 4 rows that hold the toon ramp. */
export const LAND = 300; const LEFT = 2, TOP = 4, SIZE = 296;
export type Warm = Readonly<Record<HomePlace, boolean>>;
const PLACES: readonly HomePlace[] = ['village', 'forest', 'meadow', 'swamp', 'canyon'];
/** Lamplight on the ground: x, z, how far it reaches (m) and how strong it is (0-1). */
export type Glow = readonly [x: number, z: number, reach: number, strength: number];

/** Where each guardian lives (maps/home.ts): only the ground round its home lies in the blue, the rest of the land is always bright. */
export const COLD_HOMES: Readonly<Record<Exclude<HomePlace, 'village'>, string>> = { forest: 'sprout-hollow', canyon: 'bear-den', swamp: 'croc-lagoon', meadow: 'mushroom-court' };
/** How cold each square metre is: 1 round the home of a guardian that is still cold, 0 everywhere else, ten metres of blend at the edge. */
export function coldField(map: BakedMap, warm: Warm) {
  const field = new Float32Array(SIZE * SIZE);
  for (const region of Object.keys(COLD_HOMES) as (keyof typeof COLD_HOMES)[]) {
    const home = warm[region] ? undefined : map.data.places.find(p => p.id === COLD_HOMES[region]); if (!home) continue;
    // Past the ground kept free for the fight (`clear`), so the blue is seen ahead before the guardian is.
    const reach = (home.clear ?? home.r) + 8;
    for (let j = Math.max(0, Math.floor(home.z - reach + SIZE / 2)); j < Math.min(SIZE, home.z + reach + SIZE / 2); j++) for (let i = Math.max(0, Math.floor(home.x - reach + SIZE / 2)); i < Math.min(SIZE, home.x + reach + SIZE / 2); i++) {
      const k = Math.min(1, Math.max(0, (reach - Math.hypot(i - SIZE / 2 + .5 - home.x, j - SIZE / 2 + .5 - home.z)) / 10)), o = j * SIZE + i;
      field[o] = Math.max(field[o], k * k * (3 - 2 * k));
    }
  }
  return field;
}
export function glowField(glows: readonly Glow[]) {
  const field = new Float32Array(SIZE * SIZE);
  for (const [x, z, reach, strength] of glows) for (let j = Math.max(0, Math.floor(z - reach + SIZE / 2)); j < Math.min(SIZE, z + reach + SIZE / 2); j++) for (let i = Math.max(0, Math.floor(x - reach + SIZE / 2)); i < Math.min(SIZE, x + reach + SIZE / 2); i++) {
    const d = Math.hypot(i - SIZE / 2 + .5 - x, j - SIZE / 2 + .5 - z) / reach, o = j * SIZE + i; if (d >= 1) continue;
    const k = strength * (1 - d * d) ** 2; field[o] = field[o] + k - field[o] * k;
  }
  return field;
}
/** Paints one channel of the land (0 after, 1 before, 2 lamplight), its outermost squares repeated in the margin. */
export function paint(data: Uint8Array, channel: 0 | 1 | 2, field: Float32Array) {
  for (let y = TOP; y < LAND; y++) for (let x = 0; x < LAND; x++) data[(y * LAND + x) * 4 + channel] = Math.round(255 * field[(y - TOP) * SIZE + Math.max(0, Math.min(SIZE - 1, x - LEFT))]);
}
/** The lamps of the map: every lantern, fire and glowing tree of the places and bridges (home-dress.ts, home.ts), as glows. */
// The camp's fire is out: only its embers show.
const LAMPS: Record<string, readonly [reach: number, strength: number, dz?: number]> = { lantern_post: [6, .85], campfire: [6.5, .6], tree_heart: [10, 1, 2.2], log_gate: [5.5, .7] };
/** A last bit of warmth in the mud of the lagoon: its dark king stands out on it. */
const MUD: Glow = [9, -112, 8.5, .55];
export function mapGlows({ data }: BakedMap): Glow[] {
  const out: Glow[] = [MUD];
  for (const p of data.places) for (const [model, dx, dz] of HOME_DRESS[p.id]?.props ?? []) { const l = LAMPS[model]; if (l) out.push([p.x + dx, p.z + dz + (l[2] ?? 0), l[0], l[1]]); }
  for (const c of data.crossings) if (c.look === 'bridge') out.push([c.x - 3.4, c.z, 4.6, .7], [c.x + 3.4, c.z, 4.6, .7]);
  return out;
}
/** The friends' keepsake lamps round the hand, inside the ground HOME_CLEARANCE keeps free; the fourth spot waits for a friend to come. */
export const FRIEND_LAMPS = [['pepper', 2.05, 1.4, '#ff4f6d'], ['sprout', -2.05, 1.4, '#35c8f2'], ['clover', -2.2, -1.45, '#ffc21f']] as const;
/** One geometry with every stand in its place, the acorn cap and the heart on the stem in that friend's colour. */
export function lampStands(stand: T.BufferGeometry) {
  const at = stand.getAttribute('position'), n = at.count, k = FRIEND_LAMPS.length, out = new T.BufferGeometry(), tone = new T.Color(), index: number[] = [];
  for (const name of ['position', 'normal', 'color']) { const from = stand.getAttribute(name), to = new Float32Array(n * k * 3); for (let i = 0; i < n * k; i++) for (let c = 0; c < 3; c++) to[i * 3 + c] = from.getComponent(i % n, c); out.setAttribute(name, new T.BufferAttribute(to, 3)); }
  const position = out.getAttribute('position'), color = out.getAttribute('color');
  FRIEND_LAMPS.forEach(([, x, z, own], j) => { for (let i = j * n; i < (j + 1) * n; i++) {
    const y = position.getY(i), front = position.getZ(i), light = color.getX(i) + color.getY(i) + color.getZ(i);
    if (y > 1.35 && y < 1.6 || y > .5 && y < .75 && front > .125) { tone.set(own); const shade = y > 1.35 ? Math.min(1, .62 + light * .5) : 1; color.setXYZ(i, tone.r * shade, tone.g * shade, tone.b * shade); }
    position.setX(i, position.getX(i) + x); position.setZ(i, front + z);
  } });
  const from = stand.index; for (let j = 0; j < k; j++) for (let i = 0; i < (from?.count ?? n); i++) index.push(j * n + (from ? from.getX(i) : i));
  out.setIndex(index); out.computeBoundingSphere(); return out;
}

/** Seconds of the sweep, and how far its edge has come (m) after `t`: 32 m, as far as a screen shows, in the time it is watched, then off to the end of the world. */
export const SWEEP = 2.5;
export const sweepReach = (t: number) => t < SWEEP ? 32 * (t / SWEEP) ** 1.25 : 32 + 330 * ((t - SWEEP) / 1.4) ** 2;
const DONE = SWEEP + 1.4, FADE = 1.2;

const FIREFLY = { n: 1, color: ['#ffe08a', '#c8ff8a'], glow: true, speed: .5, up: .5, size: .09, life: 2.6, gravity: -.12, y: .7 };

export function mount(s: GameServices) {
  const w = s.world, { homeMap, ramp, warmPlaces, GUARDIANS, DUSK_SKY, skyTexture, outlineMaterial, emberKit, lightHand, mapShade, mapPoint } = s.home, map = homeMap();
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const tone = new T.Color(), dusk = new T.Color(DUSK_SKY[1]), ink = outlineMaterial(), day = ink.color.clone(), rim = new T.Color('#a9b8ff'), PETALS = ['#ffd36a', '#ff9fc4', '#fff3c4', '#ffb14a'];

  // ---- The land: painted beside the toon ramp, whose five steps are stretched over the first rows, where the toon shader reads them as before.
  let warm = warmPlaces(s.state()), field = coldField(map, warm);
  const data = new Uint8Array(LAND * LAND * 4), image = ramp.image as { data: Uint8Array; width: number; height: number };
  for (let y = 0; y < TOP; y++) for (let x = 0; x < LAND; x++) for (let c = 0; c < 4; c++) data[(y * LAND + x) * 4 + c] = image.data[Math.floor(x * image.width / LAND) * 4 + c];
  paint(data, 0, field); paint(data, 1, field); paint(data, 2, glowField(mapGlows(map)));
  ramp.dispose(); ramp.image = { data, width: LAND, height: LAND } as typeof ramp.image; ramp.magFilter = ramp.minFilter = T.LinearFilter; ramp.needsUpdate = true;

  // ---- The map: the same blue over the cold places.
  const shade = document.createElement('canvas'); shade.width = shade.height = SIZE / 2;
  const drawShade = () => {
    const ctx = shade.getContext('2d'), n = SIZE / 2, pixels = ctx?.createImageData?.(n, n); if (!ctx || !pixels?.data) return;
    for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) { pixels.data[o] = 46; pixels.data[o + 1] = 64; pixels.data[o + 2] = 186; pixels.data[o + 3] = 165 * field[j * 2 * SIZE + i * 2]; }
    ctx.putImageData(pixels, 0, 0); mapShade.version++;
  };
  mapShade.paint = ctx => { const a = mapPoint(-SIZE / 2, -SIZE / 2), size = mapPoint(SIZE / 2, 0).x - a.x; ctx.drawImage(shade, a.x, a.y, size, size); };
  drawShade();

  // ---- The friends' lamps: one draw for the stands, one for the glass of those who are home.
  let lamps: { root: T.Object3D; glass: T.InstancedMesh } | null = null, homeMask = -1;
  let stands: T.BufferGeometry | undefined;
  const placed = new T.Matrix4(), dressLamps = () => {
    const stand = emberKit.mergedParts('lamp_friend'), glow = emberKit.mergedParts('lamp_friend_glow'); if (!stand || !glow) return;
    // Both shapes outlive a rebuild of the world (sharedKit): they are made once.
    if (!stands) { stands = lampStands(stand[0].geometry); stands.userData.sharedKit = true; }
    const posts = new T.Mesh(stands, stand[0].material), glass = new T.InstancedMesh(glow[0].geometry, glow[0].material, FRIEND_LAMPS.length); posts.name = 'friend-lamps'; glass.name = 'friend-lamp-glass'; posts.castShadow = posts.receiveShadow = true; glass.frustumCulled = false;
    for (const mesh of [posts, glass]) { mesh.raycast = () => {}; mesh.userData.environment = true; w.root.add(mesh); }
    for (const [, x, z] of FRIEND_LAMPS) w.obstacle(x, z, .32);
    lamps = { root: w.root, glass }; homeMask = -1;
  };
  const lightLamps = () => {
    const glass = lamps?.glass, friends = s.state().friends ?? []; if (!glass) return;
    let mask = 0; FRIEND_LAMPS.forEach(([id], i) => { if (friends.some(f => f.id === id && f.home)) mask |= 1 << i; });
    if (mask === homeMask) return; homeMask = mask;
    let n = 0; const p = emberKit.mergedParts('lamp_friend_glow')![0]; FRIEND_LAMPS.forEach(([, x, z], i) => { if (mask & 1 << i) glass.setMatrixAt(n++, placed.makeTranslation(x, 0, z).multiply(p.matrix)); });
    glass.count = n; glass.visible = n > 0; glass.instanceMatrix.needsUpdate = true;
  };

  // ---- The sweep. `before` and `after` are the land grid's two channels; between sweeps only `after` is read.
  let sweep: { t: number; x: number; z: number; spark: number; fade: boolean; edge: number } | null = null, over = PLACES.every(p => warm[p]);
  const show = (next: Warm) => { field = coldField(map, next); paint(data, 0, field); ramp.needsUpdate = true; warm = next; over = PLACES.every(p => next[p]); drawShade(); };
  const steps: (() => void)[] = [];
  const begin = (next: Warm, place: HomePlace) => {
    const his = (e: { kind: string; type?: string }) => place !== 'village' && e.type === GUARDIANS[place].boss, boss = w.enemies.find(his) ?? w.entities.find(his); /* a calm guardian is no enemy any more (story/calm.ts) */ const after = coldField(map, next);
    // One piece of the work a frame, so a phone does not stumble as the sweep begins.
    steps.push(() => { paint(data, 1, field); field = after; }, () => { paint(data, 0, field); ramp.needsUpdate = true; }, () => {
      warm = next; over = PLACES.every(p => next[p]);
      sweep = { t: 0, x: boss?.x ?? 0, z: boss?.z ?? 0, spark: 0, fade: !!calm?.matches, edge: s.pref('flashes') === 'low' ? .3 : 1 }; s.tone('discover');
      if (place === 'village' && w.hand) { lightHand(w.hand, true); w.fx?.burst({ x: 0, y: .8, z: 0 }, { n: 26, color: PETALS, glow: true, speed: 3, up: 6, size: .16, life: 1.3, gravity: 5 }); }
    }, drawShade);
  };
  const at = (x: number, z: number) => field[Math.max(0, Math.min(SIZE - 1, Math.floor(z + SIZE / 2))) * SIZE + Math.max(0, Math.min(SIZE - 1, Math.floor(x + SIZE / 2)))];
  // What the Colossus does to the sky light tells how far its own dusk has come (colossus.ts): this one steps back as much.
  const sky = w.scene.children.find((o): o is T.HemisphereLight => o instanceof T.HemisphereLight);
  let save = s.state(), look = 0, fly = 0, clock = 0, here = at(w.position.x, w.position.z), ember: T.Object3D | undefined, built: T.Object3D | null = null, daySky: T.Texture | null = null;
  const duskSky = skyTexture(...DUSK_SKY);
  // ---- A film's night (story/stage.ts): the grid's `before` is cold everywhere, with or without lamplight, and `k` says how much of it shows.
  const HAND: Glow = [0, 0, 9, 1], night = w.night = { k: 0, lit: true, ring: 0, lamp: undefined as Glow | undefined }; let dark: unknown = null;
  const nightfall = () => {
    const want = night.k > 0 ? night.lamp ?? night.lit : null; if (want === dark) return; dark = want;
    if (want === null) { paint(data, 1, field); paint(data, 2, glowField(mapGlows(map))); } else { paint(data, 1, new Float32Array(SIZE * SIZE).fill(1)); paint(data, 2, glowField([...night.lit ? [...mapGlows(map), HAND] : [], ...night.lamp ? [night.lamp] : []])); }
    ramp.needsUpdate = true;
  };
  const check = () => {
    const now = s.state(), next = warmPlaces(now), place = PLACES.find(p => next[p] !== warm[p]);
    if (steps.length) return;
    if (place && now !== save) { sweep = null; show(next); if (w.hand) lightHand(w.hand, next.village); } // another save: its own state, no show
    else if (place && !w.holdWarmth && !sweep) { if (next[place]) begin(next, place); else show(next); }
    if (built !== w.root) { built = w.root; daySky = w.skyStrip; } if (daySky) { const sky = here > .5 ? duskSky : daySky; if (w.scene.background === w.skyStrip) w.scene.background = sky; w.skyStrip = sky; } // seen only at the edge of the world
    save = now; if (emberKit.ready && lamps?.root !== w.root) dressLamps(); lightLamps();
    const coal = w.hand?.children.find(o => o.name === 'hand_coal_lit'); if (coal && coal !== ember) coal.traverse(o => { o.castShadow = false; }); ember = coal;
  };
  s.onFrame(dt => {
    const light = w.dusk, rig = w.look; if (!light || !rig || w.planet !== 'home' || light.parent !== w.root || w.interior) { ink.color.copy(day); return; }
    nightfall();
    clock += dt; steps.shift()?.(); if ((look -= dt) <= 0) { look = .25; check(); }
    const strength = w.flatSky && sky ? Math.max(0, 1 - (1 - sky.intensity / rig.hemi[2]) / .55) : 1;
    let cold = at(w.position.x, w.position.z);
    if (sweep) {
      sweep.t += dt; const { t } = sweep, reach = sweepReach(t);
      if (sweep.fade ? t >= FADE : t >= DONE) sweep = null;
      else if (sweep.fade) light.even(1 - t / FADE, strength);
      else {
        light.ring(sweep.x, sweep.z, reach, strength, sweep.edge);
        if (Math.hypot(w.position.x - sweep.x, w.position.z - sweep.z) > reach) cold = here;
        if (t < SWEEP && (sweep.spark -= dt) <= 0) {
          sweep.spark = .07; const a = Math.random() * Math.PI * 2, x = sweep.x + Math.sin(a) * reach, z = sweep.z + Math.cos(a) * reach;
          if (Math.hypot(x - w.position.x, z - w.position.z) < 24) w.fx?.burst({ x, z }, { n: 5, color: PETALS, glow: Math.random() < .5, speed: 1.6, up: 4.5, size: .15, life: 1.1, gravity: 5, y: .3 });
        }
      }
    }
    if (dark !== null) { cold = night.k; if (night.ring > 0) light.ring(0, 0, night.ring, 1, 1); else light.even(night.k, 1); }
    else if (!sweep) light.even(steps.length === 2 ? 1 : 0, over ? 0 : strength); // the new land has just been sent: still the old one until the edge starts
    here += (cold - here) * Math.min(1, dt * 4);
    if (!w.flatSky) { tone.set(rig.sky[1]).lerp(dusk, here); w.skyColor.copy(tone); if (w.scene.fog instanceof T.Fog) w.scene.fog.color.copy(tone); }
    ink.color.copy(day).lerp(rim, here * strength); // everyone who moves wears a rim of moonlight instead of ink
    // Fireflies: a slow spark now and then from the glow pool that is drawn anyway; none with reduced motion or on Battery saver.
    if (here * strength > .6 && (fly -= dt) <= 0) {
      fly = .3; const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 9;
      if (!calm?.matches && s.quality() !== 'low') w.fx?.burst({ x: w.position.x + Math.sin(a) * r, z: w.position.z + Math.cos(a) * r }, FIREFLY);
    }
    if (ember?.visible) ember.scale.y = 1 + Math.sin(clock * 9) * .035 + Math.sin(clock * 14.3) * .025;
  });
}
