// The portraits of the looks menu (public/assets/icons/looks), drawn by the game's own mirror from the real models.
//   PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node promo/look-icons.mjs [dev server url]
import { writeFileSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? 'file:///' + process.env.PLAYWRIGHT_MODULE.replace(/^file:\/+/, '') : 'playwright');
const url = process.argv[2] ?? 'http://127.0.0.1:5173/', out = new URL('../public/assets/icons/looks/', import.meta.url);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--disable-audio-output'] }), page = await browser.newPage(); page.on('pageerror', e => console.log('page error', e.message));
await page.goto(url); await page.locator('[data-action="start"]').first().click({ timeout: 40000 }); await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 });
const icons = await page.evaluate(async () => {
  const [{ ROWS, splitLook, joinLook, DEFAULT_LOOK }, { MirrorPreview, restPose }, { heroKitFor }] = await Promise.all(['/src/looks.ts', '/src/mirror-preview.ts', '/src/assets.ts'].map(f => import(f))), world = window.__zoo.world, made = {};
  // Each row's view: [the middle of the picture, its height in metres, turn, height of the eye over the middle]. Man and Woman are shown grown.
  const VIEW = { body: [1.14, 2.45, .36, .12], adult: [1.36, 2.95, .36, .10], height: [1.60, 3.40, .34, .10], ears: [1.68, 1.80, .42, .22], deco: [1.70, 1.62, .16, .62] };
  for (const [row, options] of Object.entries(ROWS)) for (const option of options) {
    const look = splitLook(DEFAULT_LOOK); look[row] = option; const adult = row === 'body' && (option === 'man' || option === 'woman'); if (adult) look.height = 'tall';
    const id = joinLook(look), [mid, tall, yaw, up] = VIEW[adult ? 'adult' : row], preview = new MirrorPreview({ width: 384, height: 384, yaw }); await heroKitFor(id).load();
    preview.frame = () => { const c = preview.camera, far = tall / 2 / Math.tan(Math.PI / 18); c.aspect = 1; c.position.set(0, mid + far * up, far); c.lookAt(0, mid, 0); c.updateProjectionMatrix(); };
    preview.show(null, id, () => restPose(world.lookAvatar('#4AA8FF', {}, id)));
    const small = document.createElement('canvas'); small.width = small.height = 128; const ctx = small.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(preview.canvas, 0, 0, 128, 128); made[option] = small.toDataURL('image/webp', .84).split(',')[1];
  }
  return made;
});
let total = 0; for (const [name, data] of Object.entries(icons)) { const b = Buffer.from(data, 'base64'); total += b.length; writeFileSync(new URL(name + '.webp', out), b); }
console.log(Object.keys(icons).length, 'portraits,', (total / 1024).toFixed(0), 'KB'); await browser.close();
