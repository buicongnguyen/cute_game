/**
 * The Practice Yard is a lazy chunk of its own, "features-practice" (src/practice/play.ts), with a small model file. It is
 * left out of the busy first seconds: it comes on the way out of the village or 15 s after Start. If the chunk fails to
 * come, once more 8 s later, the game plays without it; the save keeps its record.
 */
import type { GameServices } from '../game-services.ts';

export function mount(s: GameServices) {
  const ask = (again: boolean) => void import('../practice/play.ts').then(m => m.mount(s)).catch(error => { console.error(error); if (again) setTimeout(() => ask(false), 8000); });
  let wait = 15; s.onFrame(dt => { if (wait > 0 && ((wait -= dt) <= 0 || Math.hypot(s.world.position.x, s.world.position.z) > 9)) { wait = 0; ask(true); } });
}
