// Capsule Coliseum: the Quota watch dials you earn with win streaks (v2.154, streak.js), drawn as small SVGs. No pictures.
// Sits next to the AP in the battle HUD; the hand moves one hour a turn. dark = the silhouette of one you don't have yet.
const LOOK = {
  cellar_cyan: { rim: '#4a5560', face: '#0b1116', ink: '#38e8ff', cls: 'shift' },
  khemet_gold: { rim: '#e5b85b', face: '#0a0a0e', ink: '#e5b85b', cls: '' },
  dark_quota: { rim: '#3a3a40', face: '#1b1b1f', ink: '#d96b27', cls: 'ember' },
  zero_quota: { rim: '#0a0a0a', face: '#f6f4ee', ink: '#0a0a0a', cls: 'cyan' }
};
const at = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return (32 + Math.cos(a) * r).toFixed(1) + ' ' + (32 + Math.sin(a) * r).toFixed(1); };
export function dialSVG(id, size = 34, turn = 0, dark = false) {
  const L = dark ? { rim: '#26303f', face: '#131b27', ink: '#334257', cls: '' } : LOOK[id]; if (!L) return '';
  const line = (d, w, c = L.ink, x = '') => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"' + x + '/>';
  let art = '';
  if (id === 'cellar_cyan') art = line('M8 24 L15 27 M50 9 L47 15 M55 44 L49 42', 2, dark ? L.ink : '#79848f') + '<g class="num" fill="' + L.ink + '" font-size="9.5" font-weight="900" text-anchor="middle" font-family="ui-monospace,Menlo,monospace"><text x="32" y="18">12</text><text x="50" y="36">3</text><text x="32" y="54">6</text><text x="14" y="36">9</text></g>';
  if (id === 'khemet_gold') art = '<circle cx="32" cy="32" r="21" fill="none" stroke="' + L.ink + '" stroke-width="1.2" stroke-dasharray="2 3"/>' + [45, 135, 225, 315].map((d) => line('M' + at(d - 13, 20) + ' Q' + at(d, 9) + ' ' + at(d + 13, 20), 1.5)).join('') + [0, 90, 180, 270].map((d) => line('M' + at(d, 22) + ' L' + at(d, 16), 2.6)).join('');
  if (id === 'dark_quota') art = line('M12 20 L22 27 L20 36 L30 42 L27 54 M22 27 L33 21 L38 10 M30 42 L42 40 L53 46 M42 40 L46 30 L55 27', 2, L.ink, ' class="crack" stroke-linejoin="round"');
  if (id === 'zero_quota') art = Array.from({ length: 12 }, (_, i) => line('M' + at(i * 30, 23) + ' L' + at(i * 30, i % 3 ? 20 : 15), i % 3 ? 1.6 : 3.4)).join('') + (dark ? '' : '<circle class="rimglow" cx="32" cy="32" r="29.5" fill="none" stroke="#38e8ff" stroke-width="3"/>');
  const hand = (turn % 12) * 30;
  return '<svg class="wdial ' + L.cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true"><rect x="28" y="0" width="8" height="6" rx="2" fill="' + L.rim + '"/><circle cx="32" cy="32" r="27" fill="' + L.face + '" stroke="' + L.rim + '" stroke-width="5"/>' + art +
    '<g transform="rotate(' + hand + ' 32 32)">' + line('M32 35 L32 14', 3.2, dark ? L.ink : id === 'zero_quota' ? '#0a0a0a' : '#fff') + '</g><circle cx="32" cy="32" r="3" fill="' + (dark ? L.ink : id === 'zero_quota' ? '#0a0a0a' : '#fff') + '"/></svg>';
}
