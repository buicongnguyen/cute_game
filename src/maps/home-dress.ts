import type { PlaceDress } from './types.ts';

/** What stands and grows in the places of home.ts, by place id. Loaded after Start with the models (features/home-map.ts). */
export const HOME_DRESS: Readonly<Record<string, PlaceDress>> = {
  'practice-yard': {
    props: [['lantern_post', -5.6, 2.6, 200, 1, .3], ['stump_seat', 5.5, -2.2, 60, 1, .5], ['bush', -5.4, -3.4, 0, 1.2, 0], ['bush', -.9, -6.6, 50, 1.3, 0], ['bush', 5.4, -4.6, 90, 1.1, 0]],
    cover: [['flowers', 12, 5.4, 7.2], ['tuft', 10, 5.4, 7.4]],
    floor: [[0, -.4, 5.7, '#e2b063', .9]],
  },
  'old-bridge': {
    props: [['lantern_post', 5.4, -2.9, 200, 1, .3], ['lantern_post', -5.4, 3.1, 20, 1, .3], ['signpost', -11.2, -1.4, 20, 1, .3], ['tree_round', 5.6, -7.6, 50, 1.25, .65], ['tree_pine', -5.6, -7.4, 0, 1.2, .5],
      ['tree_round', -6.2, -12.6, 120, 1.15, .6], ['tree_pine', 5.7, -12.4, 0, 1.3, .55], ['tree_pine', -8.4, -16.4, 60, 1.4, .6], ['bush', 4.7, -5, 0, 1.3], ['bush', -4.8, -10, 80, 1.2], ['tree_pine', -7.4, 8.6, 0, 1.05, .5], ['bush', 4.6, 9.4, 30, 1.35]],
    cover: [['reeds', 14, 4.6, 9], ['flowers', 8, 4.6, 7.5], ['fern', 8, 5, 9]],
  },
  'twin-pond': {
    props: [['stump_seat', -8.6, -5.6, 40, 1.1, .5], ['stump_seat', -6.4, -8.2, 100, 1, .5], ['lantern_post', -9.6, -7.6, 120, 1, .3], ['log', 9.6, 2.5, 80, 1.2, 0], ['bush', 8, 7, 10, 1.3, 0], ['rock', 9.8, -3.4, 0, 1.4, .45], ['tree_round', 10.4, -6.6, 30, 1.2, .65], ['tree_pine', 11.4, -.4, 0, 1.15, .5], ['tree_round', 3.4, -11, 200, 1.05, .55]],
    cover: [['flowers', 16, 9.2, 11.5], ['reeds', 8, 8.7, 9.4], ['tuft', 14, 9.2, 11.5]],
  },
  'wood-camp': {
    props: [['tent_camp', -3.2, -3.4, 24, 1.15, 1.6], ['campfire', 1.2, .4, 0, 1.15, .65], ['stump_seat', 3.6, -.4, 0, 1, .5], ['stump_seat', .6, 3.2, 70, 1, .5], ['log', 4.4, -4.6, 15, 1.3, .5], ['log', 4.9, -5.9, 12, 1.2, .5], ['lantern_post', -5.2, 2.4, 60, 1, .3], ['toadstools', -6.8, .4, 0, .9], ['toadstools', -8.2, 1.4, 80, .8], ['rock', 6.6, 2.4, 30, 1.2, .4]],
    cover: [['tuft', 18, 3, 8.8], ['flowers', 7, 5, 8.8]],
    floor: [[.6, 0, 5.4, '#a8894a', .8]], leaves: 16,
  },
  'sprout-hollow': {
    props: [['log_gate', 0, 16.6, 0, 1.3], ['tree_heart', 0, -12.6, 0, .94, 1.2], ['lantern_post', -4.6, 13.4, 160, 1, .3], ['lantern_post', 4.6, 13.4, 20, 1, .3], ['stump_seat', -12.4, 1.5, 20, 1.2, .55], ['log', -10.4, -10.4, 40, 1.3, .5], ['rock', 10.2, -11.2, 0, 1.6, .5],
      ['fern', -12.6, -6, 0, 2.3], ['fern', 12.4, -5.4, 90, 2.4], ['fern', -13.2, 6, 40, 2.1], ['fern', 13, 4.4, 200, 2.2], ['fern', -6.4, -14.6, 10, 2.2], ['fern', 5.8, -14.8, 150, 2.4], ['bush', -13.4, -1.8, 0, 1.3], ['bush', 13.6, 9.4, 40, 1.35], ['bush', -11.6, 10.4, 120, 1.25],
      // Tall trees just outside the hedge close the clearing in.
      ['tree_pine', 19.2, 5.4, 0, 1.35, .6], ['tree_round', 19.6, -2.6, 70, 1.3, .7], ['tree_pine', 17.6, -11.6, 0, 1.5, .65], ['tree_round', 12.8, -16.6, 10, 1.25, .7], ['tree_pine', -12.4, -17.2, 0, 1.5, .65], ['tree_round', -18.4, -9.6, 140, 1.35, .7], ['tree_pine', -19.2, -3.4, 0, 1.35, .6], ['tree_round', -18.2, 3.4, 220, 1.2, .65]],
    cover: [['toadstools', 14, 10, 14], ['glow_shrooms', 18, 10.5, 14.5], ['flowers', 22, 9, 14.5], ['fern', 26, 10.5, 14.5], ['tuft', 40, 7, 14]],
    floor: [[0, 0, 13.5, '#3f8a2c', .75], [0, -2, 8.6, '#8a6a38', .95]], leaves: 90,
    lines: [['#7a4a26', .75, [-1, -11.2], [-3, -8.4], [-2.6, -5.6], [-5.2, -3.4]], ['#7a4a26', .75, [1, -11.2], [2.6, -8], [5.4, -6.2], [6, -3]], ['#7a4a26', .6, [-1.6, -11.6], [-5.4, -10], [-8, -7.4]], ['#7a4a26', .6, [1.6, -11.6], [5.4, -10.6], [9, -8]], ['#7a4a26', .6, [0, -10.8], [.6, -7.4], [-.4, -4.6]]],
  },
  'red-arch': {
    props: [['red_arch', 0, 0, 0, 1], ['rock_red', -4.6, 4.6, 40, 1, .8], ['tree_dead', 5.4, -5.4, 0, 1.1, .35], ['cliff_corner', 6.2, 5.8, 30, .62, .75], ['signpost', -6.4, -3.4, 10, 1, .3]],
    cover: [['dry_bush', 8, 4.4, 7], ['pebbles', 9, 3, 7]],
  },
  'farmer-cart': {
    props: [['cart_broken', -.6, -2.2, 0, 1.1, 1.7], ['log', 5.6, -3.4, 30, 1.1, .5], ['rock_red', -6.6, -4.2, 0, 1.1, .85], ['tree_dead', 7, -6.6, 80, 1.15, .35], ['crystals', -7.4, 1, 0, 1, .3]],
    cover: [['dry_bush', 9, 5, 9], ['pebbles', 12, 2.6, 8.6], ['tuft', 8, 3, 8]],
    floor: [[-.6, -1, 5, '#c07a3c', .8]],
    // Wheel ruts off the road to the cart, and the drag marks that go on to the den.
    lines: [['#a8622c', .3, [-9, 4.4], [-6, 3], [-3.2, .6], [-1.6, -1]], ['#a8622c', .3, [-8.4, 5.6], [-5.2, 4], [-2.4, 1.8], [-.6, .2]], ['#8f4e24', .5, [1.4, -.6], [4, 1], [7.4, 2.4], [11, 3]]],
  },
  'bear-den': {
    props: [['bear_den', 0, -13, 0, 1.15, 3.3], ['log', -8.8, -5, 70, 1.3, .5], ['log', 9.4, -4, 110, 1.2, .5], ['crystals', 10.6, 2.6, 0, 1.2, .35], ['crystals', -10.8, 1.4, 60, 1.1, .35], ['tree_dead', -9.4, 9.4, 0, 1.2, .35], ['tree_dead', 10, 8.6, 200, 1.1, .35], ['rock_red', 5, -14.6, 20, 1.2, 1.1], ['rock_red', -5, -14.6, 200, 1.2, 1.1], ['lantern_post', -7.2, 13, 160, 1, .3], ['lantern_post', 7.2, 13, 20, 1, .3]],
    cover: [['dry_bush', 12, 9, 13.5], ['pebbles', 22, 6, 13.5]],
    floor: [[0, -1, 11.5, '#cf8644', .85], [0, -5, 6.4, '#a8602e', .9]],
  },
  'turtle-basin': {
    props: [['shell_big', 9.4, -10.4, -20, 1.15, 2.7], ['shell_big', -4.6, -13, 25, .85, 2], ['shell_big', 12.6, 6.4, -60, .7, 1.65], ['crystals', 13.4, -3, 0, 1.3, .35], ['rock_red', -11.4, 11, 0, 1, .8], ['tree_dead', 3.6, -14, 40, 1.2, .35], ['lantern_post', -11.6, 3.2, 160, 1, .3], ['lantern_post', -9, -10.4, 20, 1, .3]],
    cover: [['dry_bush', 12, 10, 14.5], ['pebbles', 24, 6, 14.5], ['tuft', 14, 8, 14]],
    floor: [[0, 0, 12.5, '#e0a258', .8], [0, 0, 7, '#b98a44', .7]],
  },
  'croc-lagoon': {
    props: [['reed_totem', -3.4, 10, 10, 1.15, .6], ['reed_totem', 3.4, 10, -10, 1.15, .6], ['lantern_post', -7.4, 2.6, 160, 1, .3], ['lantern_post', 7.4, 2.6, 20, 1, .3], ['lily_big', 7, -24, 0, 1.3], ['lily_big', -3.4, -17.8, 80, 1.1], ['lily_big', 2.2, -15.4, 200, 1], ['lily_big', -4.4, -25.4, 140, 1.4], ['lily_big', 4.6, -18.6, 300, .9],
      ['lily_big', -19, -5, 20, 1.1], ['lily_big', -26, -11, 160, 1.3], ['lily_big', -20.6, -12.4, 250, .9], ['tree_swamp', 12.6, -10.4, 0, 1.2, .6], ['tree_swamp', -9.6, -9.6, 90, 1.25, .6], ['log', 12.4, -2, 100, 1.4, .5], ['log', -11.2, -2, 60, 1.3, .5], ['tree_swamp', -10.4, 19.4, 0, 1.15, .6], ['tree_swamp', 11, 19.6, 0, 1.2, .6]],
    cover: [['reeds', 40, 11.4, 14.5], ['tuft', 24, 6, 14], ['glow_shrooms', 14, 10, 14], ['fern', 12, 10.5, 14]],
    // Light, warm mud: the dark teal king stands out on it.
    floor: [[0, 0, 12.5, '#7fa03c', .8], [0, -1, 7.8, '#b08a48', .9]],
  },
  'mushroom-court': {
    // A fairy ring with doors on all sides. Ten metres round the king stay free, and a giant either stands well clear or grows out
    // of a hedge: a gap between the two would pin the explorer. The young ones inside are walked through like ferns: they are what
    // a phone sees from the middle (5 m to each side), the giants east and west what a wide screen sees.
    props: [['mushroom_giant_a', -4.3, -2.6, 20, .4], ['mushroom_giant_b', 4.4, -2, 0, .46], ['mushroom_giant_b', -4.2, 3.4, 100, .36], ['mushroom_giant_a', 4.3, 3.9, 90, .34],
      ['mushroom_giant_b', -3.8, -11.6, 160, .72, .4], ['mushroom_giant_a', 4, -12, 30, .68, .4], ['mushroom_giant_a', -13, -5, 20, .9, .55], ['mushroom_giant_b', 13.2, -4.6, 0, .95, .55], ['mushroom_giant_b', -12.8, 4, 100, .7, .4], ['mushroom_giant_a', 12.8, 4.6, 90, .68, .4],
      ['mushroom_giant_a', -14.4, -14.4, 200, 1.25, .8], ['mushroom_giant_b', 14.4, -14.4, 60, 1.25, .8], ['mushroom_giant_a', -6.6, 11.6, 0, .8, .45], ['mushroom_giant_b', 6.8, 11.4, 40, .85, .45],
      ['lantern_post', -3.7, 14.6, 160, 1, .3], ['lantern_post', 3.7, 14.6, 20, 1, .3], ['stump_seat', -8.2, -16.4, 0, 1, 0], ['stump_seat', 8, -16.6, 50, 1, 0]],
    cover: [['toadstools', 32, 8, 14.5], ['glow_shrooms', 18, 9.5, 14.5], ['flowers', 28, 7, 14.5], ['fern', 16, 11, 14.5], ['tuft', 26, 5, 14.5]],
    floor: [[0, 0, 13.5, '#4f9a34', .7], [0, -.5, 7.4, '#a7793c', .85]],
  },
  'blue-lake': {
    props: [['stump_seat', -12.8, 5.4, 60, 1, .5], ['lantern_post', -13.4, -.8, 150, 1, .3], ['lily_big', 5.6, 3.6, 0, 1.2], ['lily_big', -4.6, 6, 130, 1]],
    cover: [['reeds', 12, 11.9, 12.8], ['flowers', 14, 12.4, 15]],
  },
};
