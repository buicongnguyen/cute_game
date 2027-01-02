# What the game does, and how we know

One row for each part of Zoo Garden: what it does today, how finished it is, and the automatic test that holds it. Update the row in the same change as the code. Last read through: 2026-12-28.

**State:** `done` · `partial` (works, something is missing) · `open` (not built).
**Test:** the name of a test in `tests/`; a dash means no single test is named here.

## Start and shell

| Part | What it does | State | Test |
|---|---|---|---|
| Welcome card | Floats over the living village: name, six colours, language, profiles, Start, Install as app. Saves stay on the device; the Pages edition has no accounts | done | "title card: short, keeps the ids the game and tests use; install markup" |
| News board | 📰 News and Coming soon in the 🏆 dialog, with an unread count; opens by itself once, 2.5 s after loading. Entries in both languages, remembered per device | done | "the news board: our own entries in both languages, newest first, unread remembered per device" |
| New version | A "new version · Reload" pill from the service worker; it does not reload by itself | done | "a new worker installs past the HTTP cache, takes over at once, drops old caches and tells pages its scripts" |
| Notifications | None outside the page. Rescue Call has its own SOS message inside the game | open | - |
| Settings | Music and effects volume, vibration, Graphics, Render resolution, joystick and its side, keyboard layout, difficulty, camera distance, keep-my-bag, neighbours, language | done | "sound settings: two volumes and vibration, migrated from the old single switch" |
| Render resolution | Auto, Sharp 2, Balanced 1.25, Battery saver 0.85. A ceiling: the game may still go lower when it is slow | done | "Render resolution: Auto caps phones at 1.25x (487x1055 at 390x844) and leaves desktops alone; choices are ceilings" |
| Languages | English and Vietnamese, every text | done | - |

## Screen and controls

| Part | What it does | State | Test |
|---|---|---|---|
| Top-right menu | Energy, backpack, journal, neighbours, village, leaderboard and news, help, settings, full screen; minimap below, Home beside it | done | - |
| Skill buttons, PC | A row at the bottom right with the full skill names, and a keyboard guide that folds away | done | - |
| Skill buttons, phone | Joystick on the left, four skills in a square on the right; sides can be swapped | done | - |
| Tasks | The next step of the story, the bounty and the challenge under the player card; folds | done | - |
| Boss bar | At the top on every screen size | done | - |
| Panels | A drawer on the right on PC, a sheet from the bottom on phones | done | - |

## Garden, farm and helpers

| Part | What it does | State | Test |
|---|---|---|---|
| Crops | Nineteen field crops and eight fruit trees. Levels, times, XP, prices, healing and effects are our own table (`content.ts` CROP_FACTS and FRUIT_FACTS) | done | "our own garden table: nineteen field crops and eight fruit trees, and what makes each worth a bed" |
| Harvest | Ripe crops have faces; the crop flies to whoever picked it, and the XP comes when it lands | done | "harvest beat: ring and label at once, the crop lands on the collector in 0.45 s, XP after it lands, about 0.85 s in all" |
| Fertilizer | Takes off half the growing time, two doses finish a crop; at most two hours a dose on fruit trees | done | "fruit trees (8 h or more) accept both fertilizers with a two-hour cap; every other crop still takes them" |
| Beds | Four at the start, nine after the prologue, 24 in all, each up to level 5; 80 decorations | done | "expand costs 60 + 20 per extra bed, prefers a kit in the bag and stops at 24 beds in all (15 extra)" |
| Animals | Chicken, duck, pig, cow, goat, goose: 15 in all. They collect products for two real hours, then leave meat | done | "livestock expires after two real hours and failed full-stock grants retain the stock" |
| Shelters | One for each species: five products in stock, 30% faster | done | "species shelters preserve stock and fractional progress, accelerate only nearby matching animals" |
| Guard dog | Chases thieves; bites harder with a kennel. It can also come along as a pet | done | "guard dogs are unique permanent guardians, with pen-dependent bites and no production or meat" |
| Robots | One tends the garden, one the pen. They rest, stroll, and what they pick flies to them | done | "the helper costs ϟ1000 once, only at home, and older saves have none" |

## Backpack, shop and forge

| Part | What it does | State | Test |
|---|---|---|---|
| Slots | One slot for each kind of item, however many. Backpack 100 to 150, chest 120 to 200; an over-full old save loses nothing | done | "the backpack and chest start at their base slots; a slot is one item id; worn copies sit in their gear slot" |
| Making more room | Nine expansions, one made from the materials of each of the nine worlds (`storage-slots.ts` EXPANSIONS) | done | "nine expansions, one for each world: reachable in order, made of that world, and never dearer than they were" |
| Shop | Six tabs. What you buy is put on at once, and you can try clothes on first | done | - |
| Forge | Weapons up to +15; a try succeeds 30% of the time and uses its materials either way | done | - |
| Workshop | Thirty recipes and two for the old furnace | done | - |

## Fighting, costumes, pets and bosses

| Part | What it does | State | Test |
|---|---|---|---|
| Fighting | The nearest creature is the target; four skills, always on screen; Attack is also "use" | done | - |
| Hit feel | Creatures flash white, numbers stack, big hits freeze the picture for a moment | done | "hit confirm: creatures flash white for 0.14 s (titans barely), the explorer glows pink for 0.25 s" |
| Defeat | The backpack is kept. With the setting off it drops in a bag that waits 7 days, up to twenty of them | done | "a defeat drops the loose backpack in a bag at the spot; it lasts 7 days and up to twenty are kept" |
| Costumes | Seventeen, each with four skills of our own (`combat.ts` DZ and DISGUISE_KITS) | done | "all 17 disguises have exactly four skills, a kit entry, a description, a sound and an icon each" |
| Skill effects | Glowing cards and solid toys in two draws. A look ends where the hit ends | done | "no kit effect is drawn past what it hits: within 15% of its radius (half a metre for the small ones)" |
| Pets | Two can come along. A small one for each boss: sure the first time, then 10%. Vault companions cast two skills | done | "the first defeat guarantees the pet exactly once, later kills are a 10% chance" |
| Titans | Nine, one for each world, with their own hat and pet | done | "nine planets have distinct Titans, complete moves, and independent legendary hat and pet loot" |
| The Delvers' Vault | Five rooms for up to five explorers, or for you and your neighbours; six runs a day | done | "stage flow: creatures, guardian, portal (auto after 8 s or step in), and home 25 s after the last guardian" |
| Cinderpeak Colossus | Every day from 08:00 to midnight Vietnam time, with bonus hours; works offline, with a third of the health | done | "Colossus is available 08:00 to midnight Vietnam time, once per day" |

## Fishing

| Part | What it does | State | Test |
|---|---|---|---|
| Catching | Cast, wait for the bite, hold to pull, let go when it surges | done | - |
| Shadow in the water | May come while you fish, at most once a minute. A giant fish or a treasure | done | "the mystery shadow is called only while fishing: 10% per attract, once a minute, near the bobber, three tries" |
| Size of the model | The size in cm is rolled for each fish; nobody has compared it with the model on screen | partial | - |

## Together

| Part | What it does | State | Test |
|---|---|---|---|
| Leaderboard | Weekly and all-time boards with your rank. On the solo edition: you and your neighbours | partial: real players need a server that runs all day | "boards order by score, share ranks on ties and report the caller even outside the top" |
| Neighbours | Fight beyond the gates, fill the Vault, Flag Rush and Rescue teams, never take loot; a setting turns them off | done | "neighbours live beyond the gates, hunt the nearest ordinary enemy there, and walk through their own gate" |
| Visits | Friends water (five a day for each garden) or take a ripe crop (six a day; the dog stops them) | done | "watering numbers: 10% of the remaining time, 5 + min(30, level) XP, five a day per garden" |
| Flag Rush | Teams of 1, 2, 3 or 5 against the computer; first to three flags; twelve paid matches a day | partial: no matches against real players | "rewards: winners get the big share; a claim pays once, never faster than played, twelve a day" |
| Rescue Call | Hold ten hearts with a squad and five kinds of defence, on three planets. Plan: [RESCUE-CALL-PLAN.md](RESCUE-CALL-PLAN.md) | partial: phase 1 of 4 | "rescueClaim: validated, once per run, never faster than played, waves capped a day, eight full wins a day with the gift" |

## Story, land and progress

| Part | What it does | State | Test |
|---|---|---|---|
| Story | The Ember, nine worlds, a book in pieces, two films and an ending. [REDESIGN.md](REDESIGN.md) | done | - |
| Your own land | Plant a seed outside a gate; the land, its tree and a neighbour's tree house grow | done | - |
| Daily and weekly | Tasks, check-in, star pass, bounties that change every half hour | done | "daily quests, daily chest and check-in each award once and persist" |
| Difficulty | Easy, Normal and Hard for each save; going down asks first | done | "switching difficulty mid-game changes prices for new purchases; owned animals keep their pace" |
| Fair prices | Cooking pays what it shows; fertilizer cannot rush a fruit tree; late gear needs its level | done | "Cook & sell all cooks every cookable stack first and earns exactly the cooked total it shows" |

## Phone, speed and install

| Part | What it does | State | Test |
|---|---|---|---|
| Install | From the welcome card or Settings; steps for iPhone and iPad | done | "title card: short, keeps the ids the game and tests use; install markup" |
| Speed | Fixed limits for draws, triangles, memory and download: `npm run perf:gate`, `perf:download`, `perf:bytes`. [QUALITY-PLAN.md](QUALITY-PLAN.md) | done | - |
| A real phone | Phone sizes are checked in a desktop browser. Nobody has tried it on a real phone lately | open | - |
