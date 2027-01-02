/**
 * Everything the story says at home; lines-away.ts has the planets and the end. At most 90 characters a line, two lines
 * on the bar at a time; Vietnamese is in features-vi/story.ts. `who` picks the portrait and the name; 'story' has none.
 * Guardians have no words: their lines say in brackets what they do.
 */
import type { Speaker } from './deeds.ts';
import { AWAY } from './lines-away.ts';

/** `when`: said only after this answer, "question=answer", or once this deed is finished, "done:deed" (a friend still in a cage, a name nobody knows yet). */
export type Line = readonly [who: Speaker, text: string, when?: string];
/** A question the player answers; the answer is kept for good (tale-save.ts `choices`). It follows the line before it. */
export interface Ask { ask: string; options: readonly (readonly [answer: string, text: string])[] }
export type Script = Record<string, readonly (Line | Ask)[]>;
/** The shown name of each speaker (translated where it is shown). */
export const SPEAKERS: Record<Speaker, string> = { story: '', pepper: 'Pepper', sprout: 'Sprout', clover: 'Barley', nib: 'Nib', wick: 'Wick', bo: 'Somebody big', treant: 'Ancient Treant', bear: 'King Bear', croc: 'Crocodile King', mushking: 'Mushroom King' };

/** Scene id → its lines (scenes.ts says when). */
const HOME = {
  // The film of the first night (films.ts): the lines are its captions.
  'theft': [
    ['story', 'A giant sleeps under these hills. He has slept for as long as anyone remembers.'],
    ['story', 'In his hand he holds a little light. It keeps the land warm, and the dark away.'],
    ['story', 'Last night, somebody borrowed it.'],
    ['nib', 'Pretty. Warm. ...Mine?'],
    ['nib', 'Oh. Oh no. Oh no no no.'],
    ['story', 'And deep under the hills, the giant held his breath.'],
    ['story', 'That was your first night as keeper of the light. Good morning!'],
  ],
  'ember-out': [['story', 'Grow something. The old stone hand only warms up for things that grow.']],
  'first-coal': [
    ['pepper', 'It lit! I knew you had warm hands, boss. I am Pepper, the cook.'],
    ['pepper', 'Here are the village savings: 10,000 energy. Get strong, and bring our people home.'],
  ],
  'weapon': [['pepper', 'First, something to hold. A wooden sword works better than waving your arms.']],
  'fence': [['pepper', 'Something is nibbling the fence! Chase off three of them. I will hold the ladle.']],
  'fence-saved': [['pepper', 'The fence says thank you, boss. It has asked me to say that twice.']],
  'soot': [
    ['pepper', 'Boss, look! Footprints round the hand. Tiny, black, and barefoot.'],
    ['pepper', 'They run to the west gate. Whoever took our light was in a hurry.'],
  ],
  'page-1': [
    ['pepper', 'What does it say? ...Wick? No. Never heard of him. Soup?'],
    ['story', '(Pepper stirs the pot very fast. The pot is empty.)'],
  ],
  'seeds': [
    ['pepper', 'Look, the stone hand threw glowing seeds over the fence! One outside each gate.'],
    ['pepper', 'Plant one! The ground round such a tree is yours, and nothing with teeth may enter.'],
  ],
  'own-ground': [['pepper', 'Your own land! With flags! I am telling everybody, boss. The fence knows already.']],
  'come-see': [['pepper', 'Now come and see me, boss. It is about Sprout.']],

  'sprout-missing': [
    ['pepper', 'Sprout, our gardener, went west to ask the forest why it is so cold.'],
    ['pepper', 'That was three soups ago. Please find her. She forgot her scarf.'],
  ],
  'camp': [
    ['story', 'A note: "Gone to hug the big tree. It is shivering. Back for supper. Sprout"'],
    ['story', 'The fire did not burn down. It was TAKEN. Sooty little feet, all round it.'],
  ],
  'get-strong': [
    ['pepper', 'So the big tree has her. It is stronger than you, boss. For now.'],
    ['pepper', 'Spend some savings at the crystal: attack first, then health. That is what they are for!'],
  ],
  'soup-wanted': [['pepper', 'Now bring me three crops. I will make a soup that could melt a snowman.']],
  'soup-ready': [['pepper', 'Warm soup, for the tree. No sipping on the way, boss. I counted the carrots.']],
  'hollow': [
    ['sprout', 'Over here! In the cage! It is not angry, it is freezing!'],
    ['sprout', 'It grabbed me because I was the warmest thing in the forest. I am a little flattered.'],
  ],
  'treant-calm': [
    ['treant', '(It kneels. The cold runs off it like rain. One green leaf pops open.)'],
    ['sprout', 'See? It only had to get warm. Now the cage, please. My foot fell asleep.'],
    ['sprout', 'A small thing with big eyes took the light out of its heart. It said sorry. Twice.'],
  ],
  'sprout-free': [
    ['sprout', 'Free! Thank you, boss! Look, the whole forest is green again!'],
    ['sprout', 'Walk home with me? I know the way. I also knew the way here, and look how that went.'],
  ],
  'sprout-home': [
    ['pepper', 'SPROUT! You are late for supper. Three suppers. Sit down and eat.'],
    ['sprout', 'I will mind the garden again, boss. The carrots missed me. I can tell.'],
    ['sprout', 'I had my ear on the ground all night. The giant is not angry, boss. He is scared.'],
  ],
  'hungry-tree': [
    ['sprout', 'Boss, your tree is hungry. Crops, fish, lobster: it is not picky, it is a tree.'],
    ['sprout', 'When it grows, your land grows too. I may have promised it the whole forest.'],
  ],

  'neighbour': [
    ['pepper', 'Somebody LIVES in your tree, boss! With a ladder! I will cook a bigger soup.'],
    ['pepper', 'Neighbours wish for one thing a day. Give it, and you have a friend for life.'],
  ],

  'barley-missing': [
    ['pepper', 'One chair is still empty. Barley, our farmer, took her cart into the canyon.'],
    ['pepper', 'She said "back before the cows notice". Boss, the cows have noticed.'],
  ],
  'cart': [
    ['story', 'The cart lies on its side. A trail of honey drips away to the east.'],
    ['story', 'No Barley. Only one boot, and some very large paw prints.'],
  ],
  'cake-wanted': [
    ['pepper', 'Big paws and spilled honey? That is King Bear. He is awful when he is hungry.'],
    ['pepper', 'Bring me three crops and I will bake him a honey cake. A full bear is a slow bear.'],
  ],
  'cake-ready': [['pepper', 'One honey cake, as big as your head. Let him eat before you say hello.']],
  'get-stronger': [['pepper', 'He is bigger than the tree, boss. The crystal again: attack, health, some defence!']],
  'den': [
    ['clover', 'Boss! In here! He is not mean, he has just been too cold to sleep all winter!'],
    ['clover', 'He thinks I am a hot water bottle. I have been called worse.'],
  ],
  'bear-calm': [
    ['bear', '(He sits down, yawns, and hugs his own belly. The canyon begins to glow.)'],
    ['clover', 'There. Sleepy, not scary. Pull hard on the cage, boss. He ate the key.'],
  ],
  'barley-free': [
    ['clover', 'Fresh air! It smells of warm stone and cake. Thank you, boss!'],
    ['clover', 'Home, quick. Somebody has to say sorry to the cows.'],
  ],
  'barley-home': [
    ['pepper', 'Barley! Wash your hands, then hug me. In that order.'],
    ['clover', 'I will look after your animals, boss. They have so much to tell me.'],
    ['clover', 'What giant? I have ploughed this land for ten years. It is dirt. Good dirt.'],
  ],

  'swamp-cold': [['sprout', 'The lagoon is still blue, boss. Something big is sulking down there.']],
  'lagoon': [['story', 'Two eyes in the cold mud. A sign says HOT BATH. Somebody has crossed out HOT.']],
  'croc-calm': [
    ['croc', '(He sinks into the warm mud up to his chin. Nobody knew crocodiles could smile.)'],
    ['nib', 'Nib took his hot water too. Nib is writing a list of sorries. It is a long list.', 'done:k1.nib'],
  ],
  'meadow-cold': [['clover', 'The meadow is cold too. The Mushroom King pulled his hat down and will not talk.']],
  'court': [['story', 'A very big hat sits in the middle of the court. Under it, somebody is sniffling.']],
  'mushking-calm': [
    ['mushking', '(He tips his hat. A hundred tiny mushrooms pop up and wave at you.)'],
    ['clover', 'I put my ear on the ground today. To check for moles. ...Boss, dirt has no heartbeat.', 'done:c2.home'],
  ],

  'feast-ready': [['pepper', 'All four lands are warm! Come and sit with us, boss. I cooked everything we own.']],
  'feast': [
    ['pepper', 'To our keeper! Who came with empty hands and warmed up half the world.'],
    ['sprout', 'The Treant sent leaves for the salad. I did not ask from where.'],
    ['clover', 'The bear sent honey. Half a jar. It is the thought that counts.'],
    ['pepper', 'We made you a hat with a lantern on it. A keeper should never sit in the dark.'],
    ['nib', 'Nib never had a chair before. It has a front AND a back!'],
  ],

  'changed': [
    ['pepper', 'Boss, you are back! The old stone hand holds an Ember now, and you are its keeper.'],
    ['pepper', 'Nothing of yours is lost. Where the land is blue, a guardian is cold: calm it.'],
  ],
  'voice': [
    ['story', 'All at once every spoon in the village begins to ring. And the ground says, very quietly:'],
    ['bo', '...Is anybody there?'],
  ],
  // For whoever played before the first night had a film.
  'dream': [
    ['pepper', 'You are up, boss! The light went out last night. A thief! I was too slow with my ladle.'],
    ['pepper', 'You lit it again half asleep, and went back to bed. You do not remember? Typical.'],
  ],
} satisfies Script;
export const SCRIPT = { ...HOME, ...AWAY };
export type SceneId = keyof typeof SCRIPT;

/**
 * What a caged friend calls out during the fight: a bubble over the cage, never the talk bar. `soup`: once, right at the
 * start, when the player brought the meal. `low`: the guardian is under a third of its health.
 */
export const CALLS: Record<'treant' | 'bear', { who: 'sprout' | 'clover'; gift: string; any: readonly string[]; low: readonly string[] }> = {
  treant: {
    who: 'sprout', gift: 'It is sipping the soup! Good tree! Now it is only half as grumpy!',
    any: ['Red ring! Step out of the red ring!', 'I am cheering quietly, so it does not hear!', 'Watch its arms! When they go up, you go away!', 'Hold on, big tree! Help is here!'],
    low: ['Its knees are shaking! Nearly there!', 'I saw a green leaf! Keep going, boss!'],
  },
  bear: {
    who: 'clover', gift: 'He is eating the whole cake! He looks very sorry and very full!',
    any: ['He is going to charge! Step to the side!', 'Mind the paws, boss! All four of them!', 'He snores louder than he roars, I promise!', 'Red ring! Out of the red ring!'],
    low: ['He is yawning! He is nearly asleep!', 'One more, boss! Then it is bedtime!'],
  },
};
/** Pepper, when the player wakes up at home after losing to a guardian (its wounds stay). */
export const AFTER_DEFEAT = [
  'You are home, boss. It is still tired from your fight. Eat something and go again!',
  'Ouch. But it did not heal, and you did. That is almost cheating.',
  'Good try! The crystal could make you a bit tougher before the next round.',
] as const;
/** Pepper, when the player has calmed a guardian before the story came to it: its scene belongs to a place far from here. */
export const OLD_NEWS = 'You did that before I could even ask, boss! Half my list is done, and I am still on soup.';
/** Tapping a calm guardian. The second line offers the rematch (button REMATCH). */
export const VISITS: Record<'treant' | 'bear' | 'croc' | 'mushking', readonly [string, string]> = {
  treant: ['(It rustles and drops a leaf on your head. You think it is a present.)', '(It cracks its knuckles. They are branches. It would enjoy a friendly match.)'],
  bear: ['(He opens one eye, sees it is only you, and goes back to sleep.)', '(He stretches and shows his paws. Just for fun?)'],
  croc: ['(He blows a bubble at you. It is a very large bubble.)', '(He splashes the water with his tail. Just for fun?)'],
  mushking: ['(He lifts his hat politely. There is a smaller hat under it.)', '(He bounces on the spot. Just for fun?)'],
};
export const REMATCH = 'Friendly match!';
