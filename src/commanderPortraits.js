// Commander profile pictures (Choose Commander screen, menu line, in-fight commander card).
// A string = a photo/painting (drawn smooth). { src, pixel: true } = pixel art (drawn with crisp pixels).
// A commander without an entry falls back to a snapshot of its 3D model.
export const COMMANDER_PORTRAITS = {
  cleo: 'assets/avatars/cleo.webp',
  therma: 'assets/avatars/therma.webp',
  kael: 'assets/avatars/kael.webp',
  seraphina: 'assets/avatars/seraphina.webp',
  phattra: 'assets/avatars/phattra.webp',
  orphan: 'assets/avatars/orphan.webp'   // v2.39 Justin's art
};
export const portraitEntry = (id) => {
  const p = COMMANDER_PORTRAITS[id];
  if (!p) return null;
  return typeof p === 'string' ? { src: p, pixel: false } : { src: p.src, pixel: !!p.pixel };
};
