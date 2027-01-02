/**
 * How a friend feels while saying a page: it picks the face in the portrait and the gestures of the friend who walks up
 * to the explorer (friend-crew.ts). By scene, and where one line turns the mood, by how that line begins.
 */
import type { Mood } from '../assets.ts';
import type { SceneId } from './lines.ts';

const list = (...ids: SceneId[]) => new Set<string>(ids);
export const WORRIED = list('fence', 'soot', 'page-1', 'sprout-missing', 'get-strong', 'hollow', 'barley-missing', 'cake-wanted', 'get-stronger', 'den', 'swamp-cold', 'meadow-cold', 'rocket', 'thief', 'sweet', 'page-3', 'page-5', 'after-feast', 'page-7', 'count', 'under', 'dream');
export const HAPPY = list('first-coal', 'fence-saved', 'own-ground', 'soup-ready', 'treant-calm', 'sprout-free', 'sprout-home', 'neighbour', 'cake-ready', 'bear-calm', 'barley-free', 'barley-home', 'feast-ready', 'feast', 'changed', 'caught', 'morning', 'after');
/** Lines that turn the mood of their scene, by their first words. */
export const TURNS: readonly (readonly [string, Mood])[] = [
  ['Then it is simple.', 'calm'], ['You lit it again', 'calm'], ['Spend some savings', 'calm'], ['Bring me three crops and', 'calm'], ['I will mind the garden again', 'calm'], ['I put my ear on the ground', 'worry'],
  ['A small thing with big eyes', 'calm'], ['What giant?', 'calm'], ['WICK?!', 'worry'], ['He heard us laughing', 'worry'], ['WICK! You are late', 'joy'], ['It is soup.', 'joy'], ['You did that before', 'joy'], ['Good try!', 'joy'], ['You are home, boss.', 'worry'], ['Ouch.', 'worry'],
];
export function moodOf(scene: string | null, text: string): Mood {
  const turn = TURNS.find(([begins]) => text.startsWith(begins)); if (turn) return turn[1];
  return scene && WORRIED.has(scene) ? 'worry' : scene && HAPPY.has(scene) ? 'joy' : 'calm';
}
