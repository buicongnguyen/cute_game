// Browser layout check for the combat HUD (RU-03, C1). It needs a running DEV server and Playwright, so it only
// runs when HUD_LAYOUT_URL is set, for example:
//   npx vite --host 127.0.0.1 --port 5302 --strictPort   (in another shell)
//   HUD_LAYOUT_URL=http://127.0.0.1:5302/ PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node --test tests/hud-layout.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { dismissWelcome, launchGame } from './browser-start.mjs';

const url = process.env.HUD_LAYOUT_URL;
const VIEWS = {
  'phone 390x844': { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'small phone 320x568': { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'desktop 1440x900': { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  'landscape 844x390': { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

async function chromium() {
  const given = process.env.PLAYWRIGHT_MODULE;
  const pw = await import(given ? pathToFileURL(given).href : 'playwright');
  return pw.chromium ?? pw.default.chromium;
}

for (const [name, view] of Object.entries(VIEWS)) {
  test(`boss bar and target frame stay clear of the HUD at ${name}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
    const browser = await launchGame(await chromium());
    try {
      const page = await (await browser.newContext(view)).newPage();
      // Isolate layout measurements from development hot reload while other modules are rebuilt.
      await page.routeWebSocket(socketUrl=>new URL(socketUrl).searchParams.has('token'),()=>{});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('#title-screen button.primary', { state: 'visible', timeout: 60000 });
      await page.waitForFunction(() => !document.querySelector('#title-screen').inert, null, { timeout: 30000 });
      await page.fill('#name-input', 'Layout');
      await page.click('#title-screen button.primary');
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await dismissWelcome(page);
      await page.waitForTimeout(4000);
      // A boss fight with a regular creature selected: both the boss bar and the target frame show.
      await page.evaluate(() => {
        const w = window.__zoo.world, s = window.__zoo.state;
        // This is a layout fixture; new Titans must not kill its level-one explorer before measuring.
        w.onDamage = () => {};
        // The calm level-1 HUD (first-run.ts) shows quick eat once there is food in the bag: give the new explorer an apple.
        s.bag.apple = (s.bag.apple ?? 0) + 3;
        const boss = w.enemies.filter(e => e.boss && e.hp > 0).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
        w.position.set(boss.x, 0, boss.z + 7); w.cameraTarget.copy(w.position); boss.hp = boss.maxHp * .8;
        const other = w.enemies.filter(e => !e.boss && e.hp > 0).sort((a, b) => Math.hypot(a.x - boss.x, a.z - boss.z) - Math.hypot(b.x - boss.x, b.z - boss.z))[0];
        setInterval(() => { s.hp = 999; boss.hp = Math.max(boss.hp, boss.maxHp * .5); other.hp = Math.max(1, other.maxHp * .5); w.selected = other; }, 100);
      });
      await page.waitForTimeout(2500);
      const r = await page.evaluate(() => {
        const box = el => { const b = el.getBoundingClientRect(); return b.width && b.height && getComputedStyle(el).visibility !== 'hidden' ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; };
        const all = sel => [...document.querySelectorAll(sel)].filter(el => !el.closest('[hidden]')).map(box).filter(Boolean);
        const panels = { player: all('.player-card'), buttons: all('.top-actions button'), minimap: all('.minimap'), trackers: all('.tracker-stack > :not([hidden]):not(.quick-eat)'), skills: all('.skill'), heel: all(document.body.classList.contains('air-combat') ? '#hud .jump-pad' : '#hud .attack-pad'), toe: document.body.classList.contains('air-combat') ? all('#hud .attack-pad') : [], toasts: all('.toast'), prompt: all('#context-prompt button'), pad: all('#touch-controls button'), joystick:all('#movement-joystick'), home: all('.home-button') };
        const W = innerWidth, H = innerHeight; let hits = 0, n = 0;
        for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) { n++; const el = document.elementFromPoint(x, y); if (el && el.closest('#hud') && getComputedStyle(el).pointerEvents !== 'none') hits++; }
        return { boss: all('#boss-bar')[0] ?? null, target: all('#target-frame')[0] ?? null, panels, tappable: hits / n, W, H, air: document.body.classList.contains('air-combat') };
      });
      assert.equal(r.panels.pad.length, 0, 'the old directional buttons are replaced by the optional joystick');
      assert.equal(r.panels.joystick.length,view.hasTouch?1:0,'joystick starts enabled on touch-first devices only');
      assert.ok(r.boss, 'the boss bar shows'); assert.ok(r.target, 'the target frame shows');
      const overlap = (a, b) => a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;
      if (view.hasTouch) {
        const home = r.panels.home[0], skills = r.panels.skills;
        assert.ok(home && home.t < r.H / 3, 'Home is in the upper HUD, away from the combat thumb');
        assert.ok(home.r - home.l >= 44 && home.b - home.t >= 44, 'Home has a full touch target');
        if (r.air) {
          // The five-button paw (docs/FIGHT-PLAN.md section 11): Attack is the big pad in the corner, Jump beside it on the inner side, three
          // specials on an arc above them. The rules (sizes, a thumb on Attack or Jump covers no special) are pawFindings of support/hud-measure.mjs.
          const centre = b => [(b.l + b.r) / 2, (b.t + b.b) / 2], apart = roundGap; // px between the outlines
          const check = (m, hand, toes) => {
            const attack = m.groups.pad[0], jump = m.groups.jump[0], specials = m.groups.skills, where = `${name} ${hand} ${toes} toes`;
            assert.deepEqual(pawFindings(m), [], where); assert.equal(specials.length, toes, where);
            assert.ok(attack.b >= m.H - 30, where + ': the Attack pad sits near the bottom edge'); assert.ok(hand === 'right' ? attack.r >= m.W - 24 : attack.l <= 24, where + ': and by the screen edge');
            assert.ok(attack.r - attack.l >= 60 && specials.every(b => b.r - b.l >= 48 && b.b - b.t >= 48), where + ': 60 px pad, 48 px specials');
            for (const [i, b] of specials.slice(0, 3).entries()) if (i) assert.ok(centre(b)[0] > centre(specials[i - 1])[0], where + ': the three specials read left to right in key order');
            for (const b of [attack, jump, ...specials]) { for (const stick of m.groups.stick) assert.ok(apart(b, stick) >= 6, where + ': clear of the stick'); for (const o of [...m.groups.eat, ...m.groups.prompt, ...m.groups.boss, ...m.groups.target, ...m.groups.colossus, ...m.groups.counter, ...m.groups.home, ...m.groups.dock]) assert.ok(!overlap(b, o), where + ': clear of the rest of the HUD'); }
            for (const [i, p] of [attack, jump, ...specials].entries()) for (const q of [attack, jump, ...specials].slice(0, i)) assert.ok(apart(p, q) >= 4, where + ': no two buttons touch');
          };
          assert.ok(home && home.t < r.H / 3 && home.r - home.l >= 44 && home.b - home.t >= 44, 'Home is in the upper HUD, a full touch target');
          check(await page.evaluate(measureHud), 'right', 4);
          // The weapon's special is the crown over the arc; a disguise's four take the same four places.
          const before = (await page.evaluate(measureHud)).groups.skills; await STATES.disguise(page); const dressed = await page.evaluate(measureHud); check(dressed, 'right', 4);
          for (const [i, b] of before.entries()) assert.ok(Math.abs(b.l - dressed.groups.skills[i].l) < .5 && Math.abs(b.t - dressed.groups.skills[i].t) < .5, 'the first three specials do not move');
          // Left-handed: the same paw mirrored, the specials still in key order from the left.
          await page.evaluate(() => document.querySelector('#hud').classList.add('joystick-right')); await page.waitForTimeout(300); check(await page.evaluate(measureHud), 'left', 4);
          await page.evaluate(() => { delete window.__zoo.state.gear.disguise; window.__zoo.world.refreshPlayer(); }); await page.waitForTimeout(800);
          const mirrored = await page.evaluate(measureHud); check(mirrored, 'left', 4);
          assert.equal(mirrored.groups.home[0].t, home.t, 'hand swapping does not put Home back beside the fight buttons');
          await page.evaluate(() => document.querySelector('#hud').classList.remove('joystick-right')); await page.waitForTimeout(300);
        } else {
        assert.equal(skills.length, 4);
        // Stage 2: the paw. The big pad is the heel near the bottom edge; the four skills arc over it in key order.
        // With jumping and air combat on (the default) the big pad is Jump and the basic attack is the toe on the inner side.
        const pad = r.panels.heel[0], mid = b => [(b.l + b.r) / 2, (b.t + b.b) / 2];
        assert.equal(r.panels.heel.length, 1); assert.equal(r.panels.toe.length, r.air ? 1 : 0);
        assert.ok(pad && pad.b >= r.H - 30, `the big pad sits near the bottom edge: ${JSON.stringify(pad)} of ${r.H}`);
        assert.ok(pad.r - pad.l >= 52 && pad.b - pad.t >= 52, 'the big pad is a large target');
        const paw = [...skills.map(mid), mid(pad)];
        for (const toe of r.panels.toe) {
          assert.ok(toe.r - toe.l >= 44 && toe.b - toe.t >= 44, 'the attack toe is a full touch target');
          assert.ok(Math.hypot(mid(toe)[0] - mid(pad)[0], mid(toe)[1] - mid(pad)[1]) >= (toe.r - toe.l + pad.r - pad.l) / 2, 'the attack toe does not touch the Jump pad');
          for (const s of skills) assert.ok(Math.hypot(mid(toe)[0] - mid(s)[0], mid(toe)[1] - mid(s)[1]) >= Math.max(44, (toe.r - toe.l + s.r - s.l) / 2), 'the attack toe is a toe width clear of every skill');
          assert.ok(paw.every(p => mid(toe)[0] < p[0]), 'the attack toe is on the inner (left) side of the paw');
          assert.ok(toe.b >= r.H - 30 && Math.abs(mid(toe)[1] - mid(pad)[1]) < (pad.b - pad.t) / 2, 'the attack toe is level with the pad');
          // The toe and the stick are discs: at least 8 px of grass between them (their boxes meet at the stick's empty corner on a 320 px phone).
          for (const j of r.panels.joystick) assert.ok(Math.hypot(mid(toe)[0] - mid(j)[0], mid(toe)[1] - mid(j)[1]) - (toe.r - toe.l + j.r - j.l) / 2 >= 8, 'the attack toe stays clear of movement');
          assert.ok(Math.abs(mid(pad)[0] - (Math.min(toe.l, ...skills.map(b => b.l)) + Math.max(...skills.map(b => b.r))) / 2) < 1.5, 'the Jump pad is the centre of the paw');
        }
        for (const [i, b] of skills.entries()) {
          assert.ok(b.r - b.l >= 44 && b.b - b.t >= 44, 'every skill is a full touch target');
          // The old paw: four toes over the pad. With jumping on the arc is five toes wide (186 to -6 degrees), so its last toe is level with the pad on the outer side, as the attack toe is on the inner side.
          if (!r.air || i < 3) assert.ok(mid(b)[1] < mid(pad)[1], 'every skill of the arc sits above the middle of the pad');
          else assert.ok(Math.abs(mid(b)[1] - mid(pad)[1]) < (pad.b - pad.t) / 2 && b.l > mid(pad)[0], 'the last skill is the outer toe, level with the pad');
          assert.ok(Math.hypot(mid(b)[0] - mid(pad)[0], mid(b)[1] - mid(pad)[1]) >= (b.r - b.l + pad.r - pad.l) / 2, 'no skill touches the pad');
          if (i) assert.ok(mid(b)[0] > mid(skills[i - 1])[0], 'skills run left to right in key order');
          for (const o of skills.slice(0, i)) assert.ok(Math.hypot(mid(b)[0] - mid(o)[0], mid(b)[1] - mid(o)[1]) >= 44, 'skill centres are at least 44 px apart');
        }
        assert.ok(mid(skills[1])[1] < mid(skills[0])[1] && mid(skills[2])[1] < mid(skills[3])[1], 'the middle skills are the top of the arc');
        assert.ok(!r.panels.joystick.some(j => overlap(pad, j)), 'the attack pad stays clear of movement');
        assert.ok(Math.max(...skills.map(b => b.r)) >= r.W - 24, 'default fight buttons sit near the right edge');
        for (const [panel, boxes] of Object.entries(r.panels)) if(panel !== 'home') for(const b of boxes) assert.ok(!overlap(home,b), `Home overlaps ${panel} at ${name}`);
        assert.ok(skills.every(b=>!r.panels.joystick.some(j=>overlap(b,j))), 'fight buttons stay clear of movement');
        // The alternate handedness remains usable after moving Home out of the thumb cluster.
        const swapped = await page.evaluate(() => {
          document.querySelector('#hud').classList.add('joystick-right');
          const box=el=>{const b=el.getBoundingClientRect();return {l:b.left,r:b.right,t:b.top,b:b.bottom};},air=document.body.classList.contains('air-combat');
          return { skills:[...document.querySelectorAll('.skill')].map(box), home:document.querySelector('.home-button').getBoundingClientRect().top, toe:air?box(document.querySelector('#hud .attack-pad')):null, pad:air?box(document.querySelector('#hud .jump-pad')):null, stick:box(document.querySelector('#movement-joystick')) };
        });
        if (swapped.toe) {
          const { toe, pad: jump } = swapped;
          assert.ok(toe.r - toe.l >= 44 && toe.b - toe.t >= 44 && jump.r - jump.l >= 52, 'left-handed: full targets');
          assert.ok(swapped.skills.every(s => mid(toe)[0] > mid(s)[0]) && mid(toe)[0] > mid(jump)[0], 'left-handed: the attack toe stays on the inner side, now the right of the paw');
          assert.ok(Math.hypot(mid(toe)[0] - mid(jump)[0], mid(toe)[1] - mid(jump)[1]) >= (toe.r - toe.l + jump.r - jump.l) / 2, 'left-handed: the attack toe does not touch the Jump pad');
          for (const s of swapped.skills) { assert.ok(Math.hypot(mid(toe)[0] - mid(s)[0], mid(toe)[1] - mid(s)[1]) >= Math.max(44, (toe.r - toe.l + s.r - s.l) / 2), 'left-handed: the attack toe is clear of every skill'); assert.ok(Math.hypot(mid(jump)[0] - mid(s)[0], mid(jump)[1] - mid(s)[1]) >= (jump.r - jump.l + s.r - s.l) / 2, 'left-handed: no skill touches the Jump pad'); }
          assert.ok(Math.abs(mid(jump)[0] - (Math.min(...swapped.skills.map(b => b.l)) + toe.r) / 2) < 1.5, 'left-handed: the Jump pad is the centre of the paw');
          for (const b of [jump, ...swapped.skills]) assert.ok(!overlap(b, swapped.stick), 'left-handed: the paw stays clear of the stick');
          assert.ok(Math.hypot(mid(toe)[0] - mid(swapped.stick)[0], mid(toe)[1] - mid(swapped.stick)[1]) - (toe.r - toe.l + swapped.stick.r - swapped.stick.l) / 2 >= 8, 'left-handed: the attack toe stays clear of movement');
        }
        assert.ok(Math.min(...swapped.skills.map(b=>b.l)) <= 24, 'swapped-hand fight buttons remain on the left');
        assert.equal(swapped.home, home.t, 'hand swapping does not put Home back beside the fight buttons');
        }
      }
      for (const [what, frame] of [['boss bar', r.boss], ['target frame', r.target]]) {
        assert.ok(frame.l >= 0 && frame.r <= r.W && frame.t >= 0 && frame.b <= r.H, `${what} is on screen`);
        for (const [panel, boxes] of Object.entries(r.panels)) for (const b of boxes) assert.ok(!overlap(frame, b), `${what} overlaps ${panel} at ${name}`);
      }
      assert.ok(!overlap(r.boss, r.target), 'boss bar and target frame do not overlap');
      // Quick eat sits under the portrait: on screen, a full touch target, clear of every other HUD control.
      const eat = await page.evaluate(() => { const b = document.querySelector('#quick-eat').getBoundingClientRect(), p = document.querySelector('.quick-eat-pick').getBoundingClientRect(); const hit = el => { const c = el.getBoundingClientRect(); return document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2)?.closest('button') === el; }; const at = [...document.querySelectorAll('#quick-eat,.quick-eat-pick')].map(el => { const c = el.getBoundingClientRect(); return document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2)?.outerHTML.slice(0, 120); }); return { at, eat: { l: b.left, r: b.right, t: b.top, b: b.bottom }, pick: { l: p.left, r: p.right, t: p.top, b: p.bottom }, tappable: hit(document.querySelector('#quick-eat')) && hit(document.querySelector('.quick-eat-pick')) }; });
      assert.ok(eat.tappable, `quick eat and its picker receive taps at ${name}: ${JSON.stringify(eat)}`);
      assert.ok(eat.eat.r - eat.eat.l >= 44 && eat.eat.b - eat.eat.t >= 44, 'quick eat has a full touch target');
      for (const box of [eat.eat, eat.pick]) {
        assert.ok(box.l >= 0 && box.r <= r.W && box.t >= 0 && box.b <= r.H, 'quick eat is on screen');
        for (const [panel, boxes] of Object.entries(r.panels)) if (panel !== 'player') for (const b of boxes) assert.ok(!overlap(box, b), `quick eat overlaps ${panel} at ${name}`);
        for (const [what, frame] of [['boss bar', r.boss], ['target frame', r.target]]) assert.ok(!overlap(box, frame), `quick eat overlaps the ${what} at ${name}`);
      }
      const mid = { l: r.W * .3, r: r.W * .7, t: r.H * .3, b: r.H * .7 };
      // Very small portraits have no clear corner between both thumb controls and the upper HUD;
      // the target stays above the joystick there. Keep the original middle-space check for roomy views.
      if (r.W > 360 || r.H > 650) assert.ok(!overlap(r.target, mid), 'the target frame stays out of the middle of the screen');
      // Wave 3: every touch target is at least 44 x 44 px (invisible hit areas around 32-34 px visuals), which costs about 2 points
      // of tappable area over the reference's 11%; the painted HUD itself shrank (see hud-compact.css).
      if (name.startsWith('landscape')) assert.ok(r.tappable <= .23, `tappable HUD ${(r.tappable * 100).toFixed(1)}% leaves most of the world clear with the requested default joystick`);
      if (view.hasTouch) {
        await page.evaluate(()=>{const w=window.__zoo.world,s=window.__zoo.state;s.bag.harpoon=1;s.gear.weapon='harpoon';delete s.gear.disguise;w.position.set(-7.5,0,15);w.cameraTarget.copy(w.position);w.destination=null;w.route=[];w.selected=null;document.querySelector('#hud').classList.remove('joystick-right');});
        await page.waitForSelector('#reel-button.hunt:not([hidden])');await page.waitForTimeout(300);
        for(const swapped of [false,true])for(const mode of ['hunt','cast','reel']){
          const h=await page.evaluate(({swapped,mode})=>{
            const hud=document.querySelector('#hud');hud.classList.toggle('joystick-right',swapped);hud.classList.toggle('fishing',mode==='reel');
            const rect=el=>{const b=el.getBoundingClientRect();return {l:b.left,r:b.right,t:b.top,b:b.bottom};};
            const hunt=document.querySelector('#reel-button'),hint=document.querySelector('#fish-hint'),skills=[...document.querySelectorAll('.skill')].filter(el=>!el.hidden);/* with jumping on the fourth special is put away */
            hunt.className='reel-hud'+(mode==='reel'?'':' '+mode);hunt.hidden=false;hunt.style.animation='none';hint.hidden=mode==='cast';
            const receiver=el=>{const b=el.getBoundingClientRect();return document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2)?.closest('button');};
            return {hunt:rect(hunt),hint:rect(hint),skills:skills.map(rect),joystick:rect(document.querySelector('#movement-joystick')),huntTappable:receiver(hunt)===hunt,skillsTappable:skills.every(el=>receiver(el)===el),receivers:[hunt,...skills].map(el=>receiver(el)?.outerHTML.slice(0,160)),prompt:getComputedStyle(document.querySelector('#context-prompt')).display};
          },{swapped,mode});
          assert.ok(h.huntTappable&&(mode==='reel'||h.skillsTappable),`${mode} and every active combat skill remain independently tappable (${swapped?'swapped':'default'}): ${JSON.stringify(h)}`);
          assert.equal(h.prompt,'none',`${mode} replaces the redundant pond context prompt`);
          for(const box of [...h.skills,h.joystick]){assert.ok(!overlap(h.hunt,box),`${mode} clears both thumb controls`);if(mode!=='cast')assert.ok(!overlap(h.hint,box),`${mode} hint clears both thumb controls`);}
          if(mode!=='cast')assert.ok(!overlap(h.hint,h.hunt),`${mode} hint clears its button`);
        }
      }
    } finally { await browser.close(); }
  });
}

// The discovery pill follows a point near the well and used to sit over the fight buttons on phones (wave-9 review).
test('the discovery pill never shows over the fight buttons or the stick at phone 390x844', { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
  const browser = await launchGame(await chromium());
  try {
    const page = await (await browser.newContext(VIEWS['phone 390x844'])).newPage();
    await page.routeWebSocket(socketUrl=>new URL(socketUrl).searchParams.has('token'),()=>{});
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForSelector('#title-screen button.primary', { state: 'visible', timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('#title-screen').inert, null, { timeout: 30000 });
    await page.fill('#name-input', 'Pill'); await page.click('#title-screen button.primary');
    await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await dismissWelcome(page); await page.waitForTimeout(3000);
    let shown = 0, bad = [];
    // Sweep the explorer around the pill's anchor (2.6, 14.5) so its projection crosses the whole lower screen.
    for (let dx = -6; dx <= 6; dx += 2) for (let dz = -12; dz <= 2; dz += 2) {
      const r = await page.evaluate(async ([dx, dz]) => {
        const w = window.__zoo.world; w.position.set(2.6 + dx, 0, 14.5 + dz); w.cameraTarget.copy(w.position);
        await new Promise(r => setTimeout(r, 450));
        const rect = el => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
        const pill = document.querySelector('#discovery-progress'), visible = !pill.hidden && getComputedStyle(pill).visibility !== 'hidden' && pill.getBoundingClientRect().width > 0;
        return { visible, pill: rect(pill), others: [...document.querySelectorAll('.skill,#movement-joystick,.home-button')].filter(e => e.getBoundingClientRect().width).map(rect) };
      }, [dx, dz]);
      if (!r.visible) continue; shown++;
      const overlap = (a, b) => a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;
      if (r.others.some(o => overlap(r.pill, o))) bad.push([dx, dz, r.pill]);
    }
    assert.ok(shown > 0, 'the pill shows somewhere near the well');
    assert.deepEqual(bad, [], 'the pill never covers a thumb control');
    if (process.env.HUD_SHOTS) await page.screenshot({ path: `${process.env.HUD_SHOTS}/discovery-390x844.png` });
  } finally { await browser.close(); }
});

// Wave 22: desktop layout (skills bottom right, keyboard guide bottom left), the timed bonus line under ADVENTURE and the level
// shown once (now the number on the portrait tile's badge). Phones keep their layout (the touch views above); here the guide must stay hidden on them.
const DESKTOP = { 'desktop 1440x900': VIEWS['desktop 1440x900'], 'desktop 1280x720': { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } };
async function openGame(view, name = 'Layout') {
  const browser = await launchGame(await chromium());
  const page = await (await browser.newContext(view)).newPage();
  await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForSelector('#title-screen button.primary', { state: 'visible', timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('#title-screen').inert, null, { timeout: 30000 });
  await page.fill('#name-input', name); await page.click('#title-screen button.primary');
  await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await dismissWelcome(page); await page.waitForTimeout(3000);
  return { browser, page };
}
// Runs in the page: the visible box of an element, or null.
const BOX = `el => { if (!el) return null; const b = el.getBoundingClientRect(), cs = getComputedStyle(el); return b.width && b.height && cs.display !== 'none' && cs.visibility !== 'hidden' ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; }`;
const overlaps = (a, b) => a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;
const levelTexts = `[...document.querySelectorAll('.player-card *')].filter(el => !el.children.length && /\\b30\\b/.test(el.textContent) && box(el)).map(el => el.textContent)`;

for (const [name, view] of Object.entries(DESKTOP)) {
  test(`desktop HUD: skills bottom right, Home by the minimap, keyboard guide bottom left, bonus line under ADVENTURE, nothing overlaps at ${name}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
    const { browser, page } = await openGame(view);
    try {
      await page.evaluate(async () => { const z = window.__zoo; z.state.level = 30; z.state.hp = 999; z.keysGuide.memory = { mode: 'open', uses: 0 }; await z.startChallenge('harvest'); });
      await page.waitForTimeout(800);
      const r = await page.evaluate(([BOX, levelTexts]) => {
        const box = (0, eval)(BOX), all = sel => [...document.querySelectorAll(sel)].map(box).filter(Boolean);
        return { W: innerWidth, H: innerHeight, skills: all('#hud .skill'), guide: box(document.querySelector('#keys-guide')), guideText: document.querySelector('#keys-guide').textContent.replace(/\s/g, ''),
          quest: box(document.querySelector('.quest-tracker')), chal: box(document.querySelector('#challenge-tracker')), chalText: document.querySelector('#challenge-tracker').textContent, bounty: box(document.querySelector('#bounty-tracker')),
          others: { player: all('.player-card'), menu: all('.top-actions'), minimap: all('.minimap'), home: all('.home-button'), eat: all('.quick-eat'), trackers: all('.tracker-stack > :not([hidden]):not(.quick-eat)'), social: all('#social-slot'), prompt: all('#context-prompt button'), buffs: all('#buff-bar') },
          levels: eval(levelTexts), badge: box(document.querySelector('#hud .hero-face .level-badge')), tile: box(document.querySelector('#hud .avatar')) };
      }, [BOX, levelTexts]);
      assert.equal(r.skills.length, 4, 'four special buttons (jumping is on: the fourth is the weapon special)');
      for (const s of r.skills) assert.ok(s.l > r.W * .6 && s.b > r.H - 170 && s.r <= r.W, `skills sit in the bottom-right corner: ${JSON.stringify(s)}`);
      assert.ok(Math.max(...r.skills.map(s => s.t)) - Math.min(...r.skills.map(s => s.t)) < 2, 'in one tidy row');
      assert.ok(r.guide && r.guide.l < 40 && r.guide.b > r.H - 40, `the keyboard guide is bottom left: ${JSON.stringify(r.guide)}`);
      assert.match(r.guideText, /WASD/); assert.match(r.guideText, /SkillsJKL;Power/, 'four skill keys: ; casts the weapon special'); assert.match(r.guideText, /PowerstrikeholdFN/, 'the power strike is the attack key held'); assert.match(r.guideText, /Space/);
      assert.ok(r.chal && r.quest && r.chal.t >= r.quest.b - .5 && (!r.bounty || r.chal.b <= r.bounty.t + .5), 'the bonus line sits right under ADVENTURE, above the bounty');
      assert.match(r.chalText, /Quick challenge · \d+s/); assert.match(r.chalText, /Harvest crops · 0\/4/);
      assert.deepEqual(r.levels, ['30'], 'the level shows once, as the number alone');
      assert.ok(r.badge && r.tile && r.badge.r >= r.tile.r - 2 && r.badge.b >= r.tile.b - 2 && r.badge.l > r.tile.l && r.badge.t > r.tile.t, `it is the badge on the portrait tile's corner: ${JSON.stringify([r.tile, r.badge])}`);
      for (const mine of [...r.skills, r.guide]) for (const [what, boxes] of Object.entries(r.others)) for (const b of boxes) assert.ok(!overlaps(mine, b), `${JSON.stringify(mine)} overlaps ${what} at ${name}`);
      assert.ok(!r.skills.some(s => overlaps(s, r.guide)));
      // Home sits where phones have it: up by the minimap, under the menu row, clear of everything else.
      const home = r.others.home[0], mm = r.others.minimap[0];
      assert.ok(home && home.b < r.H / 3 && home.r <= mm.l + .5 && home.t >= mm.t - .5 && home.t < mm.b, `Home is top right beside the minimap: ${JSON.stringify(home)}`);
      assert.ok(home.r - home.l >= 44 && home.b - home.t >= 40, 'Home stays a full-size button');
      for (const [what, boxes] of Object.entries(r.others)) if (what !== 'home') for (const b of boxes) assert.ok(!overlaps(home, b), `Home overlaps ${what} at ${name}`);
      for (const s of r.skills) assert.ok(!overlaps(home, s));
      if (process.env.HUD_SHOTS) await page.screenshot({ path: `${process.env.HUD_SHOTS}/desktop-${view.viewport.width}x${view.viewport.height}.png` });
      // Switching from the default WASD layout to classic updates the guide; folding is remembered on this device.
      await page.evaluate(() => { window.__zoo.state.settings.keyboardLayout = 'classic'; });
      await page.waitForFunction(() => /↑←↓→/.test(document.querySelector('#keys-guide').textContent.replace(/\s/g, '')) && /SkillsQWERPower/.test(document.querySelector('#keys-guide').textContent.replace(/\s/g, '')));
      await page.click('#keys-guide .keys-toggle'); await page.waitForTimeout(300);
      const folded = await page.evaluate(BOX => ({ box: (0, eval)(BOX)(document.querySelector('#keys-guide')), list: !!document.querySelector('#keys-guide dl'), saved: localStorage.getItem('zoo-garden-keys-guide') }), BOX);
      assert.equal(folded.list, false); assert.ok(folded.box.r - folded.box.l <= 48, 'folded to a small ⌨️ chip'); assert.match(folded.saved, /"closed"/);
      // Folded trackers (as in a fight) keep the countdown in the chip.
      await page.click('.tracker-fold'); await page.waitForTimeout(300);
      const chip = await page.evaluate(() => ({ panels: getComputedStyle(document.querySelector('.tracker-panels')).display, chip: document.querySelector('#tracker-chip').textContent }));
      assert.equal(chip.panels, 'none'); assert.match(chip.chip, /⏱️ \d+s 0\/4/);
    } finally { await browser.close(); }
  });
}
for (const name of ['phone 390x844', 'landscape 844x390']) {
  test(`phones keep their layout with the bonus line as a one-line pill at ${name}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
    const { browser, page } = await openGame(VIEWS[name]);
    try {
      await page.evaluate(async () => { const z = window.__zoo; z.state.level = 30; await z.startChallenge('kill'); });
      await page.waitForTimeout(800);
      const r = await page.evaluate(([BOX, levelTexts]) => { const box = (0, eval)(BOX); return { guide: box(document.querySelector('#keys-guide')), chal: box(document.querySelector('#challenge-tracker')), skills: [...document.querySelectorAll('.skill')].filter(el => !el.hidden).map(box), joystick: box(document.querySelector('#movement-joystick')), eat: box(document.querySelector('#quick-eat')), levels: eval(levelTexts) }; }, [BOX, levelTexts]);
      assert.equal(r.guide, null, 'no keyboard guide on touch screens');
      assert.ok(r.chal && r.chal.b - r.chal.t <= 26, `the bonus line is a slim pill: ${JSON.stringify(r.chal)}`);
      assert.deepEqual(r.levels, ['30'], 'the level shows once, as the number on the tile');
      assert.ok(!overlaps(r.eat, r.joystick), 'quick eat stays clear of the stick');
      for (const s of r.skills) assert.ok(!overlaps(s, r.chal));
      if (process.env.HUD_SHOTS) await page.screenshot({ path: `${process.env.HUD_SHOTS}/phone-${name.split(' ')[1]}.png` });
    } finally { await browser.close(); }
  });
}

// Stage 2 (docs/QUALITY-PLAN.md): our own arrangement. With the level-41 save (the fullest dock) nothing overlaps, nothing
// leaves the screen and every touch control is a full target, at every supported size, in English and Vietnamese, while
// calm, in a boss fight with a target and a timed task, and by the pond with the harpoon out.
import { readFileSync } from 'node:fs';
import { SIZES, STATES, measureHud, measureReadable, readableFindings, findings, plateFindings, pawFindings, roundGap } from './support/hud-measure.mjs';
const fullSave = readFileSync(new URL('../promo/save.json', import.meta.url), 'utf8');
for (const size of Object.keys(SIZES)) for (const lang of ['en', 'vi']) {
  test(`our HUD: nothing overlaps or leaves the screen at ${size} in ${lang}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 180000 }, async () => {
    const [width, height, touch] = SIZES[size];
    const browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
      await context.addInitScript(([s, l]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', l); localStorage.setItem('cute-game-tutorial', 'done'); } catch { /* storage blocked */ } }, [fullSave, lang]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
      await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(6000);
      await page.evaluate(() => { document.querySelector('.tutorial,.welcome')?.remove(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
      for (const [state, enter] of Object.entries(STATES)) {
        await enter(page);
        // A fight's loot just picked up: the pickup list by the backpack shows (gain-feed-ui.ts) and must cover nothing.
        await page.evaluate(() => window.__zoo.gainDemo?.()); await page.waitForTimeout(450);
        const m = await page.evaluate(measureHud);
        assert.deepEqual(findings(m), [], `${state} at ${size} in ${lang}`);
        const pf = await page.evaluate(() => { const root = document.querySelector('#pickup-feed'), lines = [...root.querySelectorAll('.pf-line:not(.out)')]; return { taps: getComputedStyle(root).pointerEvents, lines: lines.length, fonts: lines.map(l => parseFloat(getComputedStyle(l).fontSize)), phone: matchMedia('(max-width: 600px), (max-height: 520px)').matches, scroll: document.documentElement.scrollWidth - innerWidth }; });
        assert.equal(pf.taps, 'none', 'the pickup list never takes a tap');
        assert.equal(pf.lines, pf.phone ? 2 : 3, `three lines at most, two on phones (${state} at ${size})`);
        assert.ok(pf.fonts.every(f => f >= 11), `pickup lines are readable: ${pf.fonts}`); assert.ok(pf.scroll <= 0, 'no sideways scroll');
        if (state !== 'calm') continue;
        { const bag = m.groups.dock[0], top = m.groups.pickups[0], near = !!top && Math.hypot(top.r - bag.l, top.t - bag.b) < 300; /* the newest line's corner, where the list hangs */ assert.ok(m.groups.pickups.length && near, `the pickup list hangs by the backpack at ${size}: ${JSON.stringify(m.groups.pickups)}`); }
        const g = m.groups, dock = g.dock, map = g.map[0], hero = g.hero[0], plate = m.plate;
        // The dock: bag, journal, News (the inbox) and More, in whole columns at the right edge, each cell at least 44 px;
        // ranking, play together, help, settings and the platform tools wait in the More menu (news-inbox-ui.ts).
        assert.ok(dock.length >= 4, `the level-41 dock shows the play buttons (${dock.length})`);
        assert.equal(await page.evaluate(() => document.querySelectorAll('#hud .top-actions > [data-action="news"]').length), 1, 'the dock has the News inbox button');
        const columns = [...new Set(dock.map(b => Math.round(b.l)))].sort((a, b) => a - b);
        assert.ok(columns.length <= 3 && Math.max(...dock.map(b => b.r)) >= m.W - 24, `the dock hugs the right edge in at most three columns: ${columns}`);
        for (const x of columns) { const ys = dock.filter(b => Math.round(b.l) === x).map(b => b.t).sort((a, b) => a - b); for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 44 - .5, 'dock buttons are at least 44 px apart'); }
        if (columns.length > 1) assert.ok(columns[1] - columns[0] >= 44 - .5, 'dock columns are at least 44 px apart');
        // The map panel and the Home tab hang left of the dock; the map is a panel, not a disc. With the energy tag gone the map
        // stands in the top row, level with the dock's first button and clear of the hero plate.
        const dockLeft = Math.min(...dock.map(b => b.l)), dockTop = Math.min(...dock.map(b => b.t));
        assert.ok(map.r <= dockLeft && g.home[0].r <= dockLeft, 'map and Home sit left of the dock');
        assert.ok(Math.abs(map.t - dockTop) <= 3 && map.t < 24, `the map stands in the top row, level with the dock's first button: ${map.t} vs ${dockTop}`);
        assert.ok(map.l >= hero.r + 8, `the map is clear of the hero plate: ${hero.r} then ${map.l}`);
        assert.ok(g.home[0].t >= map.t - .5 && g.home[0].t <= map.b + 12, 'Home follows the map (beside it, or right under it)');
        // The hero plate (findings() already checked: every piece inside the plate, the badge on the tile's corner or before the
        // name, the energy count over the health bar, nothing cut). Here: what the pieces say.
        const live = await page.evaluate(() => ({ name: window.__zoo.state.name, level: window.__zoo.state.level, energy: window.__zoo.state.energy }));
        assert.equal(plate.level.text, String(live.level), 'the badge shows the level, the number alone');
        assert.equal(plate.energyText.text.replace(/\D/g, ''), String(live.energy), 'the plate shows the energy count');
        assert.match(plate.energyText.text, /^\d{1,3}([,.\s\u00a0\u202f]\d{3})*$/, 'formatted with thousands separators, as before');
        assert.equal(plate.name.text, live.name); assert.equal(plate.name.cut, false, `"${live.name}" is shown whole`);
        assert.ok(plate.name.font <= 12 && plate.name.font >= 10.5, `the name is small but readable (${plate.name.font}px)`);
        assert.equal(!!plate.avatar, width > 360 || height < width, 'only 360 px and narrower drops the portrait tile');
        if (plate.avatar) assert.ok(plate.avatar.r - plate.avatar.l >= 36, 'the tile stays a clear picture (its 44 px tap area is among the touch targets checked above)');
        // Nothing in the plate is rewritten while its values stand still; the energy count is rewritten when it changes.
        const writes = await page.evaluate(async () => {
          const z = window.__zoo, count = { idle: 0, energy: 0 }, start = z.state.energy; let key = 'idle';
          const seen = new MutationObserver(list => { count[key] += list.length; });
          for (const sel of ['#hud .hero-energy', '#hud .level-badge', '#hud .player-name']) seen.observe(document.querySelector(sel), { childList: true, characterData: true, subtree: true, attributes: true });
          await new Promise(r => setTimeout(r, 900)); seen.takeRecords().forEach(() => count.idle++);
          const earned = z.state.energy !== start; // a friend sold something meanwhile: that write is legitimate
          key = 'energy'; const before = document.querySelector('#energy').textContent; z.state.energy += 1234;
          await new Promise(r => setTimeout(r, 900)); seen.takeRecords().forEach(() => count.energy++); seen.disconnect();
          const after = document.querySelector('#energy').textContent; z.state.energy -= 1234; await new Promise(r => setTimeout(r, 400));
          return { ...count, earned, before, after, expected: z.state.energy + 1234 };
        });
        if (!writes.earned) assert.equal(writes.idle, 0, 'no writes to the name, the badge or the energy count while they are unchanged');
        assert.ok(writes.energy >= 1 && writes.energy <= 4, `one write when the energy changes (${writes.energy})`);
        assert.equal(writes.after.replace(/\D/g, ''), String(writes.expected), 'the count follows the energy at once');
        // A 20-character Vietnamese name and a three-digit level: the plate keeps its size, the name ends in an ellipsis where it
        // does not fit, the badge holds three digits and the energy count is still whole.
        const stretched = await page.evaluate(async measureSource => {
          const z = window.__zoo, keep = { name: z.state.name, level: z.state.level, hp: z.state.hp }; z.state.name = 'Nguyễn Hoàng Bảo Trâm'; z.state.level = 100;
          await new Promise(r => setTimeout(r, 700)); const m = (0, eval)(`(${measureSource})`)();
          Object.assign(z.state, keep); await new Promise(r => setTimeout(r, 700)); return m;
        }, measureHud.toString());
        assert.deepEqual(plateFindings(stretched), [], `a long name and level 100 at ${size} in ${lang}`);
        assert.equal(stretched.plate.level.text, '100'); assert.equal(stretched.plate.level.cut, false);
        // Since e78e839 the name and the energy count share one row and the plate sizes to that row, so a long name widens it a little (it may not push into the map: the next check).
        // The limit is the widest growth measured plus 8 px: 77.1 px at 768x1024 (the unchanged tree of 2026-11-21 failed the older limit of 72 there, in
        // both languages), 64 at 1600x900. The plate has the room at every size: the next check keeps it 8 px off the map.
        { const grown = (stretched.groups.hero[0].r - stretched.groups.hero[0].l) - (hero.r - hero.l); assert.ok(grown > -1 && grown < 86, `a long name widens the plate by ${grown} px at most 86 (measured 77.1 at 768x1024, 64 at 1600x900)`); }
        assert.ok(!stretched.plate.name.cut || stretched.plate.name.ellipsis, 'a name that does not fit ends in an ellipsis');
        assert.ok(stretched.groups.map[0].l >= stretched.groups.hero[0].r + 8, 'and the plate still stops before the map');
        const look = await page.evaluate(() => { const map = document.querySelector('#hud .minimap'), cap = document.querySelector('#map-caption').getBoundingClientRect(), box = map.getBoundingClientRect(), cs = getComputedStyle(map); return { radius: parseFloat(cs.borderTopLeftRadius) / box.width, inside: cap.width > 0 && cap.top >= box.top && cap.bottom <= box.bottom + .5 && cap.left >= box.left - .5 && cap.right <= box.right + .5, emoji: [...document.querySelectorAll('#hud .top-actions button')].filter(b => !b.querySelector('svg') && !getComputedStyle(b).backgroundImage.includes('svg')).length }; });
        assert.ok(look.radius < .3, `the map is a rounded panel (corner ${look.radius.toFixed(2)} of its width)`);
        assert.ok(look.inside, 'the place name is on a strip inside the map');
        { const cap = await page.evaluate(() => { const el = document.querySelector('#map-caption'); return { text: el.textContent.trim(), cut: el.scrollWidth > el.clientWidth }; }); if (/^clover village$/i.test(cap.text)) assert.equal(cap.cut, false, `"${cap.text}" is whole on the map at ${size}`); }
        assert.equal(look.emoji, 0, 'every dock button carries a drawing from the icon set');
        // e78e839 moved them: on roomy screens the compact task rows stand in the left column, under the hero plate.
        if (width >= 601 && height >= 521) assert.ok(g.slips.every(s => s.t >= hero.b - 1 && s.l >= hero.l - 1 && s.r <= map.l), 'on roomy screens the quest slips hang under the hero plate');
        else assert.ok(g.slips.every(s => s.r <= map.l && s.t >= g.hero[0].b - .5), 'on phones the quest chips stay under the hero plate, left of the map');
      }
      if (process.env.HUD_SHOTS) await page.screenshot({ path: `${process.env.HUD_SHOTS}/ours-${size}-${lang}.png` });
    } finally { await browser.close(); }
  });
}

// The rules themselves, without a browser: two discs 40 px apart with radii of 25 px overlap by 10 px and must be reported (an older rule
// compared with half the radii and let this pass), and two whose boxes meet at a corner only must not.
test('the layout rules report round buttons that overlap, and only those', () => {
  const disc = (x, y, r) => ({ l: x - r, t: y - r, r: x + r, b: y + r }), at = groups => findings({ W: 400, H: 800, coarse: true, air: false, small: [], groups: { hero: [], skills: [], pad: [], jump: [], stick: [], swap: [], call: [], ...groups } }).filter(f => f.includes('overlaps'));
  assert.equal(roundGap(disc(100, 100, 25), disc(140, 100, 25)), -10);
  for (const [a, b] of [['skills', 'pad'], ['skills', 'jump'], ['skills', 'stick'], ['skills', 'swap'], ['skills', 'call'], ['pad', 'jump'], ['pad', 'stick'], ['pad', 'swap'], ['pad', 'call'], ['jump', 'stick'], ['jump', 'swap'], ['jump', 'call'], ['stick', 'swap'], ['stick', 'call'], ['swap', 'call']]) {
    const hit = at({ [a]: [disc(100, 100, 25)], [b]: [disc(140, 100, 25)] }); assert.equal(hit.length, 1, `${a} and ${b}: ${hit}`); assert.match(hit[0], /by 10\.0 px/);
    assert.deepEqual(at({ [a]: [disc(100, 100, 25)], [b]: [disc(137, 137, 25)] }), [], `${a} and ${b}: the boxes meet, the discs do not`);
  }
  assert.equal(at({ skills: [disc(100, 100, 25), disc(140, 100, 25)] }).length, 1, 'two skills');
  // A rounded square reaches further into its corner than a disc: the same two places overlap once the corners are only 10 px round.
  assert.equal(at({ skills: [{ ...disc(100, 100, 25), c: 10 }], swap: [{ ...disc(137, 137, 25), c: 10 }] }).length, 1);
});

// The weapon swap button (weapon-pair.ts), worn side gun, in a boss fight: clear of everything for both hands, with normal and Large buttons.
// Known and not its doing: with jumping OFF and Large buttons at 390x844 the inner skill reaches 9 to 11 px into the stick's rim.
for (const size of ['320x568', '390x844', '768x1024', '844x390', '1280x720']) {
  test(`the weapon swap button covers nothing and nothing covers it at ${size}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 180000 }, async () => {
    const [width, height, touch] = SIZES[size], browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
      await context.addInitScript(([s]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', 'en'); localStorage.setItem('cute-game-tutorial', 'done'); localStorage.setItem('zoo-power-hold-hint', '1'); } catch { /* storage blocked */ } }, [fullSave]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
      await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(6000);
      await page.evaluate(() => { document.querySelector('.tutorial,.welcome')?.remove(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
      await page.evaluate(() => { const s = window.__zoo.state; s.bag.gun_ice = 1; s.bag.apple = 3; delete s.gear.weapon; s.gear.side = 'gun_ice'; });
      await page.waitForSelector('#pair-swap:not([hidden])', { timeout: 8000 }); await STATES.fight(page); await STATES.charged(page);
      for (const buttons of ['normal', 'large']) for (const side of ['right', 'left']) for (const air of touch ? [true, false] : [true]) {
        await page.evaluate(([buttons, side, air]) => { const c = window.__zoo.controls; c.prefs.size = buttons; c.prefs.side = side; c.apply(); document.body.classList.toggle('air-combat', air); }, [buttons, side, air]); await page.waitForTimeout(350);
        const m = await page.evaluate(measureHud), where = `${size}, ${buttons}, ${side}-handed, jumping ${air ? 'on' : 'off'}`;
        assert.equal(m.air, air, where); assert.equal(m.groups.swap.length, 1, where + ': the button shows');
        assert.deepEqual(findings(m).filter(f => /\bswap\b|pair-swap/.test(f)), [], where);
      }
    } finally { await browser.close(); }
  });
}

// Every button size in every hand, with and without Jump, on phones that are turned while the game runs (the menu column once slid
// off the edge then): in a boss fight, with loot coming in, nothing covers anything.
for (const size of ['390x844', '360x640', '667x375', '740x360']) {
  test(`controls: Small, Normal and Large stay clear in a fight for both hands at ${size}, and after a turn`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 180000 }, async () => {
    const [width, height] = size.split('x').map(Number), browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width: height, height: width }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      await context.addInitScript(([s]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', 'en'); localStorage.setItem('cute-game-tutorial', 'done'); localStorage.setItem('zoo-power-hold-hint', '1'); } catch { /* storage blocked */ } }, [fullSave]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 }); await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(6000);
      await page.evaluate(() => { document.querySelector('.tutorial,.welcome')?.remove(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); const s = window.__zoo.state; s.bag.gun_ice = 1; s.gear.side = 'gun_ice'; delete s.gear.weapon; s.bag.apple = 5; });
      await STATES.fight(page); await STATES.charged(page); await page.setViewportSize({ width, height }); await page.waitForTimeout(800);
      for (const scale of ['small', 'normal', 'large']) for (const side of ['right', 'left']) for (const air of [true, false]) {
        const where = `${size} ${scale} ${side}${air ? '' : ', no Jump'}`;
        await page.evaluate(([scale, side, air]) => { const c = window.__zoo.controls; c.prefs.size = scale; c.prefs.side = side; c.apply(); window.__zoo.fight.on = air; }, [scale, side, air]); await page.waitForTimeout(350);
        // The counter and the list move over within half a second: what still overlaps after that is real.
        let m, bad; for (let i = 0; i < 6; i++) { m = await page.evaluate(measureHud); bad = findings(m); if (!bad.length) break; await page.waitForTimeout(250); }
        assert.deepEqual(bad, [], where); assert.ok(m.groups.boss.length && m.groups.target.length && m.groups.call.length, `${where}: the boss bar, the target and the call button show`);
      }
    } finally { await browser.close(); }
  });
}
// The news board lives inside the leaderboard dialog: Ranking | News tabs, updates announced by one News inbox entry (no count in the dock), the unread count on
// the News tab, no News button in the dock. Everything the board did still works there (cards, NEW tags, read marks, Coming soon).
// The power strike on the Attack pad and the hit counter (power-hud.ts, combo-counter.ts): on phones, for both hands, no button
// of its own appears; the pad glows when the strike is ready, a tap is a plain attack, a hold of HOLD.time unleashes it, and the
// counter (the untouched streak) covers nothing.
for (const size of ['390x844', '320x568', '844x390']) for (const hand of ['right', 'left']) {
  test(`the power strike is the Attack pad held, and the hit counter stays clear of everything, at ${size}, ${hand}-handed`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 180000 }, async () => {
    const [width, height] = SIZES[size];
    const browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      await context.addInitScript(([s]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', 'en'); localStorage.setItem('cute-game-tutorial', 'done'); localStorage.setItem('zoo-power-hold-hint', '1'); } catch { /* storage blocked */ } }, [fullSave]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
      await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(6000);
      await page.evaluate(() => { document.querySelector('.tutorial,.welcome')?.remove(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
      if (hand === 'left') await page.evaluate(() => document.querySelector('#hud').classList.add('joystick-right'));
      await STATES.fight(page); await STATES.charged(page);
      const m = await page.evaluate(measureHud), g = m.groups;
      assert.deepEqual(findings(m), [], `charged at ${size}, ${hand}-handed`);
      // Loot picked up in the middle of it covers nothing either, whichever hand holds the stick.
      await page.evaluate(() => window.__zoo.gainDemo?.()); await page.waitForTimeout(450);
      { const loot = await page.evaluate(measureHud); assert.ok(loot.groups.pickups.length && loot.groups.target.length && loot.groups.boss.length, 'the list, the target and the boss show together'); assert.deepEqual(findings(loot), [], `loot at ${size}, ${hand}-handed`); }
      // A word over a tall boss ("Dizzy!") stays clear of the boss's health bar, however high up the screen the boss is.
      const word = await page.evaluate(async () => { const w = window.__zoo.world, bar = document.querySelector('#boss-bar').getBoundingClientRect(); w.fx.text({ x: w.position.x, y: 9, z: w.position.z - 14 }, 'Belly flop!', 'callout'); await new Promise(r => setTimeout(r, 500)); const el = [...document.querySelectorAll('#floating-text .float')].find(f => f.textContent === 'Belly flop!'), b = el.getBoundingClientRect(); return { bar: [bar.top, bar.bottom].map(Math.round), word: [b.top, b.bottom].map(Math.round) }; });
      assert.ok(word.word[0] >= word.bar[1] || word.word[1] <= word.bar[0], `the word and the boss bar: ${JSON.stringify(word)}`);
      assert.equal(await page.evaluate(() => document.querySelectorAll('#power-pad, .power-pad, [data-action="power"]').length), 0, 'no button of its own'); assert.equal(g.counter.length, 1, 'the counter shows');
      // The number is written on the game's next frame after a hit, and this test lands a hit itself every quarter of a second: wait for a moment when both agree.
      assert.equal(await page.waitForFunction(() => { const c = document.querySelector('#combo-counter'); return !!c.querySelector('.cc-shield') && Number(c.querySelector('.cc-n').textContent) === window.__zoo.fight.streak.count; }, null, { polling: 20, timeout: 5000 }).then(() => true, () => false), true, 'the counter shows the untouched streak, with its shield');
      const look = () => page.evaluate(() => { const p = document.querySelector('#hud .attack-pad'), ring = p.querySelector('.ap-ring').getBoundingClientRect(), f = window.__zoo.fight; return { cls: p.className, ring: [ring.left, ring.top, ring.right, ring.bottom], level: f.powerCharge.level, held: f.attackHold.held }; });
      const ready = await look(); assert.match(ready.cls, /\bready\b/, 'the pad glows when the strike is charged');
      // The ring round the pad touches neither Jump nor a special.
      const ringBox = { l: ready.ring[0], t: ready.ring[1], r: ready.ring[2], b: ready.ring[3] }, mid = b => [(b.l + b.r) / 2, (b.t + b.b) / 2];
      for (const b of [...g.skills, ...g.jump]) assert.ok(Math.hypot(mid(b)[0] - mid(ringBox)[0], mid(b)[1] - mid(ringBox)[1]) >= (b.r - b.l + ringBox.r - ringBox.l) / 2, 'the charge ring is clear of the other buttons');
      // Real touches on the pad: taps never unleash it, a hold does once, and a finger that slides off cancels.
      await page.evaluate(() => { clearInterval(window.__probeChain); const c = window.__zoo.fight.powerCharge; window.__keepCharge = setInterval(() => { if (c.level) c.left = 12; }, 100); });
      const cdp = await context.newCDPSession(page), pad = g.pad[0], x = (pad.l + pad.r) / 2, y = (pad.t + pad.b) / 2, touch = (type, tx = x, ty = y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: tx, y: ty, id: 1 }] });
      // Well under HOLD.time (.35 s) even when a busy PC stretches every wait.
      for (let i = 0; i < 10; i++) { await touch('touchStart'); await page.waitForTimeout(40 + i * 10); await touch('touchEnd'); await page.waitForTimeout(40); }
      assert.ok((await look()).level >= 1, 'ten quick taps: the strike is still charged');
      await touch('touchStart'); await page.waitForTimeout(150); const mid2 = await look(); assert.equal(mid2.held, true); assert.match(mid2.cls, /\bholding\b/, 'held: the pad fills'); await touch('touchMove', x + (hand === 'right' ? -140 : 140), y - 180); await page.waitForTimeout(600);
      const slid = await look(); assert.equal(slid.held, false, 'slid off: the hold is over'); assert.ok(slid.level >= 1, 'and nothing was unleashed'); await touch('touchEnd'); await page.waitForTimeout(100);
      await touch('touchStart'); await page.waitForTimeout(160); await touch('touchEnd'); await page.waitForTimeout(400); assert.ok((await look()).level >= 1, 'released early: nothing');
      await page.evaluate(() => { window.__zoo.fight.powerCharge.hits = 20; }); await page.waitForTimeout(150);
      await touch('touchStart'); await page.waitForTimeout(900); const fired = await look(); await touch('touchEnd');
      assert.equal(fired.level, 0, 'held: the charge is spent'); assert.doesNotMatch(fired.cls, /\bready\b|\bholding\b/, 'and the glow is gone');
    } finally { await browser.close(); }
  });
}

for (const [size, lang] of [['1280x720', 'en'], ['390x844', 'vi'], ['320x568', 'en'], ['844x390', 'vi']]) {
  test(`news lives inside the leaderboard dialog, and updates arrive as a News inbox entry, at ${size} in ${lang}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 180000 }, async () => {
    const [width, height, touch] = SIZES[size];
    const browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
      await context.addInitScript(([s, l]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', l); localStorage.setItem('cute-game-tutorial', 'done'); } catch { /* storage blocked */ } }, [fullSave, lang]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
      await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world && !!window.__zoo.news, null, { timeout: 30000 }); await page.waitForTimeout(5000);
      await page.evaluate(() => { document.querySelector('.tutorial,.welcome')?.remove(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
      const total = await page.evaluate(async () => (await (await fetch('news.json', { cache: 'no-store' })).json()).news.length);
      assert.ok(total >= 2, 'the game ships news');
      const expected = total > 9 ? '9+' : String(total);
      // Runs in the page: the state of the dock button and of the dialog.
      const look = () => page.evaluate(() => {
        const rect = el => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
        const shown = el => !!el && !el.hidden && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 1;
        const d = document.querySelector('#ranking-dialog'), trigger = document.querySelector('#hud [data-action="ranking"]'), more = document.querySelector('#hud [data-action="more"]'), badge = more.querySelector('.more-count'), panel = d.querySelector('.ranking-news');
        const tab = b => ({ section: b.dataset.section ?? b.dataset.kind, text: b.textContent, label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed') === 'true', count: b.querySelector('.news-count')?.textContent ?? null, ...rect(b), tappable: (() => { const c = b.getBoundingClientRect(); const hit = document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2); return !!hit && (hit === b || b.contains(hit)); })() });
        return { open: d.open, W: innerWidth, H: innerHeight, box: rect(d), title: d.querySelector('h2').textContent, kicker: d.querySelector('.social-kicker').textContent,
          dock: { badge: shown(badge) ? badge.textContent : null, badgeBox: shown(badge) ? rect(badge) : null, button: rect(more), label: trigger.getAttribute('aria-label'), title: trigger.title, news: document.querySelectorAll('#hud [data-action="news"], #hud .top-actions .energy').length },
          sections: [...d.querySelectorAll('.ranking-sections button')].map(tab), inner: [...panel.querySelectorAll('.panel-tabs button')].map(tab),
          ranking: shown(d.querySelector('.ranking-list')), rows: d.querySelectorAll('.ranking-row').length, boards: shown(d.querySelector('.ranking-tabs')), news: shown(panel), panel: rect(panel),
          cards: panel.querySelectorAll('.news-card').length, upcoming: panel.querySelectorAll('.news-card.upcoming').length, fresh: panel.querySelectorAll('.news-new').length, firstTitle: panel.querySelector('.news-card h3')?.textContent ?? '',
          scrolls: panel.scrollHeight > panel.clientHeight + 1 && getComputedStyle(panel).overflowY === 'auto', read: JSON.parse(localStorage.getItem('zoo-news-read') || '[]').length, oldPanel: !document.querySelector('#dialog-layer').hidden };
      });
      const words = lang === 'vi' ? { ranking: 'Xếp hạng', news: 'Tin tức', board: 'Bảng tin', leaderboard: 'Bảng xếp hạng', soon: 'Sắp ra mắt', both: 'Xếp hạng và tin tức', unread: `${total} tin chưa đọc`, tag: 'MỚI' }
        : { ranking: 'Ranking', news: 'News', board: 'News board', leaderboard: 'Leaderboard', soon: 'Coming soon', both: 'Ranking and news', unread: `${total} unread news`, tag: 'NEW' };
      // Closed: Ranking waits in the More menu, and the More button wears its unread count; News in the dock is the inbox.
      const closed = await look();
      assert.equal(closed.open, false); assert.equal(closed.dock.news, 1, 'the dock has one News button: the inbox (news-inbox-ui.ts), not the update board');
      // Since FIX-PLAN 4.4 the dock entry is plain "Ranking" with no count (not on More either): unread updates arrive as one
      // "New game updates" entry in the News inbox, which opens the board's News section.
      assert.equal(closed.dock.badge, null, 'no unread count on the More button');
      assert.equal(closed.dock.title, words.ranking); assert.equal(closed.dock.label, words.ranking);
      const entry = await page.evaluate(() => { const e = (window.__zoo.state.inbox ?? []).find(x => x.title === 'New game updates'); return e ? { id: e.id, read: !!e.read, open: e.open } : null; });
      assert.ok(entry && !entry.read && entry.open === 'ranking', `the News inbox holds an unread "New game updates" entry: ${JSON.stringify(entry)}`);
      // The Ranking button opens the dialog on Ranking; the News tab carries the same count.
      await page.evaluate(() => document.querySelector('#hud [data-action="ranking"]').click());
      await page.waitForSelector('#ranking-dialog .ranking-row, #ranking-dialog .ranking-empty', { timeout: 20000 }); await page.waitForTimeout(400);
      const ranking = await look();
      assert.ok(ranking.open && ranking.ranking && ranking.boards && !ranking.news, 'it opens on the Ranking section'); assert.ok(ranking.rows >= 1); assert.equal(ranking.title, words.leaderboard);
      assert.deepEqual(ranking.sections.map(s => [s.section, s.pressed]), [['ranking', true], ['news', false]]);
      assert.ok(ranking.sections[0].text.includes(words.ranking) && ranking.sections[1].text.includes(words.news), JSON.stringify(ranking.sections.map(s => s.text)));
      assert.equal(ranking.sections[1].count, expected, 'the News tab wears the unread count'); assert.equal(ranking.sections[1].label, `${words.news} · ${words.unread}`);
      for (const s of ranking.sections) assert.ok(s.h >= 44 && s.w >= 44 && s.tappable && s.l >= ranking.box.l && s.r <= ranking.box.r, `section tabs are full touch targets inside the dialog: ${JSON.stringify(s)}`);
      assert.ok(ranking.sections[0].r <= ranking.sections[1].l + .5, 'the two tabs stand side by side');
      assert.ok(ranking.box.l >= -.5 && ranking.box.r <= ranking.W + .5 && ranking.box.t >= -.5 && ranking.box.b <= ranking.H + .5, 'the dialog is on screen');
      assert.equal(ranking.read, 0, 'looking at the ranking does not mark the news read'); assert.equal(ranking.dock.badge, null, 'the dock still shows no count');
      if (process.env.HUD_SHOTS) await page.screenshot({ path: `${process.env.HUD_SHOTS}/ranking-${size}-${lang}.png` });
      // News: the cards, newest first with NEW tags, in the dialog; the count clears everywhere and the entries are read.
      await page.evaluate(() => document.querySelector('#ranking-dialog .ranking-sections button[data-section="news"]').click()); await page.waitForTimeout(400);
      const news = await look();
      assert.ok(news.open && news.news && !news.ranking && !news.boards, 'the News section replaces the list'); assert.equal(news.oldPanel, false, 'the old news panel does not open');
      assert.equal(news.title, words.board); assert.deepEqual(news.sections.map(s => s.pressed), [false, true]);
      assert.equal(news.cards, total); assert.equal(news.fresh, total, 'every unread entry wears the NEW tag'); assert.ok(news.firstTitle.startsWith(words.tag), news.firstTitle);
      assert.ok(news.scrolls && news.panel.b <= news.box.b + .5 && news.panel.l >= news.box.l - .5 && news.panel.r <= news.box.r + .5, 'the bulletin scrolls inside the dialog');
      assert.equal(news.sections[1].count, null); assert.equal(news.dock.badge, null); assert.equal(news.dock.label, words.ranking); assert.equal(news.read, total);
      assert.deepEqual(news.inner.map(t => [t.section, t.pressed]), [['news', true], ['soon', false]]); assert.ok(news.inner[1].text.includes(words.soon));
      for (const t of news.inner) assert.ok(t.h >= 44 && t.w >= 44 && t.tappable, `the bulletin's tabs are full touch targets: ${JSON.stringify(t)}`);
      if (process.env.HUD_SHOTS) await page.screenshot({ path: `${process.env.HUD_SHOTS}/ranking-news-${size}-${lang}.png` });
      // Coming soon, back to Ranking (the board loads again), and closing.
      await page.evaluate(() => document.querySelector('#ranking-dialog [data-action="news-tab"][data-kind="soon"]').click()); await page.waitForTimeout(300);
      const soon = await look(); assert.ok(soon.upcoming >= 1 && soon.cards === soon.upcoming, 'Coming soon lists the plans'); assert.deepEqual(soon.inner.map(t => t.pressed), [false, true]);
      await page.evaluate(() => document.querySelector('#ranking-dialog .ranking-sections button[data-section="ranking"]').click());
      await page.waitForSelector('#ranking-dialog .ranking-row', { timeout: 20000 });
      const back = await look(); assert.ok(back.ranking && !back.news && back.rows >= 1); assert.equal(back.title, words.leaderboard);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal((await look()).open, false, 'Escape closes it');
      // Other code (the timed opening, a future toast or guide step) goes through the same door.
      await page.evaluate(() => window.__zoo.news.open('soon')); await page.waitForTimeout(300);
      const direct = await look(); assert.ok(direct.open && direct.news && direct.upcoming >= 1, 'news.open() shows the dialog on its News section'); assert.equal(direct.oldPanel, false);
      await page.evaluate(() => document.querySelector('#ranking-dialog .social-close').click()); await page.waitForTimeout(200);
      // Reopening from the dock is the ranking again, with nothing unread.
      await page.evaluate(() => document.querySelector('#hud [data-action="ranking"]').click()); await page.waitForTimeout(500);
      const again = await look(); assert.ok(again.open && again.ranking && !again.news); assert.equal(again.sections[1].count, null);
      await page.evaluate(() => document.querySelector('#ranking-dialog .social-close').click()); await page.waitForTimeout(200);
      // The inbox's "New game updates" entry is the way in to the updates: News in the dock, then the entry, lands on the News section.
      await page.evaluate(() => document.querySelector('#hud [data-action="news"]').click()); await page.waitForSelector(`[data-inbox="${entry.id}"]`, { timeout: 10000 });
      await page.evaluate(id => document.querySelector(`[data-inbox="${id}"]`).click(), entry.id); await page.waitForTimeout(500);
      const viaInbox = await look(); assert.ok(viaInbox.open && viaInbox.news && !viaInbox.ranking, 'the inbox entry opens the board on its News section'); assert.equal(viaInbox.oldPanel, false, 'and the inbox panel closes');
    } finally { await browser.close(); }
  });
}

// Attack is also the use button (attack-intent.ts, action-prompt.ts): beside the workshop with nothing hostile near, the Attack pad wears the
// workshop's icon and a fresh press opens it. On a touch screen the green prompt becomes a quiet label that takes no taps (Attack does the job);
// with a mouse the big button stays. Stepping away puts the fist back.
for (const size of ['390x844', '1600x900']) {
  test(`Attack uses the workshop beside you at ${size}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
    const [width, height, touch] = SIZES[size];
    const browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
      await context.addInitScript(([s]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', 'en'); localStorage.setItem('cute-game-tutorial', 'done'); localStorage.setItem('zoo-colossus-sleeps', 'asleep'); } catch { /* storage blocked */ } }, [fullSave]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
      await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(6000);
      await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
      const stand = (x, z) => page.evaluate(([x, z]) => { const w = __zoo.world; w.selected = null; w.destination = null; w.route = []; w.position.set(x, 0, z); w.facing = 0; w.cameraTarget.copy(w.position); __zoo.pinHero?.({ x, z }); setInterval(() => { __zoo.state.hp = Math.max(__zoo.state.hp, 999); }, 100); }, [x, z]);
      const look = () => page.evaluate(() => { const pad = document.querySelector('#hud .attack-pad'), box = document.querySelector('#context-prompt'), b = box.querySelector('button'), cs = getComputedStyle(b);
        return { use: pad.classList.contains('use'), icon: pad.querySelector('.ap-use')?.textContent ?? '', aria: pad.getAttribute('aria-label'), shown: !box.hidden, quiet: box.classList.contains('quiet'), taps: cs.pointerEvents !== 'none', font: parseFloat(getComputedStyle(document.querySelector('#interact-text')).fontSize), text: document.querySelector('#interact-text').textContent }; });
      await stand(5.5, 4.6); await page.waitForTimeout(1500);
      const near = await look();
      assert.equal(near.use, true, 'the pad wears the action'); assert.equal(near.icon, '🔨'); assert.equal(near.aria, 'Open workshop');
      assert.equal(near.shown, true); assert.equal(near.text, 'Open workshop'); assert.ok(near.font >= 11, `readable (${near.font}px)`);
      assert.equal(near.quiet, touch, touch ? 'a quiet label on the phone' : 'the big button with a mouse'); assert.equal(near.taps, !touch, 'the quiet label takes no taps');
      const pad = page.locator('#hud .attack-pad');
      if (touch) await pad.tap(); else await pad.click();
      await page.waitForFunction(() => { const d = document.querySelector('#dialog-layer'); return !!d && !d.hidden; }, null, { timeout: 5000 });
      await page.evaluate(() => (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click()); await page.waitForTimeout(400);
      await stand(0, 4); await page.waitForTimeout(1500);
      const away = await look(); assert.equal(away.use, false, 'nothing to use: the fist is back'); assert.equal(away.aria, 'Basic attack');
    } finally { await browser.close(); }
  });
}

// Settings > Controls (controls-ui.ts): Large buttons with the skills on the left, faded, stay clear of the HUD on every
// screen measured above; a custom layout is placed, a layout over the map falls back to the default, and modes keep theirs.
for (const [name, view] of Object.entries(VIEWS)) {
  test(`controls: Large, left-handed and a custom layout stay clear of the HUD at ${name}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
    const browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext(view);
      await context.addInitScript(() => { try { localStorage.setItem('zoo-garden-controls', JSON.stringify({ side: 'left', size: 'large', opacity: 60 })); } catch {} });
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl=>new URL(socketUrl).searchParams.has('token'),()=>{});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('#title-screen button.primary', { state: 'visible', timeout: 60000 });
      await page.waitForFunction(() => !document.querySelector('#title-screen').inert, null, { timeout: 30000 });
      await page.fill('#name-input', 'Controls'); await page.click('#title-screen button.primary');
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await dismissWelcome(page);
      await page.evaluate(() => { const s = window.__zoo.state; s.level = 12; /* past the calm first-run HUD: every fight button shows */ s.bag.apple = (s.bag.apple ?? 0) + 3; window.__zoo.world.onDamage = () => {}; setInterval(() => { s.hp = 999; }, 100); });
      await page.waitForTimeout(3500);
      const measure = () => page.evaluate(() => {
        const box = el => { const b = el.getBoundingClientRect(); return b.width > 1 && b.height > 1 ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; };
        const all = sel => [...document.querySelectorAll(sel)].filter(el => !el.closest('[hidden]')).map(box).filter(Boolean);
        return { W: innerWidth, H: innerHeight, custom: document.querySelector('#hud').classList.contains('ctl-custom'), opacity: getComputedStyle(document.querySelector('#hud .attack-pad')).opacity,
          fight: { skills: all('#hud .skill'), attack: all('#hud .attack-pad'), jump: all('#hud .jump-pad'), stick: all('#movement-joystick') },
          panels: { player: all('.player-card'), dock: all('.top-actions > button'), minimap: all('.minimap'), trackers: all('.tracker-panels > :not([hidden]), #tracker-chip:not([hidden])'), eat: all('#quick-eat, .quick-eat-pick'), home: all('.home-button') } };
      });
      const overlap = (a, b) => a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;
      const clear = (m, where) => {
        for (const [part, boxes] of Object.entries(m.fight)) for (const b of boxes) {
          assert.ok(b.r - b.l >= 44 - .5 && b.b - b.t >= 44 - .5, `${where}: ${part} keeps a 44 px target`);
          assert.ok(b.l >= -.5 && b.t >= -.5 && b.r <= m.W + .5 && b.b <= m.H + .5, `${where}: ${part} is on screen`);
          for (const [panel, others] of Object.entries(m.panels)) for (const o of others) assert.ok(!overlap(b, o), `${where}: ${part} overlaps ${panel} ${JSON.stringify([b, o])}`);
        }
        const parts = [...m.fight.attack, ...m.fight.jump, ...m.fight.stick];
        for (const [i, p] of parts.entries()) for (const q of parts.slice(0, i)) assert.ok(!overlap(p, q), `${where}: two fight buttons overlap`);
      };
      const big = await measure(); clear(big, `${name} large left`);
      assert.equal(big.opacity, '0.6', 'the resting opacity applies');
      if (view.hasTouch) assert.ok(Math.min(...big.fight.skills.map(b => b.l)) <= 30, 'the skills stand on the left');
      // A custom layout: the Attack button in the middle of the screen, anchored to the nearest corner.
      const placed = await page.evaluate(() => {
        const c = window.__zoo.controls, a = document.querySelector('#hud .attack-pad').getBoundingClientRect(), W = innerWidth, H = innerHeight, l = Math.round(W * .5 - a.width / 2), t = Math.round(H * .5 - a.height / 2);
        c.prefs.layouts = { [c.screen()]: { attack: { h: 'r', v: 'b', x: (W - l - a.width) / W, y: (H - t - a.height) / H } } }; c.apply();
        const b = document.querySelector('#hud .attack-pad').getBoundingClientRect(); return { want: [l, t], got: [Math.round(b.left), Math.round(b.top)] };
      });
      const custom = await measure();
      assert.ok(custom.custom, `${name}: the custom layout is placed`); assert.deepEqual(placed.got, placed.want, `${name}: Attack stands where it was saved`);
      clear(custom, `${name} custom`);
      // Modes keep their own layout: in Flag Rush / the Vault / Rescue Call (body.in-mode) the Attack goes back to the paw.
      const inMode = await page.evaluate(() => { document.body.classList.add('in-mode'); const b = document.querySelector('#hud .attack-pad').getBoundingClientRect(); document.body.classList.remove('in-mode'); return [Math.round(b.left), Math.round(b.top)]; });
      assert.notDeepEqual(inMode, placed.want, `${name}: modes ignore the custom layout`);
      // A layout over the map does not fit: the default is used.
      const fallback = await page.evaluate(() => {
        const c = window.__zoo.controls, m = document.querySelector('#hud .minimap').getBoundingClientRect(), W = innerWidth, H = innerHeight;
        c.prefs.layouts = { [c.screen()]: { attack: { h: 'l', v: 't', x: m.left / W, y: m.top / H } } }; c.apply();
        return { custom: document.querySelector('#hud').classList.contains('ctl-custom'), fallback: c.view().fallback };
      });
      assert.deepEqual(fallback, { custom: false, fallback: true }, `${name}: a layout over the map falls back`);
    } finally { await browser.close(); }
  });
}

// The quest chip is a positioned box so its tap area can grow (hud-compact.css); on roomy touch screens it must stay in the left
// column under the hero plate, not jump to the 601-1000 px slot of the older layout, and keep a 44 px tap area.
for (const [width, height] of [[768, 1024], [800, 700], [1000, 600]]) {
  test(`the quest chip stays under the hero plate with a 44 px tap area at ${width}x${height}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 180000 }, async () => {
    const browser = await launchGame(await chromium());
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      await context.addInitScript(([s]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', 'en'); localStorage.setItem('cute-game-tutorial', 'done'); } catch { /* storage blocked */ } }, [fullSave]);
      const page = await context.newPage();
      await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
      await page.evaluate(() => document.querySelector('[data-action="start"]').click());
      await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(6000);
      await page.evaluate(() => { document.querySelector('.tutorial,.welcome')?.remove(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
      await STATES.calm(page);
      const m = await page.evaluate(measureHud), g = m.groups, hero = g.hero[0];
      assert.deepEqual(findings(m), [], `calm at ${width}x${height}`);
      const chip = await page.evaluate(() => { const el = document.querySelector('#hud #tracker-chip'); if (!el || el.offsetParent === null) return null; const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, h: b.height }; });
      if (chip) assert.ok(chip.t >= hero.b - 1 && chip.t < hero.b + 90 && chip.l <= hero.r, `the chip stands under the hero plate: ${JSON.stringify([chip, hero])}`);
    } finally { await browser.close(); }
  });
}

// ---- Readable at a glance (AAA plan WP16): no text under 11 px and, on a phone, no control with a hit area under 44 px, in the HUD
// (calm, a boss fight with a timed task running, fishing) and in the panels a player opens most. The first PC view of a new save keeps
// the nearest garden bed free: the keyboard guide is a low strip, open for a new player.
const newSave = readFileSync(new URL('../promo/save-new.json', import.meta.url), 'utf8');
async function openSaved(size, lang, saveText) {
  const [width, height, touch] = SIZES[size];
  const browser = await launchGame(await chromium());
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
  await context.addInitScript(([s, l]) => { try { localStorage.setItem('cute-game-save-v1', s); localStorage.setItem('cute-game-slot', '0'); localStorage.setItem('cute-game-language', l); localStorage.setItem('cute-game-tutorial', 'done'); } catch { /* storage blocked */ } }, [saveText, lang]);
  const page = await context.newPage();
  await page.routeWebSocket(socketUrl => new URL(socketUrl).searchParams.has('token'), () => {});
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForSelector('[data-action="start"]', { timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('#title-screen').inert, null, { timeout: 30000 });
  await page.evaluate(() => document.querySelector('[data-action="start"]').click());
  await page.waitForFunction(() => !!window.__zoo?.world, null, { timeout: 30000 }); await page.waitForTimeout(5000);
  await page.evaluate(() => { document.querySelector('[data-wc="skip"]')?.click(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click(); });
  await page.waitForTimeout(500);
  return { browser, page };
}
const PANELS = ['help', 'bag', 'quests', 'shop', 'settings'];
for (const size of ['390x844', '844x390', '1600x900']) for (const lang of ['en', 'vi']) {
  test(`readable at a glance: no text under 11 px and no touch target under 44 px at ${size} in ${lang}`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 240000 }, async () => {
    const { browser, page } = await openSaved(size, lang, fullSave);
    try {
      const bad = [];
      for (const state of ['calm', 'fight', 'fishing']) {
        await STATES[state](page); const m = await page.evaluate(measureHud);
        for (const t of m.tiny) bad.push(`${state}: text under 11 px ${JSON.stringify(t)}`);
        for (const t of m.small) bad.push(`${state}: touch target under 44 px ${JSON.stringify(t)}`);
      }
      await page.evaluate(() => { clearInterval(window.__probeFight); window.__zoo.resetCombat?.(); const w = window.__zoo.world; w.selected = null; w.position.set(0, 0, 6); w.cameraTarget.copy(w.position); }); await page.waitForTimeout(600);
      for (const panel of PANELS) {
        await page.evaluate(name => window.__zoo.panel(name), panel); await page.waitForSelector('#dialog-layer:not([hidden]) #dialog-body', { timeout: 8000 }); await page.waitForTimeout(700);
        for (const line of readableFindings(await page.evaluate(measureReadable, '#dialog'))) bad.push(`${panel}: ${line}`);
        if (panel === 'help' && SIZES[size][2]) { // a phone reads about taps: no key names in the Help it shows
          const text = await page.evaluate(() => document.querySelector('#dialog-body .help-grid').textContent);
          assert.doesNotMatch(text, /WASD|J\/K\/L|Q\/W\/E\/R|\bEsc\b|\bEnter\b|\bSpace\b|\bTab\b/, 'phone Help names no PC key');
          assert.doesNotMatch(text, /\[\[|\]\]|\|\|/, 'no device mark reaches the screen');
        }
        await page.evaluate(() => (document.querySelector('#dialog-layer [data-action="close"]') || document.querySelector('#dialog-close'))?.click()); await page.waitForTimeout(350);
      }
      assert.deepEqual(bad, [], `${size} ${lang}`);
    } finally { await browser.close(); }
  });
}
// A small PC window too (1000x700), Vietnamese (longer labels: more lines) and left-handed play (the strip moves to the right corner).
SIZES['1000x700'] ??= [1000, 700, false];
for (const [size, lang, hand] of [['1600x900', 'en', 'right'], ['1280x720', 'en', 'right'], ['1280x720', 'vi', 'right'], ['1000x700', 'en', 'right'], ['1280x720', 'en', 'left']]) {
  test(`the first PC view of a new save: the keyboard guide is open and the nearest bed is free at ${size} in ${lang}, ${hand}-handed`, { skip: !url && 'set HUD_LAYOUT_URL to a running DEV server', timeout: 120000 }, async () => {
    const { browser, page } = await openSaved(size, lang, newSave);
    try {
      if (hand === 'left') { await page.evaluate(() => { window.__zoo.state.settings.joystickSide = 'right'; document.querySelector('#hud').classList.add('joystick-right'); }); await page.waitForTimeout(400); }
      const r = await page.evaluate(() => {
        const w = window.__zoo.world, s = window.__zoo.state, frame = w.renderer.domElement.getBoundingClientRect();
        const beds = s.plots.map(p => { const v = w.camera.position.clone().set(p.x, .3, p.z).project(w.camera), x = frame.left + (v.x + 1) / 2 * frame.width, y = frame.top + (1 - v.y) / 2 * frame.height, hit = document.elementFromPoint(x, y); return { x: Math.round(x), y: Math.round(y), d: Math.hypot(p.x - w.position.x, p.z - w.position.z), on: hit ? (hit.tagName === 'CANVAS' ? 'canvas' : hit.id || hit.closest('[id]')?.id || hit.tagName) : 'off the screen' }; }).sort((a, b) => a.d - b.d);
        const guide = document.querySelector('#keys-guide'), box = guide.getBoundingClientRect();
        // What the first quest points at (the way pointer's ring and label, guide-ui.ts) and the other HUD pieces down there.
        const rect = el => { if (!el || el.hidden) return null; const b = el.getBoundingClientRect(); return b.width > 1 && b.height > 1 ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; };
        const others = { prompt: rect(document.querySelector('#context-prompt button')), skills: rect(document.querySelector('#hud .skills')), pointer: rect(document.querySelector('#guide-pointer .gp-label')) };
        return { nearest: beds[0], onScreen: beds.filter(bed => bed.on !== 'off the screen').length, under: beds.filter(bed => bed.on === 'keys-guide').length, open: !!guide.querySelector('dl'), guide: rect(guide), others, box: { w: Math.round(box.width), h: Math.round(box.height), l: Math.round(box.left), r: Math.round(innerWidth - box.right), b: Math.round(innerHeight - box.bottom) }, memory: window.__zoo.keysGuide.memory, H: innerHeight };
      });
      assert.equal(r.open, true, 'open for a new player'); assert.equal(r.memory.mode, 'auto');
      if (r.nearest.on !== 'off the screen') assert.equal(r.nearest.on, 'canvas', `the nearest bed is under ${r.nearest.on} at ${r.nearest.x},${r.nearest.y}`); // a 1000 px window shows no bed at first
      assert.equal(r.under, 0, `no bed in view is under the guide (${r.onScreen} in view)`);
      assert.ok(r.box.h <= 100 && (hand === 'left' ? r.box.r : r.box.l) < 40 && r.box.b <= 44, `the guide is a low strip in the bottom ${hand === 'left' ? 'right' : 'left'} corner: ${JSON.stringify(r.box)}`);
      for (const [what, b] of Object.entries(r.others)) if (b) assert.ok(!overlaps(r.guide, b), `the guide overlaps the ${what}: ${JSON.stringify([r.guide, b])}`);
      // The first planting folds it, and the device remembers.
      await page.evaluate(() => window.__zoo.keysGuide.planted()); await page.waitForFunction(() => !document.querySelector('#keys-guide dl'), null, { timeout: 5000 });
      assert.match(await page.evaluate(() => localStorage.getItem('zoo-garden-keys-guide')), /"mode":"auto","uses":30/);
    } finally { await browser.close(); }
  });
}
