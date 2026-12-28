import { ITEMS, canonicalItem, type Inventory, type PlanetId } from './content.ts';
import { looseQuantity } from './pantry.ts';

/**
 * Backpack and chest slots. This game has many kinds of item, so both are roomy: the bag starts with 100 slots and
 * grows by 10 per expansion (5 times, up to 150); the chest starts with 120 and grows by 20 (4 times, up to 200).
 *
 * An inventory is a stack per item id, so a slot is one item id: any number of carrots take one slot and stacks never
 * split. Worn gear sits in its equipment slot, so only the loose copies of an id take a bag slot (pantry.ts
 * looseQuantity). A full bag still takes more of an id it already holds.
 *
 * `fits` is the one capacity check: model.ts addItem asks it for every grant, so every way into the bag (harvest,
 * catches, ground loot, shop, crafting, chest withdrawals, quest rewards...) obeys the same rule. Saves from before the
 * slot limit keep everything: an over-full bag simply takes no new ids until it is below its size again.
 *
 * While a worker's harvest is being delivered to the chest (delivery.ts, actions.ts `intoChest`), the gains pass
 * through the bag on their way, so the check reads the chest's room instead (and counts the ids already on their way).
 */
export const STORAGE = { bag: { base: 100, add: 10, max: 5 }, chest: { base: 120, add: 20, max: 4 } } as const;
export type StorageKind = keyof typeof STORAGE;
export const isStorageKind = (value: unknown): value is StorageKind => value === 'bag' || value === 'chest';
type Holder = { bag: Inventory; chest: Inventory; gear: Partial<Record<string, string>>; planet: string; bagUp?: number; chestUp?: number; settings?: { tester?: boolean } };

/** Expansions bought so far (0..max); bad saved values read as 0 or the cap. */
export function storageLevel(s: Pick<Holder, 'bagUp' | 'chestUp'>, kind: StorageKind) {
  const raw = kind === 'bag' ? s.bagUp : s.chestUp;
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.min(STORAGE[kind].max, Math.floor(raw)) : 0;
}
export const bagCapacity = (s: Pick<Holder, 'bagUp'>) => STORAGE.bag.base + storageLevel(s, 'bag') * STORAGE.bag.add;
export const chestCapacity = (s: Pick<Holder, 'chestUp'>) => STORAGE.chest.base + storageLevel(s, 'chest') * STORAGE.chest.add;
/** Lives at the pen (the guard dog as a pet, pet-slots.ts): listed in the bag but never takes a slot, so it can always be taken off. */
const penned = (id: string) => Object.hasOwn(ITEMS, id) && ITEMS[id].penned === true;
/** Bag slots in use: ids with at least one loose (unworn) copy. */
export const bagSlotsUsed = (s: Holder) => Object.keys(s.bag).filter(id => looseQuantity(s, id) > 0 && !penned(id)).length;
export const chestSlotsUsed = (s: Pick<Holder, 'chest'>) => Object.values(s.chest).filter(n => (n ?? 0) > 0).length;

/**
 * Nine expansions, nine worlds: each pocket of the bag and each board of the chest is made of what one world gives,
 * in the order an explorer reaches them. Soft worlds sew the bag, hard ones build the chest. The world's own mine or
 * its common creatures give most of it, its guardian the rare part.
 */
export type Expansion = { world: PlanetId; energy: number; materials: Inventory };
export const EXPANSIONS: Record<StorageKind, readonly Expansion[]> = {
  bag: [
    { world: 'home', energy: 180, materials: { leather: 9, sap: 5 } },
    { world: 'candy', energy: 370, materials: { sugar: 14, leather: 10, starshard: 1 } },
    { world: 'jungle', energy: 560, materials: { vine: 15, leather: 12, amber: 1 } },
    { world: 'cloud', energy: 760, materials: { feather: 18, leather: 15, thunderstone: 2 } },
    { world: 'shadow', energy: 950, materials: { shadow: 20, moonstone: 2, starshard: 2 } },
  ],
  chest: [
    { world: 'toy', energy: 260, materials: { gear: 10, bone: 8, leather: 6 } },
    { world: 'ice', energy: 540, materials: { icecrystal: 16, gear: 8, starshard: 1 } },
    { world: 'ocean', energy: 830, materials: { coral: 18, icecrystal: 10, pearl: 2 } },
    { world: 'lava', energy: 1140, materials: { obsidian: 16, coral: 10, firecore: 3 } },
  ],
};
export const expansionCost = (kind: StorageKind, level: number): Expansion => EXPANSIONS[kind][level];
/** The next expansion of this storage, or null at its cap. */
export function nextExpansion(s: Holder, kind: StorageKind) {
  const level = storageLevel(s, kind); if (level >= STORAGE[kind].max) return null;
  const size = kind === 'bag' ? bagCapacity(s) : chestCapacity(s);
  return { level, size, next: size + STORAGE[kind].add, ...expansionCost(kind, level) };
}
/** Materials are taken from the backpack, never a worn copy. */
export const hasExpansionMaterials = (s: Holder, materials: Inventory) => Object.entries(materials).every(([id, n]) => looseQuantity(s, id) >= (n ?? 0));

let delivery: Set<string> | null = null;
let full: StorageKind | null = null;
/** Runs `work` with the chest's room as the limit: gains pass through the bag and are moved to the chest afterwards. */
export function intoChest<T>(work: () => T): T { const previous = delivery; delivery = new Set(); try { return work(); } finally { delivery = previous; } }
export const delivering = () => delivery !== null;
/** Which storage refused the last grant (cleared at the start of each action, read when it is refused). */
export const fullNote = () => full;
export const clearFullNote = () => { full = null; };
export const noteFull = (kind: StorageKind) => { full = kind; };

/** Whether every id of `items` fits: ids already held only grow their stack; new ids need free slots. */
export function fits(s: Holder, items: Inventory) {
  if (s.settings?.tester) return true; // tester mode (tester.ts) checks every item at once: no slot limit
  const ids = [...new Set(Object.entries(items).filter(([, n]) => (n ?? 0) > 0).map(([id]) => canonicalItem(id)))];
  if (delivery) { const fresh = ids.filter(id => !((s.chest[id] ?? 0) > 0) && !delivery!.has(id)); return chestSlotsUsed(s) + delivery.size + fresh.length <= chestCapacity(s); }
  const fresh = ids.filter(id => !(looseQuantity(s, id) > 0) && !penned(id)); return !fresh.length || bagSlotsUsed(s) + fresh.length <= bagCapacity(s);
}
/** Records ids granted while delivering to the chest, so each later grant sees the room they will take. */
export function noteDelivered(s: Holder, id: string) { if (delivery && !((s.chest[id] ?? 0) > 0)) delivery.add(id); }
/** Room in the chest for one more of `id`. */
export const chestFits = (s: Pick<Holder, 'chest' | 'chestUp'>, raw: string) => { const id = canonicalItem(raw); return (s.chest[id] ?? 0) > 0 || chestSlotsUsed(s) < chestCapacity(s); };
export const BAG_FULL = 'Your backpack is full. Sell something, store it in the chest, or expand the bag.';
export const CHEST_FULL = 'Your chest is full. Take something out or expand the chest.';
