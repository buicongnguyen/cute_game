import { ITEMS, CROPS, canonicalItem, type ItemId, type Inventory } from './content.ts';
import { addItem, canAddAll, noteFull, delivering, gainXp, pantry, pantryIds, usePantry, type SaveState } from './model.ts';
import { gameHours } from './farm-clock.ts';
import { syncDogPet } from './pet-slots.ts';
import { recordEvent } from './progression.ts';
import { newFarmHelper, parseFarmHelper, type FarmHelperState } from './farm-helper-state.ts';
import { animalPrice, productPace, kitchenOpen, sellPrice, PRODUCT_PACE } from './difficulty.ts';

/** Livestock production uses the offline farm clock; aging uses two real hours. */
export type AnimalKind = 'chicken' | 'duck' | 'cow' | 'pig' | 'goat' | 'goose' | 'dog';
export type LivestockKind = Exclude<AnimalKind, 'dog'>;
export interface Animal {
  uid: number;
  kind: AnimalKind;
  /** When it arrived as a chick or calf (moved earlier when fed while young). */
  bornAt: number;
  /** Arrival time never changes when fed. Optional only for legacy in-memory animals; saves always fill it. */
  acquiredAt?: number;
  /** Start of the product cycle under way: set to the moment it grows up when bought, moved by feeding and collecting. */
  cycleAt: number;
  /** Fed while young / during the current product cycle (one feed each). */
  fedYoung?: boolean;
  fed?: boolean;
  /** Breed (coat colour) index into BREEDS[kind]: picked once at purchase, kept for life (the young wear it too). */
  coat?: number;
  /** Versioned independently from the save so an old ready product is never discarded. */
  timerVersion?: 2;
  legacyFirstCycleMs?: number;
  /** Stable release point; wandering never changes the nearby species-pen bonus. */
  home?: { x: number; z: number };
  pen?: boolean;
  /** Product-interval multiplier fixed at purchase (difficulty.ts productPace: 1.5 on Normal/Hard); missing = 1. */
  pace?: number;
}
export interface FarmState { animals: Animal[]; nextId: number; penLevel: number; /** The pen has been built (a marked plot until then). */ built: boolean; speciesPens?: Partial<Record<AnimalKind, { x: number; z: number }>>; helper?: FarmHelperState }
export interface AnimalDef {
  name: string; baby: string; icon: string; babyIcon: string; level: number; price: number;
  growMs: number; productMs: number; product: ItemId; xp: number; cap: number; capStep: number;
}
export const ANIMALS: Record<AnimalKind, AnimalDef> = {
  chicken: { name: 'Chicken', baby: 'Chick', icon: '🐔', babyIcon: '🐤', level: 2, price: 25, growMs: 60_000, productMs: gameHours(2), product: 'egg', xp: 5, cap: 4, capStep: 3 },
  cow: { name: 'Cow', baby: 'Calf', icon: '🐄', babyIcon: '🐮', level: 5, price: 70, growMs: 120_000, productMs: gameHours(4), product: 'milk', xp: 10, cap: 2, capStep: 4 },
  duck: { name: 'Duck', baby: 'Duckling', icon: '🦆', babyIcon: '🐥', level: 3, price: 220, growMs: 90_000, productMs: gameHours(3), product: 'duck_egg', xp: 8, cap: 4, capStep: 3 },
  pig: { name: 'Pink pig', baby: 'Piglet', icon: '🐖', babyIcon: '🐷', level: 6, price: 380, growMs: 120_000, productMs: gameHours(6), product: 'truffle', xp: 18, cap: 4, capStep: 3 },
  goat: { name: 'Goat', baby: 'Kid', icon: '🐐', babyIcon: '🐐', level: 4, price: 300, growMs: 100_000, productMs: gameHours(5), product: 'goat_milk', xp: 12, cap: 3, capStep: 3 },
  goose: { name: 'Goose', baby: 'Gosling', icon: '🪿', babyIcon: '🐥', level: 4, price: 260, growMs: 100_000, productMs: gameHours(4), product: 'goose_egg', xp: 10, cap: 3, capStep: 3 },
  dog: { name: 'Garden guard dog', baby: 'Garden guard dog', icon: '🐕', babyIcon: '🐕', level: 3, price: 450, growMs: 0, productMs: 0, product: 'guard', xp: 0, cap: 1, capStep: 0 },
};
export const ANIMAL_KINDS = Object.keys(ANIMALS) as AnimalKind[];
/** Coat breeds per kind (index = Animal.coat); farm-view.ts holds the matching colours. */
export const BREEDS: Record<AnimalKind, readonly string[]> = {
  chicken: ['White Leghorn', 'Rhode Island Red', 'Black Australorp', 'Speckled Sussex', 'Buff Orpington'],
  cow: ['Holstein', 'Jersey', 'Red and white', 'Black Angus', 'Highland'],
  duck: ['Pekin', 'Mallard', 'Khaki Campbell'],
  pig: ['Pink pig', 'Spotted pig', 'Ginger pig'],
  goat: ['Saanen', 'Toggenburg', 'Alpine'],
  goose: ['White goose', 'Grey goose', 'Brown goose'],
  dog: ['Golden guardian', 'Black and tan guardian', 'White guardian'],
};
/** A stable breed: a hash of the animal's id and arrival second, so a purchase always gets the same coat. */
export function coatPick(kind: AnimalKind, uid: number, at = 0) {
  let h = (Math.imul(uid | 0, 0x9e3779b1) ^ Math.imul(Math.floor(at / 1000) | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  return h % BREEDS[kind].length;
}
/** The animal's breed index; a missing or bad one falls back to the id's stable pick. */
export function coatOf(a: Pick<Animal, 'kind' | 'uid' | 'coat'>) { const n = BREEDS[a.kind].length, c = a.coat; return typeof c === 'number' && Number.isInteger(c) && c >= 0 && c < n ? c : coatPick(a.kind, a.uid); }
/** A crop given as feed halves the time the animal still needs to grow up or to make its next product. */
export const FEED_SHARE = .5;
/** Each kind has its own cap; the two upgrades reach 10 chickens and 10 cows. */
export const MAX_ANIMALS_PER_KIND = 10;
/** Wall-clock time from arrival until an animal becomes collectible meat. */
export const ANIMAL_LIFESPAN_MS = 2 * 60 * 60 * 1000;
/** Energy for each pen expansion (+3 chickens and +4 cows each). */
export const PEN_EXPANSIONS = [140, 280] as const;
export const MAX_PEN_LEVEL = PEN_EXPANSIONS.length;
/**
 * Building the pen: at level 2, when chicks unlock, for 40 energy. That is 1.6 chicks: a real first step (more than a
 * chick, so the pen feels like a purchase) yet well under the first expansion (140), so a new player at level 2 has it
 * after a couple of harvests and the first hen follows soon after.
 */
export const PEN_BUILD = { level: 2, price: 40 } as const;

/**
 * Where the pen stands at home: north of the garden (behind it on screen), on open grass between the storage chest,
 * the well and the west trees, clear of the trails and the fence. hw/hd are the half width (x) and half depth (z) of
 * its sandy floor, which keeps garden beds off; the open side faces the garden (south).
 */
export const PEN = { x: -8.6, z: -5, hw: 3.4, hd: 2.2 } as const;
/**
 * The open farmyard the animals roam, like fish in a pond: an oval around the pen a little wider than its old fence
 * (rx/rz are the half axes, centred on PEN). Only a low fence behind it remains, so nothing hides the animals from the
 * camera; decorations keep out of it, and the animals step around beds and anything else standing in it.
 */
export const YARD = { rx: 4.3, rz: 2.9 } as const;
/** Whether a point lies inside the yard oval grown by `pad` metres. */
export function inYard(x: number, z: number, pad = 0) { return ((x - PEN.x) / (YARD.rx + pad)) ** 2 + ((z - PEN.z) / (YARD.rz + pad)) ** 2 < 1; }
/** Distance from a point to the pen's fence rectangle (0 inside). */
export function penDistance(x: number, z: number) { return Math.hypot(Math.max(0, Math.abs(x - PEN.x) - PEN.hw), Math.max(0, Math.abs(z - PEN.z) - PEN.hd)); }
/** Whether a square of half side `half` centred here keeps `margin` metres off the pen (a path around the fence). */
export function clearOfPen(x: number, z: number, half: number, margin = .5) {
  // North, the yard's back fence stands past the old fence line (farm-view BACK_FENCE_Z, plus its posts).
  const dz = z - PEN.z, depth = dz < 0 ? YARD.rz + .7 : PEN.hd;
  return Math.abs(x - PEN.x) >= PEN.hw + half + margin || Math.abs(dz) >= depth + half + margin;
}

// The products and the kitchen dishes made from them. Buffs follow the cooked foods: a raw product only heals.
const FARM_ITEMS: Record<string, Pick<typeof ITEMS[string], 'name' | 'icon' | 'type' | 'sell' | 'heal' | 'buff' | 'desc'>> = {
  egg: { name: 'Egg', icon: '🥚', type: 'food', sell: 6, heal: 12, desc: 'Laid by your chickens. Sell it, or cook an omelette or pancakes at the kitchen.' },
  milk: { name: 'Milk', icon: '🥛', type: 'food', sell: 14, heal: 20, desc: 'From your cows. Sell it, or make a milkshake, cheese or pancakes at the kitchen.' },
  goat_milk: { name: 'Goat milk', icon: '🥛', type: 'food', sell: 22, heal: 30, desc: 'Creamy milk from your goats. Sell it or use it at the kitchen.' },
  goose_egg: { name: 'Goose egg', icon: '🥚', type: 'food', sell: 32, heal: 42, desc: 'A big goose egg. Collect from geese or sell at the market.' },
  duck_egg: { name: 'Duck egg', icon: '🥚', type: 'food', sell: 25, heal: 35, desc: 'A rich duck egg. Collect from ducks or sell at the market.' },
  truffle: { name: 'Garden truffle', icon: '🍄', type: 'food', sell: 80, heal: 90, buff: { luck: .2, time: 120 }, desc: 'A rare treat unearthed by pigs. Heals 90 and +20% luck for 120s.' },
  guard: { name: 'Garden protection', icon: '🛡️', type: 'effect', sell: 0, desc: 'A guard dog protects ripe crops from visitors. It never becomes meat.' },
  omelette: { name: 'Omelette', icon: '🍳', type: 'food', sell: 18, heal: 40, buff: { def: 10, time: 90 }, desc: 'Two eggs, folded warm. Heals 40 and +10 defense for 90s.' },
  milkshake: { name: 'Milkshake', icon: '🥤', type: 'food', sell: 34, heal: 45, buff: { speed: .25, time: 90 }, desc: 'Cold and frothy. Heals 45 and +25% speed for 90s.' },
  cheese: { name: 'Cheese wheel', icon: '🧀', type: 'food', sell: 50, heal: 70, buff: { regen: 3, time: 120 }, desc: 'Three jugs of milk, aged a little. Heals 70 and +3 HP/s for 120s.' },
  pancake: { name: 'Pancakes', icon: '🥞', type: 'food', sell: 26, heal: 55, buff: { xp: .3, time: 120 }, desc: 'An egg and a jug of milk. Heals 55 and +30% XP for 120s.' },
};
for (const [id, item] of Object.entries(FARM_ITEMS)) if (!Object.hasOwn(ITEMS, id)) ITEMS[id] = { ...item } as typeof ITEMS[string];
export interface Dish { id: ItemId; materials: Inventory }
/** Kitchen recipes that use farm products (free to cook, like roasting). */
export const FARM_DISHES: readonly Dish[] = [
  { id: 'omelette', materials: { egg: 2 } },
  { id: 'pancake', materials: { egg: 1, milk: 1 } },
  { id: 'milkshake', materials: { milk: 2 } },
  { id: 'cheese', materials: { milk: 3 } },
];

export function emptyFarm(): FarmState { return { animals: [], nextId: 1, penLevel: 0, built: false, speciesPens: {}, helper: newFarmHelper() }; }
/** Saves from before the farm have no `farm`: they start with an empty pen. */
export function farmOf(s: SaveState): FarmState { return (s.farm ??= emptyFarm()); }
export function penBuilt(s: SaveState) { return farmOf(s).built === true; }
export type BuildCheck = 'ok' | 'away' | 'level' | 'energy' | 'built';
export function canBuildPen(s: SaveState): BuildCheck {
  if (penBuilt(s)) return 'built';
  if (s.planet !== 'home') return 'away';
  if (s.level < PEN_BUILD.level) return 'level';
  return s.energy < PEN_BUILD.price ? 'energy' : 'ok';
}
/** Builds the pen on its marked plot: the yard, coop and troughs appear and animals can be bought. */
export function buildPen(s: SaveState) { if (canBuildPen(s) !== 'ok') return false; s.energy -= PEN_BUILD.price; farmOf(s).built = true; return true; }
// Leave room for timer additions; corrupt clocks cannot create rewards or consume feed.
/** A stored moment cannot lie further ahead than `ahead` ms from now: the device's clock ran ahead when it was written and is right again, and
 *  nothing may stay frozen until that date. Ten minutes of difference between two clocks are let be (house-activities.ts STAMP_SKEW_MS). */
export const notAfter = (stamp: number, ahead: number, now = Date.now()) => stamp > now + ahead + 600_000 ? now + ahead : stamp;
const MAX_FARM_TIME = Number.MAX_SAFE_INTEGER - ANIMAL_LIFESPAN_MS - 120_000;
function validTime(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_FARM_TIME; }
function arrival(a: Animal) { return a.acquiredAt ?? a.bornAt; }
function validAnimalTime(a: Animal, now: number) {
  return Object.hasOwn(ANIMALS, a.kind) && validTime(now) && validTime(arrival(a)) && now >= arrival(a) &&
    Number.isFinite(a.bornAt) && Math.abs(a.bornAt) <= MAX_FARM_TIME && validTime(a.cycleAt);
}
export function expiresAt(a: Animal) { return a.kind !== 'dog' && validTime(arrival(a)) ? arrival(a) + ANIMAL_LIFESPAN_MS : Infinity; }
export function expired(a: Animal, now = Date.now()) { return validTime(now) && now >= expiresAt(a); }
/** Milliseconds until meat is ready; arrival is independent of the feeding-adjusted growth timer. */
export function lifetimeLeft(a: Animal, now = Date.now()) { return validTime(now) ? Math.max(0, expiresAt(a) - now) : Infinity; }
export function productFor(a: Animal, now = Date.now()): ItemId { return expired(a, now) ? 'meat' : ANIMALS[a.kind].product; }
export function adultAt(a: Animal) { return a.bornAt + ANIMALS[a.kind].growMs; }
export function isAdult(a: Animal, now = Date.now()) { return validAnimalTime(a, now) && now >= adultAt(a); }
/** 0 → 1 while young. */
export function growth(a: Animal, now = Date.now()) { return validAnimalTime(a, now) ? a.kind === 'dog' ? 1 : Math.max(0, Math.min(1, (now - a.bornAt) / ANIMALS[a.kind].growMs)) : 0; }
/** Three products wait freely; a matching nearby pen stores five and makes production 30% faster. */
export function productCapacity(a: Animal) { return a.kind === 'dog' ? 0 : a.pen ? 5 : 3; }
export function productDuration(a: Animal) { return ANIMALS[a.kind].productMs * (a.pen ? .7 : 1) * (a.pace ?? 1); }
/** What an animal costs now (difficulty.ts). */
export const priceOf = (s: SaveState, kind: AnimalKind) => animalPrice(s, kind, ANIMALS[kind].price);
const legacyDuration = (kind: AnimalKind) => kind === 'chicken' ? 40_000 : kind === 'cow' ? 75_000 : ANIMALS[kind].productMs;
function firstDuration(a: Animal) { return a.legacyFirstCycleMs ?? (a.timerVersion === 2 ? productDuration(a) : legacyDuration(a.kind)); }
/** Integer stock, including one meat pickup at end of life. No mutation or repeated offline credit. */
export function productCount(a: Animal, now = Date.now()) {
  if (!validAnimalTime(a, now) || a.kind === 'dog') return 0;
  if (expired(a, now)) return 1;
  return stockAt(a, now);
}
/** Products (eggs, milk...) waiting at time `t`, capped by the stock capacity; 0 while young. */
function stockAt(a: Animal, t: number) {
  if (!isAdult(a, t)) return 0;
  const elapsed = t - a.cycleAt, first = firstDuration(a), duration = productDuration(a);
  if (!(first > 0) || !(duration > 0) || elapsed < first) return 0;
  return Math.min(productCapacity(a), 1 + Math.floor((elapsed - first) / duration));
}
/** An expired animal's products: what it had earned up to its end of life (capped by its stock), collected with its meat. */
export function stockAtExpiry(a: Animal, now = Date.now()) {
  return validAnimalTime(a, now) && a.kind !== 'dog' && expired(a, now) ? stockAt(a, expiresAt(a)) : 0;
}
/** 0 → 1 until the first product; a stockpile keeps its full meter until collected. */
export function productProgress(a: Animal, now = Date.now()) {
  if (!validAnimalTime(a, now) || a.kind === 'dog') return 0;
  return productCount(a, now) ? 1 : isAdult(a, now) ? Math.max(0, Math.min(1, (now - a.cycleAt) / firstDuration(a))) : 0;
}
export function productReady(a: Animal, now = Date.now()) { return productCount(a, now) > 0; }
export function timeLeft(a: Animal, now = Date.now()) {
  if (!validAnimalTime(a, now) || a.kind === 'dog') return Infinity;
  const next = isAdult(a, now) ? a.cycleAt + firstDuration(a) - now : adultAt(a) - now;
  return productReady(a, now) ? 0 : Math.max(0, next);
}
export const SPECIES_PEN_COST: Record<AnimalKind, number> = { chicken: 160, duck: 220, cow: 300, pig: 320, goat: 340, goose: 280, dog: 250 };
function releasePoint(kind: AnimalKind) {
  const i = ANIMAL_KINDS.indexOf(kind); return { x: PEN.x - 2 + i, z: PEN.z + .5 };
}
function nearbyPen(farm: FarmState, a: Animal) {
  const pen = farm.speciesPens?.[a.kind], home = a.home ?? releasePoint(a.kind);
  return !!pen && Number.isFinite(pen.x) && Number.isFinite(pen.z) && Math.hypot(pen.x - home.x, pen.z - home.z) <= 5;
}
export function speciesPenCost(s: SaveState, kind: AnimalKind) {
  return Object.hasOwn(ANIMALS, kind) && !farmOf(s).speciesPens?.[kind] ? SPECIES_PEN_COST[kind] : null;
}
/** Upgrade each species independently, preserving current stock and fractional progress. */
export function buildSpeciesPen(s: SaveState, kind: AnimalKind, now = Date.now()) {
  const cost = speciesPenCost(s, kind);
  if (cost === null || !validTime(now) || s.planet !== 'home' || !penBuilt(s) || s.energy < cost) return false;
  const farm = farmOf(s); s.energy -= cost; (farm.speciesPens ??= {})[kind] = releasePoint(kind);
  for (const a of farm.animals) if (a.kind === kind && nearbyPen(farm, a) && !a.pen) {
    const stock = productCount(a, now), duration = productDuration(a), first = firstDuration(a);
    const elapsed = Math.max(0, now - a.cycleAt), remainder = stock >= productCapacity(a) ? 0 : stock ? (elapsed - first) % duration : Math.min(1, elapsed / first);
    a.pen = true;
    if (kind !== 'dog' && isAdult(a, now) && !expired(a, now)) {
      a.timerVersion = 2; delete a.legacyFirstCycleMs;
      a.cycleAt = now - (stock ? stock * productDuration(a) + remainder * .7 : remainder * productDuration(a));
    }
  }
  return true;
}
export function hasGuardDog(s: SaveState, now = Date.now()) { return farmOf(s).animals.some(a => a.kind === 'dog' && validAnimalTime(a, now)); }
export function guardBiteDamage(s: SaveState, now = Date.now()) { const dog = farmOf(s).animals.find(a => a.kind === 'dog' && validAnimalTime(a, now)); return dog ? nearbyPen(farmOf(s), dog) ? 30 : 18 : 0; }
function capacity(kind: AnimalKind, level: number) {
  const d = ANIMALS[kind], safeLevel = Number.isFinite(level) ? Math.max(0, Math.min(MAX_PEN_LEVEL, Math.floor(level))) : 0;
  return Math.min(MAX_ANIMALS_PER_KIND, d.cap + safeLevel * d.capStep);
}
export function penCapacity(s: SaveState, kind: AnimalKind) { return capacity(kind, farmOf(s).penLevel); }
export function animalCount(s: SaveState, kind: AnimalKind) { return farmOf(s).animals.filter(a => a.kind === kind).length; }
/** The pen holds at most this many animals in all (the guard dog is not counted). */
export const MAX_ANIMALS_TOTAL = 15;
export type BuyCheck = 'ok' | 'away' | 'unbuilt' | 'level' | 'full' | 'energy';
export function canBuyAnimal(s: SaveState, kind: AnimalKind): BuyCheck {
  const d = Object.hasOwn(ANIMALS, kind) ? ANIMALS[kind] : undefined;
  if (!d || s.planet !== 'home') return 'away';
  if (!penBuilt(s)) return 'unbuilt';
  if (s.level < d.level) return 'level';
  if (animalCount(s, kind) >= penCapacity(s, kind)) return 'full';
  if (kind !== 'dog' && farmOf(s).animals.filter(a => a.kind !== 'dog').length >= MAX_ANIMALS_TOTAL) return 'full';
  return s.energy < priceOf(s, kind) ? 'energy' : 'ok';
}
/** Buys a chick or a calf; it arrives young and grows up on its own. */
export function buyAnimal(s: SaveState, kind: AnimalKind, now = Date.now()): Animal | null {
  if (canBuyAnimal(s, kind) !== 'ok' || !validTime(now)) return null;
  const farm = farmOf(s);
  if (!Number.isSafeInteger(farm.nextId) || farm.nextId < 1 || farm.nextId >= Number.MAX_SAFE_INTEGER) return null;
  const a: Animal = { uid: farm.nextId++, kind, bornAt: now, acquiredAt: now, cycleAt: now + ANIMALS[kind].growMs, coat: coatPick(kind, farm.nextId - 1, now), timerVersion: 2, home: releasePoint(kind) };
  a.pen = nearbyPen(farm, a);
  const pace = productPace(s); if (pace !== 1 && kind !== 'dog') a.pace = pace;
  s.energy -= priceOf(s, kind); farm.animals.push(a);
  // The guard dog is also a pet you can bring along (pet-slots.ts): it takes the free pet slot, or waits at its pen.
  if (kind === 'dog') syncDogPet(s);
  return a;
}
/** Cheap, quick crops are animal feed (radish, carrot, pumpkin, mint); fruit trees and seed crops never are. */
export const FEED_MAX_SELL = 30, FEED_MAX_MS = 10 * 60_000;
export const isFeedCrop = (id: ItemId) => Object.hasOwn(CROPS, id) && !CROPS[id].seed && CROPS[id].duration <= FEED_MAX_MS && (ITEMS[id]?.sell ?? Infinity) <= FEED_MAX_SELL;
const cheapest = (s: SaveState, keep: (id: ItemId) => boolean) => {
  // At home the chest counts too (model.ts pantry): the workers store their harvest there while the explorer is out.
  const crops = pantryIds(s).filter(id => Object.hasOwn(CROPS, id) && keep(id));
  crops.sort((a, b) => ITEMS[a].sell - ITEMS[b].sell || a.localeCompare(b));
  return crops[0] ?? null;
};
/** The crop the farm feeds by default: the cheapest feed crop in the bag or, at home, the chest (ties by name), or null. */
export function feedCrop(s: SaveState): ItemId | null { return cheapest(s, isFeedCrop); }
/** The Feed buttons' default: a feed crop only, never a dearer crop (the player may still pick any crop themselves). */
export function playerFeedCrop(s: SaveState): ItemId | null { return feedCrop(s); }
/** What feeding saves, in product value: the share of the cycle it skips times one product's sell. */
export function feedGain(a: Animal, now = Date.now()) {
  const left = timeLeft(a, now), duration = productDuration(a), product = ITEMS[ANIMALS[a.kind].product]?.sell ?? 0;
  return Number.isFinite(left) && duration > 0 ? product * Math.min(1, left * FEED_SHARE / duration) : 0;
}
/** The crop a helper (Clover, the pen robot) would feed this animal: adults only, and only when the time saved is
 * worth at least the crop; else null (selling the crop is better). */
export function autoFeedCrop(s: SaveState, a: Animal, now = Date.now()): ItemId | null {
  const crop = feedCrop(s); if (!crop || !isAdult(a, now) || !canFeed(a, now)) return null;
  return feedGain(a, now) >= ITEMS[crop].sell ? crop : null;
}
/** Feeding this crop to this animal loses energy: the crop sells for more than the time it saves (the Feed confirm). */
export const feedLoses = (s: SaveState, crop: ItemId, a: Animal, now = Date.now()) => sellPrice(s, crop) > feedGain(a, now);
/** The player's Feed buttons: adults only (a young animal's feed brings no product sooner). */
export const playerCanFeed = (a: Animal, now = Date.now()) => isAdult(a, now) && canFeed(a, now);
/** Whether any animal is worth feeding now (the helpers' rule, autoFeedCrop). */
export const worthFeeding = (s: SaveState, now = Date.now()) => farmOf(s).animals.some(a => autoFeedCrop(s, a, now) !== null);
/** Whether this animal would take feed now: once while young, once per product cycle, never while a product waits. */
export function canFeed(a: Animal, now = Date.now()) { return a.kind !== 'dog' && validAnimalTime(a, now) && !expired(a, now) && (isAdult(a, now) ? !a.fed && !productReady(a, now) : !a.fedYoung); }
/** Feeds one crop to an animal; returns the crop used, or null (no such animal, already fed, nothing to feed). */
export function feedAnimal(s: SaveState, uid: number, now = Date.now(), raw?: ItemId): ItemId | null {
  const a = farmOf(s).animals.find(x => x.uid === uid), crop = raw ? canonicalItem(raw) : playerFeedCrop(s);
  if (!a || !crop || !Object.hasOwn(CROPS, crop) || !Number.isFinite(now) || !canFeed(a, now) || !usePantry(s, crop)) return null;
  a.acquiredAt ??= a.bornAt; // Freeze the legacy arrival before feeding changes bornAt.
  const skip = timeLeft(a, now) * FEED_SHARE;
  if (isAdult(a, now)) { a.cycleAt -= skip; a.fed = true; }
  else { a.bornAt -= skip; a.cycleAt -= skip; a.fedYoung = true; }
  return crop;
}
/** Feeds every adult that would take feed while crops last (young ones are skipped); returns how many ate. */
export function feedAll(s: SaveState, now = Date.now(), raw?: ItemId) { let fed = 0; for (const a of farmOf(s).animals) if (playerCanFeed(a, now) && feedAnimal(s, a.uid, now, raw)) fed++; return fed; }
export interface Collected { uid: number; kind: AnimalKind; item: ItemId }
/**
 * Collects waiting products or expired animals as meat, with XP. Meat is granted only on collection, then the
 * expired animal is removed. Failed inventory grants preserve it. Given UID order supports nearest-first collection.
 */
export function collectProducts(s: SaveState, now = Date.now(), uids?: readonly number[]): Collected[] {
  if (s.planet !== 'home' || !validTime(now)) return [];
  const animals = farmOf(s).animals, picked = new Set(uids ?? animals.map(a => a.uid));
  const out: Collected[] = [];
  for (const uid of picked) {
    const a = animals.find(animal => animal.uid === uid);
    if (!a || !productReady(a, now)) continue;
    const item = productFor(a, now);
    const count = productCount(a, now), full = count >= productCapacity(a);
    // At end of life the stock it had earned comes along with the meat; both are granted or neither is.
    const product = ANIMALS[a.kind].product, stock = stockAtExpiry(a, now);
    if (stock && (!Number.isSafeInteger((s.bag[product] || 0) + stock) || !Number.isSafeInteger((s.bag[item] || 0) + count))) continue;
    // Both stacks need room together (storage-slots.ts): a full bag leaves the animal's stock waiting.
    if (!canAddAll(s, { [item]: count, ...(stock ? { [product]: stock } : {}) })) { noteFull(delivering() ? 'chest' : 'bag'); continue; }
    if (!addItem(s, item, count)) continue;
    if (stock) addItem(s, product, stock);
    if (expired(a, now)) {
      // Duplicate requested IDs or malformed in-memory copies can never grant the same animal twice.
      for (let index = animals.length - 1; index >= 0; index--) if (animals[index].uid === uid) animals.splice(index, 1);
    } else { a.cycleAt = full ? now : a.cycleAt + firstDuration(a) + (count - 1) * productDuration(a); a.fed = false; a.timerVersion = 2; delete a.legacyFirstCycleMs; }
    gainXp(s, ANIMALS[a.kind].xp * (count + stock), now);
    for (let i = 0; i < stock; i++) out.push({ uid: a.uid, kind: a.kind, item: product });
    for (let i = 0; i < count; i++) out.push({ uid: a.uid, kind: a.kind, item });
  }
  return out;
}
export function readyAnimals(s: SaveState, now = Date.now()) { return farmOf(s).animals.filter(a => productReady(a, now)); }
export function penExpandCost(s: SaveState) { const level = farmOf(s).penLevel; return level < MAX_PEN_LEVEL ? PEN_EXPANSIONS[level] : null; }
/** Room for three more chickens and four more cows, up to ten of each. */
export function expandPen(s: SaveState) {
  const cost = penExpandCost(s);
  if (cost === null || s.planet !== 'home' || !penBuilt(s) || s.energy < cost) return false;
  s.energy -= cost; farmOf(s).penLevel++; return true;
}
export function canCookDish(s: SaveState, id: ItemId) {
  const dish = FARM_DISHES.find(d => d.id === id);
  return !!dish && s.planet === 'home' && kitchenOpen(s) && Number.isSafeInteger((s.bag[id] || 0) + 1) && canAddAll(s, { [id]: 1 }) && Object.entries(dish.materials).every(([m, n]) => pantry(s, m) >= n!);
}
/** Cooks one farm dish at the kitchen (free, counts as a meal for the journal). */
export function cookDish(s: SaveState, id: ItemId) {
  if (!canCookDish(s, id)) return false;
  for (const [m, n] of Object.entries(FARM_DISHES.find(d => d.id === id)!.materials)) usePantry(s, m, n);
  addItem(s, id); recordEvent(s, 'cook', 1); return true;
}
function count(value: unknown, fallback = 0) { return typeof value === 'number' && Number.isSafeInteger(Math.floor(value)) && value >= 0 ? Math.floor(value) : fallback; }
/** The farm from a save: unknown kinds and bad times are dropped, the pen keeps its caps; missing = an empty pen. */
export function parseFarm(raw: unknown): FarmState {
  const farm = emptyFarm();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return farm;
  const v = raw as Record<string, unknown>;
  farm.helper = parseFarmHelper(v.helper);
  farm.penLevel = Math.min(MAX_PEN_LEVEL, count(v.penLevel));
  if (v.speciesPens && typeof v.speciesPens === 'object') for (const kind of ANIMAL_KINDS) {
    const pen = (v.speciesPens as Record<string, unknown>)[kind] as { x?: unknown; z?: unknown } | undefined;
    if (pen && typeof pen.x === 'number' && typeof pen.z === 'number' && Number.isFinite(pen.x) && Number.isFinite(pen.z) && Math.abs(pen.x) <= 200 && Math.abs(pen.z) <= 200) farm.speciesPens![kind] = { x: pen.x, z: pen.z };
  }
  const seen = new Set<number>(), room: Record<AnimalKind, number> = { chicken: 0, duck: 0, cow: 0, pig: 0, goat: 0, goose: 0, dog: 0 };
  for (const item of Array.isArray(v.animals) ? v.animals : []) {
    if (!item || typeof item !== 'object') continue;
    const a = item as Record<string, unknown>, kind = a.kind as AnimalKind, uid = count(a.uid, -1);
    if (!Object.hasOwn(ANIMALS, kind) || uid < 1 || uid >= Number.MAX_SAFE_INTEGER || seen.has(uid) ||
      typeof a.bornAt !== 'number' || !Number.isFinite(a.bornAt) || Math.abs(a.bornAt) > MAX_FARM_TIME) continue;
    if (room[kind] >= capacity(kind, farm.penLevel)) continue;
    const since = a.acquiredAt === undefined ? a.bornAt : a.acquiredAt; if (!validTime(since)) continue; let bornAt = a.bornAt, acquiredAt = since;
    if (bornAt < acquiredAt - ANIMALS[kind].growMs || bornAt > acquiredAt) continue;
    const cycle = a.cycleAt === undefined ? bornAt + ANIMALS[kind].growMs : a.cycleAt;
    if (!validTime(cycle)) continue; let cycleAt = cycle;
    // Bought while the clock ran ahead: the whole animal moves back. Collected from then: its next product counts from now (a young one's from when it is grown).
    const late = acquiredAt - notAfter(acquiredAt, 0); acquiredAt -= late; bornAt -= late; cycleAt = Math.max(0, cycleAt - late);
    cycleAt = notAfter(cycleAt, Math.max(0, bornAt + ANIMALS[kind].growMs - Date.now()));
    seen.add(uid); room[kind]++;
    // Saves from before breeds get a stable coat from the animal's id (the same one on every load).
    const coat = coatOf({ kind, uid, coat: a.coat as number | undefined });
    const h = a.home as { x?: unknown; z?: unknown } | undefined;
    const home = h && typeof h.x === 'number' && typeof h.z === 'number' && Number.isFinite(h.x) && Number.isFinite(h.z) && Math.abs(h.x) <= 200 && Math.abs(h.z) <= 200 ? { x: h.x, z: h.z } : releasePoint(kind);
    const animal: Animal = { uid, kind, bornAt, acquiredAt, cycleAt, coat, home, timerVersion: 2, ...(a.pace === PRODUCT_PACE ? { pace: PRODUCT_PACE } : {}), ...(a.fedYoung === true ? { fedYoung: true } : {}), ...(a.fed === true ? { fed: true } : {}) };
    // First legacy deadline stays exact; subsequent cycles use the new shared clock, even after reload.
    if (kind !== 'dog') {
      const legacy = a.timerVersion === 2 ? a.legacyFirstCycleMs : legacyDuration(kind);
      if (typeof legacy === 'number' && Number.isFinite(legacy) && legacy > 0 && legacy <= ANIMALS[kind].productMs) animal.legacyFirstCycleMs = legacy;
    }
    animal.pen = nearbyPen(farm, animal); farm.animals.push(animal);
  }
  // Saves from before building: a pen with animals or an expansion was already standing.
  farm.built = v.built === true || farm.animals.length > 0 || farm.penLevel > 0;
  farm.nextId = Math.max(count(v.nextId, 1), 1, ...farm.animals.map(a => a.uid + 1));
  return farm;
}
