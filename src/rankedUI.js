// The ranked Coliseum on screen (rules: ranked.js): the badge, the rank card in the menu, the box on the result screen.
import { RANKS, DIVS, DIV_POINTS, LEGEND, SHIELD, SHIELD_UNTIL, rankIndex, rankOf, rankName, stakes, atGate, atStop, KINDS, KIND_IDS } from './ranked.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NUM = ['III', 'II', 'I'];
let uid = 0;
// A shield in the rank's colour with its division on it; Legend wears a star.
export function badge(div, size = 64) {
  const r = RANKS[rankIndex(div)], id = 'rkg' + (++uid), top = div >= LEGEND;
  return '<svg class="rkBadge" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" role="img" aria-label="' + rankName(div) + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r.color + '"/><stop offset="1" stop-color="' + r.dark + '"/></linearGradient></defs>' +
    (rankIndex(div) >= 4 ? '<path d="M8 20 L0 12 L4 34 L12 44 Z M56 20 L64 12 L60 34 L52 44 Z" fill="' + r.color + '" opacity=".75"/>' : '') +
    '<path d="M32 3 L55 11 V33 C55 47 45 56 32 62 C19 56 9 47 9 33 V11 Z" fill="url(#' + id + ')" stroke="' + r.color + '" stroke-width="2.5"/><path d="M32 9 L49 15 V33 C49 43 42 50 32 55 C22 50 15 43 15 33 V15 Z" fill="#0a1322" opacity=".55"/>' +
    (top ? '<path d="M32 17 l4.6 9.6 10.4 1.4 -7.6 7.3 1.9 10.4 -9.3 -5 -9.3 5 1.9 -10.4 -7.6 -7.3 10.4 -1.4 Z" fill="' + r.color + '"/>'
      : '<text x="32" y="39" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" font-family="Georgia,serif">' + NUM[div % DIVS] + '</text>') + '</svg>';
}
// stop (everywhere below) = the last division of the demo's climb, null in the full game.
const bar = (rec, stop) => {
  const r = rankOf(rec), w = rec.div === LEGEND || atStop(rec, stop) ? 100 : Math.max(0, Math.min(100, 100 * rec.pts / DIV_POINTS));
  return '<div class="rkBar"><i style="width:' + w + '%;background:linear-gradient(90deg,' + r.dark + ',' + r.color + ')"></i></div>';
};
const points = (rec, stop) => (atStop(rec, stop) ? 'Top of the demo' : rec.div === LEGEND ? rec.pts + ' points' : atGate(rec) ? '100 / 100' : rec.pts + ' / ' + DIV_POINTS);
// One line under the bar: what the points mean right now.
const nowLine = (rec, stop) => (atStop(rec, stop) ? '<b class="hot">You made it to the top of the demo.</b> Your rank is safe. Keep fighting for fun, the climb to ' + RANKS[RANKS.length - 1].name + ' goes on in the full game.'
  : atGate(rec) ? '<b class="hot">RANK-UP FIGHT.</b> Win it and you are ' + RANKS[rankIndex(rec.div) + 1].name + '.'
  : rec.pts < 0 ? '<b class="bad">In danger.</b> Below −30 you drop to ' + rankName(rec.div - 1) + '.'
    : rec.div === LEGEND ? 'No ceiling. Every 100 points the climb gets steeper.' : (DIV_POINTS - rec.pts) + ' points to ' + (atStop({ div: rec.div + 1 }, stop) ? rankName(rec.div + 1) + ', the top of the demo.' : rec.div % DIVS === DIVS - 1 && rec.gate <= rankIndex(rec.div) ? 'your rank-up fight.' : rankName(rec.div + 1) + '.'));

// The three kinds of fight, the one that is up next lit. Not buttons: the game picks.
export const kindRow = (kind) => '<div class="rkKinds">' + KIND_IDS.map((id) => '<span' + (id === kind ? ' class="on"' : '') + '><b>' + KINDS[id].size + 'v' + KINDS[id].size + '</b> ' + KINDS[id].name + '</span>').join('') + '</div><p class="rkHow">' + KINDS[kind].how + '</p>';
// The opponent's playstyle (playstyle.js): all you get to know about their squad from Silver up.
export const styleBox = (s) => '<div class="rkStyle"><b><small>PLAYSTYLE</small> ' + s.name + '</b><span>' + esc(s.tip) + '</span></div>';
// foe: { name, sub, img, px, quote, map, style: {name, tip}, team: [{name, img}] or null = hidden, play }
export function rankCardHTML(rec, foe, note = '', stop = null) {
  const st = stakes(rec), n = rankIndex(rec.div), done = atStop(rec, stop), last = stop == null ? RANKS.length - 1 : rankIndex(stop);
  return '<div class="rkRow">' + badge(rec.div, 78) + '<div class="rkTx"><h3 style="color:' + rankOf(rec).color + '">' + rankName(rec.div).toUpperCase() + '</h3><div class="rkPts">' + points(rec, stop) + (rec.streak >= 2 && !done ? ' · 🔥 ' + rec.streak + ' wins in a row' : '') + '</div>' + bar(rec, stop) + '<p>' + nowLine(rec, stop) + '</p></div></div>' +
    '<div class="rkRoad">' + RANKS.map((r, i) => '<span class="' + (i < n ? 'done' : i === n ? 'on' : i > last ? 'later' : '') + '" style="--c:' + r.color + '">' + badge(i === n ? rec.div : i * DIVS + (i < n ? DIVS - 1 : 0), 30) + '<small>' + (i === 5 ? 'G. MASTER' : r.name.toUpperCase()) + '</small></span>').join('') + '</div>' +
    (last < RANKS.length - 1 ? '<p class="rkLater">' + RANKS[last + 1].name + ' to ' + RANKS[RANKS.length - 1].name + ': in the full game</p>' : '') +
    (note ? '<p class="rkNote">' + note + '</p>' : '') +
    '<div class="rkFoe' + (atGate(rec) ? ' door' : '') + '"><div class="rkKick">' + (atGate(rec) ? 'RANK-UP FIGHT' : done ? 'JUST FOR FUN' : 'NEXT FIGHT') + '</div>' + kindRow(foe.kind) + '<div class="rkRow"><img class="rkFace" alt="" src="' + esc(foe.img) + '"' + (foe.px ? ' style="image-rendering:pixelated"' : '') + '><div class="rkTx"><b>' + esc(foe.name.toUpperCase()) + '</b><span>' + esc(foe.sub) + '</span></div>' +
    (done ? '' : '<div class="rkStake"><b class="up">+' + st.win + '</b><b class="dn">−' + (rec.div || rec.pts ? Math.min(st.loss, rec.div ? 99 : rec.pts) : 0) + '</b></div>') + '</div>' +
    styleBox(foe.style) + (foe.team ? '<div class="rkTeam">' + foe.team.map((t) => '<span><img alt="" src="' + esc(t.img) + '">' + esc(t.name) + '</span>').join('') + '</div>' : '') + '<div class="meta">' + esc(foe.map) + ' · ' + esc(foe.play) + '</div></div><div class="meta xtra rkMix">One rank for all three kinds of fight. The game picks, you bring a squad for each size.' + (rec.div === LEGEND || stop != null ? '' : ' Rank-up fights are always 5v5.') + '</div>' +
    '<div class="meta rkFoot">' + rec.wins + ' won · ' + rec.losses + ' lost · best: ' + rankName(rec.best) + (rec.best === LEGEND ? ' ' + rec.bestPts : '') +
    (rec.div < SHIELD_UNTIL && !done ? '<br>Shield <span class="rkSh">' + '●'.repeat(rec.shield) + '○'.repeat(SHIELD - rec.shield) + '</span> ' + (rec.shield >= SHIELD ? 'ready: it saves you from one drop.' : 'charges with every loss, then saves you from one drop.') : '') + '</div>';
}

export function rankResultHTML(before, s, next, stop = null, gold = 0) {
  const r = s.rec, done = atStop(r, stop), title = s.move === 'stop' ? 'TOP OF THE DEMO' : s.move === 'up' ? (s.rank ? 'RANK UP!' : 'PROMOTED') : s.move === 'down' ? 'DEMOTED' : s.move === 'shield' ? 'SHIELD BROKEN' : s.move === 'gate' ? 'RANK-UP FIGHT NEXT' : '';
  return '<div class="rkRow">' + badge(r.div, 64) + '<div class="rkTx">' + (title ? '<b class="rkMove ' + (s.move === 'down' ? 'dn' : s.move === 'shield' ? '' : 'up') + '">' + title + '</b>' : '') + '<h3 style="color:' + rankOf(r).color + '">' + rankName(r.div).toUpperCase() + '</h3>' + bar(r, stop) +
    (done ? '' : '<div class="rkPts"><b class="' + (s.delta >= 0 ? 'up' : 'dn') + '">' + (s.delta >= 0 ? '+' : '−') + Math.abs(s.delta) + '</b> · ' + points(r) + (gold ? ' · <b class="hot">◆ +' + gold + ' gold</b>' : '') + '</div>') + '<p>' + (s.move === 'shield' ? 'Your shield saved you from dropping to ' + rankName(before.div - 1) + '.' : nowLine(r, stop)) + '</p></div></div>' + (next ? '<p class="rkNext"><b>' + (atGate(r) ? 'RANK-UP FIGHT' : 'NEXT') + ' · ' + KINDS[next.kind].size + 'v' + KINDS[next.kind].size + ' ' + KINDS[next.kind].name + '</b> against ' + esc(next.name) + '</p>' : '');
}

const css = `
#segClimb{margin-bottom:10px}
#rankCard,#resultRank{text-align:left;padding:12px;border-radius:12px;background:#0b1527;border:1px solid #1e3452}
#resultRank{max-width:380px;margin:0 auto 14px}
.rkRow{display:flex;gap:12px;align-items:center}.rkBadge{flex:none}.rkTx{flex:1;min-width:0}
.rkTx h3{margin:0;font-size:19px;letter-spacing:.05em}.rkTx p,#rankCard p{margin:5px 0 0;min-height:0;font-size:12px;line-height:1.35;color:#b9c8dd}
.rkPts{font-size:12px;color:#d8e4f6;margin:2px 0 5px}.rkBar{height:9px;border-radius:5px;background:#1a2c47;overflow:hidden;margin:4px 0}.rkBar i{display:block;height:100%;border-radius:5px}
.rkRoad{display:flex;justify-content:space-between;margin:12px 0 10px}.rkRoad span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;opacity:.38}.rkRoad .done{opacity:.8}.rkRoad .on{opacity:1}.rkRoad small{font-size:7.5px;font-weight:800;letter-spacing:0;color:#8fa7c5;margin:0}.rkRoad .on small{color:var(--c)}
.rkRoad .later{opacity:.22;filter:grayscale(1)}#rankCard .rkLater{margin:-4px 0 10px;text-align:right;font-size:11px;color:#8fa7c5}
.rkFoe{padding:10px;border-radius:11px;background:#07101e;border:1px solid #24405f}.rkFoe.door{border-color:#ffc23a;box-shadow:0 0 18px #ffc23a33}
.rkKick{font-size:10px;letter-spacing:.16em;font-weight:900;color:#8dbfff;margin-bottom:6px}.door .rkKick{color:#ffc23a}
.rkKinds{display:flex;gap:5px;margin-bottom:5px}.rkKinds span{flex:1;min-width:0;padding:5px 2px;border-radius:8px;border:1px solid #24405f;text-align:center;font-size:9.5px;line-height:1.2;color:#8ea3c0;opacity:.55}.rkKinds b{display:block;font-size:14px}.rkKinds .on{opacity:1;color:#fff;border-color:#5fb0ff;background:#16345a}.door .rkKinds .on{border-color:#ffc23a;background:#4a3710}#rankCard .rkHow{margin:0 0 9px;color:#d8e4f6}.rkMix{margin-top:8px}.rkNext{margin:9px 0 0;padding-top:8px;border-top:1px solid #1e3452;font-size:12px;color:#b9c8dd}.rkNext b{color:#8dbfff}
.rkFace{flex:none;width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid #45678f;background:#0b1527}.rkFoe .rkTx b{display:block;font-size:14px}.rkFoe .rkTx span{font-size:11.5px;color:#a9c4e6}
.rkStake{flex:none;text-align:right;font-size:16px;line-height:1.25}.rkStake b{display:block}.up{color:#6fe39a}.dn,.bad{color:#ff7f90}.hot{color:#ffc23a}
.rkStyle{margin:7px 0 6px;padding:6px 10px;border-radius:10px;background:#ffffff0d;border-left:3px solid #ffc23a;font-size:12px;line-height:1.35;color:#d8e4f6}.rkStyle small{display:inline;margin-right:4px;font-size:9px;letter-spacing:.14em;font-weight:900;color:#a9bdd8;margin:0}.rkStyle b{display:block;font-size:15px;letter-spacing:.04em;color:#ffe2a0}
.rkTeam{display:flex;gap:4px;margin:9px 0 6px}.rkTeam span{flex:1;min-width:0;font-size:9px;line-height:1.15;text-align:center;color:#a9bdd8}.rkTeam img{display:block;width:100%;max-width:52px;aspect-ratio:1;object-fit:cover;object-position:top;border-radius:9px;margin:0 auto 3px;background:#12233c}
#rankCard .meta{font-size:11px;color:#8ea3c0;line-height:1.5}.rkFoot{margin-top:9px}.rkSh{color:#74b8ff;letter-spacing:2px}#rankCard .rkNote{color:#ff9aa8;margin:0 0 9px}
.rkMove{font-size:12px;letter-spacing:.16em}`;
export function injectRankStyles() { if (document.getElementById('rkCss')) return; const s = document.createElement('style'); s.id = 'rkCss'; s.textContent = css; document.head.appendChild(s); }
