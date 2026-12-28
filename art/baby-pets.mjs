/**
 * The little companions won from bosses, titans and the Vault's guardians: each is its boss's own sculpted body
 * (creatures*.glb, art/blender/kit/sculpt.py) as a baby: a big head, big eyes, about a quarter of the triangles, and
 * the same bones, so src/pet-body.ts can let it walk, flap, blink and look round.
 *
 *   node art/baby-pets.mjs            write boss-pets.glb, titan-pets.glb and vault-pets.glb into public/assets/models
 *   node art/baby-pets.mjs --out DIR  write them there instead (then `npm run art:compress` packs what is installed)
 *
 * Run it after a sculpt changes. The body keeps its creature's size; extras.fit is the scale that makes it a pet.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import { MODELS, compressGlb, plainGlb, positionBitsOf, readGlb, writeGlb } from './compress-models.mjs';

const BOSSES = 'bear treant croc mushking cake gingerbread jellyqueen yeti mammoth frostowl golem dragon robot gorilla leviathan phoenix shadowlord';
const TITANS = 'turtle hydra crystal scorpion clock flower kraken whale eye', GUARDS = 'morel owl anemone bellows empress';
const FILES = { 'boss-pets.glb': ['pet_b_', '', BOSSES], 'titan-pets.glb': ['pet_t_', 'titan_', TITANS], 'vault-pets.glb': ['pet_dg_', 'dg_', GUARDS] };
/** How much larger a baby's head is than its parent's; bodies that are mostly head stay as they are. */
const HEAD = { cake: 1.1, mushking: 1.08, jellyqueen: 1.15, dg_anemone: 1.06, dg_morel: 1.1, titan_flower: 1.1, titan_kraken: 1.12, treant: 1.12, titan_whale: 1, titan_eye: 1, titan_hydra: 1, titan_clock: 1.1, titan_turtle: 1.4, dragon: 1.35, croc: 1.18, leviathan: 1.3, mammoth: 1.18 };
const EYES = 1.28, TRIANGLES = { titan_clock: 1500, titan_turtle: 1300, titan_scorpion: 1200, titan_kraken: 1200, titan_hydra: 1300, titan_flower: 1200, dg_anemone: 1200 };
/** A pet's greatest height, width and length in metres; wings may reach further. */
const FIT = [.78, .95, 1.1], WINGSPAN = 1.35;

const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDTH = { SCALAR: 1, VEC3: 3, VEC4: 4 };
const read = ({ json, bin }, index) => {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView], K = TYPES[a.componentType], n = WIDTH[a.type], step = v.byteStride ?? n * K.BYTES_PER_ELEMENT, out = new K(a.count * n);
  const from = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), view = new DataView(bin.buffer), get = { 5120: 'getInt8', 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = view[get](from + i * step + k * K.BYTES_PER_ELEMENT, true);
  return out;
};

/** The parent's body as a baby's: arrays of its corners, and its bones moved along. */
function baby(glb, type) {
  const node = glb.json.nodes.find(n => n.name === type), prim = glb.json.meshes[node.mesh].primitives[0], at = name => read(glb, prim.attributes[name]);
  const position = Float32Array.from(at('POSITION')), normal = at('NORMAL'), color = at('COLOR_0'), joints = at('JOINTS_0'), weights = at('WEIGHTS_0'), all = read(glb, prim.indices);
  const bones = structuredClone(node.extras.bones), names = bones.map(b => b[0]), count = position.length / 3, k = HEAD[type] ?? 1.26;
  // The cross brows of a fighter stay behind.
  const brow = v => { let most = 0; for (let j = 1; j < 4; j++) if (weights[v * 4 + j] > weights[v * 4 + most]) most = j; return /^brow_/.test(names[joints[v * 4 + most]]); }, index = Uint32Array.from([...Array(all.length / 3).keys()].flatMap(t => brow(all[t * 3]) ? [] : [...all.subarray(t * 3, t * 3 + 3)]));
  const under = i => { for (let p = i; p >= 0; p = bones[p][1]) if (names[p] === 'head') return true; return false; };
  const head = names.indexOf('head'), heady = names.map((_, i) => under(i)), eyes = names.map((n, i) => /^eye_/.test(n) ? i : -1), pivot = i => bones[i].slice(2);
  const share = (v, test) => { let sum = 0, all = 0; for (let j = 0; j < 4; j++) { const w = weights[v * 4 + j]; all += w; if (test(joints[v * 4 + j])) sum += w; } return all ? sum / all : 0; };
  const grow = (p, c, s) => p.map((x, i) => c[i] + (x - c[i]) * s);
  // `felt`: the same body with its face larger still, which is what the simplifier measures: a face keeps its corners.
  const felt = new Float32Array(position.length);
  for (let v = 0; v < count; v++) {
    let p = [...position.subarray(v * 3, v * 3 + 3)], f;
    const eye = eyes.find(i => i >= 0 && share(v, j => j === i) > .5); if (eye !== undefined) p = grow(p, pivot(eye), EYES);
    if (head >= 0) p = grow(p, pivot(head), 1 + (k - 1) * share(v, j => heady[j]));
    f = eye !== undefined ? grow(p, pivot(eye), 2.6) : head >= 0 ? grow(p, pivot(head), 1 + .5 * share(v, j => heady[j])) : p;
    position.set(p, v * 3); felt.set(f, v * 3);
  }
  if (head >= 0) { const c = pivot(head); bones.forEach((b, i) => { if (heady[i] && i !== head) b.splice(2, 3, ...grow(pivot(i), c, k).map(x => +x.toFixed(4))); }); }

  const look = new Float32Array(count * 6), size = Math.max(...[0, 1, 2].map(a => { let lo = 9, hi = -9; for (let v = a; v < felt.length; v += 3) { lo = Math.min(lo, felt[v]); hi = Math.max(hi, felt[v]); } return hi - lo; }));
  for (let v = 0; v < count; v++) for (let a = 0; a < 3; a++) { look[v * 6 + a] = normal[v * (normal.length / count) + a] / 127; look[v * 6 + 3 + a] = color[v * 4 + a] / 255; }
  const [small] = MeshoptSimplifier.simplifyWithAttributes(index, felt, 3, look, 6, [.2, .2, .2, 1.6, 1.6, 1.6], null, Math.min(index.length / 3, TRIANGLES[type] ?? 1000) * 3, .2, []);
  // Only the corners still in use.
  const keep = new Map(); for (const v of small) if (!keep.has(v)) keep.set(v, keep.size);
  const order = [...keep.keys()], pick = (from, n, K) => { const out = new K(order.length * n), w = from.length / count; order.forEach((v, i) => { for (let a = 0; a < n; a++) out[i * n + a] = from[v * w + a]; }); return out; };
  const pos = pick(position, 3, Float32Array), min = [9, 9, 9], max = [-9, -9, -9]; pos.forEach((x, i) => { min[i % 3] = Math.min(min[i % 3], x); max[i % 3] = Math.max(max[i % 3], x); });
  const winged = names.some(n => /^wing_/.test(n)), [h, w, d] = [max[1] - Math.max(0, min[1]), max[0] - min[0], max[2] - min[2]];
  const fit = +Math.min(FIT[0] / h, (winged ? WINGSPAN : FIT[1]) / w, FIT[2] / d).toFixed(4);
  return { pos, min, max, normal: pick(normal, 3, Int8Array), color: pick(color, 4, Uint8Array), joints: pick(joints, 4, Uint8Array), weights: pick(weights, 4, Uint8Array), index: Uint16Array.from(small, v => keep.get(v)), extras: { ...node.extras, bones, fit }, was: all.length / 3, size };
}

function pack(list) {
  const json = { asset: { version: '2.0', generator: 'Zoo Garden baby-pets.mjs' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], materials: [{ name: 'Creature colours', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: .5 } }], buffers: [{ byteLength: 0 }] };
  const chunks = []; let at = 0;
  const add = (array, n, componentType, type, extra = {}, target = 34962) => {
    // Vertex data must start every corner on a multiple of four bytes: normals of three bytes get a fourth.
    const wide = target === 34962 && array.BYTES_PER_ELEMENT * n % 4 ? 4 : n, data = wide === n ? array : new array.constructor(array.length / n * wide); if (wide !== n) for (let i = 0; i < array.length / n; i++) for (let k = 0; k < n; k++) data[i * wide + k] = array[i * n + k];
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - bytes.length % 4) % 4; chunks.push(bytes, Buffer.alloc(pad));
    json.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: bytes.length, target, ...(wide !== n ? { byteStride: wide * array.BYTES_PER_ELEMENT } : {}) }); at += bytes.length + pad;
    return json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType, count: array.length / n, type, ...extra }) - 1;
  };
  for (const [name, b] of list) {
    const attributes = { POSITION: add(b.pos, 3, 5126, 'VEC3', { min: b.min.map(Math.fround), max: b.max.map(Math.fround) }), NORMAL: add(b.normal, 3, 5120, 'VEC3', { normalized: true }), COLOR_0: add(b.color, 4, 5121, 'VEC4', { normalized: true }), JOINTS_0: add(b.joints, 4, 5121, 'VEC4'), WEIGHTS_0: add(b.weights, 4, 5121, 'VEC4', { normalized: true }) };
    json.meshes.push({ name: name + '_body', primitives: [{ attributes, indices: add(b.index, 1, 5123, 'SCALAR', {}, 34963), material: 0 }] });
    json.scenes[0].nodes.push(json.nodes.push({ name, mesh: json.meshes.length - 1, extras: b.extras }) - 1);
  }
  json.buffers[0].byteLength = at; return writeGlb(json, Buffer.concat(chunks));
}

MeshoptSimplifier.useExperimentalFeatures = true; await MeshoptSimplifier.ready;
const flag = process.argv.indexOf('--out'), out = flag > 0 ? process.argv[flag + 1] : MODELS, sources = new Map(); mkdirSync(out, { recursive: true });
for (const file of readdirSync(MODELS).filter(f => /^creatures.*\.glb$/.test(f))) { const glb = readGlb(await plainGlb(readFileSync(path.join(MODELS, file)))); for (const n of glb.json.nodes) if (n.mesh !== undefined) sources.set(n.name, glb); }
for (const [file, [prefix, own, keys]] of Object.entries(FILES)) {
  const list = keys.split(' ').map(key => { const glb = sources.get(own + key); if (!glb) throw new Error(`no body for ${own + key}`); return [prefix + key, baby(glb, own + key)]; });
  const plain = pack(list), packed = await compressGlb(plain, { positionBits: positionBitsOf(file) }); writeFileSync(path.join(out, file), packed);
  console.log(file, (packed.length / 1024).toFixed(1) + ' KB', list.map(([n, b]) => `${n.replace(prefix, '')} ${b.was}>${b.index.length / 3} x${b.extras.fit}`).join(', '));
}
