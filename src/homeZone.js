// Seraphina's home (v2.139, Justin): the dark end of her prologue. Pure data, no DOM. You walk in here as Sera herself
// (`walker`), alone (`alone`). What is said here is in squareStory.js, how it looks in homeLook.js.
//
// Glyphs: '.' floorboards (walkable)   '#' outer wall  'W' low wall in front  'w' the bathroom's wall  'd' the bathroom door, ajar
//   'B' bathroom  'k' kitchen  't' table  'c' chair  'e' easel  's' old sofa  'L' lamp  'x' boxes of bottles  'b' bed
export const SERA_HOME = {
  id: 'seraHome', name: 'Seraphina\'s Home', short: 'SERA\'S HOME', theme: 'seraHome', w: 12, h: 10, walker: 'seraphinaYoung', alone: true,
  spawn: { x: 3.5, z: 8.2, face: Math.PI },
  rects: [[0, 0, 11, 0, '#'], [0, 0, 0, 9, '#'], [0, 9, 11, 9, 'W'], [11, 0, 11, 9, 'W'], [7, 1, 10, 3, 'B'], [6, 1, 6, 4, 'w'], [6, 4, 10, 4, 'w'], [1, 1, 3, 1, 'k']],
  cells: [[8, 4, 'd'], [3, 4, 't'], [4, 4, 't'], [5, 4, 'c'], [1, 6, 'e'], [5, 1, 'L'], [9, 8, 's'], [10, 8, 's'], [10, 5, 'x'], [1, 8, 'b']],
  encounters: [{ id: 'dad', type: 'seraDad', x: 8.5, z: 5.5, name: 'Dad', human: true, team: [], gold: 0, blurb: 'He doesn\'t know who he is swinging at.', when: 'seen:sera-dad', until: 'won:dad' }],
  caches: [], trader: null, exits: [], signs: [], labels: [],
  // The sink (v2.141, Justin's picture): alone, with Dad leaning over it while she finds him, alone again once he has turned
  // round. Two drawings cut to fit on top of each other. `still` = part of the room: no talking, no turning (explore.js).
  npcs: [
    { id: 'sink', art: 'bathSink', still: true, x: 7, z: 1, until: 'seen:home-noise' },
    { id: 'dadSink', art: 'dadSink', still: true, x: 7, z: 1, when: 'seen:home-noise', until: 'seen:sera-dad' },
    { id: 'sinkLeft', art: 'bathSink', still: true, x: 7, z: 1, when: 'seen:sera-dad' }
  ],
  spots: [
    { id: 'bottles', x: 4, z: 5.4, r: 1.2, act: 'LOOK', sub: 'THE TABLE', glint: true, until: 'seen:home-bottles' },
    { id: 'easel', x: 2.4, z: 6.5, r: 1.2, act: 'LOOK', sub: 'HER EASEL', glint: true, until: 'seen:home-easel' },
    { id: 'wall', x: 9.8, z: 6.8, r: 1.3, act: 'KNOCK', sub: 'LUCIEN\'S WALL', glint: true, until: 'seen:home-wall' },
    { id: 'bathDoor', x: 8.5, z: 5.5, r: 1.3, act: 'OPEN', sub: 'THE BATHROOM', glint: true, when: 'seen:home-noise', until: 'seen:home-door' }
  ]
};
