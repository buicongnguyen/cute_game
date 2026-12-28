/**
 * What every fighting skill really does, in the player's words and with the numbers combat.ts uses: the skill
 * button tooltip / long-press tip, the upgrade bench and the effect sizes all read this table, so a description can
 * never drift from the hit area (tests/skill-info.test.mjs checks each radius against a cast in the simulation).
 * Pure data and string building; t() localizes through locales/vi-skills.ts.
 */
import { t } from './i18n.ts';
import { skillTuning, levelledCooldown } from './skill-upgrades.ts';
import { DZ, SUMMON_HP, DECOY } from './combat.ts';
import { MOVES, AIR_MOVES, moveAt, skyQuakePower } from './moves.ts';
import { JUMP, MAX_HEIGHT } from './jump-rules.ts';
import { chainKind, chainPower } from './five-rules.ts';

const fix = (n: number) => String(Math.round(n * 100) / 100);
/** Base whirlwind radius (sword users spin wider), the slam shockwave and the dash length, as combat.ts casts them. */
export const whirlRadius = (weaponKind: string | undefined, level: number) => (weaponKind === 'sword' ? 3.4 : 2.8) + skillTuning(0, level).radius;
export const slamRadius = (level: number) => 4.4 + skillTuning(2, level).radius;
export const DASH_LENGTH = 30 * .24;

/** Weapon specials: base damage factor (scaled by the R level) and the description template. */
export const SPECIAL_INFO: Record<string, { damage: number; text: string; radius?: number }> = {
  fist: { damage: .8, radius: 1.8, text: 'Six quick punches in 0.8 s, each ×{dmg} damage in a 1.8 m arc ahead.' },
  crescent: { damage: 2.4, radius: 3.8, text: 'One wide 3.8 m half-circle slash ahead for ×{dmg} damage.' },
  gore: { damage: 2, text: 'Charge 10 m forward, untouchable, goring every enemy on the way for ×{dmg} damage.' },
  wave: { damage: 2, text: 'Three piercing blade waves fly 12 m, ×{dmg} damage to everything they pass.' },
  tsunami: { damage: 1.6, text: 'Five piercing waves in a wide fan fly 13 m, ×{dmg} damage each.' },
  peastorm: { damage: .8, text: 'Spray 14 peas ahead in one second, ×{dmg} damage each.' },
  bigbubble: { damage: 1.2, text: 'A big bubble flies 11 m: the first enemy hit takes ×{dmg} damage and is trapped for 3 s.' },
  nova: { damage: 1.1, text: '24 thorns burst out all around you to 8 m, ×{dmg} damage each.' },
  blizzard: { damage: 1, text: '24 ice shards burst out all around you to 9 m: ×{dmg} damage and frozen for 1.5 s.' },
  magma: { damage: 1.5, radius: 1.6, text: 'Five lava pillars erupt in a line 8.5 m ahead: ×{dmg} damage within 1.6 m of each.' },
  thunder: { damage: 2.4, text: 'Lightning chains through up to 6 enemies within 10 m: ×{dmg} damage and stunned for 2 s.' },
  bonk: { damage: 2.2, radius: 3.6, text: 'A giant hammer blow just ahead: ×{dmg} damage within 3.6 m, stunned for 3 s.' },
  whirl: { damage: 1.4, radius: 4.4, text: 'Three cyclone pulses around you: ×{dmg} damage within 4.4 m each.' },
  starfall: { damage: 1.1, radius: 1.6, text: '12 stars fall around the nearest enemy, ×{dmg} damage within 1.6 m of each.' },
  inferno: { damage: 1.3, radius: 1.8, text: 'A ring of 10 fire bursts 3.6 m around you, ×{dmg} damage within 1.8 m of each.' },
  volley: { damage: .7, text: 'Pop ten toy corks 15 m ahead in one second, ×{dmg} damage each.' },
  anchor: { damage: 2, radius: 4.4, text: 'Swing a heavy anchor all around you: ×{dmg} damage within 4.4 m, knocked back.' },
  lotus: { damage: .8, text: 'Twelve lotus petals burst out all around you to 8 m, ×{dmg} damage each, and you heal 8% health.' },
  dragon: { damage: 1.3, text: 'Seven waves in a wide fan fly 12 m, ×{dmg} damage each.' },
  eagle: { damage: 1.8, radius: 3, text: 'Dive forward 9 m, hitting enemies on the way for ×2.4, then land in a burst: ×{dmg} damage within 3 m.' },
  goldstar: { damage: 1.4, radius: 2.6, text: 'Five piercing gold stars fly 11 m, ×{dmg} damage each, with a 2.6 m burst around you.' },
  laser: { damage: 3, text: 'A 14 m rainbow beam straight ahead: ×{dmg} damage to everything in the line.' },
};

/**
 * Disguise skills (fixed kits, never levelled), by disguise and slot. Every number is read from combat.ts (DZ), so a tooltip cannot drift from the hit; locales/vi-skills.ts holds the same sentences in Vietnamese.
 */
const pct = (n: number) => fix(n * 100);
const fanAngle = Math.round(2 * Math.acos(DZ.fan.cone) * 180 / Math.PI), lassoAngle = Math.round(2 * Math.acos(DZ.lasso.cone) * 180 / Math.PI);
/** How far a dash carries you (m). */
const far = (k: { speed: number; time: number }) => fix(k.speed * k.time);
/** A summon's hit points as a share of yours (combat.ts SUMMON_HP). */
const hp = (kind: string) => pct(SUMMON_HP[kind].hp);
export const DISGUISE_INFO: Record<string, readonly string[]> = {
  dz_superhero: [`Whirl your cape round you for ${DZ.capewhirl.time} s: ${DZ.capewhirl.hits} hits of ×${DZ.capewhirl.power} damage within ${DZ.capewhirl.radius} m, and nothing can hurt you meanwhile. You can keep walking.`,
    `Ride a paper plane ${far(DZ.paperplane)} m forward, untouchable: ×${DZ.paperplane.power} damage to every enemy on the way.`,
    `A comic-book punch flies ${DZ.comicpow.length} m ahead: ×${DZ.comicpow.power} damage to everything in the line, knocked far back.`,
    `${DZ.blocktower.count} giant toy blocks drop in a row ahead of you, one after another: ×${DZ.blocktower.power} damage within ${DZ.blocktower.radius} m of each, stunned for ${DZ.blocktower.stun} s. Behind your blocks you have +${DZ.sunbanner.defence} defence for ${DZ.blocktower.guard} s.`],
  dz_ninja: [`Fold ${DZ.papercranes.count} paper cranes: they fly at the nearest enemies within ${DZ.papercranes.range} m, ×${DZ.papercranes.power} damage each.`,
    `Slip ${far(DZ.shadowswap)} m ahead and leave a paper doll behind (${hp('doll')}% of your health, ${DZ.shadowswap.life} s): creatures within ${DECOY.lure} m attack it. You stay hidden for ${DZ.shadowswap.hide} s and your next hit does ×${DZ.shadowswap.bonus} damage.`,
    `Tie up to ${DZ.moonthread.count} enemies within ${DZ.moonthread.range} m with threads of moonlight: ×${DZ.moonthread.power} damage, held for ${DZ.moonthread.stun} s.`,
    `Untouchable, you cut ${DZ.crescentdance.hits} crescents among the enemies within ${DZ.crescentdance.radius} m: ×${DZ.crescentdance.power} damage each, at most ${DZ.crescentdance.each} on one enemy.`],
  dz_mage: [`${DZ.orbitstars.count} stars circle you for ${DZ.orbitstars.time} s: ×${DZ.orbitstars.power} damage to every enemy they touch.`,
    `Turn a page: you appear ${DZ.pageturn.distance} m ahead, and the page you left bursts into ink for ×${DZ.pageturn.power} damage within ${DZ.pageturn.radius} m, enemies slowed ${DZ.pageturn.slow} s.`,
    `Everything within ${DZ.upsidedown.radius} m of your target floats up and hangs there for ${DZ.upsidedown.time} s, then falls for ×${DZ.upsidedown.power} damage.`,
    `Draw a constellation round your target: after ${DZ.constellation.delay} s it shines for ×${DZ.constellation.power} damage within ${DZ.constellation.radius} m, enemies stunned ${DZ.constellation.stun} s.`],
  dz_knight: [`A lance of sunlight ${DZ.sunlance.length} m long: ×${DZ.sunlance.power} damage to everything in the line.`,
    `Leap ${far(DZ.sunleap)} m forward, untouchable, and land like the sun: ×${DZ.sunleap.power} damage within ${DZ.sunleap.radius} m, enemies thrown up and stunned for ${DZ.sunleap.stun} s.`,
    `Plant a sun banner for ${DZ.sunbanner.time} s: within ${DZ.sunbanner.radius} m of it you get +${DZ.sunbanner.defence} defence and ${pct(DZ.sunbanner.heal)}% health every second, and enemies take ×${DZ.sunbanner.burn} damage every second.`,
    `The sun rises over you: ${DZ.sunrise.rings} waves of light, each ×${DZ.sunrise.power} damage within ${DZ.sunrise.radius} m and ${pct(DZ.sunrise.heal)}% health for you; enemies are dazzled for ${DZ.sunrise.blind} s.`],
  dz_mecha: [`Throw ${DZ.flyinggears.count} gears in a fan, ${DZ.flyinggears.range} m far: they come back to you and hit on both ways, ×${DZ.flyinggears.power} damage each time.`,
    `Two big magnets pull every enemy in a wide cone ${DZ.magnethands.range} m ahead right up to you: ×${DZ.magnethands.power} damage, stunned for ${DZ.magnethands.stun} s.`,
    `Wind yourself up for ${DZ.windup.time} s: ${pct(DZ.windup.haste)}% faster, +${pct(DZ.torch.bonus)}% damage, +${DZ.sunbanner.defence} defence, and sparks jump to the nearest enemy within ${DZ.windup.range} m every ${DZ.windup.zap} s (×${DZ.windup.power} damage).`,
    `A toy train of ${DZ.toytrain.cars} cars drives round you for ${DZ.toytrain.time} s and heals you ${pct(DZ.toytrain.heal)}% at the start: ×${DZ.toytrain.power} damage to every enemy it bumps, pushed away.`],
  dz_dino: [`Throw a big bone ${DZ.bonerang.range} m ahead: it comes back and hits on both ways, ×${DZ.bonerang.power} damage each time.`,
    `Bounce ${far(DZ.tailspring)} m forward on your tail, untouchable: you land for ×${DZ.tailspring.power} damage within ${DZ.tailspring.radius} m and knock enemies away.`,
    `${DZ.bigstomps.count} big stomps: ×${DZ.bigstomps.power} damage each within ${DZ.bigstomps.radius} m; the last one stuns for ${DZ.bigstomps.stun} s. You can walk between them, and you heal ${pct(DZ.bigstomps.heal)}%.`,
    `${DZ.stampede.rows} rows of baby dinos run ${DZ.stampede.length} m straight ahead in a ${DZ.stampede.width} m wide lane: ×${DZ.stampede.power} damage from each row, enemies pushed along.`],
  dz_fairy: [`A cloud of pollen stays for ${DZ.pollen.time} s within ${DZ.pollen.radius} m: enemies in it are slowed and take ×${DZ.pollen.power} damage every ${DZ.pollen.tick} s; you heal ${pct(DZ.pollen.heal)}% each time while you stand in it.`,
    `Hop ${far(DZ.tuliphop)} m forward, untouchable. A giant tulip opens where you start and where you land: ×${DZ.tuliphop.power} damage within ${DZ.tuliphop.radius} m, enemies thrown up.`,
    `Little bells ring: every enemy within ${DZ.lullaby.radius} m falls asleep for ${DZ.lullaby.sleep} s (a boss is only slowed), and you heal ${pct(DZ.lullaby.heal)}%.`,
    `A garden grows round you for ${DZ.secretgarden.time} s: you heal ${pct(DZ.secretgarden.heal)}% every ${DZ.secretgarden.tick} s inside its ${DZ.secretgarden.radius} m, and its sunflowers shoot seeds at enemies within ${DZ.secretgarden.range} m, ×${DZ.secretgarden.power} damage each.`],
  dz_pirate: [`Throw a treasure chest at the nearest enemy within ${DZ.treasure.range} m: it bursts into coins for ×${DZ.treasure.power} damage within ${DZ.treasure.radius} m, and enemies there take +50% damage for ${DZ.treasure.mark} s.`,
    `Ride a bathtub ${far(DZ.bathtub)} m forward, untouchable: ×${DZ.bathtub.power} damage on the way, then a splash for ×${DZ.bathtub.splash} within ${DZ.bathtub.radius} m that slows enemies ${DZ.bathtub.slow} s.`,
    `A whirlpool turns at your target for ${DZ.whirlpool.time} s: it pulls in every enemy within ${DZ.whirlpool.radius} m, slows them and deals ×${DZ.whirlpool.power} damage every ${DZ.whirlpool.tick} s.`,
    `${DZ.kraken.count} arms of a friendly kraken rise round your target and slap down: ×${DZ.kraken.power} damage within ${DZ.kraken.radius} m of each, stunned for ${DZ.kraken.stun} s.`],
  dz_vampire: [`Throw ${DZ.tomato.count} juicy tomatoes at enemies within ${DZ.tomato.range} m: ×${DZ.tomato.power} damage in a ${DZ.tomato.radius} m splat; each one that hits heals you ${pct(DZ.tomato.heal)}%.`,
    `Wrap yourself in your cape: no damage for ${DZ.capecocoon.time} s and ${pct(DZ.capecocoon.heal)}% health back, then it opens in a storm of roses for ×${DZ.capecocoon.power} damage within ${DZ.capecocoon.radius} m.`,
    `Walk ${pct(DZ.eveningmist.haste)}% faster for ${DZ.eveningmist.time} s and leave evening mist behind you: enemies in it are slowed and take ×${DZ.eveningmist.power} damage every ${DZ.eveningmist.tick} s.`,
    `A candlelit waltz of ${DZ.midnightwaltz.beats} beats: each deals ×${DZ.midnightwaltz.power} damage within ${DZ.midnightwaltz.radius} m and heals you ${pct(DZ.midnightwaltz.heal)}% while you stay inside.`],
  dz_snowman: [`Throw ${DZ.carrots.count} sharp carrots ${DZ.carrots.range} m far, through everything in their way: ×${DZ.carrots.power} damage each.`,
    `Ride a sled ${far(DZ.sled)} m forward, untouchable, ×${DZ.sled.power} damage on the way. The icy track stays for ${DZ.sled.trail} s and slows enemies on it.`,
    `Fall back and make a snow angel: every enemy within ${DZ.snowangel.radius} m takes ×${DZ.snowangel.power} damage and is frozen for ${DZ.snowangel.freeze} s, and you heal ${pct(DZ.snowangel.heal)}%.`,
    `Shake a giant snow globe for ${DZ.snowglobe.time} s: enemies within ${DZ.snowglobe.radius} m are slowed and take ×${DZ.snowglobe.power} damage every ${DZ.snowglobe.tick} s; then it bursts for ×${DZ.snowglobe.finale} damage and stuns them ${DZ.snowglobe.stun} s.`],
  // The six uniforms
  dz_army: [`Pop ${DZ.popgun.count} toy corks in a fan, ${DZ.popgun.range} m ahead: ×${DZ.popgun.power} damage each.`,
    `Stack a sandbag wall round you for ${DZ.sandbag.time} s: +${DZ.sandbag.defence} defence while you stand inside its ${DZ.sandbag.radius} m ring; enemies inside are pushed out (×${DZ.sandbag.power} damage). The wall has ${hp('sandbag')}% of your health and creatures may attack it.`,
    `Fire a signal flare over the nearest enemy within ${DZ.flare.range} m: after ${DZ.flare.delay} s every enemy within ${DZ.flare.radius} m is dazzled for ${DZ.flare.blind} s and marked for ${DZ.flare.mark} s (+50% damage taken).`,
    `${DZ.airdrop.count} supply crates parachute around the nearest enemy within ${DZ.airdrop.range} m: each lands for ×${DZ.airdrop.power} damage within ${DZ.airdrop.radius} m, and the supplies heal you ${pct(DZ.airdrop.heal)}%.`],
  dz_navy: [SPECIAL_INFO.anchor.text,
    `Ride a wave ${fix(DZ.surfride.speed * DZ.surfride.time)} m forward, untouchable, ×${DZ.surfride.power} damage to every enemy on the way.`,
    `Blow the bosun's whistle: every enemy within ${DZ.whistle.radius} m stands to attention, stunned for ${DZ.whistle.stun} s.`,
    `A little lighthouse stands beside you for ${DZ.lighthouse.life} s; its beam sweeps round every ${fix(2 * Math.PI / DZ.lighthouse.turn)} s: ×${DZ.lighthouse.power} damage and a ${DZ.lighthouse.blind} s dazzle to each enemy within ${DZ.lighthouse.reach} m it passes.`],
  dz_aodai: [SPECIAL_INFO.lotus.text,
    `Glide ${fix(DZ.ribbon.speed * DZ.ribbon.time)} m on a silk ribbon, untouchable, then move ${pct(DZ.ribbon.boost)}% faster for ${DZ.ribbon.boostTime} s.`,
    `Open a paper fan: a gust through a ${fanAngle}° cone ${DZ.fan.radius} m ahead, ×${DZ.fan.power} damage, enemies blown back and slowed ${DZ.fan.slow} s.`,
    `${DZ.lanterns.count} paper lanterns drift out ${DZ.lanterns.ring} m around you and burst one after another: ×${DZ.lanterns.power} damage within ${DZ.lanterns.radius} m each, and each heals you ${pct(DZ.lanterns.heal)}%.`],
  dz_aodai_man: [SPECIAL_INFO.dragon.text,
    `Glide under a kite for ${DZ.kite.time} s, ${pct(DZ.kite.speed)}% faster: melee attacks miss you.`,
    `Brush an ink circle ${DZ.ink.radius} m around you: ×${DZ.ink.power} damage, and enemies inside are held for ${DZ.ink.stun} s.`,
    `A dragon dance circles you for ${DZ.dragondance.time} s: ×${DZ.dragondance.power} damage every ${DZ.dragondance.tick} s to every enemy within ${DZ.dragondance.radius} m.`],
  dz_usa: [SPECIAL_INFO.eagle.text,
    `Raise a star shield: no damage for ${DZ.starshield.time} s, and enemies within ${DZ.starshield.radius} m are bashed back (×${DZ.starshield.power} damage).`,
    `Raise the liberty torch: +${pct(DZ.torch.bonus)}% damage for ${DZ.torch.time} s, ${pct(DZ.torch.heal)}% health back, and enemies within ${DZ.torch.radius} m are dazzled for ${DZ.torch.blind} s.`,
    `${DZ.fireworks.count} fireworks shoot up over enemies within ${DZ.fireworks.range} m and burst: ×${DZ.fireworks.power} damage within ${DZ.fireworks.radius} m each.`],
  dz_vietnam: [SPECIAL_INFO.goldstar.text,
    `Pole-vault ${fix(DZ.bamboo.speed * DZ.bamboo.time)} m forward on a bamboo pole, untouchable, landing for ×${DZ.bamboo.power} damage within ${DZ.bamboo.radius} m.`,
    `Beat the bronze drum ${DZ.drum.beats} times: each beat deals ×${DZ.drum.power} damage within ${DZ.drum.radius} m and pushes enemies back; the last stuns them ${DZ.drum.stun} s.`,
    `A great golden star falls on the nearest enemy within ${DZ.bigstar.range} m after ${DZ.bigstar.delay} s: ×${DZ.bigstar.power} damage within ${DZ.bigstar.radius} m, and enemies there are slowed ${DZ.bigstar.slow} s.`],
  // The dawn star dancer
  dz_dawnstar: [`Flick a ribbon through a ${lassoAngle}° cone ${DZ.lasso.radius} m ahead: ×${DZ.lasso.power} damage, and every enemy it catches is pulled ${DZ.lasso.pull} m toward you and tied up for ${DZ.lasso.bind} s.`,
    `Morning glow: no damage for ${DZ.dawnglow.time} s and ${pct(DZ.dawnglow.heal)}% health back, and your pets attack ${pct(DZ.dawnglow.cheer)}% faster for ${DZ.dawnglow.cheerTime} s.`,
    `Step ${fix(DZ.sparklestep.speed * DZ.sparklestep.time)} m forward on sparkles, untouchable. The trail glitters for ${DZ.sparklestep.trail} s: enemies on it are slowed and take ×${DZ.sparklestep.power} damage every ${DZ.sparklestep.tick} s.`,
    `${DZ.starshower.count} stars fall in a ring ${DZ.starshower.ring} m around you, ×${DZ.starshower.power} damage within ${DZ.starshower.radius} m each; then a great dawn star bursts: ×${DZ.starshower.finalPower} damage within ${DZ.starshower.finalRadius} m, and enemies there are stunned ${DZ.starshower.stun} s.`],
};

export interface SkillView { name: string; icon: string; cd: number }
/** The Lob's splash and the Quake's ring at an upgrade level, as combat.ts casts them (the moves of moves.ts). */
export const lobSplash = (level: number) => MOVES.lob.splash + skillTuning(0, level).radius;
export const quakeRadius = (level: number) => MOVES.quake.radius + skillTuning(2, level).radius;
/**
 * What each of the three moves does on the ground and in the air, with the table's numbers at the player's level
 * (moves.ts; locales/vi-moves.ts holds the same sentences in Vietnamese). `slot`: 0 the Lob, 1 the Rush, 2 the Quake; 3 is
 * the attack chain (five-rules.ts), which the fourth skill's level raises: its numbers are those of a weapon of `weaponKind`.
 */
export function moveDescription(slot: number, level = 0, weaponKind?: string): string {
  const k = skillTuning(slot, level).damage, dmg = (base: number) => fix(base * k), L = MOVES.lob, R = MOVES.rush, Q = MOVES.quake, A = AIR_MOVES, kind = chainKind(weaponKind ?? 'fist');
  if (slot === 0) return t('Throw petals in an arc onto a marked spot {min} to {max} m away (your target, else the nearest enemy): they land after {time} s for ×{dmg} damage at the centre and ×{edge} within {r} m.', { min: fix(L.min), max: fix(L.max), time: fix(L.windup + L.flight), dmg: dmg(L.centre), edge: dmg(L.edge), r: fix(lobSplash(level)) })
    + ' ' + t('In the air: Petal Rain, {n} shots straight down in a line, ×{dmg} damage each.', { n: A.rain.shots, dmg: dmg(A.rain.power) });
  if (slot === 1) return t('Rush {d} m in a line, untouchable: each enemy within {w} m of your path takes ×{dmg} damage once, and ground marks cannot hurt you on the way.', { d: fix(R.length), w: fix(R.width), dmg: dmg(R.power) })
    + ' ' + t('In the air: Sky Step, the same dash at your height; steer and it turns once.');
  if (slot === 2) return t('Slam a {r} m ring around you: ×{dmg} damage, enemies thrown up, large ones stunned {stun} s.', { r: fix(quakeRadius(level)), dmg: dmg(Q.power), stun: fix(Q.stun) })
    + ' ' + t('In the air: Sky Quake, a dive with a {r} m ring for ×{low} to ×{high} damage, more from higher.', { r: fix(A.dive.radius + skillTuning(2, level).radius), low: dmg(skyQuakePower(JUMP.rise[0])), high: dmg(skyQuakePower(MAX_HEIGHT)) });
  return t(kind === 'gun' ? 'Your attack is a chain of three presses: ×{a}, ×{b} and a double shot for ×{c} damage.' : 'Your attack is a chain of three presses: ×{a}, ×{b} and ×{c} damage; the third launches small enemies.', { a: fix(chainPower(kind, 0)), b: fix(chainPower(kind, 1)), c: fix(chainPower(kind, 2, level)) })
    + ' ' + t('In the air: Sky Spin, one spin for ×{dmg} damage on every enemy within {r} m.', { dmg: dmg(A.swing.power), r: fix(A.swing.radius) });
}
/**
 * The plain-words description of slot `index` with the numbers at the player's level: base skills and the weapon
 * special scale with their upgrade level; disguise skills use their fixed kit.
 */
export function skillDescription(index: number, { special = 'fist', weaponKind, level = 0, disguise, moves }: { special?: string; weaponKind?: string; level?: number; disguise?: string; /** The four moves are on (moves.ts): slots that hold a move are described as it. */ moves?: boolean }): string {
  if (disguise) { const text = DISGUISE_INFO[disguise]?.[index], sp = Object.values(SPECIAL_INFO).find(i => i.text === text); return text ? t(text, sp ? { dmg: fix(sp.damage) } : {}) : ''; }
  if (moves && (moveAt(index) || index === 3)) return moveDescription(index, level, weaponKind);
  const dmg = (base: number) => fix(base * skillTuning(index, level).damage);
  if (index === 0) return t('Spin for 2.2 s: 10 hits of ×{dmg} damage on every enemy within {r} m.', { dmg: dmg(.55), r: fix(whirlRadius(weaponKind, level)) });
  if (index === 1) return t('Rush {d} m forward, untouchable, striking each enemy on the way once for ×{dmg} damage.', { d: fix(DASH_LENGTH), dmg: dmg(1.7) });
  if (index === 2) return t('Leap and land a {r} m shockwave: ×{dmg} damage, enemies thrown up and stunned 0.8 s.', { r: fix(slamRadius(level)), dmg: dmg(2.3) });
  const info = SPECIAL_INFO[special] ?? SPECIAL_INFO.fist;
  return t(info.text, { dmg: dmg(info.damage) });
}
/** The tooltip / long-press tip: "Name · 7 s — what it does". */
export function skillTip(skill: SkillView, index: number, options: { special?: string; weaponKind?: string; level?: number; disguise?: string; moves?: boolean }) {
  const cd = levelledCooldown(index, skill.cd, options.level ?? 0, !!options.disguise);
  return `${t(skill.name)} · ${t('{cd} s cooldown', { cd: fix(cd) })} — ${skillDescription(index, options)}`;
}

/** Player buff chips for combat statuses: icon and name (combat.statuses keys). */
export const BUFF_CHIPS: Record<string, { icon: string; name: string }> = {
  flight: { icon: '🕊️', name: 'Flying' }, shield: { icon: '🛡️', name: 'Shielded' }, stealth: { icon: '👻', name: 'Hidden' },
  armor: { icon: '🪖', name: 'Armoured' },
  swift: { icon: '💨', name: 'Swift' }, cover: { icon: '🧱', name: 'Sandbag cover' }, rally: { icon: '🔥', name: 'Inspired' }, invuln: { icon: '✨', name: 'Untouchable' }, cheer: { icon: '🌟', name: 'Pets cheered on' },
};
/** Enemy status marks over their HP bar, in priority order (the first two that apply are shown). */
export const STATUS_MARKS: readonly [key: string, icon: string][] = [['stun', '💫'], ['shock', '⚡'], ['blind', '🕶️'], ['slow', '🐌'], ['mark', '🎯']];
/** The marks a creature shows now: stun first, then ⚡ (an electric hit, skill-fx.ts), then statuses; at most two so the bar stays small. */
export function statusMarks(e: { stun?: number; shock?: number; statuses?: Record<string, number> }, marked = false): string {
  let out = '', n = 0;
  for (const [key, icon] of STATUS_MARKS) {
    const on = key === 'stun' ? (e.stun ?? 0) > .25 : key === 'shock' ? (e.shock ?? 0) > 0 : key === 'mark' ? marked : (e.statuses?.[key] ?? 0) > 0;
    if (on) { out += icon; if (++n === 2) break; }
  }
  return out;
}
