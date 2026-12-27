/**
 * What a friend at home tells the explorer the first time they meet on a day: a bubble, never the talk bar. One line a day,
 * in turn, so each day has a new one. Vietnamese is in features-vi/story.ts.
 */
import type { FriendId } from '../friends-state.ts';

export const DAY_LINES: Record<FriendId | 'nib' | 'wick', readonly string[]> = {
  nib: [
    'Nib borrowed your spoon. Nib brought it back! Nib is very good now.',
    'Nib counted the lamps. All there! Nib only looked. With hands behind back.',
    'Pepper gave Nib a bowl. With a NAME on it. The name is Nib.',
    'Last night it was dark, and Nib slept anyway. Do not tell anyone.',
    'What is a carrot FOR? ...It is for eating?! Oh. Sorry about the row.',
    'Nib has one sock. If you find the other one, it can live with us.',
    'The big boy hummed last night. Nib hummed back. Very quietly.',
  ],
  wick: [
    'Thirty years a keeper, and I never once planted anything. Show me how it is done.',
    'My candle has been out for years. I find that I do not miss it.',
    'He is in a good mood today. The hills are so soft this morning.',
    'Pepper says nine hundred bowls of soup are still waiting for me. I am at four.',
    'I am writing a new book. Page one: "Ask why. Ask it every day."',
    'If the ground tickles, that is him laughing. Hold on to something.',
    'I used to fear the morning. Now I get up early, so as not to miss it.',
  ],
  pepper: [
    "New soup today! It is yesterday's soup, but it has thought about its life.",
    'I set one plate too many this morning. I kind of like it, boss.',
    'The Ember toasts bread if you hold it close. Do not hold it close.',
    'Who keeps tasting the honey? I am not angry. I have a list.',
    'I dreamed my ladle was a flute. Breakfast may be a little musical.',
    'The wilds can wait, boss. The dumplings cannot.',
    'Somebody said thank you to the pot today. I nearly cried in the soup.',
  ],
  sprout: [
    'The forest sent us a leaf on the wind. It says hello. I think. It is a leaf.',
    'I told the carrots about the big tree. They stood up straighter.',
    'I planted my scarf by mistake. If it grows, everybody gets a scarf.',
    'The Treant waved at me today. Or it was windy. I am counting it.',
    'The soil is warm all the way down, boss. Feel it!',
    'One mushroom moved two steps to the left last night. I am watching it.',
    'I went for a walk and nothing caught me. New record!',
  ],
  clover: [
    'The cows have forgiven me. The ducks want it in writing.',
    'King Bear snored all night. I could hear it from here. Lovely.',
    'I fixed the cart! It only goes in circles, but it goes.',
    'I found my other boot. A hen lives in it now, so I still have one boot.',
    'I counted the animals twice and got two answers. I liked both.',
    'I named a pumpkin after you, boss. The round one.',
    'If you meet a bear with cake on his nose, say hello from me.',
    'A wolf sat outside the fence and sighed. I think it wants a job.',
  ],
};
/** The line of day number `day` (days since 1970, local time). */
export const dayLine = (who: keyof typeof DAY_LINES, day: number) => DAY_LINES[who][((day % DAY_LINES[who].length) + DAY_LINES[who].length) % DAY_LINES[who].length];
export const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
