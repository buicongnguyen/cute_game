/**
 * The four guardians in the world (rules: guardians.ts). A cold one is an ordinary boss that starts with the health the
 * soup and earlier tries left it. A calm one is no enemy any more: it leaves the list of enemies, so nothing fights it,
 * marks it or counts it, and kneels where it stands as a thing to visit; for a friendly match it is put back.
 * Beaten away from its own place it kneels a while and then walks home to rest: only there is it solid, so it never sits on
 * the one way out (the boardwalk of the lagoon).
 */
import type { World, Enemy, Entity } from '../world.ts';
import type { SaveState } from '../model.ts';
import { setFace } from './calm-face.ts';
import { guardianMode, isGuardian, keepDamage, restingShare, rematchReady, type FightPlace } from './guardians.ts';

export const GUARDIAN_ICON: Record<string, string> = { treant: '🌳', bear: '🐻', croc: '🐊', mushking: '🍄' };
const LEAVES = ['#ffd36b', '#8fe06a', '#fff3c0'];
/** Drawn no farther than ordinary creatures are. */
const SEEN = 46;
/** Where it rests, when that is not where it woke: King Bear at the mouth of his den. */
const BEDS: Record<string, readonly [x: number, z: number]> = { bear: [104, -69.5] };
/** Seconds on its knees before it walks home, and how fast (m/s). */
const KNEEL = 9, WALK = 2.8;
/** How each one rests: lowered by `down` m, this tall and wide, its head tipped forward. */
const REST: Record<string, { down: number; tall: number; wide: number; nod: number }> = {
  treant: { down: .3, tall: .76, wide: 1.1, nod: -.16 },
  // Asleep on his belly, chin on his paws.
  bear: { down: .5, tall: .62, wide: 1.2, nod: .3 },
  // Up to the chin in the warm mud.
  croc: { down: .62, tall: .92, wide: 1, nod: -.1 },
  mushking: { down: .12, tall: .9, wide: 1.06, nod: -.12 },
};

export class Guardians {
  /** Calm ones, and how far each has knelt down (0 to 1). */
  readonly calm = new Map<Enemy, number>();
  private leaf = 0; private match: Enemy | null = null; private ended: Record<string, number> = {}; private solids = new Map<Enemy, { x: number; z: number; r: number }>(); private away = new Map<Enemy, number>(); private snore = 2;
  private world: World; private save: () => SaveState; private at: () => FightPlace;
  constructor(world: World, save: () => SaveState, at: () => FightPlace) {
    this.world = world; this.save = save; this.at = at;
    // Creature models that arrive late dress the calm ones too.
    const restyle = world.restyleCreatures.bind(world);
    world.restyleCreatures = () => { const mine = [...this.calm.keys()], w = this.world; w.enemies.push(...mine); restyle(); w.enemies.splice(w.enemies.length - mine.length, mine.length); for (const e of mine) setFace(e.mesh, e.type!, true); };
  }
  /** The world was built anew, or another save came into play. */
  built() { for (const e of this.calm.keys()) this.wake(e); this.calm.clear(); this.solids.clear(); this.away.clear(); this.match = null; this.sync(1); }
  /** Brings every guardian in line with the save. `knelt`: how far a newly calm one is down already. */
  sync(knelt = 0) {
    for (const e of [...this.world.enemies]) {
      if (!isGuardian(e.type) || e === this.match) continue;
      const mode = guardianMode(this.save(), e.type, this.at());
      if (mode === 'calm') this.rest(e, knelt); else if (e.hp > 0) this.share(e, restingShare(this.save(), e.type, this.at()));
    }
    if (!this.at().online) return;
    for (const e of [...this.calm.keys()]) { this.calm.delete(e); this.wake(e); }
  }
  /** A guardian nobody has touched starts with this part of its full health. */
  private share(e: Enemy, share: number) {
    const was = e.part ?? 1; if (was === share || e.hp !== e.maxHp) return;
    e.baseMaxHp = Math.round((e.baseMaxHp ?? e.maxHp) * share / was); e.hp = e.maxHp = Math.round(e.maxHp * share / was); e.part = share;
  }
  private rest(e: Enemy, knelt: number) {
    const w = this.world; this.share(e, 1); if (e.part && e.part !== 1) { e.baseMaxHp = Math.round((e.baseMaxHp ?? e.maxHp) / e.part); e.part = 1; }
    w.enemies = w.enemies.filter(x => x !== e);
    Object.assign(e, { kind: 'guardian', icon: GUARDIAN_ICON[e.type!], hp: e.baseMaxHp ?? e.maxHp, maxHp: e.baseMaxHp ?? e.maxHp, phase: 'idle', dying: 0, stun: 0, respawn: 0, lift: 0, statuses: {}, stagger: undefined, telegraphs: [], skillEffects: [], enraged: false, scaled: false });
    e.mesh.visible = true; if (w.lastHit?.e === e) w.lastHit = null; if (w.selected === e) { w.selected = null; w.destination = null; w.route = []; w.ring.visible = false; }
    setFace(e.mesh, e.type!, true); this.calm.set(e, knelt); const [x, z] = this.bed(e);
    if (knelt >= 1 || Math.hypot(e.x - x, e.z - z) < .5) this.settle(e); else this.away.set(e, KNEEL);
  }
  private bed(e: Enemy) { return BEDS[e.type!] ?? [e.homeX, e.homeZ]; }
  /** At its own place, to stay. */
  private settle(e: Enemy) {
    const w = this.world; this.away.delete(e); [e.x, e.z] = this.bed(e); e.lod = undefined;
    const solid = { x: e.x, z: e.z, r: e.radius * .85 }; w.obstacles.push(solid); this.solids.set(e, solid);
    w.resolveOverlap(w.position, w.obstacles, .36); // it may have come down on the explorer's toes
  }
  private wake(e: Enemy) {
    const w = this.world, solid = this.solids.get(e); this.solids.delete(e); this.away.delete(e); w.obstacles = w.obstacles.filter(o => o !== solid);
    setFace(e.mesh, e.type!, false); e.kind = 'enemy'; e.icon = '👑'; if (w.entities.includes(e) && !w.enemies.includes(e)) w.enemies.push(e);
  }
  /** The calm guardian behind a thing of the world, or null. */
  of(e: Entity): Enemy | null { return this.calm.has(e as Enemy) ? e as Enemy : null; }
  ready(e: Enemy, now: number) { return rematchReady(this.ended[e.type!], now); }
  /** The player asked for a friendly match. */
  rematch(e: Enemy) { this.calm.delete(e); this.wake(e); this.match = e; Object.assign(e, { cooldown: 1.2, lastHitAt: this.world.time }); }
  get playing() { return this.match; }
  /** A guardian was beaten; the save knows it by the next frame. */
  beaten(e: Enemy, now: number) { if (e !== this.match) return false; this.match = null; this.ended[e.type!] = now; return true; }
  /** The explorer fell: what each cold guardian has left is kept. */
  fell() { let kept = false; for (const e of this.world.enemies) if (e !== this.match && e.hp > 0 && isGuardian(e.type)) kept = keepDamage(this.save(), e.type, e.hp / e.maxHp * (e.part ?? 1), this.at()) || kept; return kept; }

  /** Draws the calm ones on their knees, breathing; ends a match the explorer walked away from. */
  frame(dt: number) {
    const w = this.world, m = this.match;
    if (m && (!w.enemies.includes(m) || m.hp === m.maxHp && m.phase === 'idle' && Math.hypot(m.x - w.position.x, m.z - w.position.z) > 28)) { this.match = null; if (w.enemies.includes(m)) this.sync(0); }
    if (w.interior) return;
    this.dt = dt; this.calm.forEach(this.pose);
  }
  private dt = 0;
  /** Made once: nothing is allocated for the calm ones per frame. */
  private readonly pose = (was: number, e: Enemy) => {
    const w = this.world, dt = this.dt; if (e.mesh.parent !== w.root) return;
    const d = Math.hypot(e.x - w.position.x, e.z - w.position.z), left = this.away.get(e); if (d > SEEN) { if (left !== undefined) { this.settle(e); this.calm.set(e, 1); } e.mesh.visible = false; return; }
    let k = Math.min(1, was + dt * .7);
    if (left !== undefined) {
      if (left > 0) this.away.set(e, left - dt);
      else if ((k = Math.max(0, was - dt * 1.2)) === 0) { // up again: home it walks
        const [x, z] = this.bed(e), dx = x - e.x, dz = z - e.z, far = Math.hypot(dx, dz), step = Math.min(far, WALK * dt);
        if (far < .05) this.settle(e); else { e.x += dx / far * step; e.z += dz / far * step; e.lod = undefined; e.mesh.rotation.y = Math.atan2(dx, dz); }
      }
    }
    const ease = k * k * (3 - 2 * k), breath = Math.sin(w.time * 1.3), look = REST[e.type!]; if (k !== was) this.calm.set(e, k);
    w.updateEnemyVisual(e, dt);
    // Down to rest, breathing slowly; now and then a leaf or a spark of warmth rises from it.
    e.mesh.position.y -= look.down * ease; e.mesh.scale.y *= 1 - (1 - look.tall) * ease + breath * .02; e.mesh.scale.x *= 1 + (look.wide - 1) * ease; e.mesh.scale.z *= 1 + (look.wide - 1) * ease; e.mesh.rotation.x += look.nod * ease; e.mesh.rotation.z *= 1 - ease;
    if (e.type === 'bear' && k === 1 && d < 16 && (this.snore -= dt) <= 0) { this.snore = 2.8; w.fx?.text({ x: e.x + .8, y: 1.1, z: e.z + .6 }, '💤', 'callout'); }
    if (d < 18 && (this.leaf -= dt) <= 0) { this.leaf = 1.6; w.fx?.burst({ x: e.x, y: 1.4, z: e.z }, { n: 3, color: LEAVES, glow: true, size: .14, speed: 1.1, up: 1.8, y: .6, life: 1.6, gravity: -.2 }); }
  };
}
