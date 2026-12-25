# Zoo Garden: plan to become our own game and look much better, without getting slower

Written 2026-10-11. Status: plan only, nothing built yet. Feature work happens on the `develop` branch; `main` is what players get.

## 1. Goal and limits

- **Different.** At a glance the game should no longer look like a sibling of the game it was first built against.
- **Better.** The target is the look and feel of a polished console or mobile indie game. True AAA needs teams of animators, composers and artists, so that is not promised.
- **Not slower.** This is a hard rule (section 2). A stage that costs speed does not ship.
- **Web first.** The game keeps running in the browser, on phones and PCs. Steam and other stores come later, if at all.

## 2. The speed rule

Every stage is measured before and after with one command, and merges only if it passes.

**How to measure**

One tool, `promo/perf-budget.mjs` (npm scripts `perf:gate`, `perf:baseline`, `perf:bytes`), frozen so that the same tree gives the same numbers.

```
npx vite --port 5298 --host 127.0.0.1 --strictPort                    (one terminal; the dev server has the __zoo hook)
PORT=5298 node promo/perf-budget.mjs --compare                        (another; about 3 minutes for its two runs; exit 1 on any row over its limit)
PORT=5298 RUNS=4 node promo/perf-budget.mjs --baseline                (only to re-take promo/perf-baseline.json; ONLY=<words> re-takes just those rows)
npm run build:pages && npm run perf:bytes                             (download weight, see below)
```

- **What it measures.** 24 rows at 1600 x 900 unless stated: village, wild and canyon at the default 42 degree camera on the late, mid and new test saves (9); 30 and 51.5 degrees on the late save (6); a phone (390 x 844, device scale 3, touch) on graphics High (3); Balanced and Battery saver on the late save (6). A row is invalid, and refused, if the camera is more than 0.5 degrees off its pitch, the graphics level is not the pinned one, the hero is not on the spot or a dialog is open.
- **How it is frozen:** `performance.now` and `Date.now` are fake, `requestAnimationFrame` is pumped by hand, `setTimeout` and `setInterval` run on the fake clock from Start on, `Math.random` is seeded and every frame starts a random stream of its own (made from the frame's number), neighbours are off, the Colossus sleeps, graphics are seeded. The game advances only in blocks of 30 frames; after each block it stands still, in real time, until nothing it asked for is on its way (a download, a lazy chunk, a kit being built, a texture being decoded). So art lands between the same two frames however slow the machine is, and every run reads the same frame of the same world; each row prints that frame number. After Start and the greeting cards the game runs a fixed 900 frames; for each row the hero is pinned, 120 frames run, and ONE `world.render()` is counted with a draw counter that is active only inside that call. No frame rate is measured (a slow CPU makes it a lottery).
- **What a row holds:** main draws, shadow draws, triangles, the shader programs that frame's own draws use (not every program compiled since the page opened), geometries, textures, geometry bytes, scene matrices visited, the graphics level and shadow-map size. What chance decides is counted apart and kept out of the exact counts: `fx` (spark and glow pools, loot cards, shots in the air), `roam` (a rescued friend walking through the view; about 13 draws each), their shadow draws (`fxShadow`, `roamShadow`), and the textures and geometries on the GPU that only they hold (`fxTextures`, `roamTextures`, `fxGeometries`, `roamGeometries`: a spark's sprite or a loot card's picture is uploaded the first time one is drawn, so whether it is there at the counted frame is chance). `textures` and `geometries` are everything else, and are the same in every run.
- **Limits** (`promo/perf-compare.mjs`, tested by `tests/perf-compare.test.mjs`): draws, shadow draws, triangles and programs must not pass the baseline's larger value: exact, with nothing added for spread (the spread between the baseline runs is recorded in the file, and is 0 on every frozen row). Memory counters may grow 5%. `fx` and `fxShadow` may grow 3, `roam` and `roamShadow` 16, `fxTextures` and `roamTextures` 2, `fxGeometries` and `roamGeometries` 4. A named entry in `promo/perf-ledger.json` (`{ "row": "<key>", "name": "<package>", "allow": { "main": 6 } }`) raises its own row's limit and nothing else; every entry is a decision, so it carries the package's name. Compare measures twice and reads the smaller value of each field (a real addition shows in both runs); a row that is invalid or missing in either run is refused.
- **Self-test:** `PROBE_ADD=village node promo/perf-budget.mjs --compare` adds one mesh to the village rows and must fail them.
- **Download weight:** `npm run perf:bytes` (after `build:pages`) prints the English start (index.html and every script, modulepreload and stylesheet before Start, gzip), the Vietnamese start (that plus the vi-pack chunk) and the install list (the service worker's CORE and EXTRA lists: gzip for scripts, stylesheets, JSON and SVG, raw for models, audio and images), per file, so a new lazy chunk shows up by name. It also checks the lazy split and exits 1 when it is broken: the feature modules (`src/features.ts`, `src/features/`, `src/story/`) must be in the `features` chunk and their Vietnamese phrases (`src/features-vi/`) in `features-vi`, and no start file may import either one statically. It reads this from the chunk map the build writes to `.scratch/build/chunk-map.json` (outside `dist/`, so it never joins the install list); `tests/lazy-split.test.mjs` runs the same check on a small fixture build.
- **Start limit:** `perf:bytes` also exits 1 when the English or the Vietnamese start weighs more than the `start` section of `promo/perf-baseline.json` (816,945 and 950,337 bytes gzip, the three.js r188 build the redesign started from; the redesign may add 14 KB, docs/REDESIGN.md) plus the allowances of the ledger entries with `"row": "start"` in `promo/perf-ledger.json`. Exact, no noise: gzip of the same build gives the same bytes, and no browser is needed. A package that must add to the start records its measured growth as a named entry with the reason (`{ "row": "start", "name": "<package>", "allow": { "english": 1005, "vietnamese": 1005 }, "why": "..." }`; WP2's is the first, 1,005 bytes each); a payback is an entry with negative numbers. `node promo/start-bytes.mjs --baseline` re-takes the section, only at the commit a round starts from. The maths is `compareStart` in `promo/perf-compare.mjs`, tested in `tests/perf-compare.test.mjs`.
- **More rows (AAA plan WP3, 13 of them; same tool, same commands):** moving rows (`village-move`, `wild-move`, `canyon-move`: the hero walks east and north for 1 s, then one frozen frame); King Bear and the old treant on `promo/save-mid.json` (level 8, story step "Defeat a boss", the hero 8 m from the boss: `frame` is one frozen frame half way through the boss's first wind-up, on desktop and phone, `peak` the 4 s after it); `swampfight` (8 s in the swamp with a fixed input script); `space` (one frozen frame 4 s after entering space); `idle` (4 s of idle village: the page's layout work); `colossus` (4 s beside the woken Colossus). Frozen frames are exact like the standing rows. The `peak`, `swampfight` and `idle` rows are live: the fake clock, one game frame for each real browser frame; peak draws, peak shadow draws, peak triangles and Chrome's LayoutCount, RecalcStyleCount and Nodes may grow 5% over the baseline's larger value (no spread added); shader programs created during the row may not pass the baseline at all; the slowest frame and long tasks are logged only. The Colossus row is a report, never gated; since the tool reads the same world every run its runs agree within 5% (144 + 57 peak draws in all four), so it can be made a gated live row when the owner wants.
- **Known holes (rows that need slack over 2 draws or 1% of triangles): none; one row in the village can differ by 1 draw (the pond fish, below).** In the baseline of 2026-11-21 (four runs) all 27 frozen rows are identical in every counted field, and so are the peak draws and triangles of the live rows. What still differs between runs is Chrome's own layout work in the four live rows, because the browser's frames are real: at most 4 layouts and 26 style recalcs (3.5%, the scripted fight), inside the 5% those counters are allowed. `SHOTS=<dir>` is for looking only; `--baseline` and `--compare` refuse it. `ONLY=<words> --baseline` re-takes just those rows and leaves the rest of the file, and its run counts, alone.
- **Rows re-taken for WP9 (hit feel), 2026-11-21, four runs:** `canyon/late/30` (triangles 100,262 to 100,282), `wild/save/42`, `canyon/save/42`, `wild-move/late/42` and `canyon-move/late/42` (textures 8 to 9), `treant/mid/frame/phone-high` (triangles 130,712 to 130,948, with 2 draws and 1 program fewer). The other 31 rows keep their numbers. Why: WP9 changes when things happen in a fight, not what is drawn. Every own hit now holds the game for a moment (inside a budget), a pet's kill no longer does, and the shake draws no random numbers, so at the counted frame a fight near the spot stands a few hundredths of a second elsewhere. Checked on staging and on WP9 at each of these frames: the whole scene, culled or not, has the same objects by kind, the same geometry triangles, materials, scene textures and compiled programs; WP9 itself makes no mesh, material, texture or program. What differs is one pooled thing alive or not at that instant. On `wild/save/42` and the other texture rows it is one pooled effect: the loot-drop pool's 1024 px card atlas with its two geometries, on the GPU from the first frame a drop is drawn (on staging it was there at `wild/save/42` and not on the move rows; on WP9 the other way round). On `canyon/late/30` and the treant row it is the drawn length of the hero's weapon trail (the 20 and 236 triangles). Sparks are counted apart by the gate. **These six rows are timing-sensitive:** another change to fight timing can move them again by that one texture or those few triangles; prove it with the scene inventory before re-taking them. Staging passed the gate on the same machine the same day. Re-taken once more the same day, after the stop budget changed (signature stops whole, light hits 70 ms a second) and WP6 and WP24 were merged: `wild/save/42` (sparks alive at that instant: 142 to 1,578 spark triangles, counted apart), `bear/mid/frame` on the desktop and the phone (triangles +8: the weapon trail), and `treant/mid/frame/phone-high` (main 84, triangles 131,058, programs 15: the frame is reached 0.9 s of game time earlier, and the whale that swims past the spot shows one more part; three pooled effect sprites are not alive). The same inventory check again: objects, geometry triangles and compiled programs identical on staging f6a377e and WP9, and that staging passed the gate.
- **Chance textures and geometries counted apart (WP12 review, 2026-11-21); the baseline taken again for all rows, four runs.** A spark's sprite (the `effects` pool) and a loot card's picture (the `drops` group) are uploaded to the GPU the first time one is drawn, so the texture counter of a row said 8 or 9 by whether a loot card had been on screen in an earlier row; with a limit of 8 (5% of 8 is nothing) that failed rows for three packages. The tool now walks the scene after the counted frame: a texture or geometry on the GPU that only `fx` or `roam` objects hold goes to `fxTextures`, `roamTextures`, `fxGeometries`, `roamGeometries` (allowed +2, +2, +4, +4 over the baseline), and `textures` and `geometries` are the rest. Proof on `canyon/late/30`: alone `textures` 7 with `fxTextures` 1 (the spark sprite); in a full run `textures` 7 with `fxTextures` 2: the ninth texture was the loot cards' (`ATTR=1` prints the names as `chanceTextures`). Two more things the tool now does so that a run cannot differ from the next: sounds draw their pitch and level from a stream of their own, not from the seeded `Math.random` (whether a sound plays is decided on the audio clock, which is real time), and the game does not advance while the audio features' chunk is still on its way to being mounted (it is asked for when the first features chunk has mounted, so for a moment no request is in flight). The creature voices themselves never draw from `Math.random` either.
  - **Exact fields against the baseline before:** 28 of 37 rows are identical. Lower now, the same in all four runs and already so in the gate run before the tool was changed (they come from the WP12 review round on top of WP9, which changes which sounds play and when a wind-up is told, not what is drawn; the fights near these spots stand elsewhere at the counted frame): `canyon/late/51.5` (77 to 75 draws, 74,127 to 71,319 triangles), `wild/late/42/phone-high` (61 to 60; 86,974 to 84,834), `treant/mid/frame/desktop-high` (94 to 89 draws, 15 to 13 programs; 154,944 to 154,068), and the peaks of the live rows `swampfight` (136 to 134 draws; triangles 128,073 to 128,516, inside its 5%), `bear/mid/peak` (triangles 89,498 to 89,538), `treant/mid/peak` (113 to 110) and the report-only `colossus` row. No inventory diff was made for these three frozen rows: every one went down.
  - **A hole that is open (not from this change, found by it):** in about one run in six a third pond fish (`fish_golden_silhouette`, 1 draw, 392 triangles at 42 degrees, 48 at 51.5) is in the village's counted frame with one more spark of its splash; `ATTR=1 ONLY=village/late/42/desktop RUNS=12` shows it (11 runs to 1 on Balanced, 9 to 3 on Battery saver, 12 to 0 on High in one try; in other takes it was the High rows). In this baseline it fell on `village/late/42/desktop-low` (138 or 139 draws; the file holds 139 and the spread), and something alike on `treant/mid/frame/phone-high` (83 or 84 draws, 278 triangles). The other village rows hold the count without the fish, so a compare whose two runs both have it fails that row by one draw; run it again. What makes the pond differ between runs on a frozen clock is not found yet.
- **Before-play download:** `npm run build:pages && npm run perf:download` (`promo/first-visit-bytes.mjs`; `--baseline` re-takes the `download` section of `promo/perf-baseline.json`). It starts its own `vite preview` on `PORT` (default 5297), opens a fresh profile with the service worker blocked, and weighs what the browser fetches up to the Start button (until the network is quiet for 2 s) and from Start to 10 s after the first played frame, by type, for the new and late saves in English and Vietnamese. Files are weighed from the build as the host sends them (gzip for code, raw for models, audio, images and fonts). Limit: exact plus 1% noise per window and per type; the lazy `features` and `features-vi` chunks may arrive after Start within 30 KB and 15 KB.
- **When a change needs an exact picture before and after,** `promo/frozen-ab.mjs` renders the same frozen frame with the change off and on.

**Browser tests** (the eight suites that need a running dev server; run after every merge, about 16 minutes; `CI=1` style limits do not apply here):

```
npx vite --port <own port> --host 127.0.0.1 --strictPort        (a private cacheDir in a wrapper config, so other servers are not disturbed)
HUD_LAYOUT_URL=http://127.0.0.1:<own port>/ PLAYWRIGHT_MODULE=<a playwright install>/index.mjs node --test tests/art-retry-browser.test.mjs tests/device-qa.test.mjs tests/dialog-dock.test.mjs tests/hud-layout.test.mjs tests/item-layout.test.mjs tests/mobile-menu-layout.test.mjs tests/quick-eat-browser.test.mjs tests/rescue-view-browser.test.mjs
```

`npm run test:browser` does both steps (AAA plan WP16, `tests/support/browser-suites.mjs`): it starts the dev server on a private port (`BROWSER_PORT`, default 5391) with its own cacheDir, runs the eight files and stops the server. `PLAYWRIGHT_MODULE` names the Playwright install as above; `HUD_LAYOUT_URL` uses a server that is already running; `BROWSER_JOBS=2` runs fewer files side by side on a busy machine; `npm run test:browser -- tests/hud-layout.test.mjs` runs one file.

Do not edit `src/` while they run. The HUD test measures the plate the way hud-ours.css lays it out (name and energy count on one row beside the portrait tile; short landscape phones keep the name above the tile).

**Test foundations** (WP1 of `docs/AAA-PLAN.md`; they change nothing in the game)

- **Time-shift run:** `npm run test:timeshift` runs the whole suite twice, with the clock 45 and 400 days ahead (`tests/support/clock-shift.mjs`, a preload that moves `Date.now()`, `new Date()` and `Date()`; it reaches servers and workers the tests start). It finds date bombs: tests that pass today and fail on a later day, and with them block the Pages deploy. Run it before a release and after adding a test that uses dates; `node tests/support/clock-shift.mjs 400 tests/<file>` runs chosen files. The fix for a date bomb is to freeze the clock in that test (`mock.timers.enable({ apis: ['Date'], now })` as `tests/w15-review.test.ts` and `tests/main-locale.test.mjs` do, or `tests/support/midday-clock.mjs` for helper work hours); a frozen clock is not moved by the shift.
  - Result on 2026-11-21 (2,259 tests, 64 of them the browser suites that skip without a server): no test fails because of the date at +45 or +400 days, so no file needed freezing in this round. The check itself was proven on the version of `tests/w15-review.test.ts` from before its fix (WP0), which fails one more test at +400 days.
  - For round 2, not a date problem: `tests/creature-ai.test.ts` ("a minute in the home forest never stalls...") measures wall-clock time per step against a 200 ms limit and failed in both full runs on a PC busy with other work (273 ms and 204 ms); alone it passes at both shifts. It needs a load-adjusted limit like the test above it in the same file.
- **The main.ts harness:** a test that runs pieces of `src/main.ts` uses `tests/support/main-harness.mjs`. It cuts the named functions, variables or statements out of the source, finds the names they use and imports each one from the module `main.ts` itself imports it from, so a new import in `main.ts` needs no test edit. The test passes only its fakes (state, the dialog and DOM boundary, stubs); fakes win. A name of `main.ts`'s own that the test does not provide fails with a message that names it when the code reads it. Eight files use it; `tests/main-harness.test.mjs` is its self-test.
- **Architecture fitness** (`tests/architecture-fitness.test.mjs`):
  - `src/main.ts` stays at or under 356,000 bytes and `src/world.ts` at or under 272,000 (344,830 and 266,464 on 2026-11-21, counted with `\n` line ends as git stores them).
  - The server closure, the `src` modules the Node server loads, equals `docs/server-closure.txt` (96 modules; `node promo/server-closure.mjs` prints it, `--write` rewrites the file, `node promo/server-closure.mjs <name>.ts` says whether the server reaches a module and through which file). A reviewed change goes in `tests/fixtures/closure-allow.json` with its reason. No closure module may import `three` or a stylesheet, or use `document` or `window` as it loads.
  - A test that reads files under `src/` as text must be listed in `tests/fixtures/source-scan-allow.json` (80 files today, a list that should only shrink; the one added since is the harness test of the event sites, `tests/game-events-main.test.mjs`). New tests check behaviour through imports; the list is for scans of the whole source, such as naming and locale scans.

**Baseline** (dev build, frozen as above, four runs on 2026-11-21, 33 of 37 rows identical across them and all 27 frozen ones; `promo/perf-baseline.json` holds every row)

| Row (late save, High) | Main + shadow draws | Triangles | Programs in the frame |
|---|---|---|---|
| Village, 42 degrees | 146 + 76 | 205,609 | 21 |
| Village, 30 degrees | 196 + 76 | 248,174 | 21 |
| Village, 51.5 degrees | 131 + 76 | 198,591 | 21 |
| Wilds, 42 degrees | 71 + 24 | 91,507 | 15 |
| Redrock Canyon, 42 degrees | 93 + 37 | 83,317 | 17 |
| Village, phone | 84 + 70 | 160,212 | 16 |
| Village, Balanced | 146 + 76 | 205,609 | 21 |
| Village, Battery saver | 138 + 0 | 126,970 | 16 |

The two draw counts leave out `fx` and `roam` (above), and `programs` counts the programs the frame uses (about 50 are compiled in a session). Two earlier tables of this file (2026-10-11, the tool before the freeze) counted a moving scene and a slow-CPU frame rate; they are replaced because they could not be repeated. The first frozen tool (WP0) still let the game run a different number of frames while it waited for art, so its rows read one or two draws or one program apart from run to run; the numbers here are from the tool that fixes the frame.

Measured with `perf:bytes` on 2026-11-21 (b3b9f57 plus the tools): English start 778 KB gzip, Vietnamese start 908 KB, install list 4.55 MB (377 files; icons about 1.4 MB and models about 1.6 MB of it, raw). An earlier estimate of 2.7 MB did not hold up.

Measured on 2026-11-21 with the WP3 rows (four baseline runs, then the gate twice: pass, pass):

| Row | Main + shadow draws | Triangles | Programs |
|---|---|---|---|
| Village, walking (late save) | 111 + 70 | 179,925 | 19 |
| Wilds, walking | 80 + 29 | 100,621 | 15 |
| Redrock Canyon, walking | 98 + 37 | 84,031 | 16 |
| Space, 4 s after launch | 31 + 0 | 65,990 | 7 |
| King Bear mid-telegraph (mid save) | 77 + 34 | 77,442 | 13 |
| King Bear mid-telegraph, phone | 62 + 29 | 63,712 | 11 |
| Treant mid-telegraph | 94 + 20 | 154,944 | 15 |
| Treant mid-telegraph, phone | 82 + 19 | 130,712 | 15 |

| Live row | Peak draws + shadow | Peak triangles | Programs created | Layouts / style recalcs / nodes |
|---|---|---|---|---|
| King Bear, 4 s | 107 + 34 | 89,498 | 0 | 114 / 311 / 1,007 |
| Treant, 4 s | 113 + 20 | 163,200 | 0 | 118 / 334 / 1,007 |
| Scripted swamp fight, 8 s | 136 + 38 | 128,073 | 1 | 229 / 737 / 1,035 |
| Idle village, 4 s | - | - | - | 33 / 296 / 1,080 |
| Colossus, 4 s (report only) | 144 + 57 | 92,714 | 0 | 83 / 323 / 1,009 |

Before-play download, service worker blocked (`perf:download`, 2026-11-21, three runs; the gate passed twice for the English cases):

| Case | Up to Start | Start to 10 s after the first frame | Owner's limit |
|---|---|---|---|
| New save, English | 2.47 MB (33 files: code 0.84 MB, models 1.58 MB, fonts 0.05 MB) | 0.21 MB (the cottage model and the Almanac chunk) | 1.6 MB: **over** |
| Late save, English | 2.92 MB (37 files: models 2.02 MB) | 0.22 MB | 1.8 MB: **over** |
| New and late save, Vietnamese | not measurable: the page never shows Start | - | - |

Two findings for the owner, both older than this tool. (1) With the title screen left to finish loading, a first visit fetches 2.47 MB before Start, not 1.6 MB: the title loads the first-view models (creatures 409 KB, farm 313 KB, fruit crops 164 KB, fish 144 KB, crops 117 KB). (2) In the built game a visitor whose language is Vietnamese gets a blank page (also on the live site on 2026-11-21): `src/i18n.ts` waits for the vi pack at the top of the module, the built vi pack imports the `rules` chunk that holds `i18n.ts`, and the two wait for each other. The dev server is not affected. The fix is under way on its own branch (`aaa/vifix`). Until it is merged the two Vietnamese cases are left out of the download baseline and fail `perf:download`; run `ONLY=en` for the English ones, and take the Vietnamese baseline with `ONLY=vi node promo/first-visit-bytes.mjs --baseline` afterwards.

The live site on 2026-10-10: about 2.3 MB downloaded before play, a steady 60 frames a second standing in the village, no slow frames.

**The gate**

1. `perf:gate` passes: draws, shadow draws, triangles and programs on all 24 rows stay at or under the baseline (plus any ledger entry for that row).
2. The download before play does not grow (`perf:bytes`). New art and sound load only when needed.
3. Anything that costs graphics time on every frame (glow, depth blur) is an optional extra: off by default, never on phones, and switched off by the existing automatic fallback when frames slow down. The existing Sharp, Balanced and Battery saver settings keep their meaning.
4. Prefer work done once, when the art is made, over work done every frame. Shading baked into the models costs nothing while playing.
5. The type check and the full test suite pass.

## 3. Where the game stands

Judged from about twenty screenshots of the running game, the rendering and sound code, and a saved picture of the other game.

**Still shared with the other game** (this is what makes the two look alike)

- The village: a round, ring-fenced hub with a red-roofed well, a crystal fountain, a striped market stall, a rocket pad and garden beds.
- The screen layout: a top row of round icons, a round minimap cut into four coloured sectors, a cluster of four skill buttons, quest cards on the left.
- The content skeleton: the four starting skills, the eight planet themes, the King Bear boss, much of the item list, and the camera angle.

**Already ours**

The cottage interior and its family, the Ember Well (wake, soothe or let the Colossus sleep), the Lake Guardian, AI neighbours and rescued helpers, Rescue Call, and (on `develop`, not yet released) Roar hours and Dyes.

**Where the quality falls short**

- The ground is flat colour with soft blends, so the wilds and the planet landing areas look empty. The Night Planet is almost black.
- Lighting is flat: no colour grading, no soft shading where objects meet the ground.
- Characters are rigid parts moved by code. They work, but they are stiff.
- Crops are flat 2D cards with thick outlines beside 3D models, so two art styles share the screen.
- Sound is one music track plus generated tones.
- The camera always looks steeply down, so there is never a horizon.

The planets were photographed only at their landing pads, loaded through a developer shortcut. Their outer areas may be fuller.

## 4. The stages

| # | Stage | Makes us | Speed risk | Size |
|---|---|---|---|---|
| 0 | Speed gate | safe | none | done with this plan |
| 1 | Free lighting upgrade | better | very low | medium |
| 2 | Our own village and screen layout | different | low | medium to large |
| 3 | Sound | better | none for frame rate | medium |
| 4 | Fuller world, one art style | better | high, needs care | large |
| 5 | Livelier characters | better | medium | large |
| 6 | Our own story and content | different | none | large, in parts |
| 7 | Camera angle (optional) | both | high | see section 5 |

### Stage 0. Speed gate

`promo/perf-budget.mjs` and the baseline table above. Every later stage starts by running it and ends by running it.

### Stage 1. Free lighting upgrade

Everything here costs nothing, or next to nothing, per frame.

- A colour curve and a light setup per planet: warm, vivid and saturated, never washed out. Sky, fog and light colours give each planet its own mood.
- Soft shading baked into the models when they are made (darker where parts meet, under roofs, at the feet of trees).
- A sky and horizon gradient in place of one flat background colour.
- Richer ground from the colours it already carries: worn paths, darker grass under trees, lighter clearings. Same triangles.
- A Night Planet you can read: more base light, glowing plants and crystals.

Optional and off by default: a "Fancy effects" switch for strong PCs (glow, a slight toy-diorama depth blur), under gate rule 3.

Done when: before-and-after pictures of the village, the wilds and three planets are clearly better, and the gate passes.

**Built on the `dev-light` branch (2026-10-11), merged since.** The code is `src/look.ts`; `perfFlags.richLook` switches it off for a before and after.

- Colour curve: a few multiply-adds inside the shaders that already draw (three's custom tone-mapping slot), no extra pass. More contrast and saturation, and a soft roll-off so sunlit surfaces no longer clip to pastel. The interface's own small pictures (item icons, the mirror) do not use it and did not change.
- A light setup per planet: sun colour and direction, sky light, fog and sky colours for all nine.
- Sky gradient: drawn only while sky can be on screen. With today's steep camera that is almost never, so it costs nothing in normal play. It is ready for a lower camera (stage 7).
- Ground: deeper colours, broad light and dark drifts, shade under trees and rocks, lusher banks round ponds, worn earth along trails and in the village, glow beside lava and night flowers. Same triangles.
- Night Planet: the dark overlay went from 93% to 61% opaque, fog starts further away, small plants glow, and a pool of light follows the explorer. The pool is as wide as the explorer can see, so the Light buff visibly more than doubles it. Creatures outside the light stay hidden, as before.
- Soft shading on models: a cheap version is baked once when scenery and buildings load (darker near the ground and under overhangs, lighter at the top). True ray-traced shading baked in Blender was skipped: it would add a colour channel to every model file and so grow the download.
- Speed: draw calls and triangles are unchanged (the scenery is the same 665,198 triangles in the same batches with the look off and on). The Night Planet draws one more small mesh.
- Not done: the optional "Fancy effects" switch.

### Stage 2. Our own village and screen layout

- A new hub shape of our own in place of the fenced circle, for example a terraced village built around the Ember Well, with redesigned silhouettes for the well, fountain, stall and launch pad.
- A new screen layout: a different minimap shape, our own arrangement of the icon row and the skill buttons, our own icons.
- New names and looks for the four starting skills.

Speed: the hub must stay inside the village baseline. The screen layout is ordinary page elements and does not affect frame rate.

Risks: many tests pin positions in the village, and players' saves store where they placed decorations and garden beds. Moving the village needs a save migration and must not lose anything a player placed.

### Stage 3. Sound

- Music for each region, background ambience (wind, water, birds, night insects), real sound effects for hits, harvests, menus and footsteps.
- Sound loads only when it is needed and streams, so the download before play does not grow.

Honest limit: generated music and effects will be a clear step up, but truly high-quality music needs a composer or a licensed library.

### Stage 4. Fuller world, one art style

- Denser wilds and planets: landmarks, clusters of plants and rocks, shorelines, height.
- One art style for crops: 3D crops, or cards redrawn to match the models.

Speed: this is the stage most able to slow the game down. More things on screen must come from the methods the game already uses (many copies drawn as one batch, still scenery merged and frozen, less detail far away), never from many separate objects. Each scene gets a budget equal to its baseline.

### Stage 5. Livelier characters

- Keep rigid parts for crowds (creatures, neighbours, other players): they are cheap and can be drawn in batches.
- Make them feel alive with motion alone: squash and stretch, anticipation before a hit, follow-through, changing face expressions. No extra cost.
- A skeleton only for the hero and the bosses, and only if the gate still passes. Skeletons for crowds are ruled out.

### Stage 6. Our own story and content

- A story spine: the world rests on sleeping ember springs, each planet has a spring and a guardian, and the player's choices (wake, soothe, let sleep) change that planet.
- Day and night, seasons and weather that change what grows, what bites and which creatures appear. Mostly light and colour changes, so no speed cost.
- Neighbours and helpers as characters with likes, small quests and memory.
- New names and designs for planets, bosses and items that still follow the other game.

## 5. The camera angle

The question was whether lowering the camera would hurt the frame rate. It would. A lower camera sees much further, so the game has to draw much more.

Measured on 2026-10-11 by tilting the camera at the same distance (one run, same tool; draw calls / triangles):

| Camera pitch | Village | Wilds | Redrock Canyon | Slow-CPU frame rate, village |
|---|---|---|---|---|
| 51.5° (today) | 269 / 219,000 | 98 / 84,000 | 128 / 70,000 | 59 |
| 48° | 264 / 213,000 | 103 / 88,000 | 132 / 81,000 | 59 |
| 45° | 292 / 232,000 | 107 / 94,000 | 151 / 86,000 | 56 |
| 42° | 291 / 232,000 | 115 / 114,000 | 177 / 91,000 | 59 |
| 40° | 314 / 253,000 | 118 / 125,000 | 154 / 99,000 | 56 |
| 30° | 378 / 349,000 | 144 / 177,000 | 180 / 144,000 | 45 |

- A tilt to 48° is inside the measuring noise. 45° costs roughly 10 to 20 percent more work. 30° costs 1.4 to 2 times.
- The lower view does look better and more like its own game: building fronts and faces become visible.
- An earlier version of this table showed the canyon tripling. That was wrong: a boss had knocked the hero out during the measurement, and those rows measured the village. The tool now guards against it.

**Decision for now:** the camera stays where it is through stages 1 to 3. A lower camera is tried only after stage 4 has set up less detail in the distance, and it ships only if the gate passes. A mild tilt to about 48 degrees can be tried early, since it is nearly free. Further options: about 45 degrees with a shorter view distance, and a lower camera only in calm moments (walking up to the cottage, cut-scenes, a photo mode), never in fights.

## 6. Order, and what is not in this plan

Order: 0, 1, 2, 3, then 4, 5 and 6 in parts, with 7 as an experiment after 4.

Not in this plan: a Steam release, real-money purchases, the player market, and the three-lane battle mode.

**Decisions for the owner**

1. Tone: a cozy game about living in a place (recommended), or an action game with a story on the side.
2. The village: is a save migration acceptable so that the hub can change shape?
3. Sound: generated, licensed, or a composer.
4. The camera: keep it, or accept the extra work to afford a mild tilt.
