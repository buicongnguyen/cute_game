/**
 * What the home map draws beyond scenery (docs/REDESIGN.md, phase 1), after Start: the river and the west road as one
 * smooth ribbon (one draw; the shimmer is a texture that slides, so a frame only changes one number), the model file of the
 * named places, and the big map with their names in the map dialog.
 *
 * No run-time import of start code: what it needs comes in services.home (importing minimap.ts from here cost the start 3.6 KB).
 */
import * as T from 'three';
import type { GameServices } from '../game-services.ts';
import type { Dot } from '../maps/types.ts';
import type { MapView } from '../minimap.ts';
import './home-map.css';

/** Across a ribbon: [metres from the middle, colour, alpha, texture column (0 = still)]. `half` is the water's half width. */
type Lane = readonly [at: number, color: string, alpha: number, still: boolean];
const RIVER = (half: number): Lane[] => {
  const side: Lane[] = [[half + 1.7, '#d9b867', 0, true], [half + .75, '#e8c878', .85, true], [half + .12, '#f6e2a4', 1, true], [half - .1, '#b9f1f5', 1, false], [half - .55, '#4fcdf2', 1, false], [half - 1.25, '#22a5e6', 1, false], [0, '#1583cf', 1, false]];
  return [...side.map(([at, ...rest]): Lane => [-at, ...rest]), ...side.slice(0, -1).reverse()];
};
const ROAD = (half: number): Lane[] => {
  const side: Lane[] = [[half + .7, '#b79c52', 0, true], [half + .05, '#d3ab62', .95, true], [half - .35, '#edc983', 1, true], [0, '#f6d998', 1, true]];
  return [...side.map(([at, ...rest]): Lane => [-at, ...rest]), ...side.slice(0, -1).reverse()];
};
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
/** The river and the roads in one mesh, lying a few centimetres over the grass. */
export function ribbons(texture: T.Texture, { homeMap, toonMaterial, groundKeep }: GameServices['home']) {
  const map = homeMap(), position: number[] = [], normal: number[] = [], color: number[] = [], uv: number[] = [], index: number[] = [], tone = new T.Color(), keep = groundKeep('home');
  const lay = (way: readonly Dot[], lanes: Lane[], y: number, wobble: number) => {
    // Finer steps in the last metres, where the ends are round.
    const line = way.flatMap(([x, z], i): Dot[] => { const next = way[i + 1]; if (!next || i > 3 && i < way.length - 5) return [[x, z]]; return [0, .2, .4, .6, .8].map(t => [x + (next[0] - x) * t, z + (next[1] - z) * t]); });
    const long: number[] = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const total = long[long.length - 1], start = position.length / 3, n = lanes.length;
    line.forEach(([x, z], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, d = long[i];
      // Rounded ends, and edges that breathe a little, so neither looks ruled.
      const end = Math.min(1, Math.min(d, total - d) / 2.6), cap = Math.sqrt(Math.max(.002, 1 - (1 - end) ** 2));
      for (const [at, hex, alpha, still] of lanes) {
        const off = at * cap + Math.sign(at) * wobble * (Math.sin(d * .55 + (at > 0 ? 0 : 2)) + Math.sin(d * .21 + (at > 0 ? 1 : 4)));
        position.push(x + nx * off, y, z + nz * off); normal.push(0, 1, 0); tone.set(hex);
        const lift = still ? 1 / BASE : 1.12, k = still ? keep : [1, 1, 1];
        color.push(tone.r * lift * k[0], tone.g * lift * k[1], tone.b * lift * k[2], alpha); uv.push(still ? .01 : .12 + .8 * (.5 + off / (2 * Math.abs(lanes[0][0]))), d / 12);
      }
      if (i) for (let k = 0; k < n - 1; k++) { const o = start + (i - 1) * n + k; index.push(o, o + 1, o + n, o + 1, o + n + 1, o + n); }
    });
  };
  // The side road first, so the main road lies over their fork; the river last.
  for (const r of [...map.roads].reverse()) lay(r.line, ROAD(map.data.roadWidth / 2), .025, .1);
  lay(map.river, RIVER(map.data.river.width / 2), .035, .09);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3)); geometry.setAttribute('color', new T.Float32BufferAttribute(color, 4)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  geometry.computeBoundingSphere();
  const mesh = new T.Mesh(geometry, toonMaterial({ vertexColors: true, map: texture, transparent: true, depthWrite: false, side: T.DoubleSide }));
  mesh.name = 'river-and-road'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = -2; mesh.raycast = () => {};
  return mesh;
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
    el.append(i); if (name) { const b = document.createElement('b'); b.textContent = s.t(name); el.append(b); } box.append(el);
  };
  mark(0, 0, '🏡', 'Clover Village', 'up');
  for (const p of homeMap().data.places) mark(p.x, p.z, p.icon, p.name, /camp|hollow/.test(p.id) ? 'up' : ''); // names above or below, so none covers its neighbour
  for (const [x, z, name] of [[92, 26, 'Redrock Canyon'], [30, -78, 'Chomper Swamp'], [-30, 122, 'Blue Lake Meadow'], [-78, -62, 'Mushroom Forest']] as const) mark(x, z, '', name, 'region');
  const goal = w.story?.mark(); if (goal) mark(goal.x, goal.z, '⭐', goal.name, 'goal'); // the story's next place
  mark(w.position.x, w.position.z, '📍', '', 'you');
  spot.replaceWith(box);
}

export function mount(s: GameServices) {
  const w = s.world, { placesKit } = s.home, texture = streaks(); texture.userData.sharedKit = true;
  let root: T.Object3D | null = null, dressed = false;
  const build = () => { root = null; if (w.planet !== 'home') return; root = w.root; dressed = placesKit.ready; w.root.add(ribbons(texture, s.home)); if (!placesKit.requested) void placesKit.load(); };
  const before = w.onBuilt; w.onBuilt = () => { before?.(); build(); };
  build();
  s.onFrame(dt => {
    if (root && root === w.root) {
      texture.offset.y = (texture.offset.y - dt * .09) % 1;
      // The models replace the stand-ins once, when their file is there (not while a mode has the stage).
      if (!dressed && placesKit.ready) { dressed = true; w.refreshScenery(); }
    }
    if (s.modal() === 'map' && w.planet === 'home') { const spot = document.querySelector<HTMLElement>('.map-illustration'); if (spot) bigMap(s, spot); }
  });
}
