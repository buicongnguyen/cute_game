/**
 * The story as data: one deed at a time, each with a permanent id, a person, a place and a reason (docs/REDESIGN.md).
 * To add a chapter: add its deeds to DEEDS, its words to lines.ts and features-vi/story.ts, its scenes to scenes.ts.
 * An id never changes and is never used again: saves keep it (SaveState.tale.done).
 *
 * Pure rules, solo play only, loaded after Start. Only types come from the start code; what the rules need of it (EXP,
 * items) is handed in as TaleHost. The 29 old counters (content.ts STORY_STEPS) are not touched and keep paying.
 */
import type { SaveState } from '../model.ts';
import { newTale, parseTale, type TaleSave } from '../tale-save.ts';
import { GUARDIANS, guardianSettled, isWarm, veteran, type GuardianId, type Region } from '../warmth.ts';
import type { PlanetId } from '../content.ts';
import type { PageId } from './book.ts';
import { SCENES } from './scenes.ts';

/** In the order they are told: a planet between the lands at home. */
export type Chapter = 'prologue' | 'forest' | 'toy' | 'canyon' | 'candy' | 'swamp' | 'jungle' | 'meadow' | 'ice' | 'feast' | 'ocean' | 'lava' | 'cloud' | 'shadow' | 'morning';
/** Who gives the deed (portrait and name). */
export type Speaker = 'story' | 'pepper' | 'sprout' | 'clover' | 'nib' | 'wick' | 'bo' | GuardianId;
export type Meal = 'soup' | 'honeycake';
export type Goal =
  | { harvests: number } | { kills: number } | { weapon: true }
  /** Ranks bought at the wishing crystal, all four kinds together; from level `or` on the player is strong enough without. */
  | { ranks: number; or: number }
  /** Talking to this friend while the deed is the current one. */
  | { talk: 'pepper' } | { visit: StoryPlace } | { meal: Meal }
  | { calm: Region } | { home: 'sprout' | 'clover' }
  /** A tree of the player's own land has reached this size (land-save.ts): 1 is planted. */
  | { land: number }
  /** A house stands in a giant tree. */
  | { house: true }
  /** A page of the keeper's book has been picked up (book.ts); at home, or on the deed's planet. */
  | { find: PageId }
  /** The explorer stands on this planet. */
  | { fly: PlanetId }
  /** A boss of the deed's planet, beaten since the story landed there. */
  | { beat: string }
  /** The small thief: run down so many times, or found and talked to. */
  | { catch: number } | { meet: 'nib' | 'wick' }
  /** The light is back in the giant's hand. */
  | { light: true };
export interface Deed {
  id: string; chapter: Chapter; speaker: Speaker; /** 'away': on the deed's planet. */ place: StoryPlace | 'away'; planet?: PlanetId;
  title: string;
  /** What the tracker counts: "0/1 Find Sprout". */
  goal: string;
  reason: string;
  finish: Goal;
  /** Finishing this one also finishes everything before it in its chapter: whoever beats the Treant first needs no soup. */
  sweeps?: true;
  /** Energy; a share of the EXP the level needs (counted at level 12 at most); potions. */
  reward: readonly [energy: number, xpShare: number, potions?: number];
  /** A thing to keep, on top. */
  gift?: string;
}
export const CROPS_FOR_MEAL = 3;

/** The places of the story (docs/REDESIGN.md, the layout table). Ids are those of src/maps/home.ts. */
export const STORY_PLACES = {
  village: { x: 0, z: 0, r: 18 },
  'wood-camp': { x: -68, z: -24, r: 8 },
  'sprout-hollow': { x: -98, z: 11, r: 13 },
  'farmer-cart': { x: 60, z: -38, r: 8 },
  'bear-den': { x: 104, z: -64, r: 14 },
  'croc-lagoon': { x: 9, z: -110, r: 13 },
  'mushroom-court': { x: -32, z: 103, r: 13 },
} as const;
export type StoryPlace = keyof typeof STORY_PLACES;

export const DEEDS: readonly Deed[] = [
  { id: 'p.ember', chapter: 'prologue', speaker: 'story', place: 'village', title: 'Warm the stone hand', goal: 'Harvest a crop', reason: 'The Ember wakes up for things that grow.', finish: { harvests: 1 }, reward: [40, .3] },
  { id: 'p.weapon', chapter: 'prologue', speaker: 'pepper', place: 'village', title: 'Something to hold', goal: 'Equip a weapon', reason: 'The wilds are cold, and cold things bite.', finish: { weapon: true }, reward: [60, .3, 2] },
  { id: 'p.gate', chapter: 'prologue', speaker: 'pepper', place: 'village', title: 'Save the fence', goal: 'Chase creatures', reason: 'They are nibbling the fence, and it is our only fence.', finish: { kills: 3 }, sweeps: true, reward: [80, .4] },
  { id: 'p.soot', chapter: 'prologue', speaker: 'pepper', place: 'village', title: 'Sooty footprints', goal: 'Follow the soot', reason: 'Small, black and barefoot. Not one of ours.', finish: { find: 'page-1' }, reward: [80, .3] },
  { id: 'l.plant', chapter: 'prologue', speaker: 'pepper', place: 'village', title: 'Ground of your own', goal: 'Plant the seed', reason: 'A glowing seed waits outside the gate.', finish: { land: 1 }, reward: [80, .3] },

  { id: 'c1.pepper', chapter: 'forest', speaker: 'pepper', place: 'village', title: 'Talk to Pepper', goal: 'Talk to Pepper', reason: 'She keeps looking at the west gate.', finish: { talk: 'pepper' }, reward: [40, .2] },
  { id: 'c1.camp', chapter: 'forest', speaker: 'pepper', place: 'wood-camp', title: 'Follow small footprints', goal: 'Find Sprout', reason: "Sprout went west, to the Woodcutter's Camp.", finish: { visit: 'wood-camp' }, reward: [60, .4, 3] },
  { id: 'c1.strong', chapter: 'forest', speaker: 'pepper', place: 'village', title: 'Get stronger', goal: 'Crystal upgrades', reason: 'The village savings are for exactly this.', finish: { ranks: 10, or: 10 }, reward: [100, .4] },
  { id: 'c1.soup', chapter: 'forest', speaker: 'pepper', place: 'village', title: 'Make warm soup', goal: 'Crops for Pepper', reason: 'A tree with warm soup inside fights more gently.', finish: { meal: 'soup' }, reward: [60, .3] },
  { id: 'c1.treant', chapter: 'forest', speaker: 'sprout', place: 'sprout-hollow', title: 'Calm the Ancient Treant', goal: 'Calm the Treant', reason: 'It is not angry. It is freezing.', finish: { calm: 'forest' }, sweeps: true, reward: [250, .5] },
  { id: 'c1.home', chapter: 'forest', speaker: 'sprout', place: 'sprout-hollow', title: 'Bring Sprout home', goal: 'Bring Sprout home', reason: 'Open her cage and walk back to the village.', finish: { home: 'sprout' }, sweeps: true, reward: [300, .5] },
  { id: 'l.grow', chapter: 'forest', speaker: 'sprout', place: 'village', title: 'A hungry tree', goal: 'Feed the tree', reason: 'The bigger the tree, the more land is yours.', finish: { land: 2 }, reward: [120, .3] },
  { id: 'l.home', chapter: 'forest', speaker: 'pepper', place: 'village', title: 'A door in the tree', goal: 'Build a treehouse', reason: 'Somebody small is looking for a home.', finish: { house: true }, reward: [90, .4] },

  { id: 't1.fly', chapter: 'toy', speaker: 'sprout', place: 'away', planet: 'toy', title: "The old keeper's rocket", goal: 'Fly there', reason: 'The footprints end at the rocket.', finish: { fly: 'toy' }, reward: [80, .3] },
  { id: 't1.page', chapter: 'toy', speaker: 'sprout', place: 'away', planet: 'toy', title: 'A torn page', goal: 'Find the page', reason: 'Something white is stuck under a toy block.', finish: { find: 'page-2' }, reward: [80, .3] },
  { id: 't1.nib', chapter: 'toy', speaker: 'sprout', place: 'away', planet: 'toy', title: 'Stop, thief!', goal: 'Catch the thief', reason: 'Two big eyes are watching you from behind a block.', finish: { catch: 3 }, reward: [150, .4] },
  { id: 't1.robot', chapter: 'toy', speaker: 'nib', place: 'away', planet: 'toy', title: 'Wind up the robot', goal: 'Calm the robot', reason: 'Somebody took the lamp out of its chest.', finish: { beat: 'robot' }, reward: [250, .5] },

  { id: 'c2.pepper', chapter: 'canyon', speaker: 'pepper', place: 'village', title: 'The empty chair', goal: 'Talk to Pepper', reason: 'Somebody is still missing at the table.', finish: { talk: 'pepper' }, reward: [50, .2] },
  { id: 'c2.cart', chapter: 'canyon', speaker: 'pepper', place: 'farmer-cart', title: 'Follow the cart tracks', goal: 'Find Barley', reason: 'Barley took the cart east, into the canyon.', finish: { visit: 'farmer-cart' }, reward: [80, .3, 3] },
  { id: 'c2.cake', chapter: 'canyon', speaker: 'pepper', place: 'village', title: 'Bake a honey cake', goal: 'Crops for Pepper', reason: 'A full bear is a slow bear.', finish: { meal: 'honeycake' }, reward: [80, .3] },
  // Measured with promo/fight-sim.mts at level 7, wood sword and cake: a player who never dodges falls 3 times (8 without these ranks), one who does wins the first try.
  { id: 'c2.strong', chapter: 'canyon', speaker: 'pepper', place: 'village', title: 'Bigger than a bear', goal: 'Crystal upgrades', reason: 'King Bear is stronger than the big tree was.', finish: { ranks: 25, or: 14 }, reward: [150, .4, 3] },
  { id: 'c2.bear', chapter: 'canyon', speaker: 'clover', place: 'bear-den', title: 'Calm King Bear', goal: 'Calm King Bear', reason: 'He has been too cold to sleep all winter.', finish: { calm: 'canyon' }, sweeps: true, reward: [350, .5] },
  { id: 'c2.home', chapter: 'canyon', speaker: 'clover', place: 'bear-den', title: 'Bring Barley home', goal: 'Bring Barley home', reason: 'Open her cage and walk back to the village.', finish: { home: 'clover' }, sweeps: true, reward: [400, .5] },

  { id: 'k1.fly', chapter: 'candy', speaker: 'clover', place: 'away', planet: 'candy', title: 'The pink planet', goal: 'Fly there', reason: 'Somebody there turns the lights on and off.', finish: { fly: 'candy' }, reward: [80, .3] },
  { id: 'k1.page', chapter: 'candy', speaker: 'clover', place: 'away', planet: 'candy', title: 'Wrapped in foil', goal: 'Find the page', reason: 'A page from the old book is stuck to a lollipop.', finish: { find: 'page-3' }, reward: [80, .3] },
  { id: 'k1.cake', chapter: 'candy', speaker: 'clover', place: 'away', planet: 'candy', title: 'A birthday without a candle', goal: 'Calm the cake', reason: 'His candle was stolen in the middle of the wish.', finish: { beat: 'cake' }, reward: [300, .5] },
  { id: 'k1.nib', chapter: 'candy', speaker: 'sprout', place: 'away', planet: 'candy', title: 'A very full thief', goal: 'Find the thief', reason: 'Somebody behind a gumdrop is groaning.', finish: { meet: 'nib' }, reward: [200, .4] },

  { id: 's.croc', chapter: 'swamp', speaker: 'sprout', place: 'croc-lagoon', title: 'Warm the swamp', goal: 'Calm the big croc', reason: 'Something big is sulking in the cold lagoon.', finish: { calm: 'swamp' }, reward: [300, .4] },
  { id: 'j1.fly', chapter: 'jungle', speaker: 'sprout', place: 'away', planet: 'jungle', title: 'Who waters the jungle?', goal: 'Fly there', reason: "Wick's next page must be there.", finish: { fly: 'jungle' }, reward: [80, .3] },
  { id: 'j1.page', chapter: 'jungle', speaker: 'nib', place: 'away', planet: 'jungle', title: 'Behind the big leaf', goal: 'Find the page', reason: 'Nib can smell old paper. It smells of soup.', finish: { find: 'page-4' }, reward: [80, .3] },
  { id: 'j1.gorilla', chapter: 'jungle', speaker: 'nib', place: 'away', planet: 'jungle', title: 'The king of the pot', goal: 'Calm the gorilla', reason: 'Nib took his firefly jar. Nib is very sorry.', finish: { beat: 'gorilla' }, reward: [300, .5] },

  { id: 's.mushking', chapter: 'meadow', speaker: 'clover', place: 'mushroom-court', title: 'Warm the meadow', goal: 'Calm the big hat', reason: 'He pulled his hat down and talks to nobody.', finish: { calm: 'meadow' }, reward: [300, .4] },

  { id: 'i1.fly', chapter: 'ice', speaker: 'clover', place: 'away', planet: 'ice', title: 'Through the ice', goal: 'Fly there', reason: 'If there is an edge, there is an outside.', finish: { fly: 'ice' }, reward: [80, .3] },
  { id: 'i1.page', chapter: 'ice', speaker: 'nib', place: 'away', planet: 'ice', title: 'Frost flowers', goal: 'Find the page', reason: 'Paper in the ice! It is not Nib\'s. This time.', finish: { find: 'page-5' }, reward: [80, .3] },
  { id: 'i1.yeti', chapter: 'ice', speaker: 'nib', place: 'away', planet: 'ice', title: 'A nose on the glass', goal: 'Calm the yeti', reason: 'He keeps breathing on the glass. He wants to see too.', finish: { beat: 'yeti' }, reward: [350, .5] },

  { id: 'f.feast', chapter: 'feast', speaker: 'pepper', place: 'village', title: 'The feast', goal: 'Join the table', reason: 'All four lands are warm, and the soup is ready.', finish: { talk: 'pepper' }, reward: [1000, .5], gift: 'hat_lantern' },

  { id: 'o1.fly', chapter: 'ocean', speaker: 'nib', place: 'away', planet: 'ocean', title: 'The big water', goal: 'Fly there', reason: 'Wick went there to think.', finish: { fly: 'ocean' }, reward: [80, .3] },
  { id: 'o1.page', chapter: 'ocean', speaker: 'nib', place: 'away', planet: 'ocean', title: 'Half a thought', goal: 'Find the page', reason: 'Wick writes best with wet feet.', finish: { find: 'page-6' }, reward: [80, .3] },
  { id: 'o1.leviathan', chapter: 'ocean', speaker: 'nib', place: 'away', planet: 'ocean', title: 'The lamp in the deep', goal: 'Calm the deep one', reason: 'It has been looking for its light since Tuesday.', finish: { beat: 'leviathan' }, reward: [350, .5] },

  { id: 'v1.fly', chapter: 'lava', speaker: 'clover', place: 'away', planet: 'lava', title: 'The hot planet', goal: 'Fly there', reason: 'One page is still missing from the middle.', finish: { fly: 'lava' }, reward: [80, .3] },
  { id: 'v1.page', chapter: 'lava', speaker: 'nib', place: 'away', planet: 'lava', title: 'The missing page', goal: 'Find the page', reason: 'Nib will wait over here. Far over here.', finish: { find: 'page-7' }, reward: [80, .3] },
  { id: 'v1.golem', chapter: 'lava', speaker: 'nib', place: 'away', planet: 'lava', title: 'Keep the stove on', goal: 'Calm the golem', reason: 'His fire is the last warm thing in the room.', finish: { beat: 'golem' }, reward: [400, .5] },

  { id: 'w1.fly', chapter: 'cloud', speaker: 'sprout', place: 'away', planet: 'cloud', title: 'Somebody is counting', goal: 'Fly there', reason: 'He counts to twelve and starts again.', finish: { fly: 'cloud' }, reward: [80, .3] },
  { id: 'w1.page', chapter: 'cloud', speaker: 'nib', place: 'away', planet: 'cloud', title: 'The last page', goal: 'Find the page', reason: 'After this one the book is empty.', finish: { find: 'page-8' }, reward: [80, .3] },
  { id: 'w1.phoenix', chapter: 'cloud', speaker: 'nib', place: 'away', planet: 'cloud', title: 'A feather that glows', goal: 'Calm the phoenix', reason: 'It lights the sky for everyone. It only forgot how.', finish: { beat: 'phoenix' }, reward: [400, .5] },

  { id: 'd1.fly', chapter: 'shadow', speaker: 'nib', place: 'away', planet: 'shadow', title: 'Under the bed', goal: 'Fly there', reason: 'Wick went down there, and never came back up.', finish: { fly: 'shadow' }, reward: [80, .3] },
  { id: 'd1.wick', chapter: 'shadow', speaker: 'nib', place: 'away', planet: 'shadow', title: 'A light that went out', goal: 'Find Wick', reason: 'An old man with a red scarf is sitting in the dark.', finish: { meet: 'wick' }, reward: [300, .5] },
  { id: 'd1.lord', chapter: 'shadow', speaker: 'wick', place: 'away', planet: 'shadow', title: 'The one who lives here', goal: 'Calm the shadow', reason: 'It counts in the dark, and it is always one short.', finish: { beat: 'shadowlord' }, reward: [500, .5] },

  { id: 'm.light', chapter: 'morning', speaker: 'pepper', place: 'village', title: 'Good morning', goal: 'Return the light', reason: 'Everybody is here. Everybody is holding hands.', finish: { light: true }, reward: [1500, .5, 5] },
];
export const CHAPTER_NAMES: Record<Chapter, string> = {
  prologue: 'The Ember goes out', forest: 'Find Sprout', toy: 'Stop, thief!', canyon: 'The hungry bear', candy: "Somebody's sweets", swamp: 'Cold corners', jungle: 'The green pot', meadow: 'Cold corners', ice: 'The frosty window',
  feast: 'The feast', ocean: 'The yellow duck', lava: 'The missing page', cloud: 'Somebody is counting', shadow: 'Under the bed', morning: 'Good morning',
};
/** The tracker after the last deed. */
export const ENDING = { title: 'A garden is never finished', reason: 'Titans, the Vault and hungry trees are waiting. And tonight he dreams again.' } as const;
/** Told only after everything before it; the lands at home may be warmed in any order. */
const strict = (d: Deed) => !!d.planet || d.chapter === 'feast' || d.chapter === 'morning';
/** The level the deed's planet lets nobody land below (content.ts PLANETS; handed in, so that these rules need no start code). */
let landing: (planet: PlanetId) => number = () => 1;
export const landingLevels = (of: (planet: PlanetId) => number) => { landing = of; };
/** The level a deed waits for, or 0. */
export const waitsFor = (s: SaveState, d: Deed) => d.planet && s.level < landing(d.planet) ? landing(d.planet) : 0;
/** What `beat` notes: this boss of this planet was beaten in the story. */
export const beaten = (planet: string, boss: string) => `beat:${planet}:${boss}`;

/**
 * A chapter can be played once every place of its deeds is on the map (maps/home.ts): until then the tracker ends with
 * "More roads will open", and what the player did there early is paid when it opens. The feast waits for all of them.
 */
let onMap: ReadonlySet<string> | null = null;
export const placesOnMap = (ids: Iterable<string> | null) => { onMap = ids && new Set([...ids, 'village', 'away']); };
export const chapterOpen = (c: Chapter): boolean => !onMap || (c === 'feast' ? DEEDS : DEEDS.filter(d => d.chapter === c)).every(d => onMap!.has(d.place));
const taleOf = (s: SaveState): TaleSave => s.tale ??= newTale();
const add = (list: string[], id: string) => { if (!list.includes(id)) list.push(id); };
const ranks = (s: SaveState) => s.attackUp + s.healthUp + s.defenseUp + s.critUp;

/** How far a deed is: `crops` is how many the player can hand to Pepper, for the two meal deeds. */
export function deedProgress(s: SaveState, deed: Deed, crops = 0): { have: number; need: number; complete: boolean } {
  const f = deed.finish, notes = s.tale?.notes ?? [];
  const of = (have: number, need = 1) => ({ have: Math.min(have, need), need, complete: have >= need });
  if ('harvests' in f) return of(s.counters.harvests, f.harvests);
  if ('kills' in f) return of(s.counters.kills, f.kills);
  if ('weapon' in f) return of(Number(!!s.gear.weapon));
  if ('ranks' in f) return of(s.level >= f.or ? f.ranks : ranks(s), f.ranks);
  if ('talk' in f) return of(Number(notes.includes(`talk:${deed.id}`)));
  if ('visit' in f) return of(Number(notes.includes(`visit:${f.visit}`)));
  if ('meal' in f) return notes.includes(`meal:${f.meal}`) ? of(CROPS_FOR_MEAL, CROPS_FOR_MEAL) : { ...of(crops, CROPS_FOR_MEAL), complete: false };
  if ('calm' in f) return of(Number(guardianSettled(s, GUARDIANS[f.calm].boss)));
  if ('land' in f) return of(Number(Object.values(s.land ?? {}).some(tree => tree.n >= f.land)));
  if ('house' in f) return of(Number(Object.values(s.land ?? {}).some(tree => tree.h)));
  if ('find' in f) return of(Number(notes.includes(f.find)));
  if ('fly' in f) return of(Number(s.planet === f.fly));
  if ('beat' in f) return of(Number(notes.includes(beaten(deed.planet!, f.beat))));
  if ('catch' in f) return of(notes.filter(n => n.startsWith('caught:')).length, f.catch);
  if ('meet' in f) return of(Number(notes.includes(`meet:${f.meet}`)));
  if ('light' in f) return of(Number(notes.includes('light')));
  return of(Number(!!s.friends?.some(x => x.id === f.home && x.home)));
}
const isDone = (s: SaveState, id: string) => !!s.tale?.done.includes(id);
/** The deeds of the player's own land lead, but nothing waits for them: whoever leaves the seed alone still plays the story. */
const ofLand = (d: Deed) => 'land' in d.finish || 'house' in d.finish;
/** A house needs a giant tree: until one stands there, this deed is not asked for. */
const possible = (s: SaveState, d: Deed) => !('house' in d.finish) || Object.values(s.land ?? {}).some(tree => tree.n > 3);
/**
 * The deed on the tracker: the first one not finished. A planet that needs a higher level is passed over while a land at
 * home still has something to do. null once the story is told (ENDING).
 */
export function currentDeed(s: SaveState, land = true): Deed | null {
  let later: Deed | null = null;
  for (const d of DEEDS) {
    if (isDone(s, d.id) || !chapterOpen(d.chapter)) continue;
    if (ofLand(d)) { if (land && possible(s, d)) return d; continue; }
    if (later && strict(d)) continue;
    if (!waitsFor(s, d)) return d;
    later ??= d;
  }
  return later;
}
/** What everybody in the story waits for: the same without the land. Whatever acts (a talk, a page, a place at the table) asks for this one. */
export const storyDeed = (s: SaveState) => currentDeed(s, false);
/** The deed that leads (tracker, pointer, journal): the land's comes first, but not while the explorer stands on the story's planet. */
export function leadDeed(s: SaveState): Deed | null { const story = storyDeed(s); return story?.planet && story.planet === s.planet ? story : currentDeed(s); }
export interface TrackerView { title: string; reason: string; goal?: string; /** Untranslated parts: "0/1" and the goal. */ count?: string; have: number; need: number; deed: string | null; speaker: Speaker }
/** What the main tracker shows: `${count} ${t(goal)}` is "0/1 Find Sprout". */
export function trackerView(s: SaveState, crops = 0): TrackerView {
  const d = leadDeed(s);
  if (!d) return { ...ENDING, have: 1, need: 1, deed: null, speaker: 'story' };
  const p = deedProgress(s, d, crops);
  return { title: d.title, reason: d.reason, goal: d.goal, count: `${p.have}/${p.need}`, have: p.have, need: p.need, deed: d.id, speaker: d.speaker };
}

/** Where the pointer leads: a thing of the world (world.ts entity kinds, a friend, a boss, a cage), or the backpack. */
export type DeedTarget = { kind: 'plot' | 'shop' | 'critter' | 'upgrade' | 'bag' | 'hand' | 'tree' } /* On a planet, or on the way there; `foe`: a boss of that planet. */ | { kind: 'rocket' | 'page' | 'nib' | 'wick' } | { kind: 'foe'; id: string } | { kind: 'friend' | 'cage'; id: 'pepper' | 'sprout' | 'clover' } | { kind: 'boss'; id: GuardianId } | { kind: 'place'; id: StoryPlace };
export function deedTarget(s: SaveState, deed: Deed, ownsWeapon = false, crops = CROPS_FOR_MEAL): DeedTarget & { x: number; z: number } {
  const f = deed.finish, at = deed.place === 'away' ? { x: 0, z: 0 } : STORY_PLACES[deed.place], to = (t: DeedTarget, p: { x: number; z: number } = at) => ({ ...t, x: p.x, z: p.z });
  if (waitsFor(s, deed)) return to({ kind: 'critter' }); // a stronger explorer first
  if (deed.planet && s.planet !== deed.planet || !deed.planet && s.planet !== 'home') return to({ kind: 'rocket' });
  if ('find' in f) return to({ kind: 'page' });
  if ('beat' in f) return to({ kind: 'foe', id: f.beat });
  if ('catch' in f) return to({ kind: 'nib' });
  if ('meet' in f) return to({ kind: f.meet });
  if ('light' in f) return to({ kind: 'hand' });
  if ('harvests' in f) return to({ kind: 'plot' });
  if ('kills' in f) return to({ kind: 'critter' });
  if ('weapon' in f) return to({ kind: ownsWeapon ? 'bag' : 'shop' });
  if ('ranks' in f) return to({ kind: 'upgrade' });
  if ('meal' in f && crops < CROPS_FOR_MEAL) return to({ kind: 'plot' }); // nothing to cook yet: the garden first
  // A save from before the welcome may have no Pepper yet: the stone hand takes her place.
  if ('talk' in f || 'meal' in f) return to(s.friends?.some(x => x.id === 'pepper') ? { kind: 'friend', id: 'pepper' } : { kind: 'hand' });
  if ('visit' in f) return to({ kind: 'place', id: f.visit });
  if ('calm' in f) return to({ kind: 'boss', id: GUARDIANS[f.calm].boss });
  if (ofLand(deed)) return to({ kind: 'tree' });
  // The cage first; once she follows, the way home.
  return 'home' in f && s.friends?.some(x => x.id === f.home) ? to({ kind: 'place', id: 'village' }, STORY_PLACES.village) : to({ kind: 'cage', id: (f as { home: 'sprout' | 'clover' }).home });
}

/** What the rules need of the game (model.ts gainXp, xpNeeded, stowItem). */
export interface TaleHost {
  gainXp(s: SaveState, amount: number): unknown;
  xpNeeded(level: number): number;
  give(s: SaveState, id: string, count: number): unknown;
}
export interface DeedDone { deed: Deed; energy: number; xp: number; potions: number; /** Taken along by a later deed: it has no scene of its own. */ swept?: true }

/** What the save already shows as finished; the soot, the planets, the feast and the morning are always still to come. */
function shown(s: SaveState): Set<string> {
  const done = new Set<string>(), old = veteran(s);
  const played = s.level >= 5 || old || !!s.friends?.some(f => f.id !== 'pepper') || !!s.bosses?.length;
  for (const d of DEEDS) {
    const f = d.finish;
    const known = strict(d) || 'find' in f ? false : ofLand(d) ? deedProgress(s, d).complete : d.chapter === 'prologue' ? played || deedProgress(s, d).complete
      : 'calm' in f ? guardianSettled(s, GUARDIANS[f.calm].boss) || old && !GUARDIANS[f.calm].friend
      // A veteran's lands are warm: the way there is long known, but a friend still in a cage still has to come home.
      : 'home' in f ? deedProgress(s, d).complete : old;
    if (!known) continue;
    done.add(d.id); if (d.sweeps) for (const e of DEEDS) { if (e.id === d.id) break; if (e.chapter === d.chapter) done.add(e.id); }
  }
  return done;
}
/**
 * Makes sure the save has its story record: call once when the save comes into play. A save from before the story (or with
 * an unreadable record) is filled from its own facts, without paying again for what it did long ago. True when that was a
 * save somebody already played: it gets the one "what changed" scene (scenes.ts) and none of the old ones.
 * `kept` is this browser's own copy of the record (keepTale): it gives back what a save written over by an older build lost.
 */
export function openTale(s: SaveState, kept: string | null = null): boolean {
  if (s.tale) return false;
  const tale = taleOf(s), done = shown(s);
  tale.done = DEEDS.filter(d => done.has(d.id)).map(d => d.id);
  tale.seen = SCENES.filter(x => done.has(x.deed) && !x.film).map(x => x.id);
  settle(s);
  if (giveBack(s, kept)) return false;
  return s.counters.harvests > 0 || s.level > 1 || !!s.friends?.length;
}
/**
 * A copy of the record under a key of its own, which builds from before the story never touch. The save guard already keeps
 * them from writing over a newer save, except when the device's clock was set back while an old tab stayed open. Store
 * `keepTale(state)` under `taleKey(activeKey())` whenever the record changed, and hand it to openTale.
 */
export const taleKey = (saveKey: string) => `${saveKey}-tale`;
export const keepTale = (s: SaveState) => JSON.stringify({ name: s.name, tale: s.tale });
/**
 * Puts the copy's own facts into a record just filled from the save. A guardian beaten or a friend brought home is not taken
 * from it: when the save lost that, the fight has to be won again, or the cage would stay locked for ever.
 */
function giveBack(s: SaveState, kept: string | null): boolean {
  if (!kept || !s.counters.harvests) return false; // nothing played: a new story, not a lost one
  let copy: { name?: unknown; tale?: unknown } | null; try { copy = JSON.parse(kept); } catch { return false; }
  const old = parseTale(copy?.tale), tale = taleOf(s); if (!old || copy!.name !== s.name) return false;
  for (const x of old.notes) add(tale.notes, x);
  for (const x of old.seen) add(tale.seen, x);
  tale.choices = { ...old.choices, ...tale.choices };
  for (const [boss, share] of Object.entries(old.hurt)) if (!tale.settled.includes(boss)) tale.hurt[boss] = share;
  const had = new Set([...tale.done, ...old.done.filter(id => { const f = DEEDS.find(d => d.id === id)?.finish; return f && !('calm' in f || 'home' in f); })]);
  // A guardian or a friend the save has lost has to be won back first: what was told only after them is told again.
  let gap = false; tale.done = DEEDS.filter(d => { const keep = had.has(d.id) && !(gap && strict(d)); if (!keep && ('calm' in d.finish || 'home' in d.finish)) gap = true; return keep; }).map(d => d.id);
  return true;
}
/** Keeps a beaten guardian on the list of calm ones, and forgets its wounds. */
function settle(s: SaveState) {
  const tale = taleOf(s);
  for (const { boss } of Object.values(GUARDIANS)) if (guardianSettled(s, boss)) { add(tale.settled, boss); delete tale.hurt[boss]; }
}

/** The player stands here: notes a story place on the first visit and returns it, else null. */
export function visit(s: SaveState, x: number, z: number): StoryPlace | null {
  if (s.planet !== 'home') return null;
  for (const id of Object.keys(STORY_PLACES) as StoryPlace[]) {
    const p = STORY_PLACES[id]; if (id === 'village' || (x - p.x) ** 2 + (z - p.z) ** 2 > p.r * p.r) continue;
    const note = `visit:${id}`, notes = taleOf(s).notes; if (notes.includes(note)) return null;
    notes.push(note); return id;
  }
  return null;
}
/** Talked to a friend, or used the stone hand (`'hand'` always works: Pepper may be on her break, or not found yet). True when the current deed was waiting for it. */
export function talk(s: SaveState, to: string): boolean {
  const d = storyDeed(s); if (!d || !('talk' in d.finish) || d.finish.talk !== to && to !== 'hand') return false;
  add(taleOf(s).notes, `talk:${d.id}`); return true;
}
/** The meal Pepper can make now; she needs no kitchen level (Hard opens the kitchen late). */
export function mealWanted(s: SaveState): Meal | null { const f = storyDeed(s)?.finish; return f && 'meal' in f ? f.meal : null; }
/** A crop this near to ripe (ms) is worth waiting for; the stone hand makes slow ones this quick, so often per meal. */
export const SOON_MS = 45_000;
const WARM_MS = 20_000, WARM_TIMES = 3;
const ripeIn = (p: SaveState['plots'][number], now: number) => p.crop ? p.plantedAt + (p.growDuration ?? Infinity) - now : Infinity;
/** Beds that are ripe or will be in a moment. */
export const soonRipe = (s: SaveState, now: number) => s.plots.reduce((n, p) => n + Number(ripeIn(p, now) < SOON_MS), 0);
/**
 * Pepper waits for crops and every bed that could give one holds a slow one (Sprout plants star fruit: 13 minutes): the
 * stone hand warms as many as the pot lacks. Returns those beds.
 */
export function warmBeds(s: SaveState, crops: number, now: number): number[] {
  const meal = mealWanted(s), lacks = CROPS_FOR_MEAL - crops - soonRipe(s, now); if (!meal || lacks <= 0) return [];
  const slow = s.plots.flatMap((p, i) => p.crop && ripeIn(p, now) >= SOON_MS ? [i] : []); if (slow.length < lacks) return []; // there is a bed to plant first
  const notes = taleOf(s).notes, times = notes.filter(n => n.startsWith(`warm:${meal}`)).length; if (times >= WARM_TIMES) return [];
  notes.push(`warm:${meal}:${times}`);
  const beds = slow.sort((a, b) => ripeIn(s.plots[a], now) - ripeIn(s.plots[b], now)).slice(0, lacks); for (const i of beds) s.plots[i].growDuration = Math.max(1, now - s.plots[i].plantedAt + WARM_MS);
  return beds;
}
/** Pepper cooks the meal of the current deed from any CROPS_FOR_MEAL crops: `stock` lists what may be used, cheapest first. */
export function makeMeal(s: SaveState, stock: readonly { id: string; count: number }[], take: (id: string, count: number) => boolean): Meal | null {
  const meal = mealWanted(s); if (!meal || stock.reduce((n, x) => n + x.count, 0) < CROPS_FOR_MEAL) return null;
  let left = CROPS_FOR_MEAL;
  for (const { id, count } of stock) { const n = Math.min(left, count); if (n > 0 && take(id, n)) left -= n; if (!left) break; }
  if (left) return null;
  add(taleOf(s).notes, `meal:${meal}`); return meal;
}
/** Remembers a choice for good. The first answer stays. */
export function choose(s: SaveState, question: string, answer: string) { return taleOf(s).choices[question] ??= answer; }

/** The deeds whose time has come, in the order they finish. Changes nothing: call it at the HUD tick, and `advance` when it finds some. */
export function due(s: SaveState): { deed: Deed; swept?: true }[] {
  const out: { deed: Deed; swept?: true }[] = [], open = (id: string) => !isDone(s, id) && !out.some(x => x.deed.id === id);
  const waiting = new Set<Chapter>(); // chapters whose first open deed is not finished yet
  for (const d of DEEDS) {
    if (isDone(s, d.id)) continue;
    if (ofLand(d)) { if (deedProgress(s, d).complete) out.push({ deed: d }); continue; }
    if (!chapterOpen(d.chapter) || strict(d) && [...waiting].some(c => c !== d.chapter)) { waiting.add(d.chapter); continue; }
    // The fence waits for the Ember: Pepper, who speaks for it, only comes to a warm hand.
    if (waiting.has(d.chapter) && (!d.sweeps || d.id === 'p.gate' && open('p.ember')) || !deedProgress(s, d).complete) { waiting.add(d.chapter); continue; }
    if (d.sweeps) { for (const e of DEEDS) { if (e === d) break; if (e.chapter === d.chapter && open(e.id)) out.push({ deed: e, swept: true }); } waiting.delete(d.chapter); }
    out.push({ deed: d });
  }
  return out;
}
/**
 * Finishes every deed whose time has come and pays it. Within a chapter deeds finish in order, except that a deed that
 * `sweeps` takes the earlier ones along; the lands at home may be warmed in any order.
 */
export function advance(s: SaveState, host: TaleHost): DeedDone[] {
  const tale = taleOf(s);
  settle(s);
  return due(s).map(({ deed, swept }) => {
    const [energy, share, potions = 0] = deed.reward, xp = Math.round(host.xpNeeded(Math.min(s.level, 12)) * share);
    tale.done.push(deed.id);
    if (Number.isSafeInteger(s.energy + energy)) s.energy += energy;
    host.gainXp(s, xp); if (potions) host.give(s, 'potion', potions); if (deed.gift) host.give(s, deed.gift, 1);
    return { deed, energy, xp, potions, ...(swept && { swept }) };
  });
}
/** Warm lands and lamps for the Journal's first page. */
export const landsWarm = (s: SaveState) => (Object.keys(GUARDIANS) as Region[]).filter(r => isWarm(s, r)).length;
