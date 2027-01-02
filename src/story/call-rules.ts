/**
 * Whoever the player has helped comes when called, in the next big fight (calls.ts shows it). Pure: who can come follows from
 * facts every save already has, so an old save has all its friends at once and nothing new is stored.
 * - A friend of the village (Pepper from the first harvest on, Sprout and Barley once they are freed) comes every REST seconds.
 * - A big one that was calmed comes once in a boss fight, when half of the boss's health is gone.
 * - Once in a boss fight a friend catches the explorer who would fall.
 * Help is a part of the boss's full health, so it is worth the same at every level, can not be bought, never lands the last
 * blow and is at most CALL.cap of one fight: the player wins it. promo/fight-sim.mts plays the fights with and without.
 */
import type { PlanetId } from '../content.ts';
import type { SaveState } from '../model.ts';
import type { FriendId } from '../friends-state.ts';
import { guardianSettled } from '../warmth.ts';
import { GROVES, groveSize } from './grove-rules.ts';

export const CALL = {
  /** Seconds: a boss fight is this old before anybody comes; between two calls; after a call with nobody to fight. */
  first: 3, rest: 25, idle: 5,
  /** The big friend comes from this part of the boss's health on. */
  bigAt: .5,
  /** The most all friends together take of a boss's full health in one fight. */
  cap: .15,
  /** Parts of the explorer's full health: Pepper's soup; being caught. Seconds nothing hurts after either. */
  soup: .35, shield: 3, caught: .3, safe: 1.5,
  /** Parts of a boss's full health: pan, radish, hay, a big friend's blow. */
  pan: .02, radish: .03, hay: .03, slam: .06,
  /** Seconds Barley's bell draws a creature. */
  bell: 5,
  /** Seconds a big friend holds the boss, by how far the place it lives in has grown (grove-rules.ts). */
  hold: [2, 2.3, 2.6, 3],
  /** A friend's blow on an ordinary creature, in the explorer's own attacks. */
  small: 3,
  /** Under this part of the explorer's health Pepper comes first. */
  hungry: .5,
  /** The first time of all Pepper comes by herself: under this health, or under this part of the boss's. */
  burst: { health: .6, boss: .75 },
} as const;

/** How a big friend arrives: out of the sky, running, out of the ground, on the wing. The blow itself is the same for all. */
export type Entrance = 'drop' | 'run' | 'rise' | 'wing';
export interface Big { planet: PlanetId; name: string; icon: string; way: Entrance; colors: readonly string[] }
/** Everybody big who can be calmed, by creature type. Names as in enemy-types.ts. */
export const BIGS: Readonly<Record<string, Big>> = {
  treant: { planet: 'home', name: 'Ancient Treant', icon: '🌳', way: 'drop', colors: ['#ff7ab8', '#8fe06a', '#ffd36b'] },
  bear: { planet: 'home', name: 'King Bear', icon: '🐻', way: 'run', colors: ['#ffb13d', '#ffe066', '#ff7a2b'] },
  croc: { planet: 'home', name: 'Crocodile King', icon: '🐊', way: 'rise', colors: ['#3fe0c0', '#b8fff0', '#ffffff'] },
  mushking: { planet: 'home', name: 'Mushroom King', icon: '🍄', way: 'drop', colors: ['#ff4f86', '#ffd23f', '#ffffff'] },
  robot: { planet: 'toy', name: 'Giant Toy Robot', icon: '🤖', way: 'run', colors: ['#ffd23f', '#ff5a4f', '#4fb8ff'] },
  cake: { planet: 'candy', name: 'Cake King', icon: '🎂', way: 'drop', colors: ['#ff8fc4', '#fff3c4', '#ff4f86'] },
  gorilla: { planet: 'jungle', name: 'Jungle Gorilla', icon: '🦍', way: 'drop', colors: ['#9be15d', '#ffe45a', '#ff9d3d'] },
  yeti: { planet: 'ice', name: 'Snow Yeti', icon: '❄️', way: 'run', colors: ['#ffffff', '#9fe3ff', '#ffd1e2'] },
  leviathan: { planet: 'ocean', name: 'Ocean Leviathan', icon: '🐉', way: 'rise', colors: ['#4fd8ff', '#ffffff', '#ffd36b'] },
  golem: { planet: 'lava', name: 'Magma Golem', icon: '🌋', way: 'drop', colors: ['#ff7a1f', '#ffd23f', '#ff3b3b'] },
  phoenix: { planet: 'cloud', name: 'Thunder Phoenix', icon: '🔥', way: 'wing', colors: ['#ffb13d', '#ff5a2b', '#fff08a'] },
  shadowlord: { planet: 'shadow', name: 'Shadow Lord', icon: '🌙', way: 'wing', colors: ['#c99bff', '#ffe27a', '#ff8fe0'] },
};
export const SMALLS: readonly FriendId[] = ['pepper', 'sprout', 'clover'];

/** The friends of the village who live at home now. */
export const smalls = (s: Pick<SaveState, 'friends'>): FriendId[] => SMALLS.filter(id => s.friends?.some(f => f.id === id && f.home));
/** The big ones calmed so far, the newest last. */
export function bigs(s: SaveState): string[] {
  const won = s.bosses ?? [], at = (type: string) => won.indexOf(`${BIGS[type].planet}:${type}`);
  return Object.keys(BIGS).filter(type => at(type) >= 0 || BIGS[type].planet === 'home' && guardianSettled(s, type)).sort((a, b) => at(a) - at(b));
}
/** Seconds this big friend holds a boss: longer, the further the place it lives in has grown. */
export function holdOf(s: Pick<SaveState, 'tale'>, type: string): number {
  const place = (Object.keys(GROVES) as (keyof typeof GROVES)[]).find(id => GROVES[id].boss === type); return CALL.hold[place ? groveSize(s, place) : 0];
}

/**
 * The turns and waits of one page, in its own seconds. `used`: when each one last came, so the one who has waited longest is
 * next: with every rescue there is more to see and nothing to choose.
 */
export class Turns {
  private now = 0; private free = 0; private used = new Map<string, number>();
  /** The boss fight that is on. */
  fight: { id: string; since: number; taken: number; big: boolean; caught: boolean } | null = null;
  tick(dt: number) { this.now += dt; }
  /** The boss fight now: its creature, or null. All waits end with a fight, and a new one starts with a fresh friend. */
  facing(id: string | null) {
    if (id === (this.fight?.id ?? null)) return;
    this.fight = id ? { id, since: this.now, taken: 0, big: false, caught: false } : null; if (id || this.free - this.now > CALL.idle) this.free = this.now;
  }
  /** Seconds until a small friend can come: 0 is now. */
  get wait() { return Math.max(0, this.free - this.now, this.fight ? this.fight.since + CALL.first - this.now : 0); }
  /** Who of these is next. */
  next(ids: readonly FriendId[], health: number): FriendId | null {
    if (!ids.length) return null; if (health < CALL.hungry && ids.includes('pepper')) return 'pepper';
    return [...ids].sort((a, b) => (this.used.get(a) ?? -1) - (this.used.get(b) ?? -1))[0];
  }
  /** The big friend for the fight that is on: never the boss itself; the newest first, then whoever has waited longest. Null: not now. */
  big(types: readonly string[], boss: string | undefined, left: number): string | null {
    if (!this.fight || this.fight.big || left > CALL.bigAt || this.now - this.fight.since < CALL.first) return null;
    return [...types].reverse().filter(x => x !== boss).sort((a, b) => (this.used.get(a) ?? -1) - (this.used.get(b) ?? -1))[0] ?? null;
  }
  came(id: string, idle = false) {
    if (Object.hasOwn(BIGS, id)) { this.used.set(id, this.now); if (this.fight) this.fight.big = true; return; }
    if (!idle) this.used.set(id, this.now); this.free = this.now + (idle ? CALL.idle : CALL.rest);
  }
  /** True once in a boss fight: a friend catches the explorer. */
  catches() { const f = this.fight; if (!f || f.caught) return false; return f.caught = true; }
  /** What is left for a friend's blow of `share` on a boss with this health: within the cap, and never the last one. */
  blow(share: number, hp: number, maxHp: number) {
    if (!this.fight) return 0; const room = Math.max(0, Math.min(share, CALL.cap - this.fight.taken)), dealt = Math.max(0, Math.min(room * maxHp, hp - 1));
    this.fight.taken += dealt / maxHp; return dealt;
  }
}
