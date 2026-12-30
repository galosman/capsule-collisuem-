// The demo: who is playable in it. Pure data + one helper, no DOM.
//
// THE LIST. Move an id in or out of `units` / `commanders`, nothing else to change. Everyone who isn't listed shows up
// as a dark silhouette that says "In the full game". Enemies may still be anybody.
//  - units: capsule ids (rules.js ROSTER). Keep enough of them to fill the biggest squad (8 slots; Kira takes 2) and at
//    least 5 slots of people a brand-new player owns in Story mode. tests/demo.test.mjs checks both.
//  - commanders: ids from commanders.js. At least one must be open from the start in Story mode (Cleo). Whoever
//    of them can also be picked for the squad (heroes.js) is open there too.
//  - teaser: the locked capsules shown first, right behind the playable ones.
// `on: true` turns the whole page into the demo for everybody. While it is false only testers can look at it: menu,
// DEV MODE, DEMO. The demo always has its own save ("demo." keys), so it can never touch a full game save.
export const DEMO = {
  on: false,
  units: ['kaelYoung', 'kira', 'bram', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'],   // the last five = the basic team
  commanders: ['kael', 'cleo', 'orphan'],
  teaser: ['londonBeak'],
  rankStop: 2   // Ranked ends here: 2 = Bronze I (ranked.js counts 0 Bronze III, 1 Bronze II, 2 Bronze I, 3 Silver III ..). null = no end
};
export const DEMO_LOCK = 'In the full game';
// Order for Edit Team in the demo: playable, teaser, then everybody else.
export const demoOrder = (ids, demo = DEMO) => {
  const rank = (id) => (demo.units.includes(id) || demo.commanders.includes(id) ? 0 : demo.teaser.includes(id) ? 1 : 2);
  return ids.map((id, i) => [rank(id), i, id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
};
