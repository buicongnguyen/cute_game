import type { Sound } from './sfx.ts';
/** Each skill's cast sound, so a blizzard, a thunder chain and a hammer blow no longer share one 'punch'. */
const SPECIAL: Record<string, Sound> = {
  fist: 'punch', crescent: 'swing', gore: 'swing', wave: 'swing', tsunami: 'splash', peastorm: 'shoot', bigbubble: 'pop', nova: 'shoot',
  blizzard: 'freeze', magma: 'boom', thunder: 'zap', bonk: 'boom', whirl: 'swing', starfall: 'magic', inferno: 'boom', laser: 'zap',
  // The uniform specials (uniform-skills.ts) sound like the same skill in the uniform's disguise kit: a cork pop, an anchor swing, ...
  volley: 'pop', anchor: 'swing', lotus: 'magic', dragon: 'swing', eagle: 'swing', goldstar: 'magic',
};
const DISGUISE: Record<string, readonly Sound[]> = {
  dz_superhero: ['swing', 'cast', 'boom', 'hit'], dz_ninja: ['poof', 'poof', 'snap', 'swing'], dz_mage: ['magic', 'cast', 'poof', 'success'],
  dz_knight: ['crit', 'swing', 'alert', 'success'], dz_mecha: ['swing', 'shock', 'snap', 'alert'], dz_dino: ['swing', 'pop', 'boom', 'boom'],
  dz_fairy: ['magic', 'pop', 'success', 'harvest'], dz_pirate: ['coin', 'splash', 'splash', 'splash'], dz_vampire: ['pop', 'poof', 'magic', 'success'],
  dz_snowman: ['shoot', 'swing', 'freeze', 'freeze'], dz_dawnstar: ['swing', 'magic', 'swing', 'success'],
  // The uniforms: a cork pop, a sandbag thud, a flare whoosh, crates landing; anchor, splash, whistle, the lighthouse beam's zap; a fan, a kite's cast, an ink puff, the dragon dance's drum; ...
  dz_army: ['pop', 'hit', 'shoot', 'boom'], dz_navy: ['swing', 'splash', 'alert', 'zap'], dz_aodai: ['magic', 'swing', 'swing', 'success'],
  dz_aodai_man: ['swing', 'cast', 'poof', 'boom'], dz_usa: ['swing', 'hit', 'magic', 'boom'], dz_vietnam: ['magic', 'swing', 'boom', 'crit'],
};
export function skillSound(index: number, disguise?: string, special = 'fist'): Sound {
  if (disguise) return DISGUISE[disguise]?.[index] ?? 'punch';
  return index === 0 ? 'swing' : index === 1 ? 'swing' : index === 2 ? 'boom' : SPECIAL[special] ?? 'crit';
}
