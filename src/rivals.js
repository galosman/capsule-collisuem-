// Rival portraits for the ladder: stage i (0-based) is fought against COLISEUM_STAGES[i].rival.
// Styles are injected here so index.html stays untouched.
import { COLISEUM_STAGES } from './stagesData.js';
import { avatarFor } from './avatarManifest.js';

export function rivalOf(i) {
  const s = COLISEUM_STAGES[i];
  const r = s && s.rival;
  if (!r) return null;
  const a = avatarFor(r.name);
  const colors = (a && a.colors) || { primary: '#8dbfff', accent: '#1e3452' };
  return { ...r, img: (a && a.avatar) || r.avatar, colors };
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Portrait with the rival's primary color as border/glow and accent as inner ring.
export function portraitHTML(r, size = 64) {
  if (!r) return '';
  return '<img class="rvImg" src="' + esc(r.img) + '" alt="' + esc(r.name) + '" width="' + size + '" height="' + size +
    '" style="width:' + size + 'px;height:' + size + 'px;border-color:' + r.colors.primary + ';box-shadow:0 0 0 2px ' + r.colors.accent + ',0 0 14px ' + r.colors.primary + '99">';
}

// Name + title row for the stage info panel.
export function rivalCardHTML(r) {
  if (!r) return '';
  return '<div class="rvCard">' + portraitHTML(r, 64) + '<div class="rvTxt"><b>' + esc(r.name.toUpperCase()) +
    '</b><span>' + esc(r.title) + '</span><i>“' + esc(r.introDialogue[0]) + '”</i></div></div>';
}

// Portrait + quote for the result screen.
export function rivalQuoteHTML(r, line) {
  if (!r) return '';
  return '<div class="rvCard rvQuote">' + portraitHTML(r, 56) + '<div class="rvTxt"><b>' + esc(r.name.toUpperCase()) +
    '</b><i>“' + esc(line) + '”</i></div></div>';
}

export function preloadRivals() {
  COLISEUM_STAGES.forEach((_, i) => { const r = rivalOf(i); if (r) { const im = new Image(); im.src = r.img; } });
}

export function injectRivalStyles() {
  if (document.getElementById('rivalStyles')) return;
  const s = document.createElement('style');
  s.id = 'rivalStyles';
  s.textContent =
    '.rvImg{border-radius:50%;border:3px solid;object-fit:cover;flex:none;background:#0b1527}' +
    '.rvCard{display:flex;gap:10px;align-items:center;margin:0 0 10px}' +
    '.rvTxt{display:flex;flex-direction:column;min-width:0;text-align:left}' +
    '.rvTxt b{font-size:14px;letter-spacing:.08em;color:#eef4ff}' +
    '.rvTxt span{font-size:11px;color:#a9c4e6;letter-spacing:.04em}' +
    '.rvTxt i{font-size:12px;color:#c6d5e9;margin-top:3px}' +
    '.rvQuote{justify-content:center;margin:4px auto 8px;max-width:320px}' +
    '#banner .rvImg{display:block;margin:0 auto 8px}';
  document.head.appendChild(s);
}
