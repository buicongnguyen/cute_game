/**
 * Which places of the home world are warm: in full colour for good instead of deep blue dusk (docs/REDESIGN.md).
 * Pure and import-free (types only), worked out from facts every save already has, so a warm place never needs a flag of
 * its own and no old save loses one:
 * - the village after the first harvest (the welcome is settled then; saves from before the welcome count as settled);
 * - a region once its guardian was beaten or the friend it held is free (older saves have no list of beaten bosses);
 * - everything for a save at story step 21 or later.
 */
import type { FriendId } from './friends-state.ts';

export type Region = 'forest' | 'canyon' | 'swamp' | 'meadow';
export type HomePlace = 'village' | Region;
export type GuardianId = 'treant' | 'bear' | 'croc' | 'mushking';
export const REGIONS: readonly Region[] = ['forest', 'canyon', 'swamp', 'meadow'];
/** The boss that keeps each region cold (its creature type), and whom it holds. */
export const GUARDIANS: Readonly<Record<Region, { boss: GuardianId; friend?: FriendId }>> = {
  forest: { boss: 'treant', friend: 'sprout' }, canyon: { boss: 'bear', friend: 'clover' }, swamp: { boss: 'croc' }, meadow: { boss: 'mushking' },
};
export const WARM_STORY_INDEX = 21;

/** The facts read; SaveState fits. */
export interface WarmSave {
  welcome?: string;
  counters: { harvests: number };
  progression: { story: { index: number } };
  friends?: readonly { id: string }[];
  bosses?: readonly string[];
  tale?: { settled: readonly string[] };
}
export const veteran = (s: WarmSave) => s.progression.story.index >= WARM_STORY_INDEX;
/** The guardian was beaten at least once, or the friend it held is free. */
export function guardianSettled(s: WarmSave, boss: string): boolean {
  const friend = Object.values(GUARDIANS).find(g => g.boss === boss)?.friend;
  return !!s.tale?.settled.includes(boss) || !!s.bosses?.includes(`home:${boss}`) || !!friend && !!s.friends?.some(f => f.id === friend);
}
export function isWarm(s: WarmSave, place: HomePlace): boolean {
  if (veteran(s)) return true;
  return place === 'village' ? s.welcome !== 'pending' || s.counters.harvests > 0 : guardianSettled(s, GUARDIANS[place].boss);
}
export const warmPlaces = (s: WarmSave): Record<HomePlace, boolean> => ({ village: isWarm(s, 'village'), forest: isWarm(s, 'forest'), canyon: isWarm(s, 'canyon'), swamp: isWarm(s, 'swamp'), meadow: isWarm(s, 'meadow') });
