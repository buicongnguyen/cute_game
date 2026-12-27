// The itch.io edition: `npm run build:itch` builds the solo game with relative addresses (itch.io serves it from a folder of
// its own, inside a frame) into dist-itch/ and packs it as zoo-garden-itch.zip, ready to upload as an HTML game.
// No offline worker and no "install" button there: the frame belongs to itch.io. itch.io's limits are checked at the end.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

const OUT = 'dist-itch', ZIP = 'zoo-garden-itch.zip';
const env = { ...process.env, VITE_BASE_PATH: './', VITE_STATIC_HOST: 'true', VITE_FRAMED: 'true' };
for (const args of [['node_modules/typescript/bin/tsc', '--noEmit'], ['node_modules/vite/bin/vite.js', 'build', '--outDir', OUT, '--emptyOutDir']]) {
  const run = spawnSync(process.execPath, args, { env, stdio: 'inherit' });
  if (run.error) throw run.error; if (run.status !== 0) process.exit(run.status || 1);
}
rmSync(path.join(OUT, 'manifest.webmanifest'), { force: true });
writeFileSync(path.join(OUT, 'index.html'), readFileSync(path.join(OUT, 'index.html'), 'utf8').replace(/\s*<link rel="manifest"[^>]*>/, ''));

/** A plain zip: names with forward slashes, as itch.io's server wants them. */
function zip(files) {
  const parts = [], index = []; let at = 0;
  for (const [name, data] of files) {
    const packed = deflateRawSync(data, { level: 9 }), small = packed.length < data.length, body = small ? packed : data, label = Buffer.from(name, 'utf8');
    const head = Buffer.alloc(26); head.writeUInt16LE(20, 0); head.writeUInt16LE(0x800, 2); head.writeUInt16LE(small ? 8 : 0, 4); head.writeUInt32LE(0x5a210000, 6); // 2025-01-01: the same build gives the same zip
    head.writeUInt32LE(crc32(data), 10); head.writeUInt32LE(body.length, 14); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(label.length, 22);
    const from = Buffer.alloc(4), rest = Buffer.alloc(14); from.writeUInt16LE(20, 0); rest.writeUInt32LE(at, 10);
    index.push(Buffer.from('PK\x01\x02'), from.subarray(0, 2), head, rest, label);
    parts.push(Buffer.from('PK\x03\x04'), head, label, body); at += 30 + label.length + body.length;
  }
  const list = Buffer.concat(index), end = Buffer.alloc(22); end.write('PK\x05\x06', 0, 'latin1');
  end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, list, end]);
}
const names = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(OUT, path.join(e.parentPath, e.name)).replaceAll('\\', '/')).sort();
const files = names.map(name => [name, readFileSync(path.join(OUT, name))]), total = files.reduce((n, [, data]) => n + data.length, 0);
// https://itch.io/docs/creators/html5: at most 1,000 files, 500 MB in all, 200 MB in one file, 240 characters in a path.
const problems = [names.length > 1000 && `${names.length} files`, total > 5e8 && `${total} bytes`, ...files.map(([name, data]) => (data.length > 2e8 || name.length > 240) && name), !names.includes('index.html') && 'no index.html',
  ...files.filter(([name]) => /\.(html|css)$/.test(name)).map(([name, data]) => /(?:src|href)="\/|url\(["']?\//.test(data.toString('utf8')) && `${name} names a file from the root of the site`)].filter(Boolean);
if (problems.length) { console.error(`Not for itch.io: ${problems.join('; ')}`); process.exit(1); }
const packed = zip(files); writeFileSync(ZIP, packed);
console.log(`${ZIP}: ${names.length} files, ${(total / 1048576).toFixed(1)} MB, packed ${(packed.length / 1048576).toFixed(1)} MB. Upload it as an HTML game: docs/STORES.md.`);
