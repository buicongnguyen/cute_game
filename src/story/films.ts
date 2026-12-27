/**
 * The films of the story, as data for stage.ts: the first night, when the light was taken, and the morning. A film's
 * captions are the lines of its scene (lines.ts), in order: each shot shows the next `lines` of them. x is east, z south,
 * y up, in metres from the stone hand; the camera looks north when z falls.
 */
import type { Act } from './actor.ts';

export type P3 = readonly [x: number, y: number, z: number];
export interface Move { /** Seconds into the shot. */ at?: number; /** One of the film's cast, a friend in it, or `hero`. */ who: string; put?: readonly [x: number, z: number, face?: number, y?: number]; go?: readonly [x: number, z: number, speed: number]; act?: Act; calm?: number; watch?: string | readonly [number, number] | null; /** Rises or sinks to this height over the shot. */ rise?: number; /** Leans forward (rad): how the giant turns his face to the village. */ tilt?: number; hide?: true }
export interface Shot {
  /** Seconds at least; a caption stays as long as it takes to read. */
  s: number; lines?: number;
  /** The camera's way and what it looks at; `ease`: slow at both ends. */
  from: P3; to?: P3; look: P3; lookTo?: P3; /** Degrees up and down on a wide screen. */ fov?: number;
  moves?: readonly Move[];
  /** The night: how much of it (0 is day), and whether the lamps burn; `dawn`: the morning comes over the land during this shot. */
  night?: number; lit?: boolean; dawn?: true;
  /** The coal in the stone hand. */ coal?: boolean; /** Nib carries it. */ carried?: boolean; /** One more light on the ground: x, z, reach (m), strength (0-1). */ lamp?: readonly [number, number, number, number];
  tone?: 'open' | 'pop' | 'discover' | 'victory' | 'hurt' | 'go' | 'success'; /** Sparks: where. */ spark?: P3;
  shake?: number; /** How deep the giant breathes (0 holds his breath). */ breath?: number;
}
export interface Film { /** Bodies the film needs, by name: their kind and size. */ cast: Record<string, readonly [type: string, size: number]>; /** The explorer is in the picture, and where. */ hero?: readonly [x: number, z: number, face: number]; /** Friends in the picture. */ friends?: Readonly<Record<string, readonly [x: number, z: number, face: number]>>; shots: readonly Shot[] }

const N = Math.PI, GIANT = [12, -92, 0, 9] as const, SIDE = 1.15;
export const FILMS: Record<string, Film> = {
  theft: {
    cast: { bo: ['bo_sleep', 32], nib: ['nib', 1.05] },
    shots: [
      { s: 7, lines: 1, from: [-20, 17, 34], to: [-14, 13, 20], look: [-8, 7, -80], fov: 40, night: 1, lit: true, coal: true, tone: 'open', breath: 1, moves: [{ who: 'bo', put: GIANT, calm: 1, tilt: SIDE }] },
      { s: 5.5, lines: 1, from: [4.4, 3.4, 7.6], to: [2.4, 2.5, 5], look: [0, 1.15, 0], fov: 36, night: 1, lit: true, coal: true, breath: 1 },
      { s: 4.4, lines: 1, from: [-2.4, .8, 8.2], to: [-.4, .95, 6.6], look: [-4.2, .6, 3.2], lookTo: [-.5, .95, 1.6], fov: 36, night: 1, lit: true, coal: true, breath: 1, moves: [{ who: 'nib', put: [-6.2, 4.1, 1.6] }, { who: 'nib', go: [-.25, 2.55, 1.75] }] },
      { s: 4, lines: 1, from: [1.3, .95, 5.7], to: [.8, .8, 4.9], look: [0, .56, 2.5], fov: 32, night: 1, lit: true, coal: false, carried: true, breath: 1, tone: 'discover', moves: [{ who: 'nib', put: [0, 2.5, .25], act: 'hold', watch: [.8, 6] }] },
      { s: 4.4, lines: 1, from: [.6, .8, 5.2], to: [.4, .72, 4.6], look: [0, .5, 2.5], fov: 30, night: 1, lit: false, lamp: [0, 2.8, 2.6, .5], coal: false, breath: 0, tone: 'hurt', spark: [.1, .5, 2.9], moves: [{ who: 'nib', put: [0, 2.5, .2], act: 'hold', watch: [.3, 6] }, { at: 1.5, who: 'nib', act: 'shy' }] },
      { s: 5, lines: 1, from: [-9, 9, 20], to: [-14, 12, 8], look: [-14, 8, -80], fov: 36, night: 1, lit: false, coal: false, breath: 0, shake: .12, moves: [{ who: 'nib', put: [-3.4, 1.7, -N / 2], go: [-17, 1, 5.5] }] },
      { s: 4.6, lines: 1, from: [3, 8, 17], to: [0, 13.5, 15], look: [0, 1, -2], fov: 40, night: 1, lit: false, coal: false, dawn: true, breath: 0, tone: 'success', moves: [{ who: 'nib', hide: true }, { at: 1.2, who: 'bo', hide: true }] },
    ],
  },
  morning: {
    cast: { bo: ['bo_sleep', 32], boy: ['bo', 30], nib: ['nib', 1.05], wick: ['wick', 1.1] },
    hero: [0, 2.6, N], friends: { pepper: [-1.5, 3.5, N - .4], sprout: [-2.9, 2.9, N - .7], clover: [-3.3, 4.3, N - .6] },
    shots: [
      { s: 4.4, lines: 1, from: [4.4, 1.7, 5.0], to: [3.4, 1.5, 4.5], look: [-.3, .95, 2.2], fov: 38, night: 1, lit: false, lamp: [0, 2.8, 4.5, .35], coal: false, breath: 0, moves: [{ who: 'bo', put: GIANT, calm: 1, tilt: SIDE }, { who: 'boy', put: [-22, -104, 0, -60] }, { who: 'nib', put: [.95, 3.0, N + .2], act: 'hold' }, { who: 'wick', put: [-2.2, 5.2, N - .4], watch: [0, 0] }] },
      { s: 5, lines: 1, from: [3.6, 2.9, 5.0], to: [2.9, 2.5, 4.0], look: [0, 1.1, 1.0], fov: 38, night: 1, lit: true, coal: true, breath: 0, tone: 'discover', spark: [0, 1.1, 0], moves: [{ who: 'nib', act: 'none' }] },
      { s: 5, lines: 1, from: [-14, 13, 24], to: [-16, 15, 30], look: [-9, 9, -80], fov: 38, night: 1, lit: true, coal: true, breath: 1.8, tone: 'open' },
      { s: 6, lines: 1, from: [-6, 9, 22], to: [-8, 14, 28], look: [-6, 3, -20], lookTo: [-8, 10, -80], fov: 40, night: 1, lit: true, coal: true, dawn: true, breath: 1, tone: 'success' },
      { s: 5, lines: 1, from: [-6.6, 1.5, 12.4], to: [-6, 1.7, 11.4], look: [-12, 13, -70], fov: 44, night: 0, coal: true, shake: .1, moves: [{ who: 'bo', hide: true }, { who: 'boy', rise: -3.5 }, { who: 'hero', put: [-1.6, 5.2, N + .2] }, { who: 'pepper', put: [-.3, 5.9, N + .2] }, { who: 'sprout', put: [-2.9, 5.7, N + .1] }, { who: 'clover', put: [.9, 5.2, N + .3] }, { who: 'nib', put: [-2.2, 6.4, N + .1], watch: [-22, -104] }, { who: 'wick', put: [-4.0, 5.0, N], watch: [-22, -104] }] },
      { s: 4.6, lines: 1, from: [-15, 24, -30], to: [-6.5, 7, -5], look: [-1.6, 1, 5.4], fov: 32, night: 0, coal: true, moves: [{ who: 'nib', act: 'wave' }, { who: 'wick', act: 'wave' }] },
      { s: 3.6, lines: 1, from: [-3.9, 1.3, 2.4], to: [-3.5, 1.2, 2.9], look: [-2.7, .95, 5.7], fov: 36, night: 0, coal: true, tone: 'victory', spark: [-2.9, 1.4, 5.7], moves: [{ who: 'sprout', act: 'wave' }, { who: 'nib', put: [-1.2, 7.4, N] }] },
      { s: 3, lines: 1, from: [-3.2, .95, 1.9], to: [-2.9, .85, 2.4], look: [-2.3, .56, 4.5], fov: 36, night: 0, coal: true, moves: [{ who: 'nib', put: [-2.3, 4.5, N], act: 'shy' }, { at: 1.4, who: 'nib', act: 'wave' }] },
      { s: 4.6, lines: 1, from: [-17, 12, -34], to: [-19, 12.5, -42], look: [-22, 13, -104], fov: 40, night: 0, coal: true },
      { s: 7, lines: 1, from: [-6, 8, 26], to: [-9, 20, 46], look: [-10, 8, -60], lookTo: [-12, 10, -110], fov: 42, night: 0, coal: true, tone: 'victory', spark: [0, 2, 0], moves: [{ who: 'boy', hide: true }, { who: 'bo', put: GIANT, calm: 1, tilt: SIDE }] },
    ],
  },
};
