/**
 * What everybody says who comes when called (calls.ts). Short: each is one bubble in the middle of a fight. English is the
 * key of the Vietnamese table (src/features-vi/calls.ts); tests/calls.test.ts checks that none is missing.
 */
import type { FriendId } from '../friends-state.ts';
import type { GroveId } from './grove-rules.ts';

interface Small { /** Running in, first and later. */ come: readonly [string, string]; /** After it. */ go: string; /** With nobody to fight. */ idle: string; /** The word over the boss. */ hit: string; /** For the Journal: what this friend does. */ does: string }
export const SMALL_LINES: Readonly<Record<FriendId, Small>> = {
  pepper: { come: ['SOUP IS HERE! Who is hitting my boss?', 'Seconds! Nobody leaves hungry!'], go: 'Back to my onions!', idle: 'Nobody here to bonk, boss. Shall I bring a sandwich?', hit: 'BONK!', does: 'Hot soup for you, a frying pan for them' },
  sprout: { come: ['I grew this one ANGRY!', 'Radish! Sorry! Radish!'], go: 'I have to water things!', idle: 'You called? I only brought a carrot.', hit: 'RADISH!', does: 'Throws a radish as big as herself: they feel your hits more' },
  clover: { come: ['Over here, big nose!', 'Dinner time! No, not ME!'], go: 'The goats want me back!', idle: 'No trouble here? The goats will be so let down.', hit: 'HAY!', does: 'Rings her cow bell: they run after her, not after you' },
};
/** Barley, when a blow meant for her goes wrong. */
export const DODGED = ['Missed! My cows are faster!', 'I have told off bigger cows than you!'] as const;
/** What a big friend says, in brackets: they are not talkers. */
export const BIG_LINES: Readonly<Record<string, string>> = {
  treant: '(It hugs. It has been practising.)', bear: '(Still half asleep, he runs in. Somebody said cake.)', croc: '(SPLAT. He looks round to see who was watching.)', mushking: '(Boing. His hat never moves.)',
  robot: 'HELP. IS. ARRIVING. CHOO.', cake: '(He lands. There is icing everywhere.)', gorilla: '(He put his jar of fireflies down first. Carefully.)', yeti: '(He slides in on his tummy, waving.)',
  leviathan: '(He brought his own puddle.)', golem: '(He only wanted to warm somebody up.)', phoenix: '(She sings one note. It is a loud one.)', shadowlord: '(She says it is past his bedtime.)',
};
export const CATCH_LINE = 'Not today, boss!';
/** From the cage beside the guardian. */
export const CAGE_LINES: Readonly<Record<'sprout' | 'clover', string>> = { sprout: 'Catch! I was saving it for supper!', clover: 'Catch! It is only a little chewed!' };
/** Pepper, in the first fight, which is the player's to learn. */
export const LESSON_LINE = 'This one is yours, boss. You can do it!';
export const WORDS = ['BIG FRIEND!', 'Call a friend', 'Call {name}', 'Friends who come when you call', 'Somebody is cold here: {place}', 'Somebody is in a cage here: {place}', '{name} comes when you call now!', 'Your friends come when you call now: press the face!', 'A big friend: once in a boss fight, when half the work is done', 'holds them for {n} seconds'] as const;

// ---- the places that grow (groves.ts) ----
/** What grows there, and what its big one does about it. Guardians have no words: their lines say in brackets what they do. */
export const GROVE_WORDS: Readonly<Record<GroveId, readonly [tree: string, line: string]>> = {
  forest: ['Blossom tree', '(It holds one branch over the little tree, in case of rain.)'],
  canyon: ['Flame tree', '(He sniffs the seed, sneezes, and pretends it was the seed.)'],
  swamp: ['Moon willow', '(He waters it himself. With his tail. So do you, now.)'],
  meadow: ['Star tree', '(He takes off a hat and puts it on the tree. It suits the tree.)'],
  toy: ['Block tree', '(It counts the blocks. All there. It counts them again, for fun.)'],
  candy: ['Candy tree', '(He promised not to lick it. He is looking at it very hard.)'],
  jungle: ['Jungle tree', '(He hugs the tree. He hugs you. He hugs the tree again.)'],
  ice: ['Snow pine', '(He built a very small snowman to keep it company.)'],
  ocean: ['Palm tree', '(It sings to the roots. The fish know all the words.)'],
  lava: ['Ember tree', '(It warms the soil with one finger. Only one. It is careful.)'],
  cloud: ['Cloud tree', '(It sits down on the nest it made. The nest is mostly your socks.)'],
  shadow: ['Moonlight tree', '(She reads to it at night. She does all the voices.)'],
};
export const SIZE_NAMES = ['Seed', 'Sapling', 'Tree', 'Grown tree'] as const;
