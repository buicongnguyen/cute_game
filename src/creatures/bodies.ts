import * as T from 'three';
import { toonMaterial } from '../toon.ts';
import { Rig, shapeOf, type Shape } from './rig.ts';
import { MOVES, Mover, type Moves } from './moves.ts';
import { Gait, HOP_REST } from './gait.ts';
import { bakeHerd, HerdStep, herdPose, type Herd } from './herd.ts';

/** Creatures as the game uses them: a model per creature from its shape, and the mover that brings it to life. */
export type { Cue, Moves } from './moves.ts';
export { MOVES } from './moves.ts';
export type { Mover, Herd };
export { HerdStep, herdPose };
let paint: T.Material | null = null;
/** The one material of every creature (its colours are in the corners); a hit copies it for the flash (flash-materials.ts). */
const colours = () => { if (!paint) { paint = toonMaterial({ color: '#ffffff', vertexColors: true }); paint.name = 'Creature colours'; paint.userData.sharedKit = true; } return paint; };

const shapes = new WeakMap<T.BufferGeometry, Shape>();
const shapeFor = (geometry: T.BufferGeometry) => { let shape = shapes.get(geometry); if (!shape) shapes.set(geometry, shape = shapeOf(geometry)); return shape; };
/** Many of one creature in one draw: its walk and its blow, worked out beforehand. */
export const makeHerd = (type: string, geometry: T.BufferGeometry, speed: number, scale: number) => bakeHerd(type, shapeFor(geometry), speed, scale);
/** A new body from a kit's shape, ready to be put in the world: `userData.mover` moves it. */
export function makeCreature(type: string, geometry: T.BufferGeometry, hullMaterial: T.Material | null, own?: Partial<Moves>): T.Group | null {
  const moves = MOVES[type] && { ...MOVES[type], ...own }; if (!moves) return null;
  const rig = new Rig(shapeFor(geometry), colours(), moves.gait, moves.pace), group = new T.Group(); group.name = `creature-${type}`; group.add(rig.mesh);
  if (hullMaterial) { const hull = rig.hull(hullMaterial); hull.name = 'outline'; hull.userData.outline = true; hull.castShadow = hull.receiveShadow = false; rig.mesh.add(hull); group.userData.outlines = [hull]; }
  group.userData.mover = new Mover(rig, moves); rig.finish(group); return group;
}

/**
 * A body that can not bend (a stand-in) goes over the ground in small leaps: it stands still on
 * its spot, then lifts and lands on the next one, squashed a little by its weight. Nothing slides.
 */
export class Stepper {
  readonly gait = new Gait([], 'hop');
  /** The spot it stands on, and how far that was from its place when it left it. */
  private x = NaN; private z = 0; private ex = 0; private ez = 0;
  /** Moves the drawn body from where the rules have it to where it stands; `size` is its height in metres. */
  step(m: T.Object3D, dt: number, size: number) {
    const g = this.gait; g.step(dt, m.position.x, m.position.z, m.rotation.y, size * .35);
    const x = m.position.x + g.ox, z = m.position.z + g.oz, air = Math.max(0, (g.phase - HOP_REST) / (1 - HOP_REST));
    if (!(g.up > 0)) { if (!(Math.hypot(this.x - x, this.z - z) < size)) { this.x = x; this.z = z; } this.ex = this.x - x; this.ez = this.z - z; if (g.phase < HOP_REST && Math.hypot(this.ex, this.ez) > size * .1) g.phase = HOP_REST; } else this.x = NaN;
    m.position.x = x + this.ex * (1 - air); m.position.z = z + this.ez * (1 - air); m.position.y += g.up * .6; const s = g.press * .1; m.scale.x *= 1 - s * .6; m.scale.z *= 1 - s * .6; m.scale.y *= 1 + s;
    return g;
  }
}
