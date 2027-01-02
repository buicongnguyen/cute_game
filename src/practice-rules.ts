/**
 * The Practice Yard outside the north gate: four exercises, one for each fighting skill. A round of twenty beats fills that
 * skill's bar, and a full bar raises the skill a level for nothing: the same levels the upgrade bench sells (upgrades.ts),
 * never more of them. Pure rules, shared by the page, actions.ts ('practiceDone': the server runs the same code) and the
 * tests. The yard, the exercises and the camera mode come after Start (src/practice/).
 */
import * as Game from './model.ts';
import type { SaveState } from './model.ts';
import { skillLevel, skillLevels } from './upgrades.ts';
import { MAX_SKILL_LEVEL, SKILL_SLOTS } from './skill-upgrades.ts';

/** Beats in a round, and so the best score. */
export const BEATS = 20;
/** Points to the next level, from level 0 to 4: the first is one good round on the first day. */
export const PRACTICE_NEED = [20, 50, 100, 180, 280] as const;
/** This many rounds a day count double. */
export const FRESH_ROUNDS = 3;
/** A round lasts longer than this, whatever the exercise (ms). */
export const ROUND_MS = 9000;
/** Warm muscles: a little attack after every round. */
export const WARM = { atk: .1, time: 180 } as const;

/** `p` points towards the next level of each skill; `d` the day of the last round and `n` the rounds of that day; `t` when it ended; `b` the best score of each exercise. */
export interface PracticeSave { p?: number[]; d?: number; n?: number; t?: number; b?: number[] }
const row = (v: unknown, max: (i: number) => number) => Array.from({ length: SKILL_SLOTS }, (_, i) => { const n = Array.isArray(v) ? v[i] : 0; return Number.isSafeInteger(n) && n > 0 ? Math.min(max(i), n as number) : 0; });
const dayOf = (now: number) => Math.floor(now / 86_400_000);

export const practicePoints = (s: SaveState, index: number) => row(s.practice?.p, () => PRACTICE_NEED[4])[index] ?? 0;
export const practiceBest = (s: SaveState, index: number) => row(s.practice?.b, () => BEATS)[index] ?? 0;
/** Points the skill's next level needs; 0 when it has them all. */
export const practiceNeed = (s: SaveState, index: number) => { const level = skillLevel(s, index); return level < MAX_SKILL_LEVEL ? PRACTICE_NEED[level] : 0; };
/** Rounds left today that count double. */
export const freshRounds = (s: SaveState, now = Date.now()) => Math.max(0, FRESH_ROUNDS - (s.practice?.d === dayOf(now) ? s.practice.n ?? 0 : 0));

export interface PracticeResult { index: number; score: number; /** Points won, doubles counted. */ points: number; fresh: boolean; /** The skill's level now, and whether this round raised it. */ level: number; up: boolean; /** The bar before and after: points, and what it takes. */ from: number; to: number; need: number; record: boolean }
/** A finished round. Null when there is no such exercise or score, away from home, or before the last round can have ended. */
export function practiceDone(s: SaveState, index: number, score: number, now = Date.now()): PracticeResult | null {
  if (s.planet !== 'home' || !(Number.isSafeInteger(index) && index >= 0 && index < SKILL_SLOTS) || !(Number.isSafeInteger(score) && score >= 0 && score <= BEATS)) return null;
  const last = s.practice?.t ?? 0; if (now >= last && now - last < ROUND_MS) return null;
  const fresh = freshRounds(s, now) > 0, best = row(s.practice?.b, () => BEATS), bars = row(s.practice?.p, () => PRACTICE_NEED[4]), record = score > best[index], from = bars[index];
  let level = skillLevel(s, index), need = practiceNeed(s, index), up = false; const points = need ? score * (fresh ? 2 : 1) : 0;
  bars[index] = need ? from + points : 0;
  // One level a round at most; what is left over starts the next bar.
  if (need && bars[index] >= need) { bars[index] -= need; level++; up = true; const levels = skillLevels(s); levels[index] = level; s.skillLevels = levels; need = practiceNeed(s, index); bars[index] = need ? Math.min(need - 1, bars[index]) : 0; }
  if (record) best[index] = score;
  const day = dayOf(now), n = (s.practice?.d === day ? s.practice.n ?? 0 : 0) + 1;
  s.practice = { p: bars, d: day, n: Math.min(999, n), t: now, b: best };
  Game.addBuff(s, WARM, 'practice', now);
  return { index, score, points, fresh, level, up, from, to: bars[index], need, record };
}

/** The save's part, checked (model.ts parseSave): a clock that ran ahead must not lock the yard. */
export function parsePractice(raw: unknown, now = Date.now()): PracticeSave | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const v = raw as PracticeSave, whole = (n: unknown, max: number) => Number.isSafeInteger(n) && (n as number) > 0 ? Math.min(max, n as number) : 0, p = row(v.p, () => PRACTICE_NEED[4]), b = row(v.b, () => BEATS), t = whole(v.t, now);
  if (!t && !p.some(Boolean) && !b.some(Boolean)) return undefined;
  return { p, d: whole(v.d, dayOf(now) + 1), n: whole(v.n, 999), t, b };
}
