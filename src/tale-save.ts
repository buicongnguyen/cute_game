/**
 * The story's part of a save (SaveState.tale, save content 4). Import-free, so model.ts parses it on the page and on the
 * server alike; the story itself (src/story/) loads after Start. A new game has an empty record from its first save.
 * `undefined` means a save from before the story, or a record that cannot be read: src/story/deeds.ts openTale fills it
 * once from what the rest of the save shows.
 */
export interface TaleSave {
  v: 1;
  /** Finished deeds (story/deeds.ts ids), in the order they were finished. */
  done: string[];
  /** Scenes already shown (story/scenes.ts ids). */
  seen: string[];
  /** Small facts nothing else in the save shows: places visited, meals made, talks had. */
  notes: string[];
  choices: Record<string, string>;
  /** Guardians calmed for good (creature types: treant, bear, croc, mushking). */
  settled: string[];
  /** The part of its health (0 to 1) a guardian has left after the explorer was beaten by it. */
  hurt: Record<string, number>;
}
export const newTale = (): TaleSave => ({ v: 1, done: [], seen: [], notes: [], choices: {}, settled: [], hurt: {} });

const id = (v: unknown): v is string => typeof v === 'string' && /^[a-z][\w.:-]{0,39}$/i.test(v);
const ids = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter(id))].slice(0, 300) : [];
const pairs = <T>(v: unknown, ok: (x: unknown) => x is T) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter((e): e is [string, T] => id(e[0]) && ok(e[1])).slice(0, 60));
/** Ids this build does not know are kept: they may belong to a later chapter. */
export function parseTale(raw: unknown): TaleSave | undefined {
  const v = raw as Partial<TaleSave> | null;
  if (!v || typeof v !== 'object' || !Array.isArray(v.done)) return undefined;
  return { v: 1, done: ids(v.done), seen: ids(v.seen), notes: ids(v.notes), choices: pairs(v.choices, id), settled: ids(v.settled), hurt: pairs(v.hurt, (n): n is number => typeof n === 'number' && n > 0 && n < 1) };
}
