import { ITEMS, canonicalItem, type ItemId, type PlanetId } from './content.ts';
import { DEFAULT_LOOK, toLook, type LookId } from './looks.ts';

/**
 * Rescued friends' saved state (FRIENDS-CONTRACT.md). Kept apart from friends.ts, which needs model.ts, so model.ts can
 * parse it without an import cycle (the helper-state.ts pattern). Saves from before the rescue have no `friends` and no
 * `bosses`: both parse as empty, so nobody is rescued and every cage starts locked.
 */
export type FriendId = 'sprout' | 'clover' | 'pepper';
export type FriendRole = 'garden' | 'farm' | 'cook';
export type FriendSlot = 'hat' | 'outfit' | 'boots' | 'pet' | 'weapon';
export interface Friend {
  id: FriendId; role: FriendRole;
  rescuedAt: number;
  /** Gear the player gave this friend: the same slot keys and item ids as SaveState.gear (no disguise). */
  gear: Partial<Record<FriendSlot, ItemId>>;
  /** The friend's own look from the mirror's builder (friend-looks.ts); missing = the default. */
  look?: LookId;
  /** False while the friend still follows the explorer home; true once it has reached the village and its post. */
  home?: boolean;
  /** The per-friend pause: a paused friend stands at its post and touches nothing. */
  paused?: boolean;
  /** Asked to work through a daily rest until this time (ms). */
  callUntil?: number;
  /** Gear follows the borrowing rule (ab819d1: the item stays in the bag). Missing on friends from older saves, whose given gear left the bag: parseSave hands those items back once (model.ts). */
  borrowed?: true;
  /** The farmer only feeds animals when the player turns this on (off by default, like the pen robot's autoFeed). */
  autoFeed?: boolean;
  /** Jobs done since the rescue (growth.ts counts them); older saves start from today's count. */
  jobs?: number;
  /** Growth stage reached (0 = half the explorer's height, 1 = 0.75, 2 = 0.8). It never goes back. */
  grown?: number;
  /** Work done "today" (UTC day number `day`), for the status line. */
  day?: number; done?: number;
  /** Of today's work, the jobs that counted toward growth (growth.ts GROWTH_JOBS_PER_DAY caps it). */
  grew?: number;
  /** The cook's odd items waiting for a partner (0 or 1 per item), so "half, rounded down" holds across batches. */
  carry?: Record<string, number>;
  /** The cook's share of farm products set aside for a dish (they stay in the bag until the dish is made). */
  pot?: Record<string, number>;
}
export const FRIEND_IDS: readonly FriendId[] = ['sprout', 'clover', 'pepper'];
/** Shirt (`tint`) and hair colours: each differs from every explorer colour (model.ts COLORS) and the hero's brown hair, and none
 * is grass green, so a half-size friend still reads against the meadow: a lemon-and-ginger gardener, a rust-and-blond farmer, a chef in white. */
export const FRIENDS: Record<FriendId, { name: string; role: FriendRole; tint: string; hair: string }> = {
  sprout: { name: 'Sprout', role: 'garden', tint: '#ffe14d', hair: '#ff8c42' },
  clover: { name: 'Barley', role: 'farm', tint: '#d98a4e', hair: '#f2c14e' },
  pepper: { name: 'Pepper', role: 'cook', tint: '#f6f1e7', hair: '#2d2a44' },
};
/** The look a helper starts with: small (half the explorer's height) when freed, growing up with the days and jobs (growth.ts). */
export const HELPER_LOOK = 'girl-chibi-none-bare' as const;
/** Where each prisoner is kept: next to which boss on which planet (friends.ts explains the choices). */
export const CAGES: Record<FriendId, { planet: PlanetId; boss: string }> = {
  sprout: { planet: 'home', boss: 'treant' },
  clover: { planet: 'home', boss: 'bear' },
  pepper: { planet: 'toy', boss: 'robot' },
};
export const FRIEND_SLOTS: readonly FriendSlot[] = ['hat', 'outfit', 'boots', 'pet', 'weapon'];
/** The friend slot an item goes in (its own SaveState.gear slot); disguises and non-gear are not for friends. */
export function friendSlot(raw: ItemId): FriendSlot | null {
  const slot = ITEMS[canonicalItem(raw)]?.slot;
  return slot && (FRIEND_SLOTS as readonly string[]).includes(slot) && !ITEMS[canonicalItem(raw)].penned ? slot as FriendSlot : null; // the guard dog stays yours (pet-slots.ts)
}

/** A defeated boss as `planet:type`; called by model.ts grantDefeat (offline and on the server alike). */
export function noteBossDefeat(s: { planet: PlanetId; bosses?: string[] }, type: string) {
  const key = `${s.planet}:${type}`; s.bosses ??= [];
  if (!s.bosses.includes(key) && s.bosses.length < 64) s.bosses.push(key);
}
export function parseBosses(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((v): v is string => typeof v === 'string' && /^[a-z]+:[a-z_]+$/.test(v)))].slice(0, 64) : [];
}
const count = (raw: unknown, max: number) => typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0 ? Math.min(raw, max) : 0;
function smallCounts(raw: unknown, max: number) {
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw))
    for (const [k, v] of Object.entries(raw).slice(0, 32)) { const id = canonicalItem(k), n = count(v, max); if (n && Object.hasOwn(ITEMS, id)) out[id] = n; }
  return out;
}
/** Validates saved friends (or a visitor's copy); unknown ids, duplicates and bad gear are dropped. */
export function parseFriends(raw: unknown): Friend[] {
  if (!Array.isArray(raw)) return [];
  const out: Friend[] = [];
  for (const v of raw.slice(0, 8)) {
    if (!v || typeof v !== 'object') continue;
    const r = v as Record<string, unknown>, id = r.id as FriendId;
    if (!FRIEND_IDS.includes(id) || out.some(f => f.id === id)) continue;
    const f: Friend = { id, role: FRIENDS[id].role, rescuedAt: Number.isFinite(r.rescuedAt) ? r.rescuedAt as number : 0, gear: {}, home: r.home === true, paused: r.paused === true };
    if (r.autoFeed === true) f.autoFeed = true;
    if (r.borrowed === true) f.borrowed = true;
    if (typeof r.callUntil === 'number' && Number.isFinite(r.callUntil)) f.callUntil = r.callUntil;
    const look = toLook(r.look); if (look && look !== DEFAULT_LOOK) f.look = look; // a visitor's copy too; parseSave also checks the owner owns it
    if (r.gear && typeof r.gear === 'object' && !Array.isArray(r.gear))
      for (const [slot, item] of Object.entries(r.gear)) if (typeof item === 'string' && friendSlot(item) === slot) f.gear[slot as FriendSlot] = canonicalItem(item);
    const day = count(r.day, 1e7); if (day) { f.day = day; f.done = count(r.done, 1e6); const grew = count(r.grew, 1e6); if (grew) f.grew = grew; }
    // Growth (growth.ts): saves from before it have no counter, so they start from today's work.
    const jobs = r.jobs === undefined ? f.done ?? 0 : count(r.jobs, 1e9); if (jobs) f.jobs = jobs;
    const grown = count(r.grown, 2); if (grown) f.grown = grown;
    if (id === 'pepper') { f.carry = smallCounts(r.carry, 1); f.pot = smallCounts(r.pot, 3); }
    out.push(f);
  }
  return out;
}
