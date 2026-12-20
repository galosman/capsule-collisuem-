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
  enforcer: 'assets/portraits/enforcer.jpg'
};
export const portraitOf = (type) => PORTRAITS[type] || null;
