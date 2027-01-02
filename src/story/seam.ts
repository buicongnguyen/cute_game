/**
 * What the start code asks the story (story/play.ts sets `world.story` once it is mounted; types only). Without it
 * (the first moments of a page, online play, a failed fetch) the game shows the old side goals as it always did.
 */
import type { Object3D } from 'three';
import type { Entity } from '../world.ts';
import type { Mood } from '../assets.ts';
import type { Friend, FriendId } from '../friends-state.ts';
import type { Seat } from '../friend-crew.ts';
import type { FriendPose } from '../friend-view.ts';

/** `label`: the pointer's words. An entity of the world is walked to and used; one without a mesh is only a spot to reach. */
export interface StoryGoal { place: 'story'; target: Entity; label: string; spot?: true }
export interface StorySeam {
  /** The deed on the main tracker, or null while the story is not in play. */
  tracker(): { icon: string; title: string; task: string; /** "0/3", for the folded chip. */ count: string; chapter: string; part: number } | null;
  /** Where the deed leads; null: nowhere right now (`walk`: a tap on the tracker, else also when the explorer is all but there); undefined: the story is not in play. */
  target(walk?: true): StoryGoal | null | undefined;
  /** The deed's place on the maps. */
  mark(): { x: number; z: number; name: string } | null;
  /** The explorer uses a thing: true when the story took it. */
  tap(e: Entity): boolean;
  /** The explorer has just fallen; the village is built again right after this. */
  fell(): void;
  /** True when the story tells this moment itself: Pepper's gift, a friend's id (freed), a guardian's type (beaten). */
  tells(what: string): boolean;
  /** The friends' places at the feast (feast.ts), while it is on. */
  seats?: Partial<Record<FriendId, Seat>>;
  /** The friend whose words are on the talk bar: at home it comes up to the explorer (friend-crew.ts). `page` counts the pages. */
  speaker?: { id: FriendId; mood: Mood; page: number; seconds: number };
  /** Extra page of a dialog (HTML, translated). */
  page(dialog: 'journal' | 'hand'): string;
}
/** Friends who come when they are called (calls.ts sets `world.ally`, after Start and in solo play). */
export interface AllySeam {
  /** The friend of the village who is helping now: where it stands, and `t` seconds of its pose. friend-crew.ts draws it there and hands over its `root`; afterwards it is back at what it did. */
  friend: { id: FriendId; x: number; z: number; y: number; face: number; pose: FriendPose; t: number; root?: Object3D } | null;
  /** The button, or its key. */
  press(): void;
  /** The explorer would fall: true when a friend catches them. */
  catches(): boolean;
}
/** What the story needs of the start code, handed over so that its import does not reshape the start chunks. */
export interface StoryHost {
  rules: Pick<typeof import('../model.ts'), 'gainXp' | 'xpNeeded' | 'upgradeCost' | 'stowItem' | 'pantry' | 'usePantry' | 'bedPosition' | 'cropProgress' | 'CROPS' | 'ITEMS' | 'PLANETS'>;
  /** An item's picture (HTML). */
  mini(id: string): string;
  /** Runs a change of the save by the story's own rules: level-ups, saving and the HUD follow. */
  change<T>(action: () => T): T;
  /** Solo play: the save on this device, no room and no account. */
  solo(): boolean;
  /** Nothing holds the page: no dialog, cottage, visit, flight, mode or fishing, and the explorer stands. A fight is not asked. */
  free(): boolean;
  /** Where this profile's save is stored. */
  saveKey(): string;
  /** A speech bubble over a spot; off the screen it waits at the edge, unless `edge` is false. */
  bubble(who: string, text: string, at: () => { x: number; z: number; y?: number }, edge?: boolean): void;
  /** An entry for the News inbox. */
  note(note: { icon: string; title: string; text: string }): void;
  /** A friend's face as a picture, drawn now; '' when it cannot be. */
  face(friend: Friend, mood?: Mood): string;
  /** The same of any body (hero-portrait.ts portraitShot). */
  shot(build: () => Object3D | null): string;
}
