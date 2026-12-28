// The pictures for a store page (docs/STORES.md), taken from the game itself: promo/store/*.jpg
//   PLAYWRIGHT_MODULE=<a playwright install>/index.mjs URL=http://127.0.0.1:<port>/ node promo/store-pictures.mjs [cover,banner,giant,...]
// Needs the dev server (npm run dev:client): it uses the game's test hooks. No picture shows anything the player does not see.
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DEEDS } from '../src/story/deeds.ts';
import { SCENES } from '../src/story/scenes.ts';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const URL_ = process.env.URL ?? 'http://127.0.0.1:5173/', OUT = 'promo/store', wanted = process.argv[2]?.split(',');
mkdirSync(OUT, { recursive: true });
/** A save that stands at this step of the story. */
function saveAt(deed, name = 'late') {
  const save = JSON.parse(readFileSync(`promo/save-${name}.json`, 'utf8')), at = DEEDS.findIndex(d => d.id === deed); if (at < 0) return save;
  const past = DEEDS.slice(0, at), done = past.map(d => d.id), notes = past.flatMap(({ finish: f, planet }) => [...f.find ? [f.find] : [], ...f.beat ? [`beat:${planet}:${f.beat}`] : [], ...f.catch ? ['met:nib', 'caught:1', 'caught:2', 'caught:3'] : [], ...f.meet ? ['meet:' + f.meet] : []]);
  save.tale = { v: 1, done, notes, seen: ['theft', ...SCENES.filter(x => done.includes(x.deed)).map(x => x.id)], choices: { sorry: 'yes' }, settled: [], hurt: {} };
  save.planet = DEEDS[at].planet ?? 'home'; save.level = 60; return save;
}
const wearing = (save, disguise) => { save.gear = { ...save.gear, disguise }; save.bag = { ...save.bag, [disguise]: 1 }; return save; };
const PC = { width: 1280, height: 720 }, TITLE = 'Zoo Garden', LINE = 'Who took the night-light?';
/** name: [size, save, what to do, title on it?] */
const PICTURES = {
  cover: [{ width: 1260, height: 1000 }, saveAt('', 'new'), p => film(p, 'theft', 3, true), [128, 50, '7%', '6%']],
  banner: [{ width: 1024, height: 500 }, saveAt('', 'new'), p => film(p, 'theft', 3, true), [62, 25, '5%', '14%']],
  thief: [PC, saveAt('', 'new'), p => film(p, 'theft', 4)],
  morning: [PC, saveAt('m.light'), p => film(p, 'morning', 3)],
  giant: [PC, saveAt('w1.page'), async p => { await p.evaluate(() => { __zoo.world.position.x = 9; __zoo.world.position.z = -11; __zoo.state.hp = 1e6; }); await p.waitForTimeout(1600); }],
  village: [PC, saveAt('s.croc'), async p => { await p.evaluate(() => { __zoo.world.position.x = -5; __zoo.world.position.z = 2.5; __zoo.world.facing = 0; __zoo.state.hp = 1e6; document.querySelector('#talk-bar .talk-skip')?.click(); }); await p.waitForTimeout(2500); }],
  fight: [PC, wearing(saveAt('t1.robot'), 'dz_mecha'), async p => { // the wind-up robot's train goes round it
    await p.evaluate(() => { const w = __zoo.world, e = w.enemies.find(x => x.type === 'robot'); w.position.x = e.x + 3; w.position.z = e.z + 4; w.facing = Math.atan2(-3, -4); __zoo.state.hp = 1e6; }); await p.waitForTimeout(2200);
    await p.evaluate(() => { __zoo.skill(3); }); await p.waitForTimeout(1300);
  }],
};
async function film(p, id, shot, bare = false) {
  if (id === 'morning') await p.evaluate(async id => { const { SCRIPT } = await import('/src/story/lines.ts'); for (let i = 0; i < 60 && __story.stage.play(id, SCRIPT[id], () => {}) === 'wait'; i++) await new Promise(r => setTimeout(r, 300)); }, id);
  if (bare) await p.evaluate(() => { const c = __zoo.world.camera, back = () => { c.zoom = .74; requestAnimationFrame(back); }; back(); }); // room for the name
  if (bare) await p.addStyleTag({ content: '.story-film{background:none!important;border:0!important}.story-film>*,.story-film::backdrop,.story-film::before,.story-film::after{visibility:hidden!important}' });
  for (let at = -1; at < shot;) { await p.waitForFunction(at => __story.stage.shot > at, at); at = await p.evaluate(() => __story.stage.shot); if (at < shot) { await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('.film-next').click()); } }
  await p.waitForTimeout(bare ? 3300 : 2700); // Nib's eyes are open then
}
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
for (const [name, [viewport, save, act, title]] of Object.entries(PICTURES)) {
  if (wanted && !wanted.includes(name)) continue;
  const c = await browser.newContext({ viewport, serviceWorkers: 'block' }), p = await c.newPage();
  await p.route('**/api/**', r => r.abort()); p.on('crash', () => { console.error(`${name}: the browser's tab crashed, run it again`); process.exit(1); });
  await p.addInitScript(raw => { localStorage.setItem('cute-game-language', 'en'); localStorage.setItem('cute-game-save-v1', raw); }, JSON.stringify(save));
  await p.goto(URL_); await p.locator('[data-action="start"]').first().click({ timeout: 60000 }); await p.waitForFunction(() => window.__story?.stage, null, { timeout: 60000 });
  await p.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Close' || x.dataset.wc === 'skip'); b?.click(); return !!b; }, null, { timeout: 7000 }).catch(() => {});
  await p.waitForTimeout(1500); await act(p);
  if (title) await p.evaluate(([name, line, [big, small, left, top]]) => {
    const box = document.createElement('div'); box.style.cssText = `position:fixed;left:${left};top:${top};z-index:2147483647;font-family:inherit;color:#fff6d8;-webkit-text-stroke:.09em #2b1440;paint-order:stroke fill;font-weight:900;line-height:1.02`;
    box.innerHTML = `<div style="font-size:${big}px">${name}</div><div style="font-size:${small}px;color:#ffd36a;margin-top:.25em">${line}</div>`; (document.querySelector('dialog[open]') ?? document.body).append(box); box.style.visibility = 'visible'; for (const e of box.children) e.style.visibility = 'visible';
  }, [TITLE, LINE, title]);
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 88 }); console.log(name); await c.close();
}
await browser.close();
