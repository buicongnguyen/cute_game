/**
 * The player's own land outside the village: where the four trees stand, how far the land round each reaches, and the save's
 * record of them. Import-free, so model.ts reads it on the page and on the server alike; what the player sees and does
 * (src/land/) loads after Start.
 */
export type LandId = 'forest' | 'canyon' | 'swamp' | 'meadow';
/**
 * `n` 1 sprout, 2 young, 3 tall, 4 giant; `f` food eaten towards the next size; `t` when its fruit was last picked (ms).
 * `h`: a house in the giant tree and its neighbour (land/homes.ts): `v` hearts, `d` the day of the last granted wish.
 */
export interface LandTree { n: number; f: number; t: number; h?: { v: number; d: number } }
export type LandSave = Partial<Record<LandId, LandTree>>;
/** Permanent: where each tree stands, [x, z, how far its land reaches (m) for each size]. The canyon's is smaller: cliffs stand close by. */
export const LAND_SPOTS: Readonly<Record<LandId, readonly [x: number, z: number, reach: readonly number[]]>> = {
  forest: [-26.5, -14, [0, 6, 9, 11.5, 14]], canyon: [24, 23.5, [0, 5.5, 8, 10, 12]],
  swamp: [17, -31, [0, 6, 9, 11.5, 14]], meadow: [-21, 28, [0, 6, 9, 11.5, 14]],
};
/** Whether a point lies on the player's land, at least `inside` metres from its border and `clear` from its tree. */
export function onLand(land: LandSave | undefined, x: number, z: number, inside = 0, clear = 0) {
  for (const id in land) { const [sx, sz, reach] = LAND_SPOTS[id as LandId]; const d = Math.hypot(x - sx, z - sz); if (d >= clear && d <= reach[land[id as LandId]!.n] - inside) return true; }
  return false;
}
export function parseLand(raw: unknown): LandSave | undefined {
  const out: LandSave = {}, whole = (v: unknown, max: number) => typeof v === 'number' && v > 0 ? Math.min(max, Math.floor(v)) : 0;
  for (const id of Object.keys(LAND_SPOTS) as LandId[]) {
    const tree = (raw as LandSave | null | undefined)?.[id], n = whole(tree?.n, 4);
    if (n) out[id] = { n, f: whole(tree!.f, 999), t: whole(tree!.t, Date.now()), ...(n > 3 && tree!.h && { h: { v: whole(tree!.h.v, 5), d: whole(tree!.h.d, 1e5) } }) }; // a clock that ran ahead must not hold the fruit back
  }
  return Object.keys(out).length ? out : undefined;
}
