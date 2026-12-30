// Close-ups of an object in a cut scene: a scene line with `show: '<id>'` puts the drawing over the picture while it is up.
// Each entry = markup only. To use a real picture instead: '<img src="assets/..." alt="">'.
const band = (y, dir) => {   // a small scorched leather strap, like the cuff on Orin's drawing
  let s = '<path d="M112 ' + y + 'h76l' + (dir > 0 ? '-6 92-10 8h-44l-10-8z' : '-6-92-10-8h-44l-10 8z') + '" fill="#3a3029" stroke="#0c0a09" stroke-width="6" stroke-linejoin="round"/>';
  for (let i = 0; i < 3; i++) s += '<circle cx="150" cy="' + (y + dir * (32 + i * 20)) + '" r="4.5" fill="#0c0a09"/>';
  return s + '<path d="M122 ' + (y + dir * 14) + 'l8 ' + dir * 62 + 'M178 ' + (y + dir * 20) + 'l-6 ' + dir * 50 + '" stroke="#6b5a49" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>';
};
export const PROPS = {
  // The Quota beast's collar (v2.232, quotaBeast.js): a house pet's, the name on the tag scratched out. Stand-in drawing.
  collar: '<svg viewBox="0 0 300 340" role="img" aria-label="A small red pet collar, the name on its gold tag scratched out"><defs><radialGradient id="coGlow"><stop offset="0" stop-color="#8a4ad8" stop-opacity=".7"/><stop offset="1" stop-color="#8a4ad8" stop-opacity="0"/></radialGradient></defs>'
    + '<circle class="xpPulse" cx="150" cy="170" r="148" fill="url(#coGlow)"/><g stroke="#0c0a09" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="150" cy="122" rx="104" ry="62" fill="none" stroke-width="40"/><ellipse cx="150" cy="122" rx="104" ry="62" fill="none" stroke="#c83a34" stroke-width="27"/><path d="M58 150q92 60 184 0" fill="none" stroke="#8a2420" stroke-width="4" stroke-dasharray="9 9"/>'
    + '<rect x="222" y="82" width="36" height="50" rx="8" fill="#b9b2a0" stroke-width="7" transform="rotate(20 240 107)"/><circle cx="150" cy="200" r="14" fill="none" stroke-width="13"/><circle cx="150" cy="200" r="14" fill="none" stroke="#d8a63e" stroke-width="5"/><circle cx="150" cy="262" r="52" fill="#e6b84a" stroke-width="7"/><path d="M116 250l66 18M118 270l62-26M124 284l54-36M122 240l58 40" stroke="#4a3208" stroke-width="5"/></g>'
    + '<path d="M44 128c-8 26 2 44 14 62 4 14-4 20-2 34M238 170c10 16 4 30 8 46" stroke="#2a1640" stroke-width="13" fill="none" stroke-linecap="round"/></svg>',
  // Rafi's radio (v2.185), with the one light that means everybody can hear you.
  radio: '<svg viewBox="0 0 260 340" role="img" aria-label="A small muddy radio with a red light on"><defs><radialGradient id="raGlow"><stop offset="0" stop-color="#ff5a4a" stop-opacity=".8"/><stop offset="1" stop-color="#ff5a4a" stop-opacity="0"/></radialGradient></defs>'
    + '<g transform="rotate(7 130 180)" stroke="#0c0a09" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M176 104V22" stroke-width="15"/><path d="M176 104V26" stroke="#5a6068" stroke-width="6"/><rect x="64" y="96" width="132" height="210" rx="22" fill="#9a2434"/>'
    + '<rect x="82" y="116" width="96" height="46" rx="8" fill="#122a30"/><path d="M92 140h14l7-14 10 27 10-20 6 7h28" fill="none" stroke="#7ff0ff" stroke-width="4"/><g stroke-width="5"><path d="M90 192h80M90 210h80M90 228h80M90 246h80"/></g><circle cx="98" cy="278" r="9" fill="#e8dcc0" stroke-width="5"/><circle cx="130" cy="278" r="9" fill="#e8dcc0" stroke-width="5"/></g>'
    + '<circle class="xpPulse" cx="152" cy="282" r="34" fill="url(#raGlow)"/><circle cx="152" cy="282" r="8" fill="#ff5a4a"/><path d="M58 296l26-18 12 20 22-10 10 22-50 8z" fill="#5a4230" opacity=".9"/></svg>',
  // Cleo's life orb (Justin, 2026-12-25): handed down in her family, stronger with every generation. Stand-in drawing.
  orb: '<svg viewBox="0 0 300 340" role="img" aria-label="The head of Cleo\'s staff, a glowing green orb held in gold claws">'
    + '<defs><radialGradient id="orGlow"><stop offset="0" stop-color="#6bffcf" stop-opacity=".7"/><stop offset="1" stop-color="#1fae86" stop-opacity="0"/></radialGradient><radialGradient id="orBall" cx=".4" cy=".35"><stop offset="0" stop-color="#eafff6"/><stop offset=".35" stop-color="#5df0b8"/><stop offset=".8" stop-color="#0f8f6b"/><stop offset="1" stop-color="#064636"/></radialGradient></defs>'
    + '<circle cx="150" cy="140" r="148" fill="url(#orGlow)"/><circle cx="150" cy="140" r="78" fill="url(#orBall)" stroke="#0c0a09" stroke-width="7"/>'
    + '<path d="M104 128c28-36 64 30 92-8M112 160c26-24 50 22 78-6M132 92c14 10 30 8 40-4" fill="none" stroke="#eafff6" stroke-width="5" stroke-linecap="round" opacity=".75"/>'
    + '<path d="M66 128c-8 56 24 104 70 116l0 20h28l0-20c46-12 78-60 70-116-10 40-32 74-70 88v-30l-14-14-14 14v30c-38-14-60-48-70-88z" fill="#d8a63e" stroke="#0c0a09" stroke-width="7" stroke-linejoin="round"/>'
    + '<path d="M133 264h34v84h-34z" fill="#b8862c" stroke="#0c0a09" stroke-width="7" stroke-linejoin="round"/><path d="M130 280h40M134 298h32" stroke="#0c0a09" stroke-width="5"/></svg>',
  // The watch from the ruins (Justin, 2026-12-23: Orin's, built to withstand all that Quota energy). It stopped at zero.
  watch: '<svg viewBox="0 0 300 340" role="img" aria-label="A child\'s Quota watch, still glowing">'
    + '<defs><radialGradient id="xpGlow"><stop offset="0" stop-color="#ff3b30" stop-opacity=".75"/><stop offset=".55" stop-color="#c0141c" stop-opacity=".28"/><stop offset="1" stop-color="#c0141c" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="xpCase" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d949c"/><stop offset=".5" stop-color="#4a5058"/><stop offset="1" stop-color="#23272c"/></linearGradient></defs>'
    + '<circle class="xpPulse" cx="150" cy="170" r="150" fill="url(#xpGlow)"/>' + band(118, -1) + band(222, 1)
    + '<rect x="84" y="112" width="132" height="116" rx="26" fill="url(#xpCase)" stroke="#0c0a09" stroke-width="7"/>'
    + '<rect x="216" y="156" width="12" height="28" rx="5" fill="#4a5058" stroke="#0c0a09" stroke-width="5"/>'
    + '<rect x="99" y="128" width="102" height="84" rx="13" fill="#170406" stroke="#0c0a09" stroke-width="5"/>'
    + '<text class="xpPulse" x="150" y="181" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="800" font-size="30" fill="#ff5a4a">00:00</text>'
    + '<path d="M108 137h44l-22 22h-22z" fill="#fff" opacity=".1"/></svg>',
  // The top half of Kael's baton (Justin, 2026-12-23: it was forged with pieces of Orin's stick): metal outside, an old
  // stick inside, with the little side branch Orin's stick has.
  baton: '<svg viewBox="0 0 340 260" role="img" aria-label="A broken piece of a baton, with old wood inside the metal">'
    + '<defs><linearGradient id="xbSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1f23"/><stop offset=".3" stop-color="#6a7178"/><stop offset=".6" stop-color="#33383e"/><stop offset="1" stop-color="#121416"/></linearGradient>'
    + '<linearGradient id="xbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7650"/><stop offset=".6" stop-color="#6e4e34"/><stop offset="1" stop-color="#432c1a"/></linearGradient></defs>'
    + '<g transform="rotate(-24 170 130)" stroke="#0c0a09" stroke-linejoin="round" stroke-linecap="round"><path d="M190 114L132 112 118 80 104 72 98 80 110 113 58 109 40 113 50 121 32 126 47 133 36 143 60 148 128 146 190 148z" fill="url(#xbWood)" stroke-width="6"/>'
    + '<path d="M176 124l-46-2M112 124l-46-2M172 137l-70 1M84 137l-28-1" stroke="#4a2f1a" stroke-width="3" fill="none"/><ellipse cx="121" cy="128" rx="8" ry="5" fill="#4a2f1a" stroke="none"/>'
    + '<path d="M168 100l14 9-20 7 16 9-12 8 18 6-22 8 14 11h136q12 0 12-29t-12-29z" fill="url(#xbSteel)" stroke-width="7"/><path d="M196 101v56M206 101v56" stroke-width="4" fill="none"/><path d="M216 113h82" stroke="#fff" stroke-width="4" opacity=".3"/><path d="M232 128l14 8M262 122l18 12" stroke="#16191c" stroke-width="3" fill="none"/></g></svg>'
};
