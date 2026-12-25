/**
 * The story (docs/REDESIGN.md, phase 2) is a lazy chunk of its own, "features-story" (src/story/play.ts), asked for as soon as
 * the features mount and not waited for: the others go on without it. Until it has come the tracker shows nothing for a
 * moment (main.ts updateHud); if it fails to come, once more 8 s later, the game plays with its old steps.
 */
import type { GameServices } from '../game-services.ts';

export function mount(s: GameServices) {
  const ask = (again: boolean) => void import('../story/play.ts').then(m => m.mount(s)).catch(error => { console.error(error); if (again) setTimeout(() => ask(false), 8000); });
  ask(true);
}
