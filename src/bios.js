// Short flavor bios for the monster card (tap a unit, then tap its card).
export const BIOS = {
  flameDragon: 'A hatchling from the caldera pits that never learned to fly far, so it learned to burn from a distance instead.',
  ironKnight: 'Forged from a decommissioned gate of the old Coliseum. It still thinks its job is to hold the line, and it is right.',
  seaSerpent: 'Slips between the arena moats faster than anyone can follow. Fans swear it laughs underwater.',
  shadowFiend: 'Nobody remembers who brought it into the Coliseum. It skips through the corners of the board like a missing frame.',
  forestGolem: 'A slow, patient mound of moss and stone. Where it stands, wounds close and saplings sprout.',
  valkyrie: 'A sworn protector who picks one ally each battle and refuses to let them fall.',
  wraith: 'A fighter who lost a match so badly it never left the arena. It walks straight through whoever is in its way.',
  pyroclast: 'Walking magma with a short temper. Lava is its bathwater, and the crowd loves the splash.',
  tidewarden: 'A heavyweight from the flooded lower tiers. No tricks, no specials, just a tide that hits back.',
  briarbow: 'A thorned archer that grew from an arrow lodged in the forest arena. Every volley leaves a hedge of splinters.',
  solarion: 'A siege engine sealed beneath the Coliseum. Only a true Champion is trusted to wake it, and even then, stand clear of the lane.',
  enforcer: 'The Coliseum\'s old riot sentinel, too big for one tile. It plants both shields and slams anyone who crowds the gate.',
  scrapper: 'Grew up in Slum Sector 3 fixing pipes for scraps. In a fight he fixes nothing: he builds walls out of whatever he can drag.',
  thug: 'Sells contraband out of a glowing case and settles disputes with a crowbar. One stim and he forgets he is bleeding.',
  bountyHunter: 'Hunts quota-dodgers for pay. Nobody has seen the face behind the mask, only the cyan visor before the shot.',
  enforcerRecruit: 'Fresh out of the Enforcer academy, still carrying his helmet like it might save him. The shock baton does the talking.',
  horusBlade: 'One of Cleo\'s West Side devotees. The Eye of Horus on his mask was burned there by her staff; since then he sees every crack in every armour.',
  compassScout: 'A West Side pathfinder in Khemet gold. Her compass never points north, it points to whoever on her side needs her most.',
  veiledSpy: 'Cleo\'s eyes in the crowd. One look through the spyglass and her target has nowhere left to stand where it is safe.',
  trayServant: 'Serves wine at Cleo\'s table and listens to every word. The tray heals; the knife under the sash only comes out once.',
  barricade: 'Planks, sheet metal and an old tyre. Ugly, but it stops a bullet.',
  rimeback: 'A glacier tortoise from the frozen canals under Ashford. Where it plants its feet, the water turns to walls of blue ice.',
  iceWall: 'Canal water frozen solid in a heartbeat. Fire chews through it; everything else just bounces off.',
  symbol: 'The heart of your side. It cannot fight, but if it falls, so does your team.'
};
export const bioOf = (type) => BIOS[type] || '';
