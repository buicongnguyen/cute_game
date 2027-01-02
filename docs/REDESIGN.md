# Zoo Garden: map and story redesign

Status: built and live since 2026-12-26; the last phase followed on 2026-12-28. It replaces the story packages (WP14, 20, 21) of `AAA-PLAN.md`. The rules below hold for every later place and chapter.

## Why

- The map was a flat disc cut into four slices, filled by one shared random stream. One extra mushroom moved 103 of 157 creatures and every boss. A new region meant editing about 11 files.
- The wilds had 15 places to visit in 64,000 m2. No road led to a boss. The screen shows about 20 m ahead, so nothing far away can guide the player.
- The story was 29 counters. It named nobody, and nothing in the world changed because of the player.

## Rules that hold for every phase

1. **Saves are safe.** No bed, decoration, item, friend, flag or beaten boss is ever lost. A dropped bag or flag that now lies in a wall or water is shown at the nearest free spot.
2. **The village stays**: 18 m fence, buildings, beds, four gates. World size stays 296 m across.
3. **Owner rules stay**: skills and fight buttons always shown, Attack also uses things, the 10,000 energy gift, bag 100 and chest 120, bed speed 2x per level, camera 42 degrees, no pay-to-win, no hidden menus, and fights never get harder.
4. **Adding a place must not move anything outside its footprint.** A test proves it.
5. **Look**: vivid, warm, rich colour. Never pastel, never grey. Night and dusk are deep blue with warm light. Original designs only.
6. **Speed**: fixed ceilings instead of exact counts for new art. Drawn calls including shadows, phone view: 180 at the village start, 230 anywhere else at home. No new per-frame allocations.
7. **Start download**: the redesign ended below the three.js r188 build it began from; that lower number is now the limit (`promo/perf-baseline.json`). Everything that can load after Start does.
8. Every phase shows something new in a still picture of a new, a mid and a late save (except the engine upgrade).
9. All text in English and Vietnamese. No text under 11 px, touch targets 44 px.

## The map

One seamless home world, described by plain data in `src/maps/` (no three.js, so the server and tests read it too). x is east, z is south, metres. Walking speed is 5.5 m/s.

- `src/maps/types.ts`: the format. `src/maps/home.ts`: the home world. `src/maps/home-dress.ts` and `dress.ts`: what stands in its places, loaded after Start. `src/maps/home-spawns.ts`: every creature's fixed row (index, type, x, z); an index never changes and new rows go at the end.
- `src/maps/bake.ts` paints the data once into a 1 m grid (region, water, wall, road); all questions about the map read that grid.
- `zoneAt` keeps its four region ids and its formula: a 1 m grid cannot give the old borders exactly, and the server checks them. The grid carries the same regions for the map and the checks. Named places come on top and win over regions in the banner and on the minimap.
- Scenery is decided per small grid square from its own seed; places, roads and water only remove pieces. A place's own dressing uses a stream seeded by its id.
- Walls and water are rows of round colliders made from the map (`bake.ts` `Solid`) in the world's ordinary obstacle list, so walking, paths, charges, knockback and swimming obey them with the rules they had, and a mode that brings its own list has none of them. Each knows the direction across its line and pushes out that way anything knocked into it. Cliffs also stop shots; hedges and water do not. Walls south of the walking line stay under 1.2 m so they never hide the hero.
- The Vault, Flag Rush and Rescue Call arenas (-60,-100), (84,-104), (70,80) and the Colossus arena (78,0) r 30 stay clear, and map walls are off while a mode runs.

### Layout

| Place | Centre | r | Phase | Job |
|---|---|---|---|---|
| Clover Village | 0,0 | 18 | - | home |
| Gate Green | 0,29 | 9 | 1 | doors to the other modes, unchanged spots |
| Old Bridge | -42,2 | 4 | 1 | river crossing, first view of the forest |
| Twin Pond | -70,35 | 11 | 1 | existing pond, rest stop |
| Woodcutter's Camp | -68,-24 | 8 | 1 | small camp, a clue about Sprout |
| Sprout's Hollow | -98,11 | 13 | 1 | hedge clearing entered going north, giant tree, Treant, Sprout's cage |
| Red Arch | 34,2 | 6 | 3 | stone arch into the canyon |
| Farmer's Cart | 60,-38 | 8 | 3 | overturned cart, clue |
| King Bear's Den | 104,-64 | 14 | 3 | horseshoe of cliffs open to the south, bear, farmer's cage |
| Turtle Basin | 102,62 | 12 | 3 | giant turtle, moved out of the Colossus arena, last steps go north or east |
| Crocodile Lagoon | 10,-114 | 14 | 3 | first real swamp water, crocodile |
| Mushroom Court | -32,103 | 13 | 3 | a ring of giant mushrooms with doors on all sides, Mushroom King |

The river is 5 m wide, from a swamp pond at about (-14,-118) down the west side (about 42 m from the village) to Blue Lake (40,105). Crossings: Old Bridge, a boardwalk near (-45,-70), stepping stones near (-34,55) and a meadow bridge near (-1,84). Swimmers may cross anywhere. Roads are smooth curves, 3.2 m wide, and every road ends at a place.

The land as built also has a stream round Crocodile Lagoon (one more crossing, the boardwalk at (9,-96)), the river's source pond at (-14,-118), and Guardian Lake at (40,105) as a named place.

To add a place later: one entry in `src/maps/home.ts`, a road to it, its pieces in `src/maps/home-dress.ts`, run the map check. Nothing else.

## The story

Somebody has stolen the night-light of a sleeping giant, and the thief is a small piece of the dark that is afraid of the dark.

**What is true** (the player learns it one page at a time):

- The worlds are what a sleeping child dreams of his own bedroom. Toybox Planet is his toy box, the candy planet the sweets under his pillow, the jungle a flower pot on the sill, the ice planet the frosted window, the ocean his bath with a yellow duck, the lava planet the stove, the clouds his pillow, the shadow planet the dark under his bed.
- The giant is **Bo**. He is six and has a tooth missing. The stone hand in the village is his hand, and the Ember in it is his night-light. The big creatures are not mean: his light is gone, so they are cold and afraid, like him.
- The old keeper, **Wick**, found out that a dream ends in the morning. To keep everybody alive he told **Nib** to carry the light away: a child without it sleeps badly, but he sleeps on. Then he was ashamed and hid under the bed. Nib is a small piece of the dark in a stolen sock. The Shadow Lord is its mother and only wants to count her children.
- What is planted has roots, and the roots reach the real hand. So everybody is real. Bo wakes with a tree in his hand and promises to hold still, and every night, when he falls asleep, the village has its morning.

**How it is told:**

- **Opening film.** The light goes out, and something small runs off with it. A short night scene in warm lamplight.
- **Prologue, the village.** Bright from the first minute (owner, 2026-12-26: blue only near the bosses). The first harvest puts a coal in the hand. Pepper gives the village's savings (the 10,000). Sooty footprints lead to the first torn page.
- **At home**: the forest (Sprout, the Ancient Treant), the canyon (Barley, King Bear), the swamp, the meadow and the feast, as before.
- **Away**: toy, candy, jungle, ice, ocean, lava, cloud, shadow, in the order of their landing levels, between the chapters at home. Each has a torn page, a guardian to calm and one new fact. Nib is chased on Toybox Planet, found full of sweets on the candy planet, and comes along from there.
- **Good morning.** Everybody holds hands round the stone hand and the player puts the light back. Closing film, then Wick and Nib live in the village.
- A planet above the player's level never blocks: the tracker goes on with what is open at home.
- The old 29 counters stay in the Journal as side goals and still pay.

The lines are short, warm and a little funny, and each of the cast sounds different: Pepper worries and cooks, Sprout is proud of everything, Barley is dry, Nib speaks of itself by name, Wick apologises.

How it behaves:

- `src/warmth.ts` (pure) says which home places are warm from the save: the village after the first harvest, a region after its guardian was beaten or its friend is home, everything for a save with story index 21 or higher.
- Story steps are data with a permanent id, speaker, place, reason and finish rule (`src/story/deeds.ts`). Save version 4 adds the field `tale`; it is filled once from what the save already shows, and an older build must refuse to overwrite it.
- Talk uses a small bar with a portrait: at most two short lines at a time, skippable, never over a control, never during a fight.
- Story guardians in solo play keep the damage done when the player is defeated, and stay calm after being settled, with a rematch on request.
- Dusk must keep the hero, creatures and red attack rings easy to see.
- The dusk is drawn inside the toon shader (`src/dusk.ts`): a grid of the land, painted beside the toon ramp's texture by `src/features/warmth-view.ts`, says how cold each metre is and where lamplight falls. Only the ground round the home of a guardian that is still cold is blue (`COLD_HOMES`, `coldField`: its free ground and about 8 m more); the village and the rest of the land are always bright. No extra pass or draw. The sweep follows the save by itself: as soon as `warmPlaces` says a place is warm it starts, from the hand or from the guardian. A scene that must finish first sets `world.holdWarmth = true` and clears it when the colour may spread.
- The stone hand (`src/hand.ts`) stands at 0,0 with a solid radius of 1.6 m; beds and decorations keep 3 m away, which includes the friends' lamps.

How it is wired, and how to add a chapter:

- `src/story/play.ts` (after Start, solo play only) runs the rules on the page. The start code asks it through `world.story` (`src/story/seam.ts`): the tracker, the walking target, a tap on a thing, the moment before the hero wakes at home. Without it the game shows the old steps as before.
- A chapter opens by itself once every place of its deeds is in `src/maps/home.ts`. Until then the tracker ends with "More roads will open". What a player does there early is paid when it opens.
- To add one: deeds in `src/story/deeds.ts`, lines in `src/story/lines.ts` (home) or `lines-away.ts` (planets), their moments in `src/story/scenes.ts`, Vietnamese in `src/features-vi/story.ts` and `story-away.ts`. `tests/tale.test.ts` fails for a missing word, a line over 90 characters or a goal too long for a phone's tracker.
- The book (`src/story/book.ts`) is eight pages of words and a small drawing each. A found page opens at once and stays in the Journal.
- The cast away from home (`src/story/cast.ts`): Nib, Wick, the torn page, the sleeping giant under the clouds. Each is an actor (`actor.ts`) with the walk of the creatures. Hits never touch them.
- The films (`films.ts`, played by `stage.ts`) are shots as data: where the camera stands, who moves, one line. They run in the real world with the player's own explorer and friends, can be skipped, and are in the Journal afterwards.
- A scene may ask something (`Ask` in `lines.ts`). The answer is kept in the save and changes what is said next, never what can be won.
- Friends have something new to say each day (`days.ts`).
- "Story talk" off in Settings: no talk bar, the lines wait in News. The films still play.
- A calm guardian (`src/story/calm.ts`) leaves `world.enemies` and stands there as a thing of kind `guardian`; a cold one starts with a smaller `maxHp` and says so in `part`. Beaten away from its place it kneels, then walks home; only there is it solid. Its face (`calm-face.ts`) is a copy of the model's shape with the eyes shut: no extra draw.
- The feast (`src/story/feast.ts`) lays its table on the free ground before the hand and seats the friends through `world.story.seats`; it goes once the player has left after the last deed.
- While Pepper waits for crops and every bed holds a slow one, the stone hand ripens what the pot lacks (`warmBeds` in `deeds.ts`, three times a meal).
- After the last deed the tracker, the arrow and the star on the map lead to the rocket until another planet has been visited.
- A copy of the story record lies under `<save key>-tale`; only this build writes it, and it is read when a save comes back without one.

## Your own land

Four glowing seeds lie outside the village, one near each gate. Planting one is free and makes the ground round it the player's own: a mown lawn, a line of flags in the explorer's colour, flowers, a name board, a place on the map. The tree eats what the player grows, catches and picks up, and at each of its four sizes the land reaches further.

| Land | Seed | Reach by size (m) | Tree | Fruit |
|---|---|---|---|---|
| Blossom Garden | -26.5,-14 | 6, 9, 11.5, 14 | pink blossom | Blossom plum |
| Flame Garden | 24,23.5 | 5.5, 8, 10, 12 | red and orange | Flame orange |
| Moon Garden | 17,-31 | 6, 9, 11.5, 14 | teal willow | Moon pear |
| Star Garden | -21,28 | 6, 9, 11.5, 14 | golden, round | Star lemon |

- **Rules.** Food to the next size: 10, 30, 80. A piece is worth the square root of its price over three, at least 1. The big button gives the cheapest raw food first and never a cooked meal. From the second size a tree bears fruit every ten minutes. Food and timers are in `src/land/grow.ts`.
- **What it does.** Creatures keep a metre off the land, and one whose home it reaches moves out (`safe-zone.ts` `ownGround`). Wild trees and rocks on it are gone. Decorations may stand there, 1.2 m from the border and 2.4 m from the tree.
- **The save** holds size, food and the time of the last picking for each tree (`src/land-save.ts`, field `land`). A size never goes down, so a decoration on the land is never lost.
- **The story** leads every save to its first seed (`l.plant`) and, once Sprout is home, to the first feeding (`l.grow`). Nothing waits for them: whoever leaves the seed alone still plays the rest.
- **Loading.** `src/land/` and `land.glb` come after Start: at once for a player with land, else on the way out of the village or after 12 seconds. A land is three draws, its tree one or two more. It is shown in solo play on the player's own home world only.
- **Tasty creatures.** The crab is a lobster now, the boar a steamed bun, the cactus a pineapple. Ids, strength and places are the same; each also drops the food it looks like.

### Tree houses and neighbours

A giant tree can get a house, and then somebody lives there. Rules and tables are in `src/land/homes.ts`, the neighbours' walk and looks in `src/land/folk.ts`.

| Land | Neighbour | The house needs (and 5 of the tree's fruit) | Presents at heart 1 and 5 |
|---|---|---|---|
| Blossom Garden | Hazel, a squirrel | 6 leather | Forest totem, Fruit tree |
| Flame Garden | Flint, a fox | 6 cactus spines | Lava lamp, Music box |
| Moon Garden | Pebble, an otter | 6 sap | Giant seashell, Coral aquarium |
| Star Garden | Button, a rabbit | 6 steamed buns, for the builders | Giant teddy, Rainbow arch |

- **A wish a day.** Each neighbour wishes for one food a day (never one the garden cannot grow yet, never the same two days running). Granting it gives a heart and one and a half times the market price. Five hearts at most; nothing is lost by staying away.
- **What friendship brings.** Heart 1 a present, heart 3 a basket (fruit piles up to six pickings), heart 5 lanterns on the house and a big present.
- **The save** adds `h` to a tree: hearts and the day of the last granted wish. A house is never lost.
- **The story** asks for a house (`l.home`) only while a giant tree stands there. Nothing waits for it.
- **Cost.** The house is part of the tree's piece of scenery: two draws. A neighbour is seven small draws, a blob and a balloon, only within 26 m. `land-homes.glb` (67 KB) loads when a tree is fully grown.

## Living creatures

The 60 creatures of the ten planets, the nine titans and the Vault's fifteen are no longer stiff parts pushed over the ground.

- **Shape.** Each is sculpted as one smooth body (`art/blender/kit/sculpt.py` and the four `creatures_*.py`): volumes melted together, one mesh, colours in the corners, up to 36 bones. One draw a creature, and one for its ink.
- **Feet.** `src/creatures/gait.ts` holds every standing foot on its spot in the world and lifts it when the body has gone on; `rig.ts` finds the knees. A standing foot moves less than 4 mm (`tests/creature-gait.test.ts`).
- **Body language.** `moves.ts`: bites, swipes, rams, pinches and stings with a wind-up that can be read, a limp when hurt, eyes that follow you, sleep for a calm guardian. The rules and numbers of the fights are unchanged: the same dice give the same results as before.
- **Colour.** Creatures that vanished into their ground were painted anew; `tests/planet-palette.test.ts` keeps the contrast.
- **Speed.** Posing 26 creatures costs under 0.1 ms. The round also found waste that was older: shared materials whose shader was looked up again 14 to 19 times a frame (`src/draw-kinds.ts`), a river drawn twice, a page searched for dialogs 18 times a frame. A frame now takes less time than before.
- **Crowds.** Rescue Call's raiders walk with a baked stride (`herd.ts`): a kind is one draw, however many come, and the stride follows the ground they cover.

Next, not built: beds and buildings on the land, and new seeds further out when a guardian is calm.

## People

Pepper, Sprout and Barley were recoloured explorers; now each has a body, clothes and three faces of their own, and the explorer's four heads were sculpted anew.

- **Bodies.** `art/blender/kit/people.py` says what each looks like, `sculpt_people.py` melts it together. `people.glb` holds the explorer's tree of parts three times, so poses, hats and outfits fit as on the explorer. A friend the player has dressed up at the mirror keeps that look.
- **Faces.** `mood-calm`, `mood-worry` and `mood-joy` lie in the file; `personKit(who, mood)` bakes one of them into the head. `src/story/moods.ts` says how a friend feels in each scene, and by line where the mood turns.
- **Telling.** While a friend's words are on the talk bar (`world.story.speaker`), the friend comes up to the explorer at home, both turn to each other, and it talks with its hands (`tell` in `friend-crew.ts`).
- **Under other clothes** an apron or a skirt is pulled in (`avatar` in `world.ts`), or it would show through.

## The first garden

A new game starts with four beds, so that the first minute has one clear job. The first harvest wakes the next two, and the saved fence the last three: nine, as before. Every older save keeps all of its beds.

## The cottage

`src/house-upgrades.ts` has the rules, `src/features/cottage.ts` the words and the card. Seven pieces of furniture have five levels; a level makes a rest a little stronger, longer or sooner ready. Eight small secrets of the people who lived here are found one after the other. In a new game five pieces wait under a dust sheet; using one uncovers it.

## The guardians' own attacks

Each home guardian has one attack nobody else has, and it is open for a moment afterwards: the Treant's roots (then it is stuck), King Bear's headlong run (dizzy when it misses), the Crocodile King's dive (belly flop) and the Mushroom King's three bounces (squashed). Names, times and marks are in `src/signature-rules.ts`, the run of an attack in `signature-attacks.ts` (page and server step the same one), the looks in `signature-world.ts`. Until they have loaded, a guardian uses the shared attack they replace. `promo/fight-sim.mts` compares the damage: no fight may get harder.

## The Practice Yard

Outside the north gate. Four exercises, one for each skill; whoever would rather spend energy can still raise a skill in the old way.

| Exercise | Trains |
|---|---|
| Jumping jacks | Petal Gale |
| High knees | Breeze Step |
| Squats | Root Quake |
| Push-ups | The weapon's special |

- **A round** is twenty beats: a ring closes, a press on the beat (button, Space or a game pad) makes the explorer do the exercise. Nothing is lost by a miss.
- **With the camera** the player does the exercise, and a movement where the bubbles are is the press. `src/practice/motion.ts` compares small pictures (48 x 36) on the device; nothing is stored or sent, and the camera stops with the round. Without a camera the round goes on with the button.
- **What it pays** is in `src/practice-rules.ts`, for page and server: points into the skill's bar (20, 50, 100, 180, 280 for the levels 1 to 5), double for the first three rounds of a day, and warm muscles (+10% attack for three minutes).
- **Loading.** `src/practice/` is a chunk of its own, asked for 15 seconds after Start or on the way out of the village; `yard.glb` has 46 KB.

## Phases

| Phase | Result |
|---|---|
| 0 | three.js r188, same look and speed |
| 1 | The road to Sprout: map data, river, bridge, winding road, the hollow, a real minimap |
| 2 | The ember goes out, and bring Sprout home |
| 3 | The canyon, bear, farmer, side guardians and the feast |
| 4 | Clean-up: smaller code and download, documents brought up to date |
| 5 | Your own land: seeds, four kinds of trees, the ground round them, tasty creatures |
| 6 | Tree houses and four neighbours with a wish a day |
| 7 | Living creatures: new shapes, feet that hold the ground, body language, faster frames; then the titans, the Vault and the raiders |
| 8 | The night-light: a story through all nine worlds, Nib, Wick and Bo, a book, two films and an ending |

Not part of this work, and open: online play with the story (it runs in solo play only).
