/**
 * The safe zone round the cottage (18 m at home, 11 m on the other worlds): creatures never enter it, and nothing that happens
 * outside it pays the explorer inside it.
 */
export const safeRadius = (planet: string) => planet === 'home' ? 18 : 11;
export const inSafeZone = (p: { x: number; z: number }, planet: string) => Math.hypot(p.x, p.z) < safeRadius(planet) || planet === 'home' && Math.hypot(p.x - YARD.x, p.z - YARD.z) < YARD.r || onOwnGround(p.x, p.z);
/** The Practice Yard outside the north gate (src/practice/): nobody is attacked while training. */
export const YARD = { x: -9.5, z: -26, r: 6 };
/** The player's own land (src/land/ fills it, and empties it away from home and online) and, at home, the Practice Yard: circles as safe as the village. */
export const ownGround: { x: number; z: number; r: number }[] = [];
export function onOwnGround(x: number, z: number, wider = 0) { for (const g of ownGround) if (Math.hypot(x - g.x, z - g.z) < g.r + wider) return true; return false; }
/** A creature keeps a metre off the player's land; one that is on it already may only walk outwards. */
export function keepsOff(from: { x: number; z: number }, to: { x: number; z: number }) { for (const g of ownGround) if (Math.hypot(to.x - g.x, to.z - g.z) < Math.min(g.r + 1, Math.hypot(from.x - g.x, from.z - g.z)) - .001) return false; return true; }
/** How far from the explorer a creature may fall and still pay out when the explorer stands in the safe zone: the longest
 * reach in the kit (the constellation, 19 m) plus a big creature's radius, so anything you can hit from the fence still pays. */
export const SAFE_ZONE_REWARD_REACH = 24;
/**
 * Does a creature's fall pay the explorer (XP orbs, loot)? Alone in the world: not when the explorer stands in the safe zone
 * and the creature fell out of reach, whoever or whatever killed it (a neighbour, another creature, a hazard). Online, shared
 * kills are the server's rule, so this never blocks them.
 */
export function defeatPaysPlayer(player: { x: number; z: number }, fell: { x: number; z: number }, planet: string, online: boolean) {
  if (online || !inSafeZone(player, planet)) return true;
  return Math.hypot(fell.x - player.x, fell.z - player.z) <= SAFE_ZONE_REWARD_REACH;
}
