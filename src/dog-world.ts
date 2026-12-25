import type * as T from 'three';
import { coatOf, PEN, type SaveState } from './model.ts';
import { dogWorn } from './pet-slots.ts';
import { farmKit, type FarmPenView } from './farm-view.ts';
import { DogFollowView, type DogPose } from './dog-follow.ts';
import { offHedge } from './maps/bake.ts';
import { DogTossView } from './dog-toss-view.ts';
import { dogFollows, leashSpot, newDogLink, stepDog, trailSpot, DOG_FAR, type DogLink } from './guard-dog.ts';

/** What the dog needs from the world (world.ts passes itself). */
export interface DogHost {
  scene: T.Scene; planet: string; position: T.Vector3; facing: number; boarded: boolean; time: number; state: SaveState;
  interior?: unknown; farmView?: FarmPenView;
  /** How far a dog at this spot sinks (paddling in a pond, swim.ts); 0 on land. */
  dogSink?: (x: number, z: number) => number;
  remotePlayers?: Map<string, { mesh: T.Object3D; pose: { facing?: number; dog?: number | null; planet?: string } }>;
  /** The explorer's own dog coat, or null (no dog, or visiting someone else's garden); defaults to the world's save. */
  ownDog?: () => number | null;
}
/** Your dog's coat from a save, or null without a dog. */
export function dogCoatOf(s: SaveState) { const a = s.farm?.animals?.find(x => x.kind === 'dog'); return a ? coatOf(a) : null; }

/**
 * Ties guard-dog.ts to the world each frame: hands your dog between the pen (FarmPenView) and the follower view,
 * and gives every visible explorer whose pose says `dog` a follower too.
 */
export class GuardDogs {
  readonly view = new DogFollowView();
  /** Thrown bones (one pooled draw). */
  readonly bones = new DogTossView();
  readonly link: DogLink = newDogLink();
  private planet = '';
  private kit = farmKit.ready;
  private remote = new Map<string, DogLink>();
  private poses: DogPose[] = [];
  /** Your dog's drawn size, x its usual, and how far further to its side it is drawn (m) (a Bond Surge, pet-surge-view.ts). */
  scale = 1; aside = 0;
  /** Where your dog is now: 'pen', 'follow' or 'return' (for probes and tests). */
  get place() { return this.link.place; }
  update(h: DogHost, dt: number) {
    if (this.planet !== h.planet) this.bones.clear();
    if (this.view.group.parent !== h.scene) { h.scene.add(this.view.group); h.scene.add(this.bones.mesh); }
    if (this.kit !== farmKit.ready) { this.kit = farmKit.ready; this.view.refresh(); }
    const poses = this.poses; poses.length = 0;
    const coat = h.ownDog ? h.ownDog() : dogCoatOf(h.state), pen = h.planet === 'home' && h.farmView?.isBuilt ? h.farmView : null;
    if (coat === null) { this.link.place = 'pen'; pen?.setDogAway(false); }
    else {
      // A new world (a landing, a visit ending): a dog out with you lands beside you.
      if (this.planet !== h.planet && this.link.place !== 'pen') { const at = trailSpot(h.position, h.facing); this.link.x = at.x; this.link.z = at.z; this.link.speed = 0; }
      const follow = dogWorn(h.state.gear) && dogFollows(h.planet, h.position, !!h.interior); // only a dog worn as a pet comes along
      const leash = pen ? leashSpot(PEN, h.state.farm?.speciesPens?.dog) : null;
      const place = stepDog(this.link, dt, follow, h.position, h.facing, pen && this.link.place === 'pen' ? pen.dogSpot() : null, leash);
      if (place === 'follow' && h.planet === 'home') offHedge(this.link);
      // Sent home from far away (a respawn at home): it is simply back at its pen.
      if (place === 'return' && leash && Math.hypot(this.link.x - leash.x, this.link.z - leash.z) > DOG_FAR * 1.6) { this.link.place = 'pen'; this.link.x = leash.x; this.link.z = leash.z; }
      pen?.setDogAway(this.link.place !== 'pen', this.link);
      if (this.link.place !== 'pen' && !h.boarded) { const ax = this.aside ? Math.cos(h.facing) * this.aside : 0, az = this.aside ? -Math.sin(h.facing) * this.aside : 0; poses.push({ key: 'me', x: this.link.x + ax, z: this.link.z + az, y: -(h.dogSink?.(this.link.x, this.link.z) ?? 0), heading: this.link.heading, coat, scale: this.scale }); }
    }
    this.planet = h.planet;
    for (const [id, r] of h.remotePlayers ?? []) {
      const dog = r.pose.dog;
      if (typeof dog !== 'number' || !r.mesh.visible) { this.remote.delete(id); continue; }
      let l = this.remote.get(id); if (!l) { l = newDogLink(); this.remote.set(id, l); }
      const facing = r.pose.facing ?? 0, at = r.mesh.position;
      stepDog(l, dt, true, at, facing, null, null);
      poses.push({ key: id, x: l.x, z: l.z, y: -(h.dogSink?.(l.x, l.z) ?? 0), heading: l.heading, coat: Math.max(0, Math.min(2, dog | 0)) });
    }
    for (const id of this.remote.keys()) if (!h.remotePlayers?.has(id)) this.remote.delete(id);
    this.view.update(dt, h.time, poses);
    this.bones.update(dt);
  }
  /** A 'toss' combat effect (yours or another explorer's): the nearest dog flicks its head and a bone flies. */
  toss(e: { x: number; z: number; radius: number; facing?: number }) { this.view.tossAt(e.x, e.z); this.bones.throw(e.x, e.z, e.facing ?? 0, e.radius); }
  dispose() { this.view.dispose(); this.bones.dispose(); }
}
