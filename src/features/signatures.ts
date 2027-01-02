import type { GameServices } from '../game-services.ts';

/**
 * The home guardians' own attacks (signature-world.ts) come after Start, in a lazy chunk of their own, "features-guardians":
 * until then the guardians use the shared ones. One more try when it fails to come.
 */
export function mount({ world, t }: GameServices) {
  const ask = (again: boolean) => void import('../signature-world.ts').then(m => { world.signatures = new m.Signatures(world, text => t(text)); }).catch(error => { console.error(error); if (again) setTimeout(() => ask(false), 8000); });
  ask(true);
}
