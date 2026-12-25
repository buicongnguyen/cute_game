/**
 * How the four guardians of the home world behave in solo play (docs/REDESIGN.md). Everything here makes a fight easier or
 * leaves it as it was: online, in the modes and on other planets the answer is always today's boss ('wild').
 */
import type { SaveState } from '../model.ts';
import { newTale } from '../tale-save.ts';
import { GUARDIANS, guardianSettled, type GuardianId } from '../warmth.ts';

export interface FightPlace { /** In an online room, or an online account. */ online: boolean; /** Flag Rush, the Vault, Rescue Call. */ mode?: boolean }
const BOSSES = Object.values(GUARDIANS).map(g => g.boss);
export const isGuardian = (type: string | undefined): type is GuardianId => BOSSES.includes(type as GuardianId);
const applies = (s: SaveState, type: string | undefined, at: FightPlace): type is GuardianId => isGuardian(type) && s.planet === 'home' && !at.online && !at.mode;

/** The gift of a meal: the guardian starts the fight with this part of its health. */
export const GIFTS = { treant: { deed: 'c1.soup', share: .85 }, bear: { deed: 'c2.cake', share: .7 } } as const;
export const gifted = (s: SaveState, type: string) => Object.hasOwn(GIFTS, type) && !!s.tale?.done.includes(GIFTS[type as keyof typeof GIFTS].deed);
/** However often the player fell, a guardian keeps at least this much, so there is still a fight to win. */
export const LEAST_LEFT = .1;

/** 'cold': a story fight. 'calm': stands there in peace. 'rematch': a friendly fight the player asked for. 'wild': as before the story. */
export type GuardianMode = 'wild' | 'cold' | 'calm' | 'rematch';
/** `rematch`: the player asked this guardian for one and it is not over (kept by the page, never saved: a reload finds it calm). */
export function guardianMode(s: SaveState, type: string | undefined, at: FightPlace, rematch = false): GuardianMode {
  if (!applies(s, type, at)) return 'wild';
  return guardianSettled(s, type) ? rematch ? 'rematch' : 'calm' : 'cold';
}
/** Only a wild boss comes back by itself 90 s after its defeat. */
export const respawns = (mode: GuardianMode) => mode === 'wild';
/**
 * The part of its full health a guardian starts with, and heals back to when it walks home; 1 = as before. The simplest use:
 * multiply its maxHp by this after each world.build (every rule about "full health" then keeps working) and draw the boss
 * bar that much shorter, so the player sees what the meal and the last try did.
 */
export function restingShare(s: SaveState, type: string | undefined, at: FightPlace): number {
  if (guardianMode(s, type, at) !== 'cold') return 1;
  return Math.min(1, s.tale?.hurt[type!] ?? 1, gifted(s, type!) ? GIFTS[type as keyof typeof GIFTS].share : 1);
}
/**
 * The player was beaten by (or beside) this guardian, which has `share` of its full health left (with a shortened maxHp:
 * hp / maxHp x restingShare): the damage stays. True when it was noted.
 */
export function keepDamage(s: SaveState, type: string | undefined, share: number, at: FightPlace): boolean {
  if (guardianMode(s, type, at) !== 'cold' || !(share > 0 && share < restingShare(s, type, at))) return false;
  (s.tale ??= newTale()).hurt[type!] = Math.max(LEAST_LEFT, Math.round(share * 100) / 100); return true;
}
/** A rematch pays like any boss, so it can be asked for no faster than the boss used to come back. */
export const REMATCH_WAIT_MS = 90_000;
export const rematchReady = (endedAt: number | undefined, now: number) => endedAt === undefined || now - endedAt >= REMATCH_WAIT_MS;
