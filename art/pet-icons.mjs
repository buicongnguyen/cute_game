/**
 * The bag pictures of the companions with bones (public/assets/icons/items: bunny, pet_robot ... pet_b_*, pet_t_*, pet_dg_*), drawn by the
 * game's own renderer in its own light, so a picture is what walks beside you. Needs Playwright and a running dev server:
 *
 *   PORT=5173 PLAYWRIGHT_MODULE=.../playwright/index.mjs node art/pet-icons.mjs [--out DIR] [name,name]
 *
 * Run it after art/baby-pets.mjs, or after creatures_pets.py for the first seven. The browser's half is pet-icons-page.js.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { MODELS, readGlb } from './compress-models.mjs';

const LIMIT = 9_000, args = process.argv.slice(2), flag = args.indexOf('--out'), out = flag >= 0 ? args.splice(flag, 2)[1] : path.join(MODELS, '..', 'icons', 'items'), only = args[0]?.split(',');
const cells = ['pets.glb', 'boss-pets.glb', 'titan-pets.glb', 'vault-pets.glb'].flatMap(f => readGlb(readFileSync(path.join(MODELS, f))).json.nodes.map(n => [f, n.name])).filter(([, n]) => !only || only.includes(n));
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ args: ['--disable-audio-output', ...process.platform === 'win32' ? ['--use-angle=d3d11'] : []] }), page = await browser.newPage(), site = `http://127.0.0.1:${process.env.PORT ?? 5173}`; page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
try {
  await page.route('**/pet-icons.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf8"><script type="module" src="/art/pet-icons-page.js"></script>' }));
  await page.goto(site + '/pet-icons.html'); await page.waitForFunction(() => window.pictures, null, { timeout: 30_000 });
  const made = await page.evaluate(list => window.pictures(list), cells); mkdirSync(out, { recursive: true }); let total = 0;
  for (const [name, data] of Object.entries(made)) { const bytes = Buffer.from(data, 'base64'); if (bytes.length > LIMIT || bytes.length < 800) throw new Error(`${name}: ${bytes.length} bytes`); writeFileSync(path.join(out, name + '.webp'), bytes); total += bytes.length; }
  console.log(`${Object.keys(made).length} pictures, ${(total / 1024).toFixed(0)} KB`);
} finally { await browser.close(); }
