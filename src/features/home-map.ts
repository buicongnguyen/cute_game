/**
 * What the home map draws beyond scenery (docs/REDESIGN.md, phase 1), after Start: the river, the roads and the worn ground
 * of the places as one flat mesh (one draw; the shimmer is a texture that slides, so a frame only changes one number), the walls,
 * bridges and pieces of the named places with their models, and the big map with their names in the map dialog.
 *
 * No run-time import of start code: what it needs comes in services.home (importing minimap.ts from here cost the start 3.6 KB).
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Dot } from '../maps/types.ts';
import type { MapView } from '../minimap.ts';
import { PLACE_DECOR, STAND_INS, placePieces } from '../maps/dress.ts';
import { HOME_DRESS } from '../maps/home-dress.ts';
import './home-map.css';

/** Across a ribbon: [metres from the middle, colour, alpha, texture column (0 = still)]. `half` is the water's half width. */
type Lane = readonly [at: number, color: string, alpha: number, still: boolean];
const mirror = (side: Lane[]): Lane[] => [...side.map(([at, ...rest]): Lane => [-at, ...rest]), ...side.slice(0, -1).reverse()];
const RIVER = (half: number, [foam, shallow, mid, deep]: readonly string[]): Lane[] => mirror([[half + 1.7, '#d9b867', 0, true], [half + .75, '#e8c878', .85, true], [half + .12, '#f6e2a4', 1, true], [half - .1, foam, 1, false], [half - .55, shallow, 1, false], [half - 1.25, mid, 1, false], [0, deep, 1, false]]);
const BLUE = ['#b9f1f5', '#4fcdf2', '#22a5e6', '#1583cf'], SWAMP = ['#d3f5b4', '#6ad6a0', '#34b28c', '#1f8f78'];
const ROAD = (half: number, [out, edge, sand, middle]: readonly string[]): Lane[] => mirror([[half + .7, out, 0, true], [half + .05, edge, .95, true], [half - .35, sand, 1, true], [0, middle, 1, true]]);
const GRASS_ROAD = ['#b79c52', '#d3ab62', '#edc983', '#f6d998'], CLAY_ROAD = ['#b8622c', '#c4733a', '#ffc67a', '#ffd795'];
const BASE = .8;
/** 32 x 128 pixels of light streaks; column 0 is plain, for the banks and the road. */
function streaks() {
  const w = 32, h = 128, data = new Uint8Array(w * h * 4).fill(Math.round(BASE * 255));
  const dash = (x: number, y: number, rx: number, ry: number, light: number) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const k = 1 - Math.hypot(i / rx, j / ry); if (k <= 0) continue; const px = x + i; if (px < 2 || px > w - 1) continue; const o = (((y + j + h) % h) * w + px) * 4, v = Math.max(data[o], Math.round(255 * (BASE + (1 - BASE) * light * Math.min(1, k * 2)))); data[o] = data[o + 1] = data[o + 2] = v; } };
  for (const [x, y, rx, ry, light] of [[9, 10, 2, 9, 1], [14, 34, 2, 13, .8], [21, 18, 2, 10, 1], [23, 52, 2, 8, 1], [11, 62, 2, 11, .8], [18, 80, 2, 9, 1], [22, 100, 2, 12, .8], [10, 96, 2, 8, 1], [15, 118, 2, 8, .9]]) dash(x, y, rx, ry, light);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const texture = new T.DataTexture(data, w, h); texture.wrapS = T.ClampToEdgeWrapping; texture.wrapT = T.RepeatWrapping; texture.magFilter = T.LinearFilter; texture.minFilter = T.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}
/** The land's flat things in one mesh, a few centimetres over the grass: worn ground, roots and leaves in the places, the roads, the water. */
export function ribbons(texture: T.Texture, { homeMap, toonMaterial, groundKeep }: GameServices['home'], zoneAt: (p: { x: number; z: number }) => string) {
  const map = homeMap(), position: number[] = [], normal: number[] = [], color: number[] = [], uv: number[] = [], index: number[] = [], tone = new T.Color(), other = new T.Color(), keep = groundKeep('home');
  const point = (x: number, y: number, z: number, c: T.Color, alpha: number) => { position.push(x, y, z); normal.push(0, 1, 0); color.push(c.r * keep[0] / BASE, c.g * keep[1] / BASE, c.b * keep[2] / BASE, alpha); uv.push(.01, 0); return position.length / 3 - 1; };
  /** `there`: the lanes of another region, and how much (0..1) each point of the line lies in it. */
  const lay = (every: readonly Dot[], lanes: Lane[], y: number, wobble: number, there: Lane[], inside: (x: number, z: number) => number) => {
    // Two metres a step will do between the ends; finer steps in the last metres, which are round.
    const way = every.filter((_, i) => i < 5 || i > every.length - 7 || i % 2 === 0);
    const line = way.flatMap(([x, z], i): Dot[] => { const next = way[i + 1]; if (!next || i > 3 && i < way.length - 5) return [[x, z]]; return [0, .2, .4, .6, .8].map(t => [x + (next[0] - x) * t, z + (next[1] - z) * t]); });
    const long: number[] = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const total = long[long.length - 1], start = position.length / 3, n = lanes.length;
    line.forEach(([x, z], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, d = long[i];
      // Rounded ends, and edges that breathe a little, so neither looks ruled.
      const end = Math.min(1, Math.min(d, total - d) / 2.6), cap = Math.sqrt(Math.max(.002, 1 - (1 - end) ** 2)), mix = inside(x, z);
      lanes.forEach(([at, hex, alpha, still], lane) => {
        const off = at * cap + Math.sign(at) * wobble * (Math.sin(d * .55 + (at > 0 ? 0 : 2)) + Math.sin(d * .21 + (at > 0 ? 1 : 4)));
        position.push(x + nx * off, y, z + nz * off); normal.push(0, 1, 0); tone.set(hex).lerp(other.set(there[lane][1]), mix);
        const lift = still ? 1 / BASE : 1.12, k = still ? keep : [1, 1, 1];
        color.push(tone.r * lift * k[0], tone.g * lift * k[1], tone.b * lift * k[2], alpha); uv.push(still ? .01 : .12 + .8 * (.5 + off / (2 * Math.abs(lanes[0][0]))), d / 12);
      });
      if (i) for (let k = 0; k < n - 1; k++) { const o = start + (i - 1) * n + k; index.push(o, o + 1, o + n, o + 1, o + n + 1, o + n); }
    });
  };
  /** 0..1 over some 8 m round a border: the share of a few points about here that lie in the region. */
  const share = (region: string) => (x: number, z: number) => { let n = 0; for (let k = 0; k < 8; k++) if (zoneAt({ x: x + Math.cos(k) * (k % 3 + 1) * 1.6, z: z + Math.sin(k) * (k % 3 + 1) * 1.6 }) === region) n++; return n / 8; };
  for (const p of map.data.places) {
    const look = HOME_DRESS[p.id]; if (!look) continue;
    for (const [dx, dz, r, hex, alpha = 1] of look.floor ?? []) {
      const n = 30, first = position.length / 3; tone.set(hex);
      // Uneven edges: a patch feet have worn, not a drawn circle.
      for (const [part, a] of [[0, 1], [.5, 1], [.78, .8], [1, 0]]) for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, wide = r * part * (1 + .07 * Math.sin(t * 3 + p.x) + .05 * Math.sin(t * 7 + p.z)); point(p.x + dx + Math.cos(t) * wide, .012, p.z + dz + Math.sin(t) * wide, tone, a * alpha); }
      for (let ring = 0; ring < 3; ring++) for (let k = 0; k < n; k++) { const o = first + ring * n + k, q = first + ring * n + (k + 1) % n; index.push(o, q, o + n, q, q + n, o + n); }
    }
    for (const [hex, width, ...dots] of look.lines ?? []) {
      const line = homeCurve(dots); tone.set(hex); let was = -1;
      line.forEach(([x, z], i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = width * (1 - .75 * i / (line.length - 1)) / 2, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w;
        const at = point(p.x + x - nx, .02, p.z + z - nz, tone, .9); point(p.x + x + nx, .02, p.z + z + nz, tone, .9);
        if (was >= 0) index.push(was, was + 1, at, was + 1, at + 1, at); was = at;
      });
    }
    for (let k = 0; k < (look.leaves ?? 0); k++) {
      const a = k * 2.399, d = 3 + 10 * Math.sqrt((k * .618) % 1), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, turn = k * 1.7, size = .09 + (k * .37 % 1) * .07, c = Math.cos(turn) * size, s = Math.sin(turn) * size;
      tone.set(['#f2a02c', '#e2622c', '#ffd23f', '#a4cc3c'][k % 4]);
      const o = point(x + c * 1.6, .022, z + s * 1.6, tone, 1); point(x - s, .022, z + c, tone, 1); point(x - c * 1.6, .022, z - s * 1.6, tone, 1); point(x + s, .022, z - c, tone, 1); index.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  // The side roads first, so the main ones lie over their forks; the water last.
  const half = map.data.roadWidth / 2, clay = share('canyon'), swamp = share('swamp');
  for (const r of [...map.roads].reverse()) lay(r.line, ROAD(half, GRASS_ROAD), .025, .1, ROAD(half, CLAY_ROAD), clay);
  if (map.data.creek) lay(map.creek, RIVER(map.data.creek.width / 2, SWAMP), .034, .09, RIVER(map.data.creek.width / 2, SWAMP), () => 0);
  // The river leaves the swamp green and clears on its way.
  lay(map.river, RIVER(map.data.river.width / 2, BLUE), .035, .09, RIVER(map.data.river.width / 2, SWAMP), (x, z) => swamp(x, z) * Math.min(1, Math.max(0, (-z - 55) / 45)));
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3)); geometry.setAttribute('color', new T.Float32BufferAttribute(color, 4)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  geometry.computeBoundingSphere();
  const mesh = new T.Mesh(geometry, toonMaterial({ vertexColors: true, map: texture, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }));
  mesh.name = 'river-and-road'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = -2; mesh.raycast = () => {};
  return mesh;
}

/** A smooth line through a few points (Catmull-Rom, as in maps/bake.ts). */
function homeCurve(line: readonly Dot[]): Dot[] {
  const out: Dot[] = [];
  for (let i = 0; i < line.length - 1; i++) { const a = line[Math.max(0, i - 1)], b = line[i], c = line[i + 1], d = line[Math.min(line.length - 1, i + 2)]; for (let k = 0; k < 5; k++) { const t = k / 5, f = (n: 0 | 1) => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); out.push([f(0), f(1)]); } }
  out.push(line[line.length - 1]); return out;
}
/** The map dialog's picture, drawn from the map itself, with the names of the places on it. */
function bigMap(s: GameServices, spot: HTMLElement) {
  const { homeMap, drawTerrain, drawWays, mapPoint, MAP_PX, mapShade } = s.home, w = s.world, scale = 4, canvas = document.createElement('canvas'), box = document.createElement('div'), small = Object.assign(document.createElement('canvas'), { width: MAP_PX, height: MAP_PX });
  canvas.width = canvas.height = MAP_PX * scale; box.className = 'home-map';
  const ctx = canvas.getContext('2d'), land = small.getContext('2d'); if (!ctx || !land) return;
  const shade = mapShade.paint; mapShade.paint = undefined; // laid once, over everything
  drawTerrain(land, { planet: 'home', layout: w.environment.layout, entities: w.entities } as Pick<MapView, 'planet' | 'layout' | 'entities'>);
  mapShade.paint = shade; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(small, 0, 0, canvas.width, canvas.height); ctx.scale(scale, scale); drawWays(ctx);
  ctx.fillStyle = '#4cb8f0'; ctx.strokeStyle = '#f3dfa6'; ctx.lineWidth = .8;
  for (const e of w.entities) if (e.pond) { const p = mapPoint(e.x, e.z); ctx.beginPath(); ctx.arc(p.x, p.y, e.pond.rx * MAP_PX / 288, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  shade?.(ctx); box.append(canvas);
  const mark = (x: number, z: number, icon: string, name: string, cls = '') => {
    const p = mapPoint(x, z), el = document.createElement('span'), i = document.createElement('i'); i.textContent = icon; el.className = cls; el.style.left = `${p.x / MAP_PX * 100}%`; el.style.top = `${p.y / MAP_PX * 100}%`;
    el.append(i); if (name) { const b = document.createElement('b'); b.textContent = s.t(name); el.append(b); } box.append(el); return el;
  };
  mark(0, 0, '🏡', 'Clover Village', 'up');
  for (const p of homeMap().data.places) mark(p.x, p.z, p.icon, p.name, /camp|hollow|court/.test(p.id) ? 'up' : ''); // names above or below, so none covers its neighbour
  for (const [x, z, name] of [[101, 16, 'Redrock Canyon'], [30, -78, 'Chomper Swamp'], [40, 68, 'Blue Lake Meadow'], [-78, -62, 'Mushroom Forest']] as const) mark(x, z, '', name, 'region');
  const goal = w.story?.mark(), star = goal && mark(goal.x, goal.z, '⭐', goal.name, 'goal'); // the story's next place
  mark(w.position.x, w.position.z, '📍', '', 'you');
  spot.replaceWith(box);
  // Every name beside its icon where it covers no other and stays on the map: the star's first, the lands' last. What finds no room is not written.
  const edge = box.getBoundingClientRect(), laid: DOMRect[] = [], order = (el: Element) => el === star ? 0 : el.classList.contains('region') ? 2 : 1;
  const fits = (r: DOMRect) => r.left > edge.left + 5 && r.right < edge.right - 5 && r.top > edge.top + 5 && r.bottom < edge.bottom - 5 && !laid.some(o => r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top);
  for (const el of Array.from(box.querySelectorAll('span')).sort((a, b) => order(a) - order(b))) {
    const name = el.querySelector('b'), first = el.className; if (!name) continue;
    const free = ['', 'left', 'right', 'up'].some(side => { el.className = `${first} ${side}`; const r = name.getBoundingClientRect(); return fits(r) && laid.push(r); });
    if (!free) { el.className = first; if (el === star) laid.push(name.getBoundingClientRect()); else name.remove(); }
  }
}

export function mount(s: GameServices) {
  const w = s.world, { placesKit } = s.home, texture = streaks(); texture.userData.sharedKit = true;
  const { zoneAt, decor, fallbacks } = w.placeTools, lie = new T.Matrix4();
  Object.assign(decor, PLACE_DECOR);
  for (const [type, blocks] of Object.entries(STAND_INS)) fallbacks.set(type, blocks.map(([color, round, x, y, z, wide, high, deep]) => {
    const geometry = round ? new T.CylinderGeometry(.36, .5, 1, 8) : new T.BoxGeometry(), material = s.home.toonMaterial({ color }); geometry.userData.sharedKit = material.userData.sharedKit = true;
    return { geometry, material, matrix: lie.clone().makeScale(wide, high, deep).setPosition(x, y, z), name: type };
  }));
  // Part of every later build of home; the world that stands gets them now.
  w.placePieces = () => placePieces(s.home.homeMap(), HOME_DRESS, w.placeTools, w.enemies.map(e => ({ type: e.type, x: e.homeX, z: e.homeZ })));
  let root: T.Object3D | null = null, dressed = false, waited = 0;
  const build = () => { root = null; if (w.planet !== 'home') return; root = w.root; dressed = placesKit.ready; w.root.add(ribbons(texture, s.home, zoneAt)); if (!placesKit.requested) void placesKit.load(); };
  if (w.planet === 'home') { w.addPieces(w.placePieces()); w.syncDropped(); }
  const before = w.onBuilt; w.onBuilt = () => { before?.(); build(); };
  build(); dressed = false;
  s.onFrame(dt => {
    if (root && root === w.root) {
      texture.offset.y = (texture.offset.y - dt * .09) % 1;
      // Drawn once the models are there (not while a mode has the stage); a file that takes long has stand-ins until then.
      if (!dressed && (placesKit.ready || waited < 6 && (waited += dt) >= 6)) { dressed = placesKit.ready; w.refreshScenery(); }
    }
    if (s.modal() === 'map' && w.planet === 'home') { const spot = document.querySelector<HTMLElement>('.map-illustration'); if (spot) bigMap(s, spot); }
  });
}
