/**
 * What the story says away from home, and its end (docs/REDESIGN.md, "The story"). The same rules as lines.ts: at most
 * 90 characters a line, Vietnamese in features-vi/story-away.ts. On a planet the friends speak through a soup tin with a
 * string on it; Nib comes along from the third planet on.
 */
import type { Script } from './lines.ts';

export const AWAY = {
  // ---- Toybox Planet
  'rocket': [
    ['sprout', 'The footprints! They go up the rocket, turn round twice, and stop.'],
    ['sprout', 'It flew away, boss. And the rocket came back alone. Who taught the rocket THAT?'],
    ['pepper', '...Wick did. It is his rocket. He was the keeper before you.'],
    ['pepper', 'One night he flew off. In the morning the rocket was back. He was not.'],
  ],
  'toy-land': [
    ['sprout', 'Can you hear me? I am talking into a soup tin with a string! What do you see?'],
    ['sprout', 'Blocks as big as houses? Boss... who PLAYS with those?'],
  ],
  'page-2': [
    ['sprout', 'B... O... Bo? Is that a name?'],
    ['pepper', 'That is Wick, all right. He never could draw a straight line.'],
  ],
  'thief': [
    ['nib', 'Eep!'],
    ['sprout', 'Big eyes, small feet, SOCK on its head! That is the thief! After it, boss!'],
  ],
  'caught': [
    ['nib', 'Not thief! BORROW! Nib only borrows!'],
    ['nib', 'Nib holds a light, the light goes out. Always! So Nib tries the next. And the next.'],
    ['nib', 'The big robot had one too. The big robot is now a bit cross. Sorry! Bye!'],
  ],
  'robot-calm': [
    ['story', '(The lamp in its chest comes on. It salutes, and plays eleven notes of a song.)'],
    ['sprout', 'I know that song! The ground hums it at night. Under my bed. I thought it was me.'],
  ],

  // ---- Candy Planet
  'sweet': [
    ['clover', 'A light is blinking on the pink planet. On, off. On, off. The cows want it to stop.'],
    ['sprout', 'That is the thief, trying again! Hurry, before it runs out of lights!'],
  ],
  'candy-land': [
    ['clover', 'A whole planet of sweets, and nobody eats them? That is no planet. That is a secret.'],
  ],
  'page-3': [
    ['clover', 'A pillow. A PILLOW. The poor man went soft up there.'],
    ['pepper', '...One tooth missing. Read me that bit again, boss.'],
  ],
  'cake-calm': [
    ['story', '(He lights his own candle, shuts his eyes and makes a wish. He will not say what.)'],
  ],
  'nib-talk': [
    ['nib', 'Nib ate eleven. Twelve. Tummy is very loud.'],
    ['nib', 'You look mad. Nib knows mad. Mad has eyebrows.'],
    { ask: 'nib', options: [['lantern', 'Here. Hold my lantern.'], ['stern', 'No more stealing, Nib.']] },
    ['nib', 'For Nib? To hold? ...It stays on. IT STAYS ON!', 'nib=lantern'],
    ['nib', 'Nobody ever gave Nib a thing. Nib only knew taking. Giving is better!', 'nib=lantern'],
    ['nib', 'Nib promises. Cross my heart. ...Where is heart?', 'nib=stern'],
    ['nib', 'You did not shout. Grandpa Wick also never shouts.', 'nib=stern'],
    ['nib', 'The light is not for Nib! It is for Grandpa Wick. He sits in the dark, all alone.'],
    ['nib', 'He can not find the way home. So Nib looks for a light that is bright enough.'],
    ['sprout', 'WICK?! Boss, bring that small thing home. Right now. And wash it.'],
  ],

  // ---- Home again: Nib moves in
  'nib-home': [
    ['pepper', 'So you are the one who put out our light. ...Are you hungry?'],
    ['nib', 'Is it a trap?'],
    ['pepper', 'It is soup.'],
    ['nib', '...Nib will risk it.'],
  ],

  // ---- Wild Jungle
  'green': [
    ['sprout', 'Nib says Wick flew to the green planet next. He wanted to know who waters it.'],
  ],
  'jungle-land': [
    ['nib', 'Big leaf. Bigger leaf. Nib is holding on to your trousers. Do not worry.'],
  ],
  'page-4': [
    ['sprout', 'The jungle stands in a POT? Boss... is our garden in a pot too?'],
    ['clover', 'Our garden is in the GROUND. Like a decent garden.'],
  ],
  'gorilla-calm': [
    ['story', '(He gets his jar of fireflies back, opens it, and lets them go. They stay with him.)'],
    ['nib', 'He let go... and they stayed. Nib must think about this for a long time.'],
  ],

  // ---- Frost Planet
  'frost': [
    ['clover', 'All right. If this pot has an edge, I want to know what is behind it. Go and look.'],
  ],
  'ice-land': [
    ['nib', 'Cold! Cold! Nib has a fight with the floor, and the floor is winning!'],
  ],
  'page-5': [
    ['story', '(For a long time nobody says anything into the soup tin.)'],
    ['pepper', 'Six. He is six. And we let him lie there without a light.'],
  ],
  'yeti-calm': [
    ['story', '(He wipes the window with his elbow and presses his nose on it. So do you.)'],
    ['nib', 'He sleeps with his hand open. Nib took it out of his HAND.'],
  ],

  // ---- After the feast: Ocean Planet
  'after-feast': [
    ['clover', 'The dirt can talk. Fine. I am fine. I will go and sit with a cow now.'],
    ['sprout', 'He heard us laughing, boss! He is all alone in the dark, and he HEARD us!'],
    ['nib', 'Grandpa Wick will know what to do. Grandpa went to think, at the big water.'],
  ],
  'ocean-land': [
    ['nib', 'Nib can not swim. So Nib is a hat now. Hats do not have to swim.'],
  ],
  'page-6': [
    ['pepper', 'I can hear you not telling me something, boss. ...Read it out.'],
    ['pepper', 'So when he wakes up, we stop. I see. Well. The bread still has to go in the oven.'],
  ],
  'leviathan-calm': [
    ['story', '(Far down its lamp comes on. The whole sea turns green, and then gold.)'],
    ['sprout', 'I do not want to stop, boss. I only just got the carrots to stand up straight.'],
  ],

  // ---- Volcano Planet
  'stove': [
    ['clover', 'He wrote more than that. Nobody stops a thought in the middle. Look on the hot one.'],
  ],
  'lava-land': [
    ['nib', 'Nib knows this place. Nib knows this page. Please do not read it out loud.'],
  ],
  'page-7': [
    ['nib', 'Grandpa said: take it, little one. It is for everybody. So Nib took it.'],
    ['nib', 'Was it bad? Did Nib do a bad thing?'],
    { ask: 'blame', options: [['kind', 'You only wanted to help.'], ['mend', 'Yes. But we can mend it.']] },
    ['nib', '...Nib still wants to say sorry. To the big boy. Himself.', 'blame=kind'],
    ['nib', 'Then Nib will mend it. Nib has small hands, but there are two of them.', 'blame=mend'],
    ['pepper', 'I saw a red scarf by the rocket that night. I told nobody. I hoped I was wrong.'],
  ],
  'golem-calm': [
    ['story', '(He puts one red coal into your hands. It does not burn. It is meant for somebody.)'],
  ],

  // ---- Cloud Islands
  'count': [
    ['sprout', 'Sssh! Everybody! Listen! Up there, behind the clouds. Somebody is counting.'],
    ['bo', '...ten, eleven, twelve. One. Two. Three...'],
  ],
  'cloud-land': [
    ['nib', 'So soft. Nib knows what this is. This is where he puts his head.'],
  ],
  'page-8': [
    ['clover', 'He is six, he is scared, and WE are sitting on his light.'],
    ['pepper', 'Then it is simple. You do not let a child cry so that you can keep your kitchen.'],
  ],
  'phoenix-calm': [
    ['story', '(It flies once round the sleeping face under the clouds, and sings the eleven notes.)'],
    ['bo', 'Somebody is singing. ...Hello?'],
    { ask: 'hello', options: [['name', 'Hello, Bo. We are here.'], ['sing', '(Sing the song with it.)']] },
    ['bo', 'You know my name!', 'hello=name'],
    ['bo', 'That is MY song. Mummy sings that one.', 'hello=sing'],
    ['bo', 'I am not scared. ...I am only a bit scared. Will you stay?'],
  ],

  // ---- Night Planet
  'under': [
    ['nib', 'Next is down. Under the bed. There is Nib\'s home, and there sits Grandpa.'],
    ['nib', 'It is dark there. It is VERY dark. ...You may hold Nib\'s hand. If you are scared.'],
  ],
  'night-land': [
    ['nib', 'Mind the socks. They are all left ones. Nobody knows why.'],
  ],
  'wick': [
    ['nib', 'GRANDPA! Look! Nib brought a light, and it stays on!'],
    ['wick', 'Little one! ...And you. You must be the new keeper. You should not have come.'],
    ['wick', 'In the morning he wakes, and we end. I made a list of us all. See how long it is.'],
    { ask: 'wick', options: [['count', 'He is counting to twelve, Wick.'], ['leaf', 'Look. I grew this.']] },
    ['wick', '...I know. I came down here so that I would not hear it.', 'wick=count'],
    ['wick', 'You came all this way, through the dark, to show me a leaf?', 'wick=leaf'],
    ['wick', 'Wait. There is earth on your hands. You PLANTED things, up there? With roots?'],
    ['wick', 'Nothing in a dream has roots! They must go right down into his hand... his real hand.'],
    ['wick', 'Then you are not a dream any more. None of you. Oh, you clever, clever gardener.'],
  ],
  'mum': [
    ['story', '(The Shadow Lord takes off the helmet. She has very long eyelashes.)'],
    ['nib', 'MUM!'],
    ['story', '(She counts her little ones once more. This time the number is right.)'],
    ['wick', 'So there never was a monster under the bed. Only a mother, counting.'],
    ['story', '(She gives you a jar. In it shines every light that Nib ever took. She kept them all.)'],
  ],

  // ---- The morning
  'last-supper': [
    ['pepper', 'WICK! You are late for supper. Nine hundred suppers. ...I kept your bowl.'],
    ['wick', 'I was wrong, Pepper. I was so afraid for you all that I let a child cry.'],
    ['pepper', 'Then sit down, eat, and let us put it right.'],
    ['wick', 'It has to be the keeper who does it. That is not me any more. That is you.'],
  ],
  'morning': [
    ['pepper', 'If we are wrong, boss... it was a very good soup.'],
    ['story', 'You put the light back into the open hand.'],
    ['story', 'And under the hills, the giant breathes out.'],
    ['story', 'For the first time in a very long while, the sun comes up.'],
    ['bo', 'There is a tree in my hand.'],
    ['bo', '...And somebody very small is waving.'],
    ['sprout', 'We are still here! ROOTS, boss! ROOTS!'],
    ['nib', 'Sorry about the light!'],
    ['bo', 'I will hold very still. I promise.'],
    ['story', 'And he does. Every night, when he falls asleep, the village has its morning.'],
  ],
  'after': [
    ['wick', 'I will look after the light by day, and you look after everything else. Deal?'],
    ['pepper', 'And his bad dreams still walk about out there, boss. Big ones. The titans.'],
    ['nib', 'Nib is not scared. ...Nib is only a bit scared.'],
  ],
} satisfies Script;
