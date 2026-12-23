// Close-ups of an object in a cut scene: a scene line with `show: '<id>'` puts the drawing over the picture while it is up.
// Each entry = markup only. To use a real picture instead: '<img src="assets/..." alt="">'.
const band = (y, dir) => {   // a small scorched leather strap, like the cuff on Orin's drawing
  let s = '<path d="M112 ' + y + 'h76l' + (dir > 0 ? '-6 92-10 8h-44l-10-8z' : '-6-92-10-8h-44l-10 8z') + '" fill="#3a3029" stroke="#0c0a09" stroke-width="6" stroke-linejoin="round"/>';
  for (let i = 0; i < 3; i++) s += '<circle cx="150" cy="' + (y + dir * (32 + i * 20)) + '" r="4.5" fill="#0c0a09"/>';
  return s + '<path d="M122 ' + (y + dir * 14) + 'l8 ' + dir * 62 + 'M178 ' + (y + dir * 20) + 'l-6 ' + dir * 50 + '" stroke="#6b5a49" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>';
};
export const PROPS = {
  // The watch from the ruins (Justin, 2026-12-23: Orin's, built to withstand all that Quota energy). It stopped at zero.
  watch: '<svg viewBox="0 0 300 340" role="img" aria-label="A child\'s Quota watch, still glowing">'
    + '<defs><radialGradient id="xpGlow"><stop offset="0" stop-color="#ff3b30" stop-opacity=".75"/><stop offset=".55" stop-color="#c0141c" stop-opacity=".28"/><stop offset="1" stop-color="#c0141c" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="xpCase" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d949c"/><stop offset=".5" stop-color="#4a5058"/><stop offset="1" stop-color="#23272c"/></linearGradient></defs>'
    + '<circle class="xpPulse" cx="150" cy="170" r="150" fill="url(#xpGlow)"/>' + band(118, -1) + band(222, 1)
    + '<rect x="84" y="112" width="132" height="116" rx="26" fill="url(#xpCase)" stroke="#0c0a09" stroke-width="7"/>'
    + '<rect x="216" y="156" width="12" height="28" rx="5" fill="#4a5058" stroke="#0c0a09" stroke-width="5"/>'
    + '<rect x="99" y="128" width="102" height="84" rx="13" fill="#170406" stroke="#0c0a09" stroke-width="5"/>'
    + '<text class="xpPulse" x="150" y="181" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="800" font-size="30" fill="#ff5a4a">00:00</text>'
    + '<path d="M108 137h44l-22 22h-22z" fill="#fff" opacity=".1"/></svg>'
};
