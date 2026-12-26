# Zoo Garden: AAA plan (short record)

Round 1 of this plan was built in November 2026. The story part was then replaced by [REDESIGN.md](REDESIGN.md), which is finished. This page keeps what the code still refers to: which package made what, the limits, and the ideas that are open. The full plan as it was written, and the evaluation behind it, are in the history: [plan](https://github.com/buicongnguyen/cute_game/blob/467a53a/docs/AAA-PLAN.md), [evaluation](https://github.com/buicongnguyen/cute_game/blob/467a53a/docs/AAA-EVALUATION.md).

## 1. The bar

A cozy home-and-adventure game in a chunky, glossy toy style: warm vivid colour by day, deep blue nights with bright lanterns, never pastel. Every blow is felt and heard, every creature has a voice, the friends give each goal a reason, and it runs as light as before. The owner's limits for the download before play are 1.6 MB for a new save and 1.8 MB for a late one.

## 2. Work packages

| Package | State |
|---|---|
| WP0 frozen speed gate, WP1 test harness and guards, WP3 more measured rows, WP4 journey tool and reel | built, `promo/`, `tests/support/` |
| WP2 events, services, features loaded after Start | built, `src/features.ts`, `src/game-services.ts` |
| WP5 decisions for the owner | written, [AAA-DECISIONS.md](AAA-DECISIONS.md), waiting for answers |
| WP6 toy finish: own colour ramp, ink, crop cards | built, `src/toon.ts`, `src/look.ts` |
| WP7 sound core, WP8 mix and stingers, WP12 creature voices and heartbeat, WP13 live score | built, [SOUNDS.md](SOUNDS.md) |
| WP9 hit feel (freeze, shake, press buffer), WP10 hero gait and poses | built |
| WP16 readable HUD (11 px, 44 px), WP17 first fight and danger you can read | built |
| WP18 own planet colours, WP24 fair rewards and true words | built |
| WP14 story scenes, WP20 and WP21 chapters 1 and 2 | replaced and built by [REDESIGN.md](REDESIGN.md) |
| WP26 clean-up | built: unused code is refused by the compiler (`noUnusedLocals`), old documents are shorter |
| WP11 ambience and footsteps, WP15 reward moments, WP19 chunky effects, WP22 boss intro cards and medals, WP23 signature boss moves, WP25 own names, WP27 seldom used dialogs loaded late | not built |

Two rules from this plan stay: a module the server loads (`docs/server-closure.txt`) must work without a browser, and new systems load after Start.

## 7. Speed gate

How to run it and what each row holds is in [QUALITY-PLAN.md](QUALITY-PLAN.md) section 2. The limits:

| Row kind | Limit |
|---|---|
| Frozen rows (village, wilds, canyon, phone, moving, space, one boss frame) | draws, shadow draws, triangles and programs exact |
| Live rows (boss peaks, swamp fight, idle village) | draws, triangles and Chrome's layout counts +5% |
| Memory and matrix counters | +5% |
| Download before play (`perf:download`) | exact plus 1% |
| Start (`perf:bytes`) | not above the baseline; lazy chunks at most 30 KB each |
| Anything more | a named entry with a reason in `promo/perf-ledger.json` |

## 9. Defaults taken for the owner

They are listed with their undo in [AAA-DECISIONS.md](AAA-DECISIONS.md) section 8. Two are read by the code: "theme only" music (`src/features-audio/music-content.ts`), and item icons that keep the grey ramp until they are redrawn (`src/icons.ts`).

## 11. Ideas still open

- **Closed by the owner:** animated river water (it flickered), bosses blocking low hits, softer bed upgrades, 3-lane player fights, a player market and real money.
- **World:** a very dark night with lit windows, landmarks on the planets, boss and creature models for the last code-made shapes, seasons and weather.
- **Play:** boss intro cards and medals, signature moves and weaknesses, friendship hearts and requests, legendary fish, a ranch use for the pen, something new after level 20.
- **Story:** the planets, and what the giant under the hills wants (REDESIGN.md, "Later chapters").
- **Phones:** sharper pictures when the phone has headroom. It needs a test on a real phone first.
- **Code:** carving `src/main.ts` and `src/world.ts`, and tests that no longer read `main.ts` as text.
