/** Puts the explorer's four heads (art/generated/kit/hero-heads.glb, sculpt_people.py --heads) on every body file of the explorer.
 * node --experimental-strip-types art/put-hero-heads.mjs
 * Only what the `head` node draws is replaced, at the height's own head size (looks.ts FIT) and on a neck as thick and long as the
 * one the old head had; the nodes, the body and the sprout (`head-leaf`) stay as they are. Run it again after a change to a head.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIT, bodyFile } from '../src/looks.ts';
import { compressGlb, plainGlb, readGlb, writeGlb } from './compress-models.mjs';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), models = path.join(repo, 'public/assets/models');
const WIDTH = { SCALAR: 1, VEC3: 3, VEC4: 4 }, ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
/** An accessor's numbers, row after row (whole-number colours and normals come back as 0-1 and -1-1). */
function rows({ json, bin }, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView], A = ARRAY[a.componentType], w = WIDTH[a.type], step = v.byteStride ?? w * A.BYTES_PER_ELEMENT, out = [], most = { 5120: 127, 5121: 255, 5123: 65535 }[a.componentType];
  for (let i = 0; i < a.count; i++) { const at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * step, b = bin.subarray(at, at + w * A.BYTES_PER_ELEMENT); out.push([...new A(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))].map(x => a.normalized ? x / most : x)); }
  return out;
}
/** The new heads' chin is rounder than the old ball's: a little lower, it sits on the collar as the old one did. */
const DOWN = -.045, NECK = [0xf0, 0xbf, 0x92].map(v => v / 255), heads = readGlb(await plainGlb(fs.readFileSync(path.join(repo, 'art/generated/kit/hero-heads.glb'))));
const headOf = who => { const top = heads.json.nodes.find(n => n.name === who), node = heads.json.nodes[top.children[0]], p = heads.json.meshes[heads.json.nodes[node.children[0]].mesh].primitives[0]; return { p: rows(heads, p.attributes.POSITION), n: rows(heads, p.attributes.NORMAL), c: rows(heads, p.attributes.COLOR_0), index: rows(heads, p.indices).flat() }; };

for (const body of ['boy', 'girl', 'man', 'woman']) for (const height of ['tiny', 'chibi', 'teen', 'tall', 'grown']) {
  const file = path.join(models, bodyFile(body, height)), was = fs.readFileSync(file), { json, bin } = readGlb(await plainGlb(was)), head = json.nodes.find(n => n.name === 'head'), mesh = json.meshes[head.mesh], s = FIT[height].head?.scale[0] ?? 1;
  // The neck: measured on the first head this file had, and kept in the node for the next run.
  const neck = head.extras?.neck ?? (() => { const skin = rows({ json, bin }, mesh.primitives.find(p => json.materials[p.material].name === 'Hero skin').attributes.POSITION), low = Math.min(...skin.map(p => p[1])); return low < -.13 * s - .03 ? [+low.toFixed(4), +Math.max(...skin.filter(p => p[1] < low + .01).map(p => Math.hypot(p[0], p[2]))).toFixed(4)] : null; })();
  const g = headOf(body), p = g.p.map(v => [v[0] * s, (v[1] + DOWN) * s, v[2] * s]), n = g.n.map(v => v.slice(0, 3)), c = g.c.map(v => v.slice(0, 3)), index = [...g.index];
  if (neck) { const R = 10, at = p.length, top = .10 * s; for (let i = 0; i < R; i++) { const a = i / R * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); p.push([x * neck[1] * 1.06, neck[0], z * neck[1] * 1.06], [x * neck[1] * .96, top, z * neck[1] * .96]); n.push([x, 0, z], [x, 0, z]); c.push(NECK, NECK); } for (let i = 0; i < R; i++) { const a = at + i * 2, b = at + (i + 1) % R * 2; index.push(a, a + 1, b, b, a + 1, b + 1); } }
  const chunks = [bin]; let size = bin.length;
  const put = (array, componentType, type, target, extra = {}) => { const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength), pad = Buffer.alloc((4 - size % 4) % 4); chunks.push(pad, b); size += pad.length; json.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, target }); size += b.length; json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType, count: array.length / WIDTH[type], type, ...extra }); return json.accessors.length - 1; };
  // Hair and the rest are two pieces, so the loader makes the head a group as it does for every other part (assets.ts bakes them into one).
  const light = v => ((v + .055) / 1.055) ** 2.4, hairy = c.map(([r, g, b]) => { const k = light(r) / .2016, dg = light(g) / .0595 / k, db = light(b) / .0203 / k; return k > .12 && k < 1.9 && dg > .62 && dg < 1.12 && db > .6 && db < 1.25; });
  const hair = [], rest = []; for (let i = 0; i < index.length; i += 3) { const t = index.slice(i, i + 3); (t.every(v => hairy[v]) ? hair : rest).push(...t); }
  // COLOR_0 holds the finished colours as sRGB bytes, as in people.glb (assets.ts finishedColours turns them into linear light).
  mesh.primitives = [['Explorer hair', hair], ['Explorer colours', rest]].map(([name, tris]) => {
    const kept = [...new Set(tris)], at = new Map(kept.map((v, i) => [v, i])), of = list => kept.map(v => list[v]), P = of(p), ends = f => [0, 1, 2].map(k => f(...P.map(v => Math.fround(v[k])))); // only the corners this piece uses
    json.materials.push({ name, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .5 } });
    return { material: json.materials.length - 1, indices: put(Uint16Array.from(tris, v => at.get(v)), 5123, 'SCALAR', 34963), attributes: {
      POSITION: put(Float32Array.from(P.flat()), 5126, 'VEC3', 34962, { min: ends(Math.min), max: ends(Math.max) }), NORMAL: put(Float32Array.from(of(n).flatMap(v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); })), 5126, 'VEC3', 34962),
      COLOR_0: put(Uint8Array.from(of(c).flatMap(v => [...v.map(x => Math.round(x * 255)), 255])), 5121, 'VEC4', 34962, { normalized: true }) } };
  });
  head.extras = { ...head.extras, ...(neck ? { neck } : {}) }; json.buffers = [{ byteLength: size }];
  const out = await compressGlb(await plainGlb(writeGlb(json, Buffer.concat(chunks)))); fs.writeFileSync(file, out);
  console.log(path.basename(file).padEnd(22), `${index.length / 3} triangles, ${(was.length / 1024).toFixed(1)} -> ${(out.length / 1024).toFixed(1)} KB, neck ${neck}`);
}
