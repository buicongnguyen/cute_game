/**
 * The format of a map: plain data, no three.js, so the server, the tests and the world all read the same file.
 * x is east, z is south, in metres. To add a place: one entry in `places`, a road to it, its pieces in home-dress.ts, and
 * `npm test` (tests/home-map.test.ts runs check.ts over the map). Nothing outside the place's footprint moves.
 */
export type Dot = readonly [x: number, z: number];
export interface MapPlace {
  /** Permanent: seeds, flags and the story use it. */
  id: string;
  name: string; icon: string;
  region: 'forest' | 'meadow' | 'swamp' | 'canyon' | 'home';
  x: number; z: number;
  /** Inside this the banner and the map say the place's name; places never overlap. */
  r: number;
  /** Ground kept free of random scenery (default r). 0: the scenery that is there stays. */
  clear?: number;
  /** One line for the banner; where to go, for the Goals list. */
  hint: string; way?: string;
  /** Where the arrival flag stands (metres from the centre); without it the place plants none. */
  flag?: Dot;
  /** Creatures keep out (safe-zone.ts): its sign says so instead of the danger of the region. */
  safe?: true;
}
/** A model standing in a place: [model, metres east and south of the centre, degrees turned, scale, solid radius (0 = walk through)]. */
export type Prop = readonly [model: string, dx: number, dz: number, turn?: number, scale?: number, solid?: number];
/** What a place looks like (home-dress.ts), loaded after Start: the map itself needs none of it. */
export interface PlaceDress {
  props?: readonly Prop[];
  /** Its own ground cover: [model, how many, from, to (metres from the centre)], from a stream seeded by the id. */
  cover?: readonly (readonly [model: string, count: number, from: number, to: number])[];
  /** Soft patches of worn earth, moss or mud: [metres east and south of the centre, radius, colour, strength]. */
  floor?: readonly (readonly [dx: number, dz: number, r: number, color: string, alpha?: number])[];
  /** Roots, ruts and tracks: thin lines on the ground, [colour, width at the start, points from the centre]. */
  lines?: readonly (readonly [color: string, width: number, ...points: Dot[]])[];
  /** Fallen leaves on the ground, 3 to 13 m from the centre. */
  leaves?: number;
}
export interface Crossing { id: string; x: number; z: number; /** Half the opening along the water. */ half: number; look: 'bridge' | 'stones' | 'boards' }
export interface MapRoad { id: string; to: string; line: readonly Dot[] }
/**
 * A hedge (blocks walking, not shots) or a cliff (blocks both). `low` where the explorer walks north of it, so it never
 * hides them.
 */
export interface MapWall { low?: true; cliff?: true; line: readonly Dot[] }
export interface MapWater { width: number; line: readonly Dot[] }
export interface MapData {
  river: MapWater;
  /** A smaller stream beside the river (home: round Crocodile Lagoon). */
  creek?: MapWater;
  /** Fishing ponds [x, z, radius]: their order is their id in saves and online, so new ones go at the end. */
  ponds: readonly (readonly [x: number, z: number, r: number])[];
  roadWidth: number;
  crossings: readonly Crossing[]; roads: readonly MapRoad[]; walls: readonly MapWall[]; places: readonly MapPlace[];
  /** Ground the modes use: nothing may be built there. */
  arenas: readonly { x: number; z: number; r: number }[];
}
