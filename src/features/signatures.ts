import type { GameServices } from '../game-services.ts';
import { Signatures } from '../signature-world.ts';

/** The home guardians' own attacks (signature-world.ts) come after Start: until then the guardians use the shared ones. */
export function mount({ world, t }: GameServices) { world.signatures = new Signatures(world, text => t(text)); }
