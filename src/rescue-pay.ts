/**
 * What Rescue Call pays, and the little a claim must know about each mission: its planet, its level, how many waves it
 * has and the friend's gift. Apart from rescue-content.ts on purpose: the claim (actions.ts → rescue-claim.ts) runs in
 * the start download and on the server, the fields and wave tables load with the modes.
 */
export type MissionId = 'toy' | 'candy' | 'jungle';
export interface MissionPay { planet: MissionId; level: number; /** As many as its wave table in rescue-content.ts has (tests/rescue.test.ts checks). */ waveCount: number; gift: { crop: string; crops: number; decor: string; rare: string } }
export const MISSION_PAY: Record<MissionId, MissionPay> = {
  toy: { planet: 'toy', level: 4, waveCount: 6, gift: { crop: 'pumpkin', crops: 6, decor: 'deco_teddy', rare: 'hat_viking' } },
  candy: { planet: 'candy', level: 6, waveCount: 7, gift: { crop: 'candy', crops: 6, decor: 'deco_rainbow', rare: 'hat_viking' } },
  jungle: { planet: 'jungle', level: 8, waveCount: 8, gift: { crop: 'mango', crops: 6, decor: 'deco_rafflesia', rare: 'hat_samurai' } },
};
export const RESCUE_REWARD = {
  /** EXP and energy per wave cleared: base + per recommended level. */
  xpPerWave: { base: 40, perLevel: 10 }, energyPerWave: { base: 30, perLevel: 10 },
  winXp: 200,
  /** Waves that pay per day (all missions together), and winning missions that pay in full (with the gift). */
  wavesPerDay: 80, winsPerDay: 8,
  /** A win after the daily eight pays this share of the EXP and energy, and no gift. */
  afterCap: .25,
  rareChance: .06,
  /** No wave is cleared faster than this (seconds per wave, counting the build phase). */
  minSecondsPerWave: 18,
} as const;
