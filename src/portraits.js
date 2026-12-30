// Hand-made portraits (paper backgrounds blacked out), shown only in Edit Team and the monster card (ⓘ).
// Monsters without one fall back to the 3D snapshot (monsterThumb). The board pieces never use these.
export const PORTRAITS = {
  valkyrie: 'assets/portraits/valkyrie.jpg',
  flameDragon: 'assets/portraits/flameDragon.jpg',
  ironKnight: 'assets/portraits/ironKnight.jpg',
  shadowFiend: 'assets/portraits/shadowFiend.jpg',
  briarbow: 'assets/portraits/briarbow.jpg',
  forestGolem: 'assets/portraits/forestGolem.jpg',
  wraith: 'assets/portraits/wraith.jpg',
  tidewarden: 'assets/portraits/tidewarden.jpg',
  enforcer: 'assets/portraits/enforcer.jpg',
  // v2.19 Quota humans: Justin's pixel art, cropped square.
  londonBeak: 'assets/portraits/londonBeak.jpg',
  thermaMoods: 'assets/avatars/therma.webp',
  thermaIce: 'assets/portraits/thermaIce.jpg',   // v2.199 Justin's ice sheet
  thermaFire: 'assets/portraits/thermaFire.jpg',   // v2.195 from Justin's glasses close-up, eyes turned to fire
  scrapper: 'assets/portraits/scrapper.jpg',
  thug: 'assets/portraits/thug.jpg',
  bountyHunter: 'assets/portraits/bountyHunter.jpg',
  enforcerRecruit: 'assets/portraits/enforcerRecruit.jpg',
  // v2.33 Cleo's West Side devotees: Justin's pixel art, square top crop.
  horusBlade: 'assets/portraits/horusBlade.jpg',
  compassScout: 'assets/portraits/compassScout.jpg',
  veiledSpy: 'assets/portraits/veiledSpy.jpg',
  trayServant: 'assets/portraits/trayServant.jpg',
  // v2.41 Orphan Man's cellar squad: Justin's art, square top crop.
  kira: 'assets/portraits/kira.jpg',
  talia: 'assets/portraits/talia.jpg',
  bram: 'assets/portraits/bram.jpg',
  ezra: 'assets/portraits/ezra.jpg',
  jude: 'assets/portraits/jude.jpg',
  kael: 'assets/avatars/kael.webp', seraphina: 'assets/avatars/seraphina.webp', orphan: 'assets/avatars/orphan.webp', cleo: 'assets/avatars/cleo.webp', phattra: 'assets/avatars/phattra.webp',   // v2.226 on the squad: their photos
  valen: 'assets/portraits/valen.jpg', firstMaiden: 'assets/portraits/firstMaiden.jpg', cassius: 'assets/portraits/cassius.jpg',   // v2.218 from Justin's idle drawings
  kwame: 'assets/portraits/kwame.jpg', sora: 'assets/portraits/sora.jpg',   // v2.229 from Justin's drawings
  rio: 'assets/portraits/rio.jpg',   // v2.240 from Justin's drawing
  sphinxBull: 'assets/portraits/sphinxBull.jpg', sphinxBullBig: 'assets/portraits/sphinxBullBig.jpg',   // v2.233 from Justin's drawings
  lucienHealer: 'assets/portraits/lucienHealer.jpg',   // v2.204 from the idle drawing
  roadLucien: 'assets/portraits/lucienHealer.jpg', huntLucien: 'assets/portraits/lucienHealer.jpg',   // v2.212 her outfit after the prologue is the cardigan (Justin)
  aethelSerpent: 'assets/portraits/aethelSerpent.jpg',   // v2.171 Seaperiar, from the close-up on Justin's turnaround
  // v2.41 Orphan Man on the field (fieldCommanders.js): his photo.
  fieldOrphan: 'assets/avatars/orphan.webp'
};
export const portraitOf = (type) => PORTRAITS[type] || null;
