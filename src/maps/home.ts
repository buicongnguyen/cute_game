import type { MapData } from './types.ts';

/**
 * The home world as drawn on the map (docs/REDESIGN.md). The creatures are in home-spawns.ts, the scenery between places in
 * fill.ts, and what stands in the places in home-dress.ts (loaded after Start).
 */
export const HOME: MapData = {
  river: { width: 5, line: [[-14, -118], [-34, -96], [-46, -66], [-44, -30], [-42, 2], [-44, 30], [-32, 58], [-10, 80], [16, 90], [31, 99]] },
  creek: { width: 4, line: [[15.5, -127.5], [25.6, -118], [25.6, -105.5], [19, -98], [9, -95.6], [-1, -98], [-6.6, -105], [-10, -115]] },
  // The village, Lily Pond, Guardian Lake, Twin Pond and the far forest pond; then the river's source and the lagoon.
  ponds: [[-7.5, 11.2, 3.3], [10, 52, 9], [40, 105, 11], [-70, 35, 8], [-105, -30, 7], [-14, -118, 7], [9, -131, 9]],
  roadWidth: 3.2,
  crossings: [
    { id: 'old-bridge', x: -42, z: 2, half: 1.8, look: 'bridge' },
    { id: 'boardwalk', x: -45.8, z: -70, half: 1.6, look: 'boards' },
    { id: 'stepping-stones', x: -34, z: 55, half: 1.8, look: 'stones' },
    { id: 'meadow-bridge', x: 3.4, z: 85.3, half: 1.8, look: 'bridge' },
    { id: 'lagoon-walk', x: 9, z: -95.6, half: 1.7, look: 'boards' },
  ],
  roads: [
    { id: 'west', to: 'sprout-hollow', line: [[-17.6, 0], [-30, 1], [-42, 2], [-54, 4], [-65, 12], [-76, 21], [-83, 32], [-90, 41], [-97, 38], [-98, 27], [-98, 17]] },
    { id: 'camp', to: 'wood-camp', line: [[-54, 4], [-61, -3], [-65, -12], [-67.5, -20]] },
    { id: 'east', to: 'bear-den', line: [[17.6, 0], [25, .8], [34, 2], [40, -1.5], [43.5, -9], [46, -17.5], [51, -26.5], [60, -32.5], [72, -38], [84, -42.5], [96, -46], [103, -50], [104, -58]] },
    { id: 'turtle', to: 'turtle-basin', line: [[34, 2], [40, 8], [44, 17], [50, 28], [60, 38], [71, 46], [82, 54], [91, 60], [98, 62]] },
    { id: 'north', to: 'croc-lagoon', line: [[0, -17.6], [1.4, -26], [2, -31], [0, -38], [-3.7, -48], [-2.4, -57], [-.5, -68], [1.4, -78], [4.6, -85], [8.2, -91], [9, -96], [9.3, -103.5]] },
    { id: 'south', to: 'mushroom-court', line: [[0, 17.6], [1.5, 27], [1.6, 34], [-1.8, 42], [-4, 50], [-2.4, 57], [-.7, 66], [.8, 76], [3.4, 85.3], [3, 93], [-1, 101], [-6, 111], [-11, 121], [-20, 129], [-29, 128], [-32, 120], [-32, 110]] },
    { id: 'lake', to: 'blue-lake', line: [[3, 93], [7, 101], [15, 106], [26, 107]] },
  ],
  walls: [
    { low: true, line: [[-101.6, 27.4], [-107, 26], [-112, 21]] },
    { line: [[-112, 21], [-114, 9], [-111, -1], [-104, -7], [-92, -7], [-85, -1], [-82, 9], [-84, 21]] },
    { low: true, line: [[-84, 21], [-89, 26], [-94.4, 27.4]] },
    // The canyon: the mouth, the ridge the road follows north, the nook of the cart, the den, the turtle's basin, the far rim.
    { cliff: true, line: [[23.5, -9.5], [29, -9], [35, -10], [38.5, -16], [41, -25]] },
    { cliff: true, low: true, line: [[23.5, 10], [31, 10.5]] },
    { cliff: true, line: [[50.5, -43], [58, -48], [67, -48], [74, -46]] },
    { cliff: true, low: true, line: [[49.6, -14], [54.4, -23]] },
    { cliff: true, low: true, line: [[69, -32.8], [77, -34.6], [87, -36]] },
    { cliff: true, line: [[92, -51], [90, -61], [92, -72], [98, -79], [104.5, -81], [111, -78.5], [116.5, -71], [118, -60], [116, -51]] },
    { cliff: true, line: [[49.5, 15], [53.5, 23], [59.5, 30]] },
    { cliff: true, low: true, line: [[34, 13], [38, 21], [43, 29.5]] },
    { cliff: true, low: true, line: [[55, 44], [64, 51.5]] },
    { cliff: true, line: [[74, 38], [82, 43.5], [89, 49.5]] },
    { cliff: true, line: [[95, 46.5], [104, 44.5], [113, 48], [119, 56], [119, 66]] },
    { cliff: true, low: true, line: [[119, 66], [114, 75], [105, 79], [96, 77.5]] },
    { cliff: true, line: [[64, -57], [74, -61], [83, -60]] },
    { cliff: true, low: true, line: [[74, 31.6], [84, 32], [92, 30]] },
    { cliff: true, line: [[118, -33], [124, -24], [126, -13]] },
    { cliff: true, line: [[127, 12], [130, 22], [128, 33]] },
    // Mushroom Court: two arcs behind the ring of giants. Open to every side, so that nobody is driven out by one door in a fight.
    { line: [[-38.5, 84.6], [-46.4, 88.6], [-51.4, 96]] },
    { line: [[-25.5, 84.6], [-17.6, 88.6], [-12.6, 96]] },
  ],
  places: [
    { id: 'gate-green', name: 'Gate Green', icon: '🌀', region: 'meadow', x: 0, z: 29, r: 9, clear: 0, hint: 'Doors to other adventures' },
    { id: 'practice-yard', name: 'Practice Yard', icon: '🏋️', region: 'swamp', x: -9.5, z: -26, r: 6, clear: 7.5, hint: 'Train here and your skills grow. Creatures keep away', way: 'Just outside the north gate, on the left.', flag: [-5.3, -1.3], safe: true },
    { id: 'old-bridge', name: 'Old Bridge', icon: '🌉', region: 'forest', x: -42, z: 2, r: 4, clear: 7, hint: 'The way over the river, into the forest', way: 'Follow the road from the west gate.', flag: [-5, -2.6] },
    { id: 'twin-pond', name: 'Twin Pond', icon: '🎣', region: 'forest', x: -70, z: 35, r: 11, clear: 11.5, hint: 'A quiet place to rest and fish', way: 'Over the Old Bridge, where the road bends.', flag: [-9.4, -3.2] },
    { id: 'wood-camp', name: "Woodcutter's Camp", icon: '⛺', region: 'forest', x: -68, z: -24, r: 8, clear: 9, hint: 'The fire is cold. Small footprints lead west', way: 'Turn right after the Old Bridge.', flag: [4.6, 4.6] },
    { id: 'sprout-hollow', name: "Sprout's Hollow", icon: '🌳', region: 'forest', x: -98, z: 11, r: 13, clear: 21, hint: 'The Ancient Treant guards something small', way: 'Follow the road west to its end.', flag: [-4.8, 11.2] },
    { id: 'red-arch', name: 'Red Arch', icon: '🧡', region: 'canyon', x: 34, z: 2, r: 6, clear: 7, hint: 'The door to the canyon. It gets hot, and loud', way: 'Follow the road from the east gate.', flag: [-4.6, -4.4] },
    { id: 'farmer-cart', name: "Farmer's Cart", icon: '🎃', region: 'canyon', x: 60, z: -38, r: 8, clear: 9, hint: 'Pumpkins everywhere, and very large paw prints', way: 'Through the Red Arch, then along the ridge.', flag: [6.4, 1.6] },
    { id: 'bear-den', name: "King Bear's Den", icon: '🐻', region: 'canyon', x: 104, z: -64, r: 14, clear: 19, hint: 'Something big is trying to sleep in there', way: 'Follow the east road to its end.', flag: [-6.6, 11.4] },
    { id: 'turtle-basin', name: 'Turtle Basin', icon: '🐢', region: 'canyon', x: 102, z: 62, r: 13, clear: 19, hint: 'One of these hills is breathing', way: 'Turn south at the Red Arch.', flag: [-12, -8] },
    { id: 'croc-lagoon', name: 'Crocodile Lagoon', icon: '🐊', region: 'swamp', x: 9, z: -110, r: 13, clear: 19, hint: 'Warm mud, cold eyes', way: 'Follow the north road over the boardwalk.', flag: [6.4, 9.4] },
    { id: 'mushroom-court', name: 'Mushroom Court', icon: '🍄', region: 'meadow', x: -32, z: 103, r: 13, clear: 22, hint: 'Hats off for the Mushroom King', way: 'Follow the south road over the river, to its end.', flag: [4.8, 12.4] },
    { id: 'blue-lake', name: 'Guardian Lake', icon: '🎏', region: 'meadow', x: 40, z: 105, r: 15, clear: 0, hint: 'The big lake far south in the meadow.' },
  ],
  arenas: [{ x: -60, z: -100, r: 20 }, { x: 84, z: -104, r: 26 }, { x: 70, z: 80, r: 20 }, { x: 78, z: 0, r: 30 }],
};
