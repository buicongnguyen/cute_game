/**
 * The keeper's book: eight torn pages that Wick left behind, one at home and one on each planet up to the clouds. Each
 * tells a little more of where everybody lives. Found on the way (deeds.ts `find`), read again in the Journal.
 * `art` is his own drawing (SVG shapes on a 240 x 120 sheet). Vietnamese is in features-vi/story-away.ts.
 */
export type PageId = 'page-1' | 'page-2' | 'page-3' | 'page-4' | 'page-5' | 'page-6' | 'page-7' | 'page-8';
export interface BookPage { id: PageId; icon: string; lines: readonly string[]; art: string }

const HILL = '<path d="M4 108 Q60 92 120 104 T236 100"/>';
export const BOOK: readonly BookPage[] = [
  { id: 'page-1', icon: '🖐️', lines: [
    'If found, please give back to WICK, keeper of the light.',
    'Rule one: never let it go out. Rule two: never ask why.',
    'I have been keeper for thirty years. Today I asked why.',
  ], art: `${HILL}<path d="M92 104 Q86 74 78 58 M104 100 Q102 62 98 42 M120 100 V36 M136 100 Q140 62 144 44 M150 104 Q160 84 170 78 M92 104 Q120 116 150 104"/><path class="hot" d="M120 34 Q106 20 120 4 Q134 20 120 34"/><path d="M192 24 Q196 10 208 14 T206 36 V44 M206 54 v3"/>` },
  { id: 'page-2', icon: '🧸', lines: [
    'I have landed among toys. The blocks are higher than our barn, and each one has a letter on it.',
    'I walked all day to read them. They say B, and they say O.',
    'Who writes his name on his toys? Somebody who is afraid to lose them.',
  ], art: `${HILL}<path d="M40 100 V40 H100 V100 Z M40 40 L56 26 H116 L100 40 M116 26 V86 L100 100 M130 102 V52 H180 V102 Z M130 52 L144 40 H194 L180 52 M194 40 V90 L180 102"/><path class="hot" d="M60 54 V88 M60 54 Q82 54 78 66 Q76 71 60 71 Q86 71 84 80 Q82 88 60 88 M155 62 Q141 62 141 77 T155 92 T169 77 T155 62"/><path d="M214 100 v-9 m-5 4 l5 -4 l5 4 M214 88 a3 3 0 1 0 .1 0"/>` },
  { id: 'page-3', icon: '🍬', lines: [
    'Everything here is wrapped up and hidden. One chocolate bar has a bite in it. The teeth are as tall as doors, and one is missing.',
    'There is no sky above me. It is white, and soft, and it has a button.',
    'I think this is a pillow. I think somebody hides his sweets here.',
  ], art: `<path d="M8 22 Q60 4 120 18 T232 16"/><path class="hot" d="M184 24 a7 7 0 1 0 .1 0 M181 30 h1 M187 30 h1"/><path d="M36 100 V52 H138 q-3 10 7 11 q-2 9 9 9 q-1 7 8 7 v3 q10 -1 9 8 l4 12 Z M70 52 V100 M104 52 V100 M36 76 H150"/><path d="M196 104 v-9 m-5 4 l5 -4 l5 4 M196 92 a3 3 0 1 0 .1 0"/>` },
  { id: 'page-4', icon: '🪴', lines: [
    'I climbed up to see where the jungle ends. It ends at the edge of a pot. A flower pot, on a window sill!',
    'Somebody waters it every morning.',
    'Morning! I had forgotten the word. We have warm, and we have cold. When did we last have a morning?',
  ], art: `<path d="M10 104 H230 M88 70 H156 L148 104 H96 Z M84 58 H160 V70 H84 Z"/><path d="M122 58 Q116 30 96 22 Q100 42 122 58 Q124 26 146 12 Q148 36 122 58 M122 58 Q104 44 84 44 M122 58 Q142 42 164 40"/><path class="hot" d="M196 16 a13 13 0 1 0 .1 0 M196 4 v5 M219 29 h5 M172 29 h-5 M212 13 l4 -4 M180 13 l-4 -4 M212 45 l4 4"/>` },
  { id: 'page-5', icon: '🪟', lines: [
    'The ice is not ground. It is a window! I rubbed a hole in it with my sleeve and looked through.',
    'There is a room. A chair with small trousers on it. A bed. In the bed lies somebody very big, who is very small.',
    'He is six years old. He is SIX.',
  ], art: `<path d="M58 8 H182 V112 H58 Z M66 16 H174 V104 H66 Z M120 16 V104 M66 58 H174"/><path d="M74 92 V72 H166 V96 M74 84 H166 M82 84 Q84 72 96 74 Q102 78 100 84"/><path class="hot" d="M96 74 a8 7 0 1 0 -.1 0 M92 67 q1 2 3 0 M98 67 q1 2 3 0"/><path d="M190 20 l8 -6 m-4 10 l10 -2 M46 90 l-9 5 m7 -10 l-10 0"/>` },
  { id: 'page-6', icon: '🦆', lines: [
    'Somebody left a yellow duck here. It is as big as a church. I sat down on it and thought.',
    'We are his dream, keeper. Pepper\'s soup, Barley\'s cows, all of it. And a dream ends in the morning.',
    'I have decided not to tell Pepper.',
  ], art: `<path d="M6 100 q12 -9 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0"/><path class="hot" d="M64 92 Q54 66 84 64 Q104 64 112 54 Q104 26 130 24 Q154 24 152 48 L170 52 L152 60 Q166 92 128 96 H78 Q68 96 64 92 M136 40 v1"/><path d="M92 62 v-10 m-5 5 l5 -4 l5 4 M92 48 a3.4 3.4 0 1 0 .1 0"/>` },
  { id: 'page-7', icon: '🕯️', lines: [
    'It was me. I told the little one to take the light.',
    'A child without his light sleeps badly. But he sleeps. And while he sleeps there is no morning, and you are all still there.',
    'I could not do it myself. My hands were shaking. Forgive me. W.',
  ], art: `<path d="M104 104 V58 Q120 50 136 58 V104 Z M120 54 V44 M104 66 q5 9 9 2 v-6 M92 104 H148"/><path d="M122 42 q10 -8 2 -16 t4 -18" stroke-dasharray="3 4"/><path class="hot" d="M186 104 q-12 -18 0 -26 q14 8 0 26 M182 86 a2 2 0 1 0 .1 0 M191 86 a2 2 0 1 0 .1 0"/><path d="M48 60 q8 12 3 18 a5 5 0 1 1 -7 0 q-3 -6 4 -18"/>` },
  { id: 'page-8', icon: '🌙', lines: [
    'From here I can hear him. He counts, so that he does not cry. He gets to twelve and starts again.',
    'I had told myself he would not notice.',
    'I can not listen any longer. I am going down, under the bed, where the dark comes from. I will ask it to be kind to him. Do not come after me.',
  ], art: `<path d="M20 96 q-12 -18 10 -22 q6 -20 28 -12 q18 -18 34 2 q26 -6 24 14 q18 4 8 18 Z"/><path class="hot" d="M196 14 q-22 4 -22 26 t24 26 q-14 -8 -14 -26 t12 -26"/><path d="M52 40 v-14 l-5 4 M66 30 q8 -8 10 0 q0 5 -10 11 h11 M92 26 q9 0 6 7 h-3 q10 0 6 8 q-4 4 -10 1 M142 60 l3 -7 l3 7 M150 78 l3 -7 l3 7 M136 96 l3 -7 l3 7"/>` },
];
export const pageOf = (id: string) => BOOK.find(p => p.id === id);
