import type { HitSource } from './elite-roles.ts';
import { POWER, powerCap, powerDelay, powerReach, powerShare, type PowerShape } from './power-rules.ts';
export interface CombatPoint { x: number; z: number }
export interface WeaponProfile { kind: 'fist'|'sword'|'gun'|'rod'; range?: number; cd?: number; arc?: number; special?: string; shot?: string; spread?: number; quality?: number; fx?: string }
export interface CombatTarget extends CombatPoint { id: string; hp: number; maxHp?:number; boss?:boolean; radius: number; stun?: number; facing?:number; /** Its AI phase (world.ts, the server's copy): a pet only shoots a creature that is after someone (pet-guard.ts hostilePhase). */ phase?:string }
export interface CombatStats { attack: number; maxHp?:number; critChance: number; critDamage?: number; haste?: number; lifesteal?: number }
export interface CombatHit { amount: number; critical: boolean; stun: number; lift: number; knock: number; direction: CombatPoint; /** Dealt by the pet, not the explorer (timed challenges ignore it). */ helper?: boolean; /** A boss blocked part of it (jump-rules.ts BLOCK): the hit came from the ground or a single jump's height. */ blocked?: boolean;
  /** Where the hit came from (elite-roles.ts HitSource): set here, by the shared simulation, so the server sees the same. */ source?: HitSource }
export interface CombatEffect extends CombatPoint { /** Where it came from (elite-roles.ts HitSource), like CombatHit.source: breakable scenery reads it (breakables.ts). */ source?: HitSource; kind: 'arc'|'ring'|'impact'|'trail'|'beam'|'cast'|'toss'; color: string; radius: number; facing?: number; duration?: number; /** Arc width (rad) of a swing; beam width (m). */ arc?: number; width?: number;
  /** Metres above the ground at its origin: a cast from the air (air-cast.ts; solo, the server never sets it). */
  y?: number;
  /** How the view dresses it (skill-fx.ts, own-looks.ts, skill-visuals.ts): 'shock' an electric burst. Same hit either way. */
  look?: EffectLook;
  /** A repeat tick of a cast whose look is already drawn (the whirlwind's 10 hits): hits as usual, draws nothing more. */
  quiet?: boolean }
export const DISGUISE_LOOKS=['meteor','shield','rush','bolt','rainbow','crater','blast','magma','inferno','anchor','lotus','eagle','goldstar','bonk','whirl','surf','poof','dust',
  // The ten story costumes: everything they do is a toy, a party trick or a bedtime thing (own-looks.ts).
  'capewhirl','paperplane','comicpow','toyblock','paperswap','moonthread','moonslash','orbitstars','page','inkburst','upsidedown','constellation','sunlance','sunleap','sunbanner','sunrise','windup','magnet','toytrain','stomp','tailspring','stampede',
  'pollen','tulip','lullaby','garden','bathtub','splash','treasure','coins','whirlpool','tentacle','splat','cocoon','roses','mist','waltz','sled','icepath','snowangel','snowglobe',
  // The six uniform kits (DISGUISE_KITS): a toy soldier, a sailor, the ao dai lady and gentleman, the stars-and-stripes and red-flag heroes.
  'sandbag','flare','parachute','whistle','ribbon','fan','lantern','kite','ink','dragondance','starshield','torch','firework','bamboo','drum','bigstar',
  // The four moves (moves.ts): the Lob's arc and landing mark, the Rain's falling shots, and the petal burst where either lands.
  'lob','lobmark','petalfall','petalburst',
  // The dawn star dancer: the ribbon's loop, the sparkles a step leaves, one small star coming down.
  'lasso','sparkle','starlet'] as const;
export type EffectLook='shock'|typeof DISGUISE_LOOKS[number];
export const EFFECT_LOOKS:readonly EffectLook[]=['shock',...DISGUISE_LOOKS];
/** Shots that crackle with electricity and burst with a shock: the battle robot's bolts and the robot pet's. */
export const ELECTRIC_SHOTS:ReadonlySet<string>=new Set(['volt']);
export const ELECTRIC_COLOR='#8fdcff';
/**
 * Each disguise's four skills, slot 1-4 (Q, W, E, R), as the effect ids CombatSimulation.disguise runs. Every kit is our
 * own. The ten story costumes play with what a child finds in a bedroom, a garden or a bathroom: a paper plane, toy
 * blocks, a wind-up key, a bathtub. The six uniforms and the dawn star dancer follow the same shape: slot 1 a basic
 * special, slot 2 mobility or defence, slot 3 control or support, slot 4 the big one.
 */
export const DISGUISE_KITS:Readonly<Record<string,readonly string[]>>={
  dz_superhero:['capewhirl','paperplane','comicpow','blocktower'],dz_ninja:['papercranes','shadowswap','moonthread','crescentdance'],dz_mage:['orbitstars','pageturn','upsidedown','constellation'],
  dz_knight:['sunlance','sunleap','sunbanner','sunrise'],dz_mecha:['flyinggears','magnethands','windup','toytrain'],dz_dino:['bonerang','tailspring','bigstomps','stampede'],
  dz_fairy:['pollen','tuliphop','lullaby','secretgarden'],dz_pirate:['treasure','bathtub','whirlpool','kraken'],dz_vampire:['tomato','capecocoon','eveningmist','midnightwaltz'],
  dz_snowman:['carrots','sled','snowangel','snowglobe'],
  dz_army:['popgun','sandbag','flare','airdrop'],dz_navy:['anchor','surfride','whistle','lighthouse'],dz_aodai:['lotus','ribbon','fan','lanterns'],
  dz_aodai_man:['dragon','kite','ink','dragondance'],dz_usa:['eagle','starshield','torch','fireworks'],dz_vietnam:['goldstar','bamboo','drum','bigstar'],
  // Our own magical-girl kit (original: no borrowed names, phrases or attacks): slot 1 control, 2 support, 3 mobility, 4 the big one.
  dz_dawnstar:['lasso','dawnglow','sparklestep','starshower'],
};
/** Disguise skill numbers: metres, seconds, damage factors (× attack). skill-info.ts builds the tooltips from this same table. */
export const DZ={
  // Superhero: a cape, a paper plane, a comic-book punch, a tower of toy blocks
  capewhirl:{time:1.5,hits:5,radius:3.4,power:.65,knock:1.2},paperplane:{speed:20,time:.7,power:1.3},comicpow:{length:7,width:2,delay:.2,power:3,stun:.8,knock:5},
  blocktower:{count:5,first:2.5,gap:2.5,spacing:.14,fall:.4,radius:2.4,power:2,stun:.8,guard:6},
  // Shadow ninja: folded paper, a paper doll, moonlight
  papercranes:{count:6,range:13,power:1,speed:13},shadowswap:{life:6,speed:28,time:.25,hide:4,haste:.3,bonus:2.5,burst:2.5,power:1},moonthread:{range:10,count:4,delay:.2,power:1.8,stun:1.8},
  crescentdance:{radius:8,hits:8,each:4,gap:.13,power:1.7},
  // Archmage: a night sky and a story book
  orbitstars:{count:3,time:6,radius:2.8,size:.7,spin:3.2,power:.8,rehit:.5},pageturn:{distance:8,guard:.6,delay:.6,radius:3,power:1.2,slow:3},upsidedown:{range:12,fallback:6,radius:4.5,time:2.5,lift:2.5,power:2},
  constellation:{range:13,fallback:6,radius:6,delay:1,power:4,stun:1.2},
  // Sun knight: the sun does the work
  sunlance:{length:9,width:1.8,delay:.12,power:2.8},sunleap:{speed:16,time:.5,radius:3.2,power:2.2,stun:.8,knock:3,lift:1},sunbanner:{time:8,radius:5,defence:60,heal:.03,burn:.35},
  sunrise:{radius:7.5,rings:4,gap:.35,power:1.3,blind:2.5,heal:.03},
  // Battle robot: a wind-up toy
  windup:{time:8,haste:.35,range:6,zap:.5,power:.55},magnethands:{range:9,cone:.25,delay:.2,gap:1.8,power:2.4,stun:1.2},flyinggears:{count:3,fan:.32,range:9,speed:15,size:.55,power:1.2},
  toytrain:{time:6,radius:4.2,cars:4,space:.4,size:.9,spin:1.9,power:1.3,rehit:.45,knock:1.5,heal:.3},
  // Tyrannosaur: a big baby
  bigstomps:{count:3,gap:.4,radius:3.6,power:1,stun:1.8,heal:.12},tailspring:{speed:18,time:.5,radius:3.2,power:1.8,knock:4},bonerang:{range:9,speed:14,size:.65,power:1.8},
  stampede:{rows:6,gap:.35,length:14,width:7,speed:12,power:1.2,knock:2},
  // Flower fairy: a garden with a door
  pollen:{radius:3.6,time:5,tick:.5,power:.4,slow:.8,heal:.03},tuliphop:{speed:20,time:.45,radius:2.6,power:1.3},lullaby:{radius:6.5,sleep:4,heal:.15},
  secretgarden:{radius:5,time:8,tick:.5,heal:.045,range:9,power:.5},
  // Pirate captain: a bathtub sea
  bathtub:{speed:22,time:.45,power:1.8,radius:3,splash:1,slow:2},treasure:{range:12,fallback:7,flight:.5,radius:3.2,power:2.5,mark:6},whirlpool:{range:12,fallback:6,radius:5,time:3.5,tick:.5,pull:.35,power:.5,slow:.8},
  kraken:{range:13,fallback:6,count:6,ring:2.4,spacing:.16,rise:.5,radius:2.4,power:1.5,stun:.8},
  // Vampire count: tomatoes and candlelight
  tomato:{count:3,gap:.16,range:12,speed:15,radius:1.9,power:1.7,heal:.05},capecocoon:{time:1.6,heal:.2,radius:3.6,power:3,knock:3},eveningmist:{time:4,haste:.45,drop:.4,radius:2.1,stay:2.5,tick:.5,power:.6,slow:1},
  midnightwaltz:{radius:6,beats:8,gap:.75,power:1,heal:.03},
  // Snowman: a snow day
  carrots:{count:3,fan:.2,range:12,speed:18,size:.4,power:1.5},sled:{speed:22,time:.5,power:1.3,trail:5,width:1.6,slow:1},snowangel:{radius:5,power:1.4,freeze:2.5,heal:.15},
  snowglobe:{radius:6.5,time:4,tick:.5,power:.45,slow:1,finale:3,stun:1.5},
  // The uniforms
  popgun:{count:5,spread:.4,power:1.2,range:12},sandbag:{time:6,radius:2.6,defence:60,power:.5,knock:4},flare:{range:12,fallback:6,delay:.5,radius:5,blind:4,mark:6},
  airdrop:{range:14,fallback:7,count:5,ring:2.6,fall:1.2,spacing:.2,radius:2.2,power:2,heal:.15},
  surfride:{speed:26,time:.35,power:1.4},whistle:{radius:8,stun:2.5},lighthouse:{life:6,turn:Math.PI,reach:12,width:.3,power:1.2,blind:1.5,rehit:.6},
  ribbon:{speed:24,time:.35,boost:.3,boostTime:3},fan:{radius:7,cone:.64,power:1.2,knock:5,slow:3},lanterns:{count:8,ring:4,rise:1,spacing:.18,radius:2.4,power:1.6,heal:.02},
  kite:{time:5,speed:.3},ink:{radius:5,stun:3,power:.8},dragondance:{time:5,tick:.5,radius:4.2,power:.7},
  starshield:{time:3,radius:3,power:1,knock:4},torch:{time:6,bonus:.3,heal:.1,radius:6,blind:2},fireworks:{count:10,range:14,fallback:7,spacing:.15,rise:.6,radius:2.2,power:1.5},
  bamboo:{speed:16,time:.5,radius:3,power:1.4,knock:2},drum:{beats:3,gap:.35,radius:7,power:.6,knock:2.5,stun:1.5},bigstar:{range:14,fallback:6,delay:.7,radius:5,power:4,lift:1.25,slow:3},
  // The dawn star dancer: a ribbon that gathers and ties, a glow that guards, heals and cheers the pets on, a step that leaves a slowing trail, a ring of stars and a last burst.
  lasso:{radius:6,cone:.5,power:1.2,pull:2.5,gap:1.4,bind:1.5},dawnglow:{time:3,heal:.15,cheer:.5,cheerTime:6},
  sparklestep:{speed:24,time:.35,trail:5,width:1.6,tick:.5,slow:1,power:.2},
  starshower:{count:8,ring:3.2,fall:.5,spacing:.12,radius:2.2,power:1.1,finale:.3,finalRadius:6,finalPower:2.4,stun:1.5},
} as const;
/**
 * Summons creatures can fight: hit points as a fraction of the explorer's max health, body radius (m), and whether it
 * is a decoy. A creature within DECOY.lure m of a decoy (the ninja's paper doll) goes for it before any explorer; the
 * sandbag wall is attacked when it is a creature's nearest target. A blow, a shot or an area that reaches a summon hurts
 * the summon, not you; at 0 hit points it pops, as when its time runs out.
 */
export const SUMMON_HP:Readonly<Record<string,{hp:number;r:number;taunt?:boolean}>>={doll:{hp:.6,r:.45,taunt:true},sandbag:{hp:.9,r:.5}};
/** Stolen life (weapon life steal, the vampire's tomatoes) heals at most this share of max HP per second, all sources together. */
export const LIFESTEAL_CAP_PER_SECOND=.06;
/** Online each explorer shares at most `max` hittable summons (server-checked); `lure` is a decoy's pull (m). */
export const DECOY={max:4,lure:8} as const;
/** How fast a shot sent back by a pet flies home (m/s). */
export const RETURN_SPEED=16;
/** A hittable summon as creatures see it (CombatSimulation.decoys, the online pose). `ring`: the sandbag wall's radius round x/z. */
export interface DecoyPose{id:number;kind:string;x:number;z:number;r:number;hp:number;maxHp:number;taunt:boolean;life:number;ring?:number}
/** Longest life of each hittable summon (s), for the server's checks. */
const SUMMON_LIFE:Record<string,number>={doll:DZ.shadowswap.life,sandbag:DZ.sandbag.time};
/** Where piece `i` of `n` that circle someone is, `age` s after the cast, as metres from them: the hit and the picture use the same circle. */
export const orbit=(i:number,n:number,age:number,spin:number,radius:number):CombatPoint=>{const a=i/n*Math.PI*2+age*spin;return {x:Math.sin(a)*radius,z:Math.cos(a)*radius};};
/**
 * The summons an explorer's pose may share with the room (server.mjs): only live hittable ones, at most DECOY.max
 * (decoys first, then the nearest), nothing past its kind's lifetime, every number finite and clamped.
 */
export function shareableDecoys(list:readonly Partial<DecoyPose>[],at:CombatPoint):DecoyPose[]{
  const ok=list.filter(d=>d&&typeof d.kind==='string'&&SUMMON_HP[d.kind]&&Number.isInteger(d.id)&&[d.x,d.z,d.hp,d.maxHp,d.life].every(Number.isFinite)&&d.hp!>0&&d.maxHp!>0&&d.life!>0&&d.life!<=SUMMON_LIFE[d.kind]+.5)
    .map(d=>{const s=SUMMON_HP[d.kind!];return {id:d.id!,kind:d.kind!,x:Math.round(d.x!*100)/100,z:Math.round(d.z!*100)/100,r:s.r,hp:Math.round(Math.min(d.hp!,d.maxHp!)),maxHp:Math.round(d.maxHp!),taunt:!!s.taunt,life:Math.round(d.life!*10)/10,...(d.kind==='sandbag'?{ring:DZ.sandbag.radius}:{})};});
  return ok.sort((a,b)=>Number(b.taunt)-Number(a.taunt)||Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z)).slice(0,DECOY.max);
}
/** Where a creature at `from` strikes a summon: its centre, or for the sandbag ring the nearest point of the wall. */
export function decoyPoint(d:{x:number;z:number;ring?:number},from:CombatPoint):CombatPoint{
  if(!d.ring)return {x:d.x,z:d.z};const dx=from.x-d.x,dz=from.z-d.z,l=Math.hypot(dx,dz);
  return l<1e-6?{x:d.x+d.ring,z:d.z}:{x:d.x+dx/l*d.ring,z:d.z+dz/l*d.ring};
}
/** Kit skills that are the uniform weapon specials (special()). */
const SPECIAL_SKILLS=new Set(['anchor','lotus','dragon','eagle','goldstar']);
import { skillTuning } from './skill-upgrades.ts';
import { MOVES, AIR_MOVES, airDashTurn, lobLanding, lobPower, lobReaches, moveAt, quakeStuns, rainPoints, skyQuakeCap, skyQuakePower } from './moves.ts';
import { CHAIN, chainKind, chainLaunches, chainNext, chainPower } from './five-rules.ts';
import { DOG_TOSS_FLIGHT, DOG_TOSS_RANGE } from './guard-dog.ts';
import { PetCrew, PET_RULES, guardCut, type GuardEvent, type PetFighter } from './pet-guard.ts';
import { PetSurge, SURGE, fireSignature, signatureOf, type SurgeEvent, type SurgeOps } from './pet-surge.ts';
/** A disguise skill cast from a jump (air-cast.ts). */
export interface DisguiseAir { power?:number; cap?:(target:CombatTarget)=>number; grounded?:boolean; landed?:boolean; arrive?:()=>void }
export interface CombatHost {
  position(): CombatPoint; facing(): number; face(angle: number): void;
  targets(): CombatTarget[]; weapon(): WeaponProfile; stats(): CombatStats;
  move(x: number, z: number): void; /** A portal's move (backstab, teleport): past bodies that block walking (main.ts); without it, move. */ teleport?(x: number, z: number): void; hit(target: CombatTarget, hit: CombatHit): number|void;
  effect(effect: CombatEffect): void; clearShot?(from: CombatPoint, to: CombatPoint): boolean;
  heal?(fraction: number): void;
  moving?():boolean;
  /** The pet in this slot has just shot (its body strikes). */
  petShot?:(slot:number)=>void;
  /** A worn pet that may fight (pet-guard.ts petFighter): where it is, its shot, and its guard. */
  pet?():PetFighter|null;
  /** The pet in the second slot (pet-slots.ts): the same shape, its own cooldown. */
  pet2?():PetFighter|null;
  /** The guard dog when it may fight (following you away from home, guard-dog.ts): where it is, its toss factor and rate, and your target. */
  dog?():PetFighter|null;
  /** The creature the explorer has chosen (pets go for it first, pet-guard.ts). */
  focus?():string|null|undefined;
  /** The explorer's health as a share of full (a mending pet looks at it). */
  health?():number;
  /** A pet's guard fired (pet-guard.ts): the browser draws it; the server tells the explorer it protected. */
  guarded?(event:GuardEvent):void;
  /** A pet surged, fired its signature, sent a shot back or began to shrink (pet-surge.ts): the browser draws it; the server tells its explorer. */
  surged?(event:SurgeEvent):void;
  /** 'stun' freezes or roots a creature in place (no damage). */
  status?(target:CombatTarget,kind:'slow'|'blind'|'stun',duration:number):void;
  moveTarget?(target:CombatTarget,x:number,z:number):void;
  /** Upgrade level of base skill slot 0-3 (skill-upgrades.ts); missing = 0. */
  skillLevel?(index:number):number;
  /** Metres the explorer is above the ground in a jump (the solo game with jumping on); missing = 0. */
  height?():number;
}
export interface Projectile extends CombatPoint { id: number; direction: CombatPoint; speed: number; remaining: number; radius: number; color: string; kind: string; multiplier: number; hit: Set<string>; pierce: boolean; stun: number; lift: number; explosion: number; homing?:string; initialRadius?:number; helper?: boolean; /** A basic attack's shot (a gun): elite-roles.ts 'shot'. */ basic?: boolean; /** Fired by a summon (the garden's sunflowers): it never heals the explorer. */ summoned?: boolean;
  /** Bursts in an area of this radius where it lands (first creature, or the end of its flight) instead of a direct hit. */
  burst?:number; burstLift?:number;
  /** Fired from the air (solo): the height it left from and the range it had then; it is drawn flying down to its target. */
  y?:number; reach?:number;
  /** Seconds a creature it touches is slowed. */
  slow?:number;
  /** How its burst looks, and the share of the explorer's health a burst that hits someone gives back. */
  pop?:EffectLook; mend?:number;
  /** A boomerang: 'out' turns round at the end of its flight (or at a wall) and strikes again on the way 'home' to the explorer. */
  back?:'out'|'home' }
export interface CombatAlly extends CombatPoint {id:number;kind:'doll'|'lighthouse'|'sandbag';life:number;cooldown:number;orbit:number;facing?:number;
  /** Hittable summons (SUMMON_HP): hit points left and at full; `hurt` counts down a short flash after a blow; `ring` is the sandbag wall's radius. */
  hp?:number;maxHp?:number;hurt?:number;ring?:number}
export const BASE_SKILLS = [
  { name: 'Petal Gale', icon: '🌸', cd: 7, description: 'Spin for two seconds, striking nearby enemies repeatedly.' },
  { name: 'Breeze Step', icon: '🍃', cd: 4, description: 'Rush forward, striking every enemy along your path once.' },
  { name: 'Root Quake', icon: '🪨', cd: 9, description: 'Leap and land with a shockwave that throws enemies into the air.' },
] as const;
export const SPECIALS: Record<string,{name:string;icon:string;cd:number}> = {
  volley:{name:'Cork barrage',icon:'🍾',cd:7},anchor:{name:'Anchor swing',icon:'⚓',cd:8},lotus:{name:'Lotus petals',icon:'🪷',cd:9},dragon:{name:'Dragon fan',icon:'🐉',cd:8},eagle:{name:'Eagle strike',icon:'🦅',cd:8},goldstar:{name:'Golden star burst',icon:'⭐',cd:9},
  fist:{name:'Paw Storm',icon:'🐾',cd:6},crescent:{name:'Crescent slash',icon:'🌙',cd:6},gore:{name:'Tusk rush',icon:'🐗',cd:7},wave:{name:'Blade waves',icon:'🌊',cd:6},
  peastorm:{name:'Pea barrage',icon:'🟢',cd:8},bigbubble:{name:'Bubble prison',icon:'🫧',cd:10},nova:{name:'Thorn nova',icon:'🌵',cd:9},blizzard:{name:'Blizzard',icon:'❄️',cd:9},
  magma:{name:'Magma pillars',icon:'🌋',cd:8},thunder:{name:'Thunder chain',icon:'⚡',cd:9},bonk:{name:'Giant bonk',icon:'🔨',cd:7},tsunami:{name:'Wave fan',icon:'🌊',cd:9},
  whirl:{name:'Moon cyclone',icon:'🌪️',cd:8},starfall:{name:'Starfall',icon:'🌠',cd:9},inferno:{name:'Inferno ring',icon:'🔥',cd:9},laser:{name:'Rainbow laser',icon:'🌈',cd:8},
};
export function attackRange(weapon?: string|WeaponProfile, targetRadius=.8): number {
  if(typeof weapon==='object')return Math.max(.5,weapon.range??1)+(weapon.kind==='gun'?0:targetRadius);
  return weapon==='blaster'||weapon?.startsWith('gun_')?8:2.7;
}
export function distanceToSegment(point:CombatPoint,from:CombatPoint,to:CombatPoint) {
  const dx=to.x-from.x,dz=to.z-from.z,length=dx*dx+dz*dz;
  const fraction=length?Math.max(0,Math.min(1,((point.x-from.x)*dx+(point.z-from.z)*dz)/length)):0;
  return Math.hypot(point.x-from.x-dx*fraction,point.z-from.z-dz*fraction);
}
const direction=(angle:number)=>({x:Math.sin(angle),z:Math.cos(angle)});
const SHOT_COLORS:Record<string,string>={crane:'#fff3ff',gear:'#ffc24a',bone:'#fff6dc',seed:'#ffd23f',tomato:'#ff4b3a',carrot:'#ff8a2a'};
const colorFor=(kind:string)=>ELECTRIC_SHOTS.has(kind)?ELECTRIC_COLOR:kind.includes('ice')?'#a9eeff':kind.includes('fire')?'#ff985f':kind.includes('bubble')?'#b6eaff':kind.includes('spike')?'#cae482':kind.includes('star')?'#ffe689':kind==='cork'?'#e8c08a':SHOT_COLORS[kind]??'#c4ec9f';
/** The colour of a shot of `kind` (the dive of a gun lands in it, air-cast.ts). */
export const shotColor=(kind:string)=>colorFor(kind);
type Scheduled={at:number;run:()=>void};

/** Independently authored fixed-step combat; every delayed effect follows game pause. */
export class CombatSimulation {
  readonly projectiles: Projectile[]=[];
  readonly allies:CombatAlly[]=[];
  readonly statuses: Record<string,number>={};
  readonly marked=new Map<string,number>();
  private host:CombatHost; private random:()=>number; private time=0; private serial=0; private combo=0;
  /** Damage factor of the levelled skill being cast; delayed hits keep the factor they were cast with. */
  private power=1;private petCooldown=0;private pet2Cooldown=0;private dogCooldown=0;
  private jobs:Scheduled[]=[]; private action:{kind:'dash'|'slam'|'ready'|'rest';until:number;started:number;direction:CombatPoint;speed:number;multiplier:number;hit:Set<string>;
    /** A Quake of the moves: when its ring lands (the leap's top is timed to it). An air dash: it may still turn once. */ peak?:number; air?:boolean; turned?:boolean;
    then?:()=>void}|null=null;
  /** Speed bonus (fraction) while statuses.swift runs; where the sandbag wall stands; next time each creature may be struck by the same circling thing or patch again. */
  private swift=0;private coverAt:CombatPoint|null=null;private rehits=new Map<string,number>();
  /**
   * Jump combat (jump-rules.ts), set by the solo game only. The server's copy of this simulation never touches it, so
   * online damage is exactly what it was. `bonus`: the combo ramp, a factor on the explorer's own hits. `sure`: the
   * next own hit is a critical (a perfect dodge); `spent` tells the game it was used. `launch`: the third hit of the
   * attack chain lifts a small creature `launch` m (0 = off; without the chain, every third basic melee hit lifts an ordinary one).
   */
  readonly edge:{bonus:number;sure:boolean;launch:number;
    /** The basic attack is the three-hit chain of five-rules.ts (the solo game with the switch on). */chain?:boolean;
    /** The four moves of moves.ts replace the four starting skills (the solo game with the switch on). */moves?:boolean;
    /** The creature the explorer has chosen (the Lob aims at it first), and where the stick points (rad; the air dash may turn to it). */target?:()=>CombatTarget|null|undefined;stick?:()=>number|null;
    /** Around the hits of a move that may end a chain ('quake', 'skyquake'): `begin` returns the damage factor (the finisher bonus). */begin?:(move:string)=>number;end?:(move:string)=>void;
    spent?:()=>void;/** The share of a hit a boss lets through (a block; 1 = all of it). */scale?:(target:CombatTarget)=>number;/** A critical multiplier that replaces the stat's for this hit (a hit from the air), or undefined. */crit?:()=>number|undefined}={bonus:1,sure:false,launch:0};
  /** Set while a dive strike deals its damage: a sure critical on this target, and the most it may take from a boss. */
  private forced=false;private hitCap=Infinity;private swings=0;
  /** The attack chain (five-rules.ts): the step of the last press (-1 = none) and when it was. */
  private chainStep=-1;private chainAt=-Infinity;
  /** Which of the chain's three presses the last basic attack was (0 to 2); 0 without the chain. */
  get chainLast(){return Math.max(0,this.chainStep);}
  /** Weapon pair (weapon-pair.ts): a swap starts the new weapon's own chain from its first press. */
  swapped(){this.chainStep=-1;this.chainAt=-Infinity;}
  /** Root Quake cast in the air: the shockwave waits for the landing (land()). */
  private plunge:{radius:number;power:number;height?:number}|null=null;
  /** A Lob throw or a power strike keeps the hands busy until this time: no other attack starts, the feet stay free. */
  private busyUntil=0;
  /**
   * A cast from the air (air-cast.ts). `grounded`: this cast begins on the ground under the explorer, so nothing of it is
   * lifted to the explorer's height. `castCap`: the most each hit of a plunge may take (the dive's cap on a boss).
   * Delayed hits keep both, like the damage factor.
   */
  private grounded=false;private castCap:((target:CombatTarget)=>number)|null=null;
  /** The explorer's height in a jump; 0 on the ground, online and on the server. */
  private get lift(){const h=this.host.height?.()??0;return Number.isFinite(h)&&h>0?h:0;}
  /** `{y}` for an effect that begins at the explorer while it is in the air, else nothing. */
  private up(point:CombatPoint){if(this.grounded)return {};const h=this.lift;if(!h)return {};const p=this.host.position();return Math.hypot(point.x-p.x,point.z-p.z)<.7?{y:h}:{};}
  constructor(host:CombatHost,random:()=>number=Math.random){this.host=host;this.random=random;}
  /** Extra defence from skills: the sun banner's light, the wound-up robot, and the sandbag wall while you stand behind it. */
  get defenseBonus(){
    // The wall gives cover until its time or its hit points run out (ended() clears coverAt).
    const p=this.host.position(),cover=(this.statuses.cover??0)>0&&!!this.coverAt&&Math.hypot(p.x-this.coverAt.x,p.z-this.coverAt.z)<=DZ.sandbag.radius;
    return ((this.statuses.armor??0)>0?DZ.sunbanner.defence:0)+(cover?DZ.sandbag.defence:0);
  }
  /** Extra move speed (fraction): hidden, wound up, in the evening mist, after a ribbon glide, under a kite. */
  get speedBonus(){return (this.statuses.swift??0)>0?this.swift:0;}
  /** Serial of summons only (not shots), so the server's copy of a summon has the same id as the browser's. */
  private allySerial=0;
  /** Adds a summon; a hittable kind (SUMMON_HP) gets its hit points from the explorer's max health. */
  private summon(ally:Omit<CombatAlly,'id'>){const s=SUMMON_HP[ally.kind],maxHp=s?Math.max(1,Math.round((this.host.stats().maxHp??100)*s.hp)):undefined;const made:CombatAlly={...ally,id:++this.allySerial,...(maxHp?{hp:maxHp,maxHp}:{}),...(s&&ally.kind==='sandbag'?{ring:DZ.sandbag.radius}:{})};this.allies.push(made);return made;}
  /** The live hittable summons, as creatures see them. */
  decoys():DecoyPose[]{const out:DecoyPose[]=[];for(const a of this.allies){const s=SUMMON_HP[a.kind];if(s&&(a.hp??0)>0)out.push({id:a.id,kind:a.kind,x:a.x,z:a.z,r:s.r,hp:a.hp!,maxHp:a.maxHp!,taunt:!!s.taunt,life:a.life,...(a.ring?{ring:a.ring}:{})});}return out;}
  /** A creature's blow, shot or area reached summon `id`: it loses `amount` hit points and pops at 0. True when it was hit. */
  hurtAlly(id:number,amount:number){
    const ally=this.allies.find(a=>a.id===id);if(!ally||!((ally.hp??0)>0)||!Number.isFinite(amount)||amount<=0)return false;
    ally.hp=Math.max(0,ally.hp!-amount);ally.hurt=.25;this.tagged('summon',()=>this.emit('impact',{x:ally.x,z:ally.z},.5,'#ffffff'));if(ally.hp<=0)this.pop(ally);return true;
  }
  /** Online the server owns summon health: its count arrives here (0 pops it). */
  setAllyHp(id:number,hp:number){const ally=this.allies.find(a=>a.id===id);if(!ally||ally.hp===undefined||!Number.isFinite(hp))return;if(hp<ally.hp)ally.hurt=.25;ally.hp=Math.max(0,Math.min(ally.maxHp??hp,hp));if(ally.hp<=0)this.pop(ally);}
  private pop(ally:CombatAlly){const i=this.allies.indexOf(ally);if(i<0)return;this.allies.splice(i,1);this.ended(ally);}
  /** A summon is gone (destroyed or its time ran out): the paper doll bursts into confetti, a wall falls. */
  private ended(ally:CombatAlly){
    const at={x:ally.x,z:ally.z};
    if(ally.kind==='doll')this.area(at,DZ.shadowswap.burst,DZ.shadowswap.power,0,0,'#b9a6e8',2,'poof');
    else if(ally.kind==='sandbag'){this.statuses.cover=0;this.coverAt=null;this.visual('dust',at,ally.ring??2.6,.8,'#d8c59a');}
  }
  private haste(amount:number,time:number){this.swift=(this.statuses.swift??0)>0?Math.max(this.swift,amount):amount;this.statuses.swift=Math.max(this.statuses.swift??0,time);}
  get locksMovement(){return !!this.action;}
  /** Ground slam: a fast leap that snaps down onto the target when the shockwave lands at 0.42 s. */
  get airborne(){if(this.action?.kind!=='slam')return 0;const t=(this.time-this.action.started)/(this.action.peak??.42);return t<1?Math.sin(t*Math.PI*.85)*2.6:0;}
  /** The movement skill in progress and its elapsed time, for the explorer's pose. */
  get pose(){const a=this.action;return a&&(a.kind==='dash'||a.kind==='slam')?{kind:a.kind,t:this.time-a.started}:a?.kind==='ready'?{kind:'dash' as const,t:0}:null;}
  /** A move is in progress (a chain, a throw, a wind-up or a recovery): the next attack waits. */
  get busy(){return !!this.action||this.time<this.busyUntil;}
  /** Rushing (the dash itself, on the ground or in the air): nothing hurts the explorer, ground marks included. */
  get rushing(){return this.action?.kind==='dash';}
  /** Seconds the dash in progress still runs (0 when there is none). */
  get dashLeft(){return this.action?.kind==='dash'?Math.max(0,this.action.until-this.time):0;}
  get invulnerable(){return this.action?.kind==='dash'||(this.statuses.shield??0)>0||(this.statuses.invuln??0)>0;}
  reset(){this.grounded=false;this.castCap=null;this.plunge=null;this.busyUntil=0;this.forced=false;this.hitCap=Infinity;this.swings=0;this.chainStep=-1;this.chainAt=-Infinity;this.edge.bonus=1;this.edge.sure=false;this.leechAt=-Infinity;this.leechGot=0;this.summonHit=false;this.allySerial=0;this.swift=0;this.coverAt=null;this.rehits.clear();this.petCooldown=0;this.pet2Cooldown=0;this.dogCooldown=0;this.crew.reset();this.surge.reset();this.jobs=[];this.projectiles.length=0;this.allies.length=0;this.marked.clear();this.action=null;for(const key of Object.keys(this.statuses))delete this.statuses[key];}
  private portal(x:number,z:number){if(this.host.teleport)this.host.teleport(x,z);else this.host.move(x,z);}
  nearest(range=12){const p=this.host.position();return this.host.targets().filter(t=>t.hp>0&&Math.hypot(t.x-p.x,t.z-p.z)<=range+t.radius).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];}
  aim(target?:CombatTarget){const p=this.host.position(),t=target??this.nearest();if(t)this.host.face(Math.atan2(t.x-p.x,t.z-p.z));return this.host.facing();}
  private emit(kind:CombatEffect['kind'],point:CombatPoint,radius:number,color='#e5f6ff',facing=this.host.facing(),look?:EffectLook,quiet=false){this.host.effect({x:point.x,z:point.z,kind,radius,color,facing,source:this.hitSource(),...(look?{look}:{}),...(quiet?{quiet:true}:{}),...this.up(point)});}
  private visual(look:EffectLook,point:CombatPoint,radius:number,duration:number,color='#cfb5f5',facing=this.host.facing()){this.host.effect({x:point.x,z:point.z,kind:'cast',look,radius,duration,color,facing,...this.up(point)});}
  private later(delay:number,run:()=>void){const power=this.power,grounded=this.grounded,cap=this.castCap;this.jobs.push({at:this.time+delay,run:power===1&&!grounded&&!cap?run:()=>{const old=this.power,oldGrounded=this.grounded,oldCap=this.castCap;this.power=power;this.grounded=grounded;this.castCap=cap;try{run();}finally{this.power=old;this.grounded=oldGrounded;this.castCap=oldCap;}}});}
  /** Set while a pet projectile deals its damage. */
  private helperShot=false;
  /** The hit source (elite-roles.ts): set round a dive, a Quake ring and the projectile loop; `basicCall` while basic() runs. */
  private tag:HitSource|undefined;private basicCall=false;
  /** The source of a hit or effect made now (see `tag`). */
  private hitSource():HitSource{return this.striking?'power':this.tag??(this.helperShot?'pet':this.summonHit?'summon':this.basicCall?'melee':'skill');}
  private tagged<R>(tag:HitSource,run:()=>R):R{const old=this.tag;this.tag=tag;try{return run();}finally{this.tag=old;}}
  /** Set while a summon (the lighthouse, the garden's sunflowers) deals damage: pets and summons never heal their owner. */
  private summonHit=false;
  /** Life stolen in the current one-second window (HP); see LIFESTEAL_CAP_PER_SECOND. */
  private leechAt=-Infinity;private leechGot=0;
  /** Heals `amount` HP of stolen life, at most LIFESTEAL_CAP_PER_SECOND of max HP per second over every source; returns the HP healed. */
  private leech(amount:number){const max=this.host.stats().maxHp??100;if(!(amount>0)||!(max>0))return 0;if(this.time-this.leechAt>=1){this.leechAt=this.time;this.leechGot=0;}
    const healed=Math.max(0,Math.min(amount,max*LIFESTEAL_CAP_PER_SECOND-this.leechGot));if(healed<=0)return 0;this.leechGot+=healed;this.host.heal?.(healed/max);return healed;}
  /** One hit; returns the damage dealt. */
  private damage(target:CombatTarget,multiplier:number,stun=0,lift=0,knock=0){
    if(target.hp<=0)return 0;const stats=this.host.stats(),p=this.host.position();
    const own=!this.helperShot&&!this.summonHit,sure=own&&(this.forced||this.edge.sure);
    const critical=this.random()<stats.critChance||sure,angle=Math.atan2(target.x-p.x,target.z-p.z);
    const bonus=(this.statuses.stealth>0?DZ.shadowswap.bonus:1)*(this.marked.has(target.id)?1.5:1)*((this.statuses.rally??0)>0?1+DZ.torch.bonus:1)*(own?this.surge.bonus(target):1);
    this.statuses.stealth=0;
    const share=this.edge.scale?.(target)??1;
    const amount=Math.max(1,Math.min(this.hitCap,own&&this.castCap?this.castCap(target):Infinity,Math.round(stats.attack*multiplier*this.power*bonus*(own?this.edge.bonus:1)*share*(critical?((own?this.edge.crit?.():undefined)??stats.critDamage??2):1)*(.9+this.random()*.2))));
    if(own&&this.edge.sure){this.edge.sure=false;this.edge.spent?.();}
    const source=this.hitSource();
    const applied=this.host.hit(target,{amount,critical,stun,lift,knock,direction:direction(angle),source,...(this.helperShot?{helper:true}:{}),...(share<1?{blocked:true}:{})});
    const dealt=typeof applied==='number'?Math.max(0,Math.min(amount,applied)):amount;
    if(own)this.crew.noteStruck(target.id,this.time); // the explorer's own blow: its pets may join in (pet-guard.ts)
    const lifesteal=stats.lifesteal??0;
    if(lifesteal>0&&dealt>0&&!this.helperShot&&!this.summonHit)this.leech(dealt*lifesteal);
    return dealt;
  }
  private within(point:CombatPoint,radius:number){return this.host.targets().filter(t=>t.hp>0&&Math.hypot(t.x-point.x,t.z-point.z)<=radius+t.radius);}
  private area(point:CombatPoint,radius:number,multiplier:number,stun=0,lift=0,color='#e5f6ff',knock=1.2,look?:EffectLook,quiet=false){
    this.emit('ring',point,radius,color,this.host.facing(),look,quiet);
    for(const target of this.within(point,radius))this.damage(target,multiplier,stun,lift,knock);
  }
  /** The nearest creature's spot within `range`, else `fallback` m straight ahead. */
  private spot(range:number,fallback:number,d:CombatPoint){const t=this.nearest(range),p=this.host.position();return t?{x:t.x,z:t.z}:{x:p.x+d.x*fallback,z:p.z+d.z*fallback};}
  private burst(shot:Projectile,point:CombatPoint){if(shot.pop){if(shot.mend&&this.within(point,shot.burst!).length)this.leech(shot.mend*(this.host.stats().maxHp??100));this.area(point,shot.burst!,shot.multiplier,shot.stun,shot.burstLift??0,shot.color,1,shot.pop);return;}this.emit('impact',point,.7,shot.color,this.host.facing(),ELECTRIC_SHOTS.has(shot.kind)?'shock':'blast');this.area(point,shot.burst!,shot.multiplier,shot.stun,shot.burstLift??0,shot.color,1.5,ELECTRIC_SHOTS.has(shot.kind)?'shock':'blast');}
  private arc(radius:number,multiplier:number,threshold:number,target?:CombatTarget,knock=1.2,lift=0,/** Which creatures `lift` raises (default: every ordinary one). */lifts?:(enemy:CombatTarget)=>boolean){
    const p=this.host.position(),d=direction(this.host.facing());this.host.effect({x:p.x,z:p.z,kind:'arc',source:this.hitSource(),radius,color:this.host.weapon().fx??'#fff4c8',facing:this.host.facing(),arc:2*Math.acos(Math.max(-1,Math.min(1,threshold))),...this.up(p)});
    for(const enemy of this.host.targets()){
      const x=enemy.x-p.x,z=enemy.z-p.z,length=Math.hypot(x,z);
      if(enemy.hp>0&&length<=radius+enemy.radius&&(enemy===target||length===0||(x*d.x+z*d.z)/length>=threshold))this.damage(enemy,multiplier,.15,enemy.boss||(lifts&&!lifts(enemy))?0:lift,knock);
    }
  }
  shoot(kind:string,angle:number,multiplier=1,range=11,extras:Partial<Projectile>={}){
    const p=this.host.position(),d=direction(angle);
    // From the air (solo) the explorer's own shot leaves at its height and flies down; a summon's or a pet's starts where that stands.
    const h=extras.helper||extras.summoned||this.grounded?0:this.lift,high=h>0&&Math.hypot((extras.x??p.x)-p.x,(extras.z??p.z)-p.z)<.7?{y:h,reach:Math.max(.5,range)}:{};
    this.projectiles.push({...high,id:++this.serial,x:p.x+d.x*.6,z:p.z+d.z*.6,direction:d,speed:kind==='wave'||kind==='dragon'?13:kind==='bigbubble'?7:19,remaining:range,radius:kind==='bigbubble'?.8:.22,color:colorFor(kind),kind,multiplier:multiplier*this.power,hit:new Set(),pierce:kind==='wave'||kind==='dragon',stun:kind==='ice'?1.5:0,lift:kind==='bigbubble'?3:0,explosion:kind==='fireball'?2:0,...(this.basicCall?{basic:true}:{}),...extras});
  }
  /** `factor` scales the hit (an air swing, jump-rules.ts AIR.swing); the server never passes it. */
  basic(target?:CombatTarget,factor=1){
    if(this.action||this.time<this.busyUntil)return false;const weapon=this.host.weapon();if(weapon.kind==='rod')return false;
    target??=this.nearest(attackRange(weapon));if(!target)return false;
    const p=this.host.position();if(Math.hypot(target.x-p.x,target.z-p.z)>attackRange(weapon,target.radius))return false;
    const angle=this.aim(target);
    if(this.edge.chain&&!this.lift){this.chainHit(weapon,target,angle);this.surgePress(this.chainStep);return true;}
    // The launcher: with edge.launch set, every third melee hit pops ordinary creatures into the air.
    const launch=weapon.kind!=='gun'&&this.edge.launch>0&&(this.swings=(this.swings+1)%3)===0?this.edge.launch:0;
    this.power=factor;this.basicCall=true;try{
    if(weapon.kind==='gun'){
      const count=Math.max(1,weapon.spread??1);for(let i=0;i<count;i++)this.shoot(weapon.shot??'pea',angle+(count===1?0:(i/(count-1)-.5)*.6),count>1?.45:1,(weapon.range??8)+1);
    }else if(weapon.kind==='sword')this.arc(weapon.range??2,1.1,weapon.arc??.2,target,1.2,launch);
    else{this.combo=(this.combo+1)%3;this.arc(1.6,this.combo===0?1.5:1,.5,target,this.combo===0?2.2:.8,launch);}// the reference's punch knock: 0.8, 2.2 on the third
    }finally{this.power=1;this.basicCall=false;}this.surgePress();
    return true;
  }
  /**
   * One press of the attack chain (five-rules.ts CHAIN; solo, with the switch on, on the ground): cut, back-cut and an
   * overhead blow with a blade; jab, jab and a hook with paws; shot, shot and a double shot with a gun. The third press
   * hits hardest and, with paws or a blade, pops small creatures into the air. The reach is the weapon's own.
   */
  private chainHit(weapon:WeaponProfile,target:CombatTarget,angle:number){
    const kind=chainKind(weapon.kind),step=this.chainStep=chainNext(this.chainStep,this.time-this.chainAt);this.chainAt=this.time;
    const power=chainPower(kind,step,this.host.skillLevel?.(3)??0),last=step===CHAIN.hits[kind].length-1,launch=last&&kind!=='gun'?this.edge.launch||CHAIN.launch:0,lifts=(enemy:CombatTarget)=>chainLaunches(kind,step,enemy);
    if(kind==='gun'){
      const shots=last?CHAIN.shots:1,count=Math.max(1,weapon.spread??1),volley=()=>{for(let i=0;i<count;i++)this.shoot(weapon.shot??'pea',angle+(count===1?0:(i/(count-1)-.5)*.6),(count>1?.45:1)*power/shots,(weapon.range??8)+1);};
      volley();for(let s=1;s<shots;s++)this.later(s*CHAIN.shotGap,volley);
    }else if(kind==='sword')this.arc(weapon.range??2,power,weapon.arc??.2,target,last?CHAIN.knock[step]:1.2,launch,lifts);
    else this.arc(1.6,power,.5,target,CHAIN.knock[step],launch,lifts);
    return true;
  }
  /**
   * The dive strike of a jump (jump-rules.ts DIVE): an area hit where the explorer lands. `sure(target)` makes it a
   * critical on that target, `cap(target)` is the most it may take. Returns the creatures hit. Solo only.
   */
  dive(multiplier:number,radius:number,stun:number,knock:number,sure:(target:CombatTarget)=>boolean,cap:(target:CombatTarget)=>number,color='#ffe9a8'){
    const at=this.host.position(),hit=this.within(at,radius);this.emit('ring',at,radius,color,this.host.facing(),'crater');
    this.tagged('dive',()=>{try{for(const target of hit){this.forced=sure(target);this.hitCap=cap(target);this.damage(target,multiplier,stun,0,knock);}}finally{this.forced=false;this.hitCap=Infinity;}});
    return hit;
  }
  /**
   * The power strike (power-rules.ts): one big hit in the area of `shape` ahead of (or round) the explorer. Its damage is
   * shared out among the creatures in the area, the combo ramp does not raise it, `cap(target)` is the most it may take,
   * and it is a critical only by the ordinary chance. A wave reaches each creature after the distance to it. Solo only.
   */
  /** True while a power strike deals its damage: its own hits do not fill the next charge. */
  striking=false;
  powerStrike(shape:PowerShape,level:number,cap:(target:CombatTarget)=>number=powerCap){
    const at={...this.host.position()},facing=this.host.facing(),found:{target:CombatTarget;along:number}[]=[];
    for(const target of this.host.targets()){if(target.hp<=0)continue;const along=powerReach(shape,level,at,facing,target);if(along>=0)found.push({target,along});}
    const share=powerShare(level,found.length),strike=(target:CombatTarget)=>{
      if(target.hp<=0)return;const bonus=this.edge.bonus,old=this.power;this.edge.bonus=1;this.power=1;this.hitCap=cap(target);this.striking=true;
      try{this.damage(target,share,POWER.stun,target.boss?0:POWER.lift,POWER.knock);}finally{this.edge.bonus=bonus;this.power=old;this.hitCap=Infinity;this.striking=false;}
    };
    for(const {target,along} of found){const wait=powerDelay(shape,along);if(wait>0)this.later(wait,()=>strike(target));else strike(target);}
    this.busyUntil=Math.max(this.busyUntil,this.time+POWER.recovery);
    return found.length;
  }
  /** The explorer touched down: a Root Quake cast in the air lands its (wider, stronger) shockwave now. True when it did. */
  land(){
    const p=this.plunge;if(!p)return false;this.plunge=null;const old=this.power;this.power=p.power;
    if(p.height!==undefined){try{this.quakeRing(p.radius,skyQuakePower(p.height),AIR_MOVES.dive.lift,AIR_MOVES.dive.stun,'skyquake',skyQuakeCap);}finally{this.power=old;}return true;}
    try{this.tagged('quake',()=>this.area(this.host.position(),p.radius,2.3,.8,2.5,'#ffd091',1.2,'crater'));}finally{this.power=old;}return true;
  }
  /** A Root Quake is waiting for the landing. */
  get plunging(){return !!this.plunge;}
  /** Runs `go` `count` times, `gap` s apart, the first after `first` s. */
  private every(count:number,gap:number,go:(i:number)=>void,first=0){for(let i=0;i<count;i++)this.later(first+i*gap,()=>go(i));}
  /** What a dash leaves on the ground from `from` to where the explorer is now: `touch` runs for every creature on that line each `tick` s until it fades. */
  private trail(look:EffectLook,from:CombatPoint,time:number,width:number,tick:number,color:string,touch:(target:CombatTarget)=>void){
    const to={...this.host.position()},length=Math.hypot(to.x-from.x,to.z-from.z);if(length<.5)return;
    this.host.effect({x:(from.x+to.x)/2,z:(from.z+to.z)/2,kind:'cast',look,radius:length/2,duration:time,color,facing:Math.atan2(to.x-from.x,to.z-from.z)});
    this.every(time/tick,tick,()=>{for(const t of this.host.targets())if(t.hp>0&&distanceToSegment(t,from,to)<=width+t.radius)touch(t);});
  }
  /** True when `key` was not struck in the last `gap` s; it is struck now. */
  private fresh(key:string,gap:number){if((this.rehits.get(key)??-1)>this.time)return false;this.rehits.set(key,this.time+gap);return true;}
  /** The live creatures within `range` m, nearest first. */
  private close(range:number){const p=this.host.position(),far=(t:CombatTarget)=>Math.hypot(t.x-p.x,t.z-p.z);return this.host.targets().filter(t=>t.hp>0&&far(t)<=range+t.radius).sort((a,b)=>far(a)-far(b));}
  /** The live creatures in a lane `length` m long and `width` m wide from `p` along `d`, and how far along each stands. */
  private lane(p:CombatPoint,d:CombatPoint,length:number,width:number){return this.host.targets().map(target=>({target,along:(target.x-p.x)*d.x+(target.z-p.z)*d.z})).filter(({target:t,along})=>t.hp>0&&along>-t.radius&&along<length+t.radius&&Math.abs((t.x-p.x)*d.z-(t.z-p.z)*d.x)<=width/2+t.radius);}
  private standsIn(p:CombatPoint,radius:number){const at=this.host.position();return Math.hypot(at.x-p.x,at.z-p.z)<radius;}
  /** The things circling the explorer (their stars, a toy train) strike what they touch, each creature at most once per `rehit` s. */
  private circle(key:string,K:{time:number;radius:number;size:number;spin:number;power:number;rehit:number;knock?:number},at:(age:number)=>CombatPoint[]){
    this.every(Math.round(K.time/.05),.05,i=>{const p=this.host.position();for(const o of at(i*.05))for(const t of this.within({x:p.x+o.x,z:p.z+o.z},K.size))if(this.fresh(key+t.id,K.rehit)){this.damage(t,K.power,0,0,K.knock??0);this.emit('impact',t,.6,key==='star'?'#ffe27a':'#ffd23f');}});
  }
  /** Rush forward `speed`×`duration` m, untouchable; multiplier 0 passes through without hitting. */
  private dash(multiplier=1.7,speed=30,duration=.24,extra:{then?:()=>void;/** The moves aim at the chosen creature first. */target?:CombatTarget}={}){
    const aimed=this.aim(extra.target);this.action={kind:'dash',started:this.time,until:this.time+duration,direction:direction(aimed),speed,multiplier:multiplier*this.power,hit:new Set(),...extra};this.visual('rush',this.host.position(),2,duration,'#e9fbff',aimed);
  }
  /**
   * `air`: cast in the air (jump-rules.ts AIR; solo only, the server never passes it). Breeze Step becomes an air dash
   * that hits harder; Root Quake skips its leap and lands a wider, stronger shockwave when the explorer touches down.
   */
  skill(index:number,special='fist',air?:{dash:number;quakeRadius:number;quakePower:number;/** Metres up (the moves' heavy dive is stronger from higher). */height?:number}){
    if(this.busy)return false;
    // The moves are in the first three slots; the fourth (the crown) is the weapon's or uniform's own special, cast as ever (no air form).
    if(this.edge.moves&&index!==3){const move=moveAt(index);return move?this.move(move,index,air):false;}
    if(index===3)air=undefined;
    this.aim();
    const tuning=skillTuning(index,this.host.skillLevel?.(index)??0);this.power=tuning.damage;
    try{
      if(index===0){const radius=(this.host.weapon().kind==='sword'?3.4:2.8)+tuning.radius;this.host.effect({...this.host.position(),kind:'cast',look:'whirl',radius,color:'#e5f6ff',duration:2.2});for(let i=0;i<10;i++)this.later(i*.22,()=>this.area(this.host.position(),radius,.55,0,0,'#e5f6ff',1.2,undefined,true));}
      else if(index===1)this.dash(1.7*(air?.dash??1));
      else if(index===2&&air){this.plunge={radius:4.4+tuning.radius+air.quakeRadius,power:tuning.damage*air.quakePower};}
      else if(index===2){this.action={kind:'slam',started:this.time,until:this.time+.8,direction:direction(this.host.facing()),speed:0,multiplier:0,hit:new Set()};this.host.effect({...this.host.position(),kind:'cast',radius:4.4+tuning.radius,color:'#ffd091',duration:.45});this.later(.42,()=>this.tagged('quake',()=>this.area(this.host.position(),4.4+tuning.radius,2.3,.8,2.5,'#ffd091',1.2,'crater')));}
      else return this.special(special);
      return true;
    }finally{this.power=1;}
  }
  /**
   * One of the three moves (moves.ts; solo, with the switch on). `air`: its air form. The numbers are the table's, scaled
   * by the slot's upgrade level exactly as the old skill was (damage, radius, cooldown).
   */
  private move(move:'rush'|'quake'|'lob',index:number,air?:{height?:number}){
    if(this.time<this.busyUntil)return false;
    const tuning=skillTuning(index,this.host.skillLevel?.(index)??0);this.power=tuning.damage;
    try{
      if(move==='rush'){
        const R=MOVES.rush,time=R.length/R.speed;
        if(air){this.dash(AIR_MOVES.dash.power,R.speed,time,{target:this.chosen(R.length+2)});if(this.action)this.action.air=true;}
        else{
          // A short crouch, the pass, then a pause behind whatever was passed.
          this.aim(this.chosen(R.length+2));this.action={kind:'ready',started:this.time,until:this.time+R.windup+.05,direction:direction(this.host.facing()),speed:0,multiplier:0,hit:new Set()};
          this.later(R.windup,()=>this.dash(R.power,R.speed,time,{target:this.chosen(R.length+2),then:()=>{this.action={kind:'rest',started:this.time,until:this.time+R.recovery,direction:direction(this.host.facing()),speed:0,multiplier:0,hit:new Set()};}}));
        }
      }else if(move==='quake'){
        const Q=MOVES.quake,radius=Q.radius+tuning.radius;
        if(air){this.plunge={radius:AIR_MOVES.dive.radius+tuning.radius,power:tuning.damage,height:Math.max(0,air.height??0)};return true;}
        this.aim(this.chosen(radius));this.action={kind:'slam',started:this.time,until:this.time+Q.windup+Q.recovery,peak:Q.windup,direction:direction(this.host.facing()),speed:0,multiplier:0,hit:new Set()};
        this.host.effect({...this.host.position(),kind:'cast',radius,color:'#ffd091',duration:Q.windup});
        this.later(Q.windup,()=>this.quakeRing(radius,Q.power,Q.lift,Q.stun,'quake'));
      }else{
        const L=MOVES.lob,p=this.host.position(),splash=L.splash+tuning.radius;
        if(air){
          // Rain: three smaller shots straight down, the first under the explorer and the rest in a line ahead.
          const R=AIR_MOVES.rain,angle=this.aim(this.chosen(R.spacing*R.shots+1));this.busyUntil=this.time+R.gap*R.shots;
          rainPoints(p,angle).forEach((point,i)=>{const at=R.fall+i*R.gap;
            this.host.effect({...point,kind:'cast',look:'petalfall',radius:R.radius,duration:at,color:'#ff8fc8',facing:angle});
            this.later(at,()=>{this.emit('ring',point,R.radius,'#ffd0e4',angle,'petalburst');for(const t of this.within(point,R.radius))this.damage(t,R.power,0,0,.8);});});
          return true;
        }
        // The chosen creature first, else the nearest in range, else straight ahead; the spot is marked for the whole wind-up and flight.
        const chosen=this.edge.target?.(),pick=chosen&&chosen.hp>0&&lobReaches(p,chosen)?chosen:this.nearest(L.max),landing=lobLanding(p,this.host.facing(),pick),spot={x:landing.x,z:landing.z};
        this.host.face(landing.facing);this.busyUntil=this.time+L.windup+L.recovery;
        this.host.effect({...spot,kind:'cast',look:'lobmark',radius:splash,duration:L.windup+L.flight,color:'#ff8fc8',facing:landing.facing});
        this.later(L.windup,()=>{const from=this.host.position(),dx=spot.x-from.x,dz=spot.z-from.z;this.host.effect({x:from.x,z:from.z,kind:'cast',look:'lob',radius:Math.max(.5,Math.hypot(dx,dz)),facing:Math.atan2(dx,dz),duration:L.flight,color:'#ff8fc8'});});
        this.later(L.windup+L.flight,()=>{this.emit('ring',spot,splash,'#ffd0e4',landing.facing,'petalburst');
          for(const t of this.within(spot,splash)){const power=lobPower(Math.hypot(t.x-spot.x,t.z-spot.z)-t.radius,splash);if(power>0)this.damage(t,power,0,0,1.2);}});
      }
      return true;
    }finally{this.power=1;}
  }
  /** The creature a move goes for: the chosen one while it is within `range` (edge to edge), else the nearest within it. */
  private chosen(range:number){const p=this.host.position(),t=this.edge.target?.();return t&&t.hp>0&&Math.hypot(t.x-p.x,t.z-p.z)<=range+t.radius?t:this.nearest(range);}
  /** The Quake's ring where the explorer stands: everything in it is hit and launched, the large ones stunned. `cap`: the most one target may take. */
  private quakeRing(radius:number,power:number,lift:number,stun:number,move:string,cap?:(target:CombatTarget)=>number){
    const at=this.host.position(),factor=this.edge.begin?.(move)??1;this.emit('ring',at,radius,'#ffd091',this.host.facing(),'crater');
    this.tagged('quake',()=>{try{for(const target of this.within(at,radius)){if(cap)this.hitCap=cap(target);this.damage(target,power*factor,quakeStuns(target)?stun:0,lift,1.2);}}finally{this.hitCap=Infinity;this.edge.end?.(move);}});
  }
  /**
   * The air swing (moves.ts AIR_MOVES.swing, 'Sky Spin'): one spin that hits everything round the explorer. With the moves
   * on it is what the attack button does while rising with paws or a blade. `damage`: the fourth skill's level factor.
   */
  airSwing(damage=1,radius:number=AIR_MOVES.swing.radius,color='#e5f6ff'){
    if(this.action||this.time<this.busyUntil)return false;const A=AIR_MOVES.swing,p=this.host.position(),old=this.power;
    this.host.effect({x:p.x,z:p.z,kind:'cast',look:'whirl',radius,color,duration:.3,...this.up(p)});this.power=damage;
    try{for(const target of this.within(p,radius))this.damage(target,A.power,.15,0,.8);}finally{this.power=old;}
    return true;
  }
  special(id:string){
    const p={...this.host.position()},angle=this.aim(),d=direction(angle);
    switch(id){
      // Uniform skills (uniform-skills.ts): toy versions that fit each outfit, drawn and voiced like the disguise kits
      case 'volley':this.visual('poof',{x:p.x+d.x*.9,z:p.z+d.z*.9},.9,.6,'#f3e2bd');for(let i=0;i<10;i++)this.later(i*.06,()=>{this.shoot('cork',angle+(this.random()-.5)*.14,.7,15);if(i%3===2)this.visual('poof',{x:this.host.position().x+d.x*.9,z:this.host.position().z+d.z*.9},.5,.3,'#f3e2bd');});break;
      case 'anchor':this.visual('anchor',p,4.4,.7,'#9fd6ff',angle);this.later(.15,()=>this.area(p,4.4,2,.4,3,'#9fd6ff'));break;
      case 'lotus':for(let i=0;i<12;i++)this.shoot('lotus',i*Math.PI/6,.8,8);this.host.heal?.(.08);this.visual('lotus',p,3,1.4,'#ffb3cf');break;
      case 'dragon':for(const offset of [-.45,-.3,-.15,0,.15,.3,.45])this.shoot('dragon',angle+offset,1.3,12);break;
      case 'eagle':this.dash(2.4,30,.3);this.later(.3,()=>{this.emit('ring',this.host.position(),3,'#ffffff');this.area(this.host.position(),3,1.8,.5,2,'#ffffff',1.2,'eagle');});break;
      case 'goldstar':for(let i=0;i<5;i++)this.shoot('star',angle+i*Math.PI*2/5,1.4,11,{pierce:true});this.later(.1,()=>this.area(p,2.6,1.2,.3,1.5,'#ffe34d',1.2,'goldstar'));break;
      case 'fist': for(let i=0;i<6;i++)this.later(i*.14,()=>{this.aim(this.nearest(2.6));this.arc(1.8,.8,.5);});break;
      case 'crescent':this.arc(3.8,2.4,-.05);break;
      case 'gore':this.dash(2,28,.36);break;
      case 'wave':case 'tsunami':{const angles=id==='wave'?[-.28,0,.28]:[-.5,-.25,0,.25,.5];this.visual('surf',p,id==='wave'?10:13,.9,'#7fd0ff',angle);for(const offset of angles)this.shoot('wave',angle+offset,id==='wave'?2:1.6,id==='wave'?12:13);break;}
      case 'peastorm':for(let i=0;i<14;i++)this.later(i*.07,()=>this.shoot('pea',angle+(this.random()-.5)*.9,.8,11));break;
      case 'bigbubble':this.shoot('bigbubble',angle,1.2,11,{stun:3});break;
      case 'nova':case 'blizzard':for(let i=0;i<24;i++)this.shoot(id==='nova'?'thornburst':'ice',i*Math.PI/12,id==='nova'?1.1:1,id==='nova'?8:9);break;
      case 'magma':for(let i=1;i<=5;i++)this.later(i*.09,()=>this.area({x:p.x+d.x*i*1.7,z:p.z+d.z*i*1.7},1.6,1.5,.5,1.8,'#ff9357',1.2,'magma'));break;
      case 'thunder':this.host.targets().filter(t=>t.hp>0&&Math.hypot(t.x-p.x,t.z-p.z)<10).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,6).forEach((target,i,list)=>this.later(i*.09,()=>{const from=i?list[i-1]:this.host.position();this.host.effect({x:from.x,z:from.z,kind:'beam',radius:Math.hypot(target.x-from.x,target.z-from.z),color:'#a6f8ff',facing:Math.atan2(target.x-from.x,target.z-from.z),duration:.3,width:.35,look:'bolt'});this.emit('impact',target,1,'#a6f8ff');this.damage(target,2.4,2);}));break;
      case 'bonk':this.area({x:p.x+d.x*1.6,z:p.z+d.z*1.6},3.6,2.2,3,2,'#ffe14d',1.2,'bonk');break;
      case 'whirl':for(let i=0;i<3;i++)this.later(i*.22,()=>this.area(this.host.position(),4.4,1.4,.2,0,'#c9e8ff',1.2,'whirl'));break;
      case 'starfall':{const target={...(this.nearest(13)??{x:p.x+d.x*6,z:p.z+d.z*6})};for(let i=0;i<12;i++){const a=this.random()*Math.PI*2,r=this.random()*3.6,point={x:target.x+Math.cos(a)*r,z:target.z+Math.sin(a)*r};this.later(i*.09,()=>this.visual('meteor',point,1.6,.22,'#ffe45c'));this.later(i*.09+.22,()=>this.area(point,1.6,1.1,.2,0,'#ffe45c',1.2,'blast'));}break;}
      case 'inferno':for(let i=0;i<10;i++)this.later(i*.05,()=>{const a=i*Math.PI/5;this.area({x:p.x+Math.cos(a)*3.6,z:p.z+Math.sin(a)*3.6},1.8,1.3,.2,1.2,'#ff874c',1.2,'inferno');});break;
      case 'laser':{const end={x:p.x+d.x*14,z:p.z+d.z*14};this.host.effect({...p,kind:'beam',radius:14,color:'#bbfaff',facing:angle,duration:.5,width:1.4,look:'rainbow'});for(const t of this.host.targets())if(t.hp>0&&distanceToSegment(t,p,end)<t.radius+.7)this.damage(t,3,.4,0,2);break;}
      default:return false;
    }return true;
  }
  /**
   * `air`: cast from a jump (air-cast.ts; solo only, the server never passes it). `power`: the plunge's height bonus, a
   * factor on every hit of the cast; `cap`: the most one hit may take; `grounded`: the cast begins on the ground under
   * the explorer; `landed`: a plunge that has just touched down (only the look of its wind asks); `arrive`: called when a
   * blink has moved the explorer.
   */
  disguise(id:string,index:number,air?:DisguiseAir){
    if(this.busy)return false;
    const effect=DISGUISE_KITS[id]?.[index];if(!effect)return false;
    if(!air)return this.cast(effect);
    const power=this.power,grounded=this.grounded,cap=this.castCap;this.power=air.power??1;this.grounded=!!air.grounded;this.castCap=air.cap??null;
    try{return this.cast(effect,air);}finally{this.power=power;this.grounded=grounded;this.castCap=cap;}
  }
  private cast(effect:string,air?:DisguiseAir){
    if(SPECIAL_SKILLS.has(effect))return this.special(effect);
    const p={...this.host.position()},angle=this.aim(),d=direction(angle),K=DZ;
    switch(effect){
      // ---- Superhero (a whirling cape, a paper plane, a comic punch, toy blocks)
      case 'capewhirl':{const k=K.capewhirl;this.statuses.invuln=Math.max(this.statuses.invuln??0,k.time);this.visual('capewhirl',p,k.radius,k.time,'#ff3b4e');this.every(k.hits,k.time/k.hits,()=>this.area(this.host.position(),k.radius,k.power,0,0,'#ff5a5a',k.knock,undefined,true));break;}
      case 'paperplane':this.visual('paperplane',p,1.6,K.paperplane.time+.1,'#ffffff',angle);this.dash(K.paperplane.power,K.paperplane.speed,K.paperplane.time);break;
      case 'comicpow':{const k=K.comicpow;this.visual('comicpow',p,k.length,.8,'#ffd23f',angle);this.later(k.delay,()=>{for(const{target}of this.lane(p,d,k.length,k.width)){this.damage(target,k.power,k.stun,0,k.knock);this.emit('impact',target,1,'#ffd23f');}});break;}
      case 'blocktower':{const k=K.blocktower,colors=['#ff4b5c','#ffc12e','#2fb8ff','#3fce5b','#b46bff'];this.statuses.armor=Math.max(this.statuses.armor??0,k.guard);this.every(k.count,k.spacing,i=>{const far=k.first+i*k.gap,point={x:p.x+d.x*far,z:p.z+d.z*far};
        this.visual('toyblock',point,k.radius,k.fall+.6,colors[i%5],angle+i);this.later(k.fall,()=>this.area(point,k.radius,k.power,k.stun,0,colors[i%5],1.5,'dust'));});break;}
      // ---- Shadow ninja (paper cranes, a paper doll, moon thread, crescents)
      case 'papercranes':{const k=K.papercranes,list=this.close(k.range).slice(0,k.count);for(let i=0;i<k.count;i++){const t=list[i%Math.max(1,list.length)],fan=(i/(k.count-1)-.5)*1.8;
        this.shoot('crane',(t?Math.atan2(t.x-p.x,t.z-p.z):angle)+fan,k.power,t?k.range+4:7,{speed:k.speed,radius:.35,...(t?{homing:t.id}:{})});}break;}
      case 'shadowswap':{const k=K.shadowswap;for(const old of this.allies.filter(a=>a.kind==='doll'))this.pop(old);
        this.summon({kind:'doll',x:p.x,z:p.z,life:k.life,cooldown:0,orbit:0,facing:angle});this.visual('paperswap',p,1.5,.7,'#8d6bff');this.dash(0,k.speed,k.time);this.statuses.stealth=k.hide;this.haste(k.haste,k.hide);break;}
      case 'moonthread':{const k=K.moonthread,list=this.close(k.range).slice(0,k.count);if(!list.length)return false;for(const t of list)this.visual('moonthread',p,Math.hypot(t.x-p.x,t.z-p.z),k.delay+k.stun,'#bcd0ff',Math.atan2(t.x-p.x,t.z-p.z));
        this.later(k.delay,()=>{for(const t of list)if(t.hp>0)this.damage(t,k.power,k.stun);});break;}
      case 'crescentdance':{const k=K.crescentdance,list=this.close(k.radius);if(!list.length)return false;const n=Math.min(k.hits,list.length*k.each);this.statuses.invuln=Math.max(this.statuses.invuln??0,n*k.gap+.3);this.visual('paperswap',p,1.5,.6,'#5b6bff');
        this.every(n,k.gap,i=>{const t=list[i%list.length];if(t.hp<=0)return;this.visual('moonslash',t,1.7,.34,'#bcd0ff',angle+i*2.4);this.damage(t,k.power,.2);},.1);break;}
      // ---- Archmage (stars in orbit, a page of a book, upside down, a constellation)
      case 'orbitstars':{const k=K.orbitstars;this.visual('orbitstars',p,k.radius,k.time,'#ffd84a');this.circle('star',k,age=>Array.from({length:k.count},(_,i)=>orbit(i,k.count,age,k.spin,k.radius)));break;}
      case 'pageturn':{const k=K.pageturn;this.visual('page',p,k.radius,k.delay+.1,'#7a5cff',angle);this.portal(d.x*k.distance,d.z*k.distance);air?.arrive?.();this.statuses.invuln=Math.max(this.statuses.invuln??0,k.guard);this.visual('page',this.host.position(),1.2,.5,'#7a5cff',angle);
        this.later(k.delay,()=>{for(const t of this.within(p,k.radius))this.host.status?.(t,'slow',k.slow);this.area(p,k.radius,k.power,0,0,'#7a5cff',1,'inkburst');});break;}
      case 'upsidedown':{const k=K.upsidedown,c=this.spot(k.range,k.fallback,d);this.visual('upsidedown',c,k.radius,k.time+.3,'#c06bff');for(const t of this.within(c,k.radius)){this.damage(t,.3,0,k.lift);this.host.status?.(t,'stun',k.time);}
        this.later(k.time,()=>this.area(c,k.radius,k.power,.2,0,'#c06bff',1,'crater'));break;}
      case 'constellation':{const k=K.constellation,c=this.spot(k.range,k.fallback,d);this.visual('constellation',c,k.radius,k.delay+.6,'#8fb0ff');this.later(k.delay,()=>this.area(c,k.radius,k.power,k.stun,0,'#ffe27a',1.2));break;}
      // ---- Sun knight (a lance of light, a leap, a banner, the sunrise)
      case 'sunlance':{const k=K.sunlance;this.visual('sunlance',p,k.length,.55,'#ffc12e',angle);this.later(k.delay,()=>{for(const{target}of this.lane(p,d,k.length,k.width)){this.damage(target,k.power,.2,0,1.5);this.emit('impact',target,.9,'#ffd23f');}});break;}
      case 'sunleap':{const k=K.sunleap;this.visual('sunleap',p,2,k.time+.1,'#ffc12e',angle);this.dash(0,k.speed,k.time,{then:()=>this.area(this.host.position(),k.radius,k.power,k.stun,k.lift,'#ffc12e',k.knock,'crater')});break;}
      case 'sunbanner':{const k=K.sunbanner;this.visual('sunbanner',p,k.radius,k.time,'#ffb52e',angle);this.every(k.time,1,()=>{if(this.standsIn(p,k.radius)){this.statuses.armor=1.1;this.host.heal?.(k.heal);}for(const t of this.within(p,k.radius))this.damage(t,k.burn);});break;}
      case 'sunrise':{const k=K.sunrise;this.visual('sunrise',p,k.radius,k.rings*k.gap+.7,'#ffb52e');this.every(k.rings,k.gap,()=>{for(const t of this.within(p,k.radius))this.host.status?.(t,'blind',k.blind);this.area(p,k.radius,k.power,0,0,'#ffc12e',1);this.host.heal?.(k.heal);},.2);break;}
      // ---- Battle robot (flying gears, magnet hands, a wind-up key, a toy train)
      case 'flyinggears':{const k=K.flyinggears;for(let i=0;i<k.count;i++)this.shoot('gear',angle+(i-(k.count-1)/2)*k.fan,k.power,k.range,{speed:k.speed,radius:k.size,pierce:true,back:'out'});break;}
      case 'magnethands':{const k=K.magnethands;this.visual('magnet',p,k.range,k.delay+.4,'#ff4b5c',angle);this.later(k.delay,()=>{for(const t of this.within(p,k.range)){const x=t.x-p.x,z=t.z-p.z,l=Math.hypot(x,z);if(l>0&&(x*d.x+z*d.z)/l<k.cone)continue;
        const to=Math.min(l,k.gap+t.radius);if(l>0)this.host.moveTarget?.(t,p.x+x/l*to,p.z+z/l*to);this.damage(t,k.power,k.stun);this.emit('impact',t,.8,ELECTRIC_COLOR,angle,'shock');}});break;}
      case 'windup':{const k=K.windup;this.statuses.rally=k.time;this.statuses.armor=k.time;this.haste(k.haste,k.time);this.visual('windup',p,1.5,k.time,'#ffc24a',angle);
        this.every(Math.floor(k.time/k.zap),k.zap,()=>{const t=this.nearest(k.range);if(!t)return;const at=this.host.position();this.visual('bolt',at,Math.hypot(t.x-at.x,t.z-at.z),.25,ELECTRIC_COLOR,Math.atan2(t.x-at.x,t.z-at.z));this.damage(t,k.power);this.emit('impact',t,.6,ELECTRIC_COLOR,angle,'shock');},.3);break;}
      case 'toytrain':{const k=K.toytrain;this.host.heal?.(k.heal);this.visual('toytrain',p,k.radius,k.time,'#ff4b5c');this.circle('train',k,age=>Array.from({length:k.cars},(_,i)=>orbit(0,1,age-i*k.space/k.spin,k.spin,k.radius)));break;}
      // ---- Tyrannosaur (a bone boomerang, a tail like a spring, big stomps, the little ones)
      case 'bonerang':{const k=K.bonerang;this.shoot('bone',angle,k.power,k.range,{speed:k.speed,radius:k.size,pierce:true,back:'out'});break;}
      case 'tailspring':{const k=K.tailspring;this.visual('tailspring',p,1.6,.6,'#5fcf4a',angle);this.dash(0,k.speed,k.time,{then:()=>this.area(this.host.position(),k.radius,k.power,0,.5,'#8fdc4a',k.knock,'stomp')});break;}
      case 'bigstomps':{const k=K.bigstomps;this.host.heal?.(k.heal);this.every(k.count,k.gap,i=>this.area(this.host.position(),k.radius,k.power,i===k.count-1?k.stun:0,0,'#e08a3a',1.5,'stomp'),.1);break;}
      case 'stampede':{const k=K.stampede;this.visual('stampede',p,k.length,k.rows*k.gap+k.length/k.speed,'#7ad45a',angle);this.every(k.rows,k.gap,()=>{for(const{target,along}of this.lane(p,d,k.length,k.width))this.later(Math.max(0,along)/k.speed,()=>{if(target.hp<=0)return;this.damage(target,k.power,.1,0,k.knock);this.emit('impact',target,.8,'#d8c59a');});},.1);break;}
      // ---- Flower fairy (pollen, tulips, bells, a garden)
      case 'pollen':{const k=K.pollen;this.visual('pollen',p,k.radius,k.time,'#ffd23f');this.every(k.time/k.tick,k.tick,()=>{if(this.standsIn(p,k.radius))this.host.heal?.(k.heal);for(const t of this.within(p,k.radius)){this.damage(t,k.power);this.host.status?.(t,'slow',k.slow);}});break;}
      case 'tuliphop':{const k=K.tuliphop,bloom=()=>{const at={...this.host.position()};this.visual('tulip',at,k.radius,1,'#ff5aa5');this.area(at,k.radius,k.power,0,.4,'#ff7ab8',1.5,undefined,true);};bloom();this.dash(0,k.speed,k.time,{then:bloom});break;}
      case 'lullaby':{const k=K.lullaby;this.host.heal?.(k.heal);this.visual('lullaby',p,k.radius,1.6,'#a58bff');for(const t of this.within(p,k.radius))this.host.status?.(t,t.boss?'slow':'stun',k.sleep);break;}
      case 'secretgarden':{const k=K.secretgarden;this.visual('garden',p,k.radius,k.time,'#ffd23f');this.every(k.time/k.tick,k.tick,i=>{if(this.standsIn(p,k.radius))this.host.heal?.(k.heal);
        const t=this.within(p,k.range).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];if(!t)return;const o=orbit(i%5,5,0,0,k.radius*.8),from={x:p.x+o.x,z:p.z+o.z};
        this.shoot('seed',Math.atan2(t.x-from.x,t.z-from.z),k.power,k.range*2,{...from,homing:t.id,summoned:true});},.4);break;}
      // ---- Pirate captain (a treasure chest, a bathtub, a whirlpool, the kraken)
      case 'treasure':{const k=K.treasure,c=this.spot(k.range,k.fallback,d);this.visual('treasure',p,Math.hypot(c.x-p.x,c.z-p.z),k.flight,'#ffc12e',Math.atan2(c.x-p.x,c.z-p.z));this.later(k.flight,()=>{this.area(c,k.radius,k.power,.3,.6,'#ffc12e',1.5,'coins');for(const t of this.within(c,k.radius))this.marked.set(t.id,k.mark);});break;}
      case 'bathtub':{const k=K.bathtub;this.visual('bathtub',p,1.8,k.time+.15,'#7fd0ff',angle);this.dash(k.power,k.speed,k.time,{then:()=>{const at={...this.host.position()};this.area(at,k.radius,k.splash,0,0,'#6fcfff',2,'splash');for(const t of this.within(at,k.radius))this.host.status?.(t,'slow',k.slow);}});break;}
      case 'whirlpool':{const k=K.whirlpool,c=this.spot(k.range,k.fallback,d);this.visual('whirlpool',c,k.radius,k.time+.3,'#2fb8ff');this.every(k.time/k.tick,k.tick,()=>{for(const t of this.within(c,k.radius)){this.host.moveTarget?.(t,t.x+(c.x-t.x)*k.pull,t.z+(c.z-t.z)*k.pull);this.damage(t,k.power);this.host.status?.(t,'slow',k.slow);}},.2);break;}
      case 'kraken':{const k=K.kraken,c=this.spot(k.range,k.fallback,d);this.every(k.count,k.spacing,i=>{const o=orbit(i*5%k.count,k.count,0,0,k.ring),point={x:c.x+o.x,z:c.z+o.z};this.visual('tentacle',point,k.radius,k.rise+.7,'#a05af0',Math.atan2(-o.x,-o.z));this.later(k.rise,()=>this.area(point,k.radius,k.power,k.stun,0,'#6fcfff',.5,'splash'));});break;}
      // ---- Vampire count (tomatoes, a cape, the evening mist, a waltz)
      case 'tomato':{const k=K.tomato,list=this.close(k.range);this.every(k.count,k.gap,i=>{const t=list[i%Math.max(1,list.length)],at=this.host.position();this.shoot('tomato',t?Math.atan2(t.x-at.x,t.z-at.z):angle,k.power,t?k.range+2:8,{speed:k.speed,radius:.35,burst:k.radius,pop:'splat',mend:k.heal,...(t?{homing:t.id}:{})});});break;}
      case 'capecocoon':{const k=K.capecocoon;this.statuses.invuln=Math.max(this.statuses.invuln??0,k.time);this.host.heal?.(k.heal);this.visual('cocoon',p,1.3,k.time,'#b0203a');this.later(k.time,()=>this.area(this.host.position(),k.radius,k.power,0,0,'#ff3b5e',k.knock,'roses'));break;}
      case 'eveningmist':{const k=K.eveningmist;this.haste(k.haste,k.time);this.every(Math.floor(k.time/k.drop),k.drop,()=>{const at={...this.host.position()};this.visual('mist',at,k.radius,k.stay,'#b06bff');
        this.every(Math.floor(k.stay/k.tick),k.tick,()=>{for(const t of this.within(at,k.radius))if(this.fresh('mist'+t.id,k.tick*.9)){this.damage(t,k.power);this.host.status?.(t,'slow',k.slow);}});});break;}
      case 'midnightwaltz':{const k=K.midnightwaltz;this.visual('waltz',p,k.radius,k.beats*k.gap,'#ff5a7a');this.every(k.beats,k.gap,()=>{this.area(p,k.radius,k.power,0,0,'#ff5a7a',.4,'roses');if(this.standsIn(p,k.radius))this.host.heal?.(k.heal);},.3);break;}
      // ---- Snowman (carrots, a sled, a snow angel, a snow globe)
      case 'carrots':{const k=K.carrots;for(let i=0;i<k.count;i++)this.shoot('carrot',angle+(i-(k.count-1)/2)*k.fan,k.power,k.range,{speed:k.speed,radius:k.size,pierce:true});break;}
      case 'sled':{const k=K.sled;this.visual('sled',p,1.6,k.time+.15,'#ff4b5c',angle);this.dash(k.power,k.speed,k.time,{then:()=>this.trail('icepath',p,k.trail,k.width,.5,'#9fe8ff',t=>this.host.status?.(t,'slow',k.slow))});break;}
      case 'snowangel':{const k=K.snowangel;this.visual('snowangel',p,k.radius,1.8,'#bff0ff',angle);this.host.heal?.(k.heal);for(const t of this.within(p,k.radius)){this.damage(t,k.power);this.host.status?.(t,'stun',k.freeze);}break;}
      case 'snowglobe':{const k=K.snowglobe;this.visual('snowglobe',p,k.radius,k.time+.4,'#bff0ff');this.every(k.time/k.tick,k.tick,()=>{for(const t of this.within(p,k.radius)){this.damage(t,k.power);this.host.status?.(t,'slow',k.slow);}});this.later(k.time,()=>this.area(p,k.radius,k.finale,k.stun,.8,'#9fe8ff',1.5));break;}
      // ---- Army soldier (toy-box drill: cork popgun, sandbags, a signal flare, parachute supply crates)
      case 'popgun':for(let i=0;i<K.popgun.count;i++)this.shoot('cork',angle+(i/(K.popgun.count-1)-.5)*K.popgun.spread,K.popgun.power,K.popgun.range);this.visual('poof',{x:p.x+d.x*.9,z:p.z+d.z*.9},.8,.4,'#f3e2bd');break;
      case 'sandbag':for(const old of this.allies.filter(a=>a.kind==='sandbag'))this.pop(old);this.statuses.cover=K.sandbag.time;this.coverAt={...p};this.summon({kind:'sandbag',x:p.x,z:p.z,life:K.sandbag.time,cooldown:99,orbit:0,facing:angle});this.visual('dust',p,K.sandbag.radius,.8,'#d8c59a');for(const t of this.within(p,K.sandbag.radius))this.damage(t,K.sandbag.power,0,0,K.sandbag.knock);break;
      case 'flare':{const c=this.spot(K.flare.range,K.flare.fallback,d);this.visual('flare',c,K.flare.radius,K.flare.delay+.9,'#ff6a3a');this.later(K.flare.delay,()=>{for(const t of this.within(c,K.flare.radius)){this.host.status?.(t,'blind',K.flare.blind);this.marked.set(t.id,K.flare.mark);this.emit('impact',t,1,'#ffb03a');}});break;}
      case 'airdrop':{const c=this.spot(K.airdrop.range,K.airdrop.fallback,d);for(let i=0;i<K.airdrop.count;i++){const a=i*Math.PI/2+angle,point=i?{x:c.x+Math.sin(a)*K.airdrop.ring,z:c.z+Math.cos(a)*K.airdrop.ring}:c;
        this.later(i*K.airdrop.spacing,()=>this.visual('parachute',point,K.airdrop.radius,K.airdrop.fall,'#f0ece0'));this.later(i*K.airdrop.spacing+K.airdrop.fall,()=>this.area(point,K.airdrop.radius,K.airdrop.power,0,.5,'#e8c27a',1.5,'dust'));}
        this.later(K.airdrop.fall,()=>this.host.heal?.(K.airdrop.heal));break;}
      // ---- Navy sailor (anchor, a wave ride, the bosun's whistle, a lighthouse)
      case 'surfride':this.visual('surf',p,K.surfride.speed*K.surfride.time,.6,'#7fd0ff',angle);this.dash(K.surfride.power,K.surfride.speed,K.surfride.time);break;
      case 'whistle':this.visual('whistle',p,K.whistle.radius,1,'#ffffff');for(const t of this.within(p,K.whistle.radius))this.host.status?.(t,'stun',K.whistle.stun);break;
      case 'lighthouse':{const at={x:p.x+Math.cos(angle)*1.6,z:p.z-Math.sin(angle)*1.6};this.summon({kind:'lighthouse',...at,life:K.lighthouse.life,cooldown:0,orbit:0,facing:angle});this.visual('dust',at,1.6,.8,'#d8e8f5');break;}
      // ---- Ao dai lady (lotus, silk ribbon, paper fan, lanterns)
      case 'ribbon':this.visual('ribbon',p,2,1.2,'#ff8fb1',angle);this.dash(0,K.ribbon.speed,K.ribbon.time);this.haste(K.ribbon.boost,K.ribbon.boostTime);break;
      case 'fan':this.visual('fan',p,K.fan.radius,.7,'#ffb3cf',angle);for(const t of this.within(p,K.fan.radius)){const x=t.x-p.x,z=t.z-p.z,l=Math.hypot(x,z);if(l===0||(x*d.x+z*d.z)/l>=K.fan.cone){this.damage(t,K.fan.power,0,0,K.fan.knock);this.host.status?.(t,'slow',K.fan.slow);}}break;
      case 'lanterns':for(let i=0;i<K.lanterns.count;i++){const a=i/K.lanterns.count*Math.PI*2+angle,point={x:p.x+Math.sin(a)*K.lanterns.ring,z:p.z+Math.cos(a)*K.lanterns.ring},at=K.lanterns.rise+i*K.lanterns.spacing;
        this.host.effect({...point,kind:'cast',look:'lantern',radius:K.lanterns.radius,duration:at,color:'#ff5a4a',facing:a});
        this.later(at,()=>{this.area(point,K.lanterns.radius,K.lanterns.power,0,0,'#ffc35a',1.2);this.host.heal?.(K.lanterns.heal);});}break;
      // ---- Ao dai gentleman (dragon fan, a kite, an ink-brush circle, a dragon dance)
      case 'kite':this.statuses.flight=K.kite.time;this.haste(K.kite.speed,K.kite.time);this.visual('kite',p,2,K.kite.time,'#ffd84a',angle);break;
      case 'ink':this.visual('ink',p,K.ink.radius,K.ink.stun,'#20242c');for(const t of this.within(p,K.ink.radius)){this.damage(t,K.ink.power);this.host.status?.(t,'stun',K.ink.stun);}break;
      case 'dragondance':this.visual('dragondance',p,K.dragondance.radius,K.dragondance.time,'#e8352b');for(let i=0;i<K.dragondance.time/K.dragondance.tick;i++)this.later(i*K.dragondance.tick+K.dragondance.tick/2,()=>this.area(this.host.position(),K.dragondance.radius,K.dragondance.power,0,0,'#ffd84a',1.5));break;
      // ---- Stars and stripes (eagle, star shield, liberty torch, fireworks)
      case 'starshield':this.statuses.shield=K.starshield.time;this.visual('starshield',p,1.6,K.starshield.time,'#3c5bd6',angle);for(const t of this.within(p,K.starshield.radius))this.damage(t,K.starshield.power,0,0,K.starshield.knock);break;
      case 'torch':this.statuses.rally=K.torch.time;this.host.heal?.(K.torch.heal);this.visual('torch',p,K.torch.radius,K.torch.time,'#ffb02e');for(const t of this.within(p,K.torch.radius))this.host.status?.(t,'blind',K.torch.blind);break;
      case 'fireworks':{const list=this.host.targets().filter(t=>t.hp>0&&Math.hypot(t.x-p.x,t.z-p.z)<K.fireworks.range+t.radius),colors=['#ff4d5a','#ffffff','#4d7dff'];
        for(let i=0;i<K.fireworks.count;i++){const t=list[i%Math.max(1,list.length)],a=this.random()*Math.PI*2,r=this.random()*1.2,base=t?{x:t.x,z:t.z}:{x:p.x+d.x*K.fireworks.fallback,z:p.z+d.z*K.fireworks.fallback},point={x:base.x+Math.cos(a)*r,z:base.z+Math.sin(a)*r},color=colors[i%3];
          this.later(i*K.fireworks.spacing,()=>this.visual('firework',point,K.fireworks.radius,K.fireworks.rise+.5,color));this.later(i*K.fireworks.spacing+K.fireworks.rise,()=>this.area(point,K.fireworks.radius,K.fireworks.power,0,.4,color,1.5));}break;}
      // ---- Vietnam red flag (golden star, bamboo vault, bronze drum, the great golden star)
      case 'bamboo':this.visual('bamboo',p,K.bamboo.speed*K.bamboo.time,K.bamboo.time+.2,'#8fd45a',angle);this.dash(0,K.bamboo.speed,K.bamboo.time,{then:()=>this.area(this.host.position(),K.bamboo.radius,K.bamboo.power,0,.4,'#8fd45a',K.bamboo.knock,'dust')});break;
      case 'drum':this.visual('drum',p,K.drum.radius,K.drum.gap*K.drum.beats+.4,'#e0a040');for(let b=0;b<K.drum.beats;b++)this.later(b*K.drum.gap,()=>this.area(p,K.drum.radius,K.drum.power,b===K.drum.beats-1?K.drum.stun:0,0,'#f2c14e',K.drum.knock));break;
      case 'bigstar':{const c=this.spot(K.bigstar.range,K.bigstar.fallback,d);this.visual('bigstar',c,K.bigstar.radius,K.bigstar.delay+.5,'#ffe34d');this.later(K.bigstar.delay,()=>{this.area(c,K.bigstar.radius,K.bigstar.power,0,K.bigstar.lift,'#ffe34d',1.5,'goldstar');for(const t of this.within(c,K.bigstar.radius))this.host.status?.(t,'slow',K.bigstar.slow);});break;}
      // ---- Dawn star dancer (a ribbon lasso, the morning glow, a sparkle step, the star shower)
      case 'lasso':{this.visual('lasso',p,K.lasso.radius,.6,'#19c9b8',angle);
        for(const t of this.within(p,K.lasso.radius)){const x=t.x-p.x,z=t.z-p.z,l=Math.hypot(x,z);if(l!==0&&(x*d.x+z*d.z)/l<K.lasso.cone)continue;
          this.damage(t,K.lasso.power,0,0,0);const to=Math.max(Math.min(l,K.lasso.gap+t.radius),l-K.lasso.pull);if(l>0)this.host.moveTarget?.(t,p.x+x/l*to,p.z+z/l*to);this.host.status?.(t,'stun',K.lasso.bind);}
        break;}
      case 'dawnglow':this.statuses.shield=K.dawnglow.time;this.statuses.cheer=K.dawnglow.cheerTime;this.host.heal?.(K.dawnglow.heal);this.visual('shield',p,2.3,K.dawnglow.time,'#ff9d6e');break;
      // The sparkles stay where the step went: creatures on that line are slowed and stung until they fade.
      case 'sparklestep':{const k=K.sparklestep;this.dash(0,k.speed,k.time,{then:()=>this.trail('sparkle',p,k.trail,k.width,k.tick,'#ffd84a',t=>{this.damage(t,k.power,0,0,0);this.host.status?.(t,'slow',k.slow);})});break;}
      case 'starshower':{const c={...p};for(let i=0;i<K.starshower.count;i++){const a=angle+i/K.starshower.count*Math.PI*2,point={x:c.x+Math.sin(a)*K.starshower.ring,z:c.z+Math.cos(a)*K.starshower.ring},at=i*K.starshower.spacing;
          this.later(at,()=>this.visual('starlet',point,K.starshower.radius,K.starshower.fall,i%2?'#ff8a7a':'#ffd84a'));this.later(at+K.starshower.fall,()=>this.area(point,K.starshower.radius,K.starshower.power,0,0,'#ffd84a',1));}
        this.later(K.starshower.fall+K.starshower.count*K.starshower.spacing+K.starshower.finale,()=>this.area(c,K.starshower.finalRadius,K.starshower.finalPower,K.starshower.stun,0,'#ffd84a',1.2,'goldstar'));break;}
      default:return false;
    }
    return true;
  }
  /**
   * The guard dog's toy toss (guard-dog.ts): a 'toss' effect from the dog (radius = distance, facing = direction) for the
   * bone's arc, then the hit when it lands DOG_TOSS_FLIGHT later, if the creature is still alive and near. Like the pets
   * it only throws at a creature that is fighting the explorer (pet-guard.ts), your chosen one first.
   */
  private dogToss(dt:number,position:CombatPoint){
    this.dogCooldown=Math.max(0,this.dogCooldown-dt);if(this.dogCooldown>0)return;const dog=this.host.dog?.();
    if(!dog||!(dog.dmg>0)||!(dog.cd>0)||!Number.isFinite(dog.x)||!Number.isFinite(dog.z))return;
    const target=this.crew.target(dog,position,this.host.targets(),dog.target??this.host.focus?.(),this.time);if(!target||Math.hypot(target.x-dog.x,target.z-dog.z)-target.radius>DOG_TOSS_RANGE+2)return;
    const from={x:dog.x,z:dog.z},dmg=dog.dmg*this.surge.damage(2);this.dogCooldown=dog.cd;
    this.emit('toss',from,Math.hypot(target.x-from.x,target.z-from.z),'#fff1d6',Math.atan2(target.x-from.x,target.z-from.z));
    this.later(DOG_TOSS_FLIGHT,()=>{if(target.hp<=0||Math.hypot(target.x-from.x,target.z-from.z)>DOG_TOSS_RANGE+3+target.radius)return;this.helperShot=true;this.damage(target,dmg,0,0,.4);/* the puppy's kill is not the player's for timed challenges */this.emit('impact',target,.45,'#fff1d6');this.helperShot=false;});
  }
  /** The pets' fight memory and guard cooldowns (pet-guard.ts): who is fighting the explorer, and when each guard is ready. */
  readonly crew=new PetCrew();
  /** The creature a pet standing at `pet` may strike now (the Vault pets' skills, dungeon.ts): the same rule as its shots. */
  petTarget(pet:CombatPoint){return this.crew.target(pet,this.host.position(),this.host.targets(),this.host.focus?.(),this.time);}
  private petAt(slot:number):PetFighter|null|undefined{return slot===0?this.host.pet?.():slot===1?this.host.pet2?.():this.host.dog?.();}
  /**
   * One pet's shot at a creature that is fighting the explorer (pet-guard.ts PetCrew.target: within the leash, never a
   * peaceful one); returns the cooldown it starts, or 0 when it did not shoot. An ice shot chills (slows), it no longer freezes.
   */
  private petShot(pet:PetFighter|null|undefined,position:CombatPoint,slot=0){
    if(!pet||!Number.isFinite(pet.dmg)||!(pet.dmg>0)||!Number.isFinite(pet.cd)||!(pet.cd>0)||!Number.isFinite(pet.x)||!Number.isFinite(pet.z))return 0;
    const target=this.crew.target(pet,position,this.host.targets(),this.host.focus?.(),this.time);if(!target)return 0;
    const angle=Math.atan2(target.x-pet.x,target.z-pet.z),gap=Math.hypot(target.x-pet.x,target.z-pet.z);
    this.shoot(pet.shot??'fire',angle,pet.dmg*this.surge.damage(slot),Math.min(PET_RULES.range,gap+1.5),{x:pet.x,z:pet.z,stun:0,...(pet.shot==='ice'?{slow:PET_RULES.chill}:{}),helper:true});
    this.host.petShot?.(slot);this.emit('cast',pet,.35,colorFor(pet.shot??'fire'),angle);return Math.max(.1,pet.cd);
  }
  /**
   * A creature's hit is about to land on the explorer (before defence): the pets' guards answer it (pet-guard.ts) and
   * the damage that is left comes back (0: nothing lands). A shot is met by a counter, a blow by a block; a pet that
   * distracts, or the dog's bark, stops or slows the attacker for the next moments. A boss's hit loses at most
   * PET_RULES.bossCap to all of them. Hazards and hits without a creature pass untouched. Each guard then waits its `every`.
   */
  guardIncoming(amount:number,source:string,from?:CombatTarget|null):number{
    if(!(amount>0)||!from||source==='hazard')return amount;
    this.crew.noteHurt(from.id,this.time);
    const answer=source==='shot'?'counter':'block',hero=this.host.position(),attack=this.host.stats().attack,pre=this.surgeIncoming(amount,source,from);let left=amount-pre,taken=pre;if(!(left>0))return 0;
    for(let slot=0;slot<3;slot++){
      if(!this.crew.ready(slot))continue;const pet=this.petAt(slot),g=pet?.guard;if(!pet||!g||g.kind==='mend'||Math.hypot(pet.x-hero.x,pet.z-hero.z)>PET_RULES.reach)continue;
      if(g.kind===answer){const cut=guardCut(left,g.power*attack*this.surge.guard(slot),!!from.boss,amount,taken);if(cut<=0)continue;left-=cut;taken+=cut;this.crew.use(slot,g.every);
        this.host.guarded?.({slot,kind:g.kind,power:cut,left,x:pet.x,z:pet.z,tx:hero.x,tz:hero.z,target:from.id});}
      else if((g.kind==='distract'||g.kind==='bark')&&from.hp>0&&this.host.status){const time=(from.boss?g.power*.5:g.power)*this.surge.guard(slot);this.crew.use(slot,g.every);
        this.host.status(from,g.kind==='bark'||from.boss?'slow':'blind',time);this.host.guarded?.({slot,kind:g.kind,power:time,left,x:pet.x,z:pet.z,tx:from.x,tz:from.z,target:from.id});}
    }
    return left;
  }
  /**
   * A creature's shot is in the air, heading for the explorer (the solo game, world.ts): every counter pet that is ready,
   * within the leash and within PET_RULES.reach of the shot answers it now. Returns the damage left (0: destroyed), or
   * undefined when no pet answered. `boss`: the shooter is a boss (the cap applies).
   */
  counterShot(shot:{x:number;z:number;damage:number;boss?:boolean;owner?:string}):number|undefined{
    if(!(shot.damage>0))return undefined;const hero=this.host.position(),attack=this.host.stats().attack;const pre=this.surgeShot(shot.damage,!!shot.boss,shot.owner,shot.x,shot.z);let left=shot.damage-pre,taken=pre,answered=pre>0;
    for(let slot=0;slot<2;slot++){
      if(!this.crew.ready(slot))continue;const pet=this.petAt(slot),g=pet?.guard;
      if(!pet||g?.kind!=='counter'||Math.hypot(pet.x-hero.x,pet.z-hero.z)>PET_RULES.leash||Math.hypot(pet.x-shot.x,pet.z-shot.z)>PET_RULES.reach)continue;
      const cut=guardCut(left,g.power*attack*this.surge.guard(slot),!!shot.boss,shot.damage,taken);if(cut<=0)continue;left-=cut;taken+=cut;answered=true;this.crew.use(slot,g.every);
      this.host.guarded?.({slot,kind:'counter',power:cut,left,x:pet.x,z:pet.z,tx:shot.x,tz:shot.z,target:shot.owner,flight:true});
    }
    return answered?left:undefined;
  }
  /** Bond Surge (pet-surge.ts): whose turn, the signature, the boss left open. The server's copy decides online. */
  readonly surge=new PetSurge();
  private surgeOps:SurgeOps<CombatTarget>|null=null;
  /** A basic press reached a creature: the third of the chain (or of three quick presses) makes a pet within the leash surge. */
  private surgePress(chainStep?:number){
    if(!this.surge.press(chainStep)||!this.surge.ready)return;const hero=this.host.position();
    const slot=this.surge.pick(s=>{const p=this.petAt(s);return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-hero.x,p.z-hero.z)<=PET_RULES.leash&&!!signatureOf(p.id,p.guard?.kind);});if(slot<0)return;
    const pet=this.petAt(slot)!,sig=signatureOf(pet.id,pet.guard?.kind)!;this.surge.start(slot,sig);this.host.surged?.({slot,phase:'start',sig,x:pet.x,z:pet.z});
  }
  /** The surge's clock: the signature fires as the pet has grown; the end is told as it begins to shrink. Free while ready. */
  private surgeStep(dt:number,hero:CombatPoint){
    const s=this.surge;if(s.state==='ready'&&!s.reviveArmed){s.clock+=dt;return;}const slot=s.slot,phase=s.step(dt);if(!phase)return;
    const pet=this.petAt(slot)??hero,sig=s.sig!;if(phase==='end'){this.host.surged?.({slot,phase:'end',sig,x:pet.x,z:pet.z});return;}
    const g=(pet as PetFighter).guard,mend=g?.kind==='mend'?g.power*SURGE.guard:0,focus=this.host.focus?.(),aim=focus?this.host.targets().find(t=>t.id===focus&&t.hp>0)??null:this.nearest(PET_RULES.leash)??null;
    this.host.surged?.(fireSignature(this.surgeOps??=this.makeSurgeOps(),s,slot,sig,pet,hero,aim,mend));
  }
  private makeSurgeOps():SurgeOps<CombatTarget>{return {targets:()=>this.host.targets(),
    hit:(t,power,stun,knock)=>{const old=this.helperShot;this.helperShot=true;try{this.damage(t,power,stun,0,knock);}finally{this.helperShot=old;}},
    status:(t,kind,time)=>this.host.status?.(t,kind,time),heal:f=>{if(f>0)this.host.heal?.(f);},ward:time=>{this.statuses.ward=Math.max(this.statuses.ward??0,time);}};}
  /** Return fire: the big counter pet sends a creature's shot (damage `damage`, met at x, z) back at its owner. Returns the damage taken off it. */
  private surgeShot(damage:number,boss:boolean,ownerId:string|undefined,x:number,z:number){
    const s=this.surge;if(!(s.reflects>0)||!s.big(s.slot)||!(damage>0))return 0;const pet=this.petAt(s.slot),hero=this.host.position();if(!pet||Math.hypot(pet.x-hero.x,pet.z-hero.z)>PET_RULES.leash)return 0;
    const cut=guardCut(damage,Infinity,boss,damage,0);if(cut<=0)return 0;s.reflects--;const owner=ownerId?this.host.targets().find(t=>t.id===ownerId&&t.hp>0):undefined;
    if(owner)this.later(Math.min(2,Math.hypot(owner.x-x,owner.z-z)/RETURN_SPEED),()=>{if(owner.hp>0)this.surgeOps?.hit(owner,SURGE.reflect,.2,1);});
    this.surgeOps??=this.makeSurgeOps();this.host.surged?.({slot:s.slot,phase:'big',sig:s.sig!,x,z,reflect:true,tx:owner?.x??x,tz:owner?.z??z,...(owner?{boss:owner.id}:{})});return cut;
  }
  /** A creature's hit while a pet is big: a shot goes back (return fire) or the next hit is soaked (bulwark). Returns what it took off. */
  private surgeIncoming(amount:number,source:string,from:CombatTarget){
    const s=this.surge;if(s.slot<0||!s.big(s.slot))return 0;const hero=this.host.position();
    if(source==='shot'&&s.reflects>0)return this.surgeShot(amount,!!from.boss,from.id,hero.x,hero.z);
    if(!s.soak)return 0;const pet=this.petAt(s.slot);if(!pet||Math.hypot(pet.x-hero.x,pet.z-hero.z)>PET_RULES.leash)return 0;
    const cut=guardCut(amount,Infinity,!!from.boss,amount,0);if(cut<=0)return 0;s.soak=false;
    this.host.guarded?.({slot:s.slot,kind:'block',power:cut,left:amount-cut,x:pet.x,z:pet.z,tx:hero.x,tz:hero.z,target:from.id});return cut;
  }
  /** A mending pet heals an explorer that has just been hurt and is below half health. Only looked at right after a blow. */
  private petMend(){
    const share=this.host.health?.();if(!(share!>0)||share!>=PET_RULES.mendBelow||!this.host.heal)return;const hero=this.host.position();
    for(let slot=0;slot<2;slot++){
      if(!this.crew.ready(slot))continue;const pet=this.petAt(slot),g=pet?.guard;if(!pet||g?.kind!=='mend'||Math.hypot(pet.x-hero.x,pet.z-hero.z)>PET_RULES.reach)continue;
      const power=g.power*this.surge.guard(slot);this.crew.use(slot,g.every);this.host.heal(power);this.host.guarded?.({slot,kind:'mend',power,left:0,x:pet.x,z:pet.z,tx:hero.x,tz:hero.z});
    }
  }
  update(dt:number,active=true){
    if(!active||!Number.isFinite(dt)||dt<=0)return;this.time+=dt;
    const position=this.host.position();
    // Each pet slot shoots on its own cooldown (pet-slots.ts): two pets are two independent shooters.
    // The morning glow (dz_dawnstar) cheers the pets on: their cooldowns run faster while it lasts.
    const petDt=dt*((this.statuses.cheer??0)>0?1+DZ.dawnglow.cheer:1);
    this.petCooldown=Math.max(0,this.petCooldown-petDt);this.pet2Cooldown=Math.max(0,this.pet2Cooldown-petDt);
    if(this.petCooldown<=0){const cd=this.petShot(this.host.pet?.(),position);if(cd)this.petCooldown=cd;}
    if(this.pet2Cooldown<=0&&this.host.pet2){const cd=this.petShot(this.host.pet2(),position,1);if(cd)this.pet2Cooldown=cd;}
    this.dogToss(petDt,position);this.surgeStep(dt,position);
    this.crew.step(dt,this.time);if(this.time-this.crew.hurtAt<=PET_RULES.mendWindow)this.petMend();
    for(const key of Object.keys(this.statuses))this.statuses[key]=Math.max(0,this.statuses[key]-dt);
    for(const[id,time]of this.marked){if(time<=dt)this.marked.delete(id);else this.marked.set(id,time-dt);}
    const due=this.jobs.filter(job=>job.at<=this.time);this.jobs=this.jobs.filter(job=>job.at>this.time);for(const job of due)job.run();
    if(this.action){const a=this.action;if(a.kind==='dash'){
      if(a.air&&!a.turned){const turn=airDashTurn((this.time-dt-a.started)/Math.max(.01,a.until-a.started),Math.atan2(a.direction.x,a.direction.z),this.edge.stick?.()??null,false);if(turn!==null){a.direction=direction(turn);a.turned=true;this.host.face(turn);}}
      // A dash that a wind-up started on this very step (the Rush) begins moving on the next one, so it covers its length exactly.
      const from={...this.host.position()},remaining=a.started>=this.time?0:Math.max(0,Math.min(dt,a.until-(this.time-dt)));this.host.move(a.direction.x*a.speed*remaining,a.direction.z*a.speed*remaining);
      const to=this.host.position();this.emit('trail',to,.7,'#e9fbff');
      if(a.multiplier>0)for(const t of this.host.targets())if(t.hp>0&&!a.hit.has(t.id)&&distanceToSegment(t,from,to)<1.2+t.radius){a.hit.add(t.id);this.damage(t,a.multiplier,.3,0,3);}
    }if(this.time>=a.until){a.then?.();if(this.action===a)this.action=null;}}
    for(let i=this.allies.length-1;i>=0;i--){const ally=this.allies[i];if(!ally)continue;ally.life-=dt;ally.cooldown-=dt;if(ally.hurt)ally.hurt=Math.max(0,ally.hurt-dt);if(ally.life<=0){this.allies.splice(i,1);this.ended(ally);continue;}
      if(ally.kind==='lighthouse'){
        // The beam turns DZ.lighthouse.turn rad/s; a creature it sweeps over (within reach) is hit and dazzled, at most once per rehit.
        const L=DZ.lighthouse;ally.facing=(ally.facing??0)+dt*L.turn;const beam=direction(ally.facing);
        for(const t of this.host.targets()){const x=t.x-ally.x,z=t.z-ally.z,l=Math.hypot(x,z);if(t.hp<=0||l>L.reach+t.radius||l<.01)continue;
          const off=Math.abs(Math.atan2(x*beam.z-z*beam.x,x*beam.x+z*beam.z)),key=ally.id+':'+t.id;
          if(off>L.width+Math.atan2(t.radius,l)||(this.rehits.get(key)??-1)>this.time)continue;
          this.rehits.set(key,this.time+L.rehit);this.summonHit=true;this.damage(t,L.power);this.emit('impact',t,.9,'#fff4b0');this.summonHit=false;this.host.status?.(t,'blind',L.blind);}
      }
    }
    for(let i=this.projectiles.length-1;i>=0;i--){const shot=this.projectiles[i];if(shot.back==='home'){const p=this.host.position(),x=p.x-shot.x,z=p.z-shot.z,l=Math.hypot(x,z);if(l<.8){this.projectiles.splice(i,1);continue;}shot.direction={x:x/l,z:z/l};}else if(shot.homing){const target=this.host.targets().find(t=>t.id===shot.homing&&t.hp>0);if(target){const a=Math.atan2(target.x-shot.x,target.z-shot.z),old=Math.atan2(shot.direction.x,shot.direction.z),turn=Math.atan2(Math.sin(a-old),Math.cos(a-old));shot.direction=direction(old+Math.max(-dt*5,Math.min(dt*5,turn)));}}const from={x:shot.x,z:shot.z},step=Math.min(shot.speed*dt,shot.remaining),to={x:shot.x+shot.direction.x*step,z:shot.z+shot.direction.z*step};
      if(shot.back!=='home'&&this.host.clearShot&&!this.host.clearShot(from,to)){if(shot.back){this.turnBack(shot);continue;}this.tagged(shot.helper?'pet':shot.summoned?'summon':shot.basic?'shot':'skill',()=>{if(shot.burst)this.burst(shot,from);else this.emit('impact',from,.4,shot.color);});this.projectiles.splice(i,1);continue;}
      shot.x=to.x;shot.z=to.z;shot.remaining-=step;let consumed=false;
      const focus=shot.helper?this.host.focus?.():undefined,targets=this.host.targets().filter(t=>t.hp>0&&!shot.hit.has(t.id)&&distanceToSegment(t,from,to)<=t.radius+shot.radius&&(!shot.helper||this.crew.engaged(t,focus,this.time))/* a pet's shot passes a peaceful creature by */).sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z));
      this.helperShot=!!shot.helper;this.summonHit=!!shot.summoned;const oldTag=this.tag;this.tag=shot.helper?'pet':shot.summoned?'summon':shot.basic?'shot':'skill';for(const target of targets){shot.hit.add(target.id);
        if(shot.burst){this.burst(shot,{x:target.x,z:target.z});consumed=true;break;}
        this.damage(target,shot.multiplier,shot.stun,shot.lift,1);if(shot.slow)this.host.status?.(target,'slow',shot.slow);
        const look=ELECTRIC_SHOTS.has(shot.kind)?'shock' as const:shot.explosion?'blast' as const:undefined;this.emit('impact',target,shot.radius+.3,shot.color,this.host.facing(),look);if(shot.explosion)this.area(target,shot.explosion,shot.multiplier*.6,shot.stun,0,shot.color,1.2,look);if(!shot.pierce){consumed=true;break;}}
      if(!consumed&&shot.remaining<=0&&shot.burst)this.burst(shot,to);this.helperShot=false;this.summonHit=false;this.tag=oldTag;if(!consumed&&shot.remaining<=0&&shot.back==='out')this.turnBack(shot);else if(consumed||shot.remaining<=0)this.projectiles.splice(i,1);
    }
  }
  /** A boomerang turns round: it may strike everyone again on its way home. */
  private turnBack(shot:Projectile){shot.back='home';shot.remaining=40;shot.hit.clear();}
}
