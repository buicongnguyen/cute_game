import type { MapData } from './types.ts';

/** The home world as drawn on the map (docs/REDESIGN.md). The creatures are in home-spawns.ts, the scenery between places in fill.ts. */
export const HOME: MapData = {
  river: { width: 5, line: [[-14, -118], [-34, -96], [-46, -66], [-44, -30], [-42, 2], [-44, 30], [-32, 58], [-10, 80], [16, 90], [31, 99]] },
  roadWidth: 3.2,
  crossings: [
    { id: 'old-bridge', x: -42, z: 2, half: 1.8, look: 'bridge' },
    { id: 'boardwalk', x: -45.8, z: -70, half: 1.8, look: 'bridge' },
    { id: 'stepping-stones', x: -34, z: 55, half: 1.8, look: 'stones' },
    { id: 'meadow-bridge', x: 3.4, z: 85.3, half: 1.8, look: 'bridge' },
  ],
  roads: [
    { id: 'west', to: 'sprout-hollow', line: [[-17.6, 0], [-30, 1], [-42, 2], [-54, 4], [-65, 12], [-76, 21], [-83, 32], [-90, 41], [-97, 38], [-98, 27], [-98, 17]] },
    { id: 'camp', to: 'wood-camp', line: [[-54, 4], [-61, -3], [-65, -12], [-67.5, -20]] },
  ],
  walls: [
    { low: true, line: [[-101.6, 27.4], [-107, 26], [-112, 21]] },
    { line: [[-112, 21], [-114, 9], [-111, -1], [-104, -7], [-92, -7], [-85, -1], [-82, 9], [-84, 21]] },
    { low: true, line: [[-84, 21], [-89, 26], [-94.4, 27.4]] },
  ],
  places: [
    { id: 'gate-green', name: 'Gate Green', icon: '🌀', region: 'meadow', x: 0, z: 29, r: 9, clear: 0, hint: 'Doors to other adventures' },
    {
      id: 'old-bridge', name: 'Old Bridge', icon: '🌉', region: 'forest', x: -42, z: 2, r: 4, clear: 7, hint: 'The way over the river, into the forest', way: 'Follow the road from the west gate.', flag: [-5, -2.6],
      props: [['lantern_post', 5.4, -2.9, 200, 1, .3], ['lantern_post', -5.4, 3.1, 20, 1, .3], ['signpost', -11.2, -1.4, 20, 1, .3], ['tree_round', 6.8, -6.6, 50, 1.25, .65], ['tree_pine', -5.6, -7.4, 0, 1.2, .5], ['tree_pine', 8.9, -4.2, 90, 1, .45]],
      cover: [['reeds', 10, 4.6, 7], ['flowers', 8, 4.6, 7.5]],
    },
    {
      id: 'twin-pond', name: 'Twin Pond', icon: '🎣', region: 'forest', x: -70, z: 35, r: 11, clear: 11.5, hint: 'A quiet place to rest and fish', way: 'Over the Old Bridge, where the road bends.', flag: [-9.4, -3.2],
      props: [['stump_seat', -8.6, -5.6, 40, 1.1, .5], ['stump_seat', -6.4, -8.2, 100, 1, .5], ['lantern_post', -9.6, -7.6, 120, 1, .3], ['log', 9.6, 2.5, 80, 1.2, 0], ['bush', 8, 7, 10, 1.3, 0], ['rock', 9.8, -3.4, 0, 1.4, .45], ['tree_round', 10.4, -6.6, 30, 1.2, .65], ['tree_pine', 11.4, -.4, 0, 1.15, .5], ['tree_round', 3.4, -11, 200, 1.05, .55]],
      cover: [['flowers', 16, 9.2, 11.5], ['reeds', 8, 8.7, 9.4], ['tuft', 14, 9.2, 11.5]],
    },
    {
      id: 'wood-camp', name: "Woodcutter's Camp", icon: '⛺', region: 'forest', x: -68, z: -24, r: 8, clear: 9, hint: 'The fire is cold. Small footprints lead west', way: 'Turn right after the Old Bridge.', flag: [4.6, 4.6],
      props: [['tent_camp', -3.2, -3.4, 24, 1.15, 1.6], ['campfire', 1.2, .4, 0, 1.15, .65], ['stump_seat', 3.6, -.4, 0, 1, .5], ['stump_seat', .6, 3.2, 70, 1, .5], ['log', 4.4, -4.6, 15, 1.3, .5], ['log', 4.9, -5.9, 12, 1.2, .5], ['lantern_post', -5.2, 2.4, 60, 1, .3], ['toadstools', -6.8, .4, 0, .9], ['toadstools', -8.2, 1.4, 80, .8], ['rock', 6.6, 2.4, 30, 1.2, .4]],
      cover: [['tuft', 18, 3, 8.8], ['flowers', 7, 5, 8.8]],
    },
    {
      id: 'sprout-hollow', name: "Sprout's Hollow", icon: '🌳', region: 'forest', x: -98, z: 11, r: 13, clear: 21, hint: 'The Ancient Treant guards something small', way: 'Follow the road west to its end.', flag: [-4.8, 11.2],
      props: [['log_gate', 0, 16.6, 0, 1.3], ['tree_heart', 0, -14.6, 0, 1.12, 1.4], ['lantern_post', -4.6, 13.4, 160, 1, .3], ['lantern_post', 4.6, 13.4, 20, 1, .3], ['stump_seat', -12.4, 1.5, 20, 1.2, .55], ['log', -10.4, -10.4, 40, 1.3, .5], ['rock', 10.2, -11.2, 0, 1.6, .5],
        // Tall trees just outside the hedge close the clearing in.
        ['tree_pine', 19.2, 5.4, 0, 1.35, .6], ['tree_round', 19.6, -2.6, 70, 1.3, .7], ['tree_pine', 17.6, -11.6, 0, 1.5, .65], ['tree_round', 12.8, -16.6, 10, 1.25, .7], ['tree_pine', -12.4, -17.2, 0, 1.5, .65], ['tree_round', -18.4, -9.6, 140, 1.35, .7], ['tree_pine', -19.2, -3.4, 0, 1.35, .6], ['tree_round', -18.2, 3.4, 220, 1.2, .65]],
      cover: [['toadstools', 14, 10, 14], ['flowers', 34, 6, 14.5], ['fern', 22, 11.5, 14.5], ['tuft', 40, 3, 14]],
    },
  ],
  arenas: [{ x: -60, z: -100, r: 20 }, { x: 84, z: -104, r: 26 }, { x: 70, z: 80, r: 20 }, { x: 78, z: 0, r: 30 }],
};
