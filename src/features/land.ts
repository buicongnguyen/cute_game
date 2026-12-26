/**
 * The player's own land outside the village is a lazy chunk of its own, "features-land" (src/land/play.ts), with a model
 * kit it loads itself. Both are left out of the busy first seconds: they come at once for a player who has land already,
 * else on the way out of the village or 12 s after Start. If the chunk fails to come, once more 8 s later, the game plays
 * without it; the save keeps its record.
 */
import type { GameServices } from '../game-services.ts';

export function mount(s: GameServices) {
  const ask = (again: boolean) => void import('../land/play.ts').then(m => m.mount(s)).catch(error => { console.error(error); if (again) setTimeout(() => ask(false), 8000); });
  let wait = 12; s.onFrame(dt => { if (wait > 0 && ((wait -= dt) <= 0 || s.state().land || Math.hypot(s.world.position.x, s.world.position.z) > 9)) { wait = 0; ask(true); } });
}
