import * as T from 'three';
import type { KitLibrary } from './assets.ts';
import type { Cue, Mover } from './creatures/bodies.ts';
import { creatureBody, moverOf } from './creature-art.ts';
import { FLYING_PETS } from './pet-pen.ts';

/**
 * Every companion with bones. The first seven are shapes of their own (art/blender/kit/creatures_pets.py); those won from
 * bosses, titans and the Vault's guardians are their parent's body as a baby (art/baby-pets.mjs), moving the way it does
 * (creatures/moves.ts): they walk on their feet, hop, flap, blink, wag, look at the explorer, strike when they shoot, and
 * doze off when nothing happens for a while.
 */
export const FIRST_PETS: readonly string[] = ['pet_robot', 'pet_parrot', 'pet_turtle', 'pet_sheep', 'pet_firefly', 'pet_dragon', 'bunny'];
/** The creature whose moves it has; undefined for a pet without bones. */
export const parentOf = (id: string) => FIRST_PETS.includes(id) ? id : id.startsWith('pet_b_') ? id.slice(6) : id.startsWith('pet_t_') ? 'titan_' + id.slice(6) : id.startsWith('pet_dg_') ? 'dg_' + id.slice(7) : undefined;

/** Seconds without a step or a shot before it dozes off, and how near the explorer comes before one at the pen wakes up. */
export const PET_NAP = 14, PET_WAKE = 3.5;
const STRIKE = .42;

export class BabyBody {
  readonly root: T.Group; readonly mover: Mover; private readonly fit: number; private readonly flies: boolean;
  /** It waits at the pen: the explorer coming near wakes it. */ penned = false;
  /** A flyer that stands on something, its wings folded; `land`: how far it has settled. */ perched = false; private land = 0;
  /** Where the body stands in the world (its root may hang in a friend's avatar). */
  private readonly frame = new T.Object3D();
  private still = 0; private calm = 0; private blow = 0; private x = NaN; private z = NaN;
  private readonly cue: Cue = { dt: 0, time: 0, seed: 1, windup: 0, strike: 0, charge: false, stun: false, broken: 0, calm: 0, air: false, spent: false, hurt: 0, weak: false, angry: false, aim: 0, away: 99 };
  constructor(root: T.Group, mover: Mover, fit: number, flies: boolean) { this.root = root; this.mover = mover; this.fit = fit; this.flies = flies; }
  /** It has just shot or guarded. */
  strike() { this.blow = 1; this.still = 0; }
  /** 0 awake, 1 asleep. */
  get asleep() { return this.calm; }
  /** One frame, once its root has its place; `on`: the friend it walks beside, when it hangs in their model. */
  step(dt: number, time: number, seed: number, watch: { x: number; z: number }, on?: T.Object3D) {
    const { root, frame, cue, mover } = this, { rig } = mover, p = root.position;
    if (on) {
      const s = on.scale.x, sin = Math.sin(on.rotation.y), cos = Math.cos(on.rotation.y);
      frame.position.set(on.position.x + (cos * p.x + sin * p.z) * s, on.position.y + p.y * s, on.position.z + (cos * p.z - sin * p.x) * s); frame.rotation.set(0, on.rotation.y + root.rotation.y, 0); frame.scale.copy(root.scale).multiplyScalar(s * this.fit);
    } else { frame.position.copy(p); frame.rotation.copy(root.rotation); frame.scale.copy(root.scale).multiplyScalar(this.fit); }
    const { x, z } = frame.position, dx = watch.x - x, dz = watch.z - z, away = Math.hypot(dx, dz), aim = Math.atan2(dx, dz) - frame.rotation.y;
    this.still = Math.hypot(x - this.x, z - this.z) > dt * .15 ? 0 : this.still + dt; this.x = x; this.z = z;
    this.land += ((this.perched ? 1 : 0) - this.land) * Math.min(1, dt * 7); if (this.land < .01) this.land = 0;
    const nap = (!this.flies || this.land > .95) && this.still > PET_NAP && (!this.penned || away > PET_WAKE || this.calm > .5 && away > 1.2) ? 1 : 0; this.calm += (nap - this.calm) * Math.min(1, dt * (nap ? 1.6 : 5)); if (this.calm < .01) this.calm = 0;
    this.blow = Math.max(0, this.blow - dt / STRIKE);
    cue.dt = dt; cue.time = time; cue.seed = seed; cue.calm = this.calm; cue.perch = this.land; cue.strike = this.blow; cue.aim = Math.atan2(Math.sin(aim), Math.cos(aim)); cue.away = on ? 99 : away;
    rig.scale = frame.scale.x; rig.ground = frame.position.y; mover.pose(frame, x, z, cue); rig.finish(frame);
  }
}

/** A new body for this pet, or null for a pet without bones, and while its file or the code that moves it is not there. */
export function babyPet(id: string, kit: KitLibrary): T.Group | null {
  const parent = parentOf(id), geometry = parent && kit.parts(id)?.[0].geometry; if (!parent || !geometry) return null;
  // The rose titan stands rooted; its seedling has to get about, so it hops.
  const body = creatureBody(parent, geometry, id === 'pet_t_flower' ? { gait: 'hop' } : undefined); if (!body) return null;
  const root = new T.Group(), fit = (geometry.userData.body as { fit?: number }).fit ?? 1; root.name = id; body.scale.setScalar(fit); root.add(body);
  body.traverse(o => { o.raycast = () => {}; o.userData.animated = true; }); root.userData.outlines = body.userData.outlines;
  root.userData.baby = new BabyBody(root, moverOf(body)!, fit, FLYING_PETS.includes(id)); return root;
}
export const babyOf = (root: T.Object3D | null | undefined) => root?.userData?.baby as BabyBody | undefined;
