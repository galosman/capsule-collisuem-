// Profiles: rival cards (before a stage, tap-to-view in a fight, Rivals page), the player's own
// profile (picture, name, title, stats) and the monster card (tap a unit's info card).
// All markup and CSS are created here so index.html needs no changes.
import { moreHTML, shortSkill, shortTrait } from './skillText.js';
import { CARDS_ON } from './cards.js';
import { moodText } from './thermaMoods.js';
import { COLISEUM_STAGES } from './stagesData.js';
import { rivalOf } from './rivals.js';
import { rivalById } from './ladderRivals.js';
import { fullURL, portraitURL, isDrawn } from './rivalSprites.js';
import { bioOf } from './bios.js';
import { COMMANDERS, ultSpeed, usesText } from './commanders.js';
import { monsterUltOf } from './monsterUlts.js';
import { portraitEntry } from './commanderPortraits.js';
import { advisorOf, isFieldType } from './fieldCommanders.js';
import { RIVALS } from './ladderRivals.js';
import { rankName, LEGEND } from './ranked.js';
import { badge } from './rankedUI.js';
import { NAME_MAX, TITLES } from './profile.js';
import { RELATED, STORY_AVATARS } from './progress.js';

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hexOf = (n) => '#' + Number(n).toString(16).padStart(6, '0');
const DEFAULT_AVATAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#13243d"/><circle cx="32" cy="25" r="11" fill="#5f7fa8"/><path d="M12 58c2-12 10-18 20-18s18 6 20 18z" fill="#5f7fa8"/></svg>');

const CSS = `
.pfOv{z-index:30}
.pfSheet{position:relative;text-align:center}
.pfX{position:absolute;right:10px;top:10px;width:38px;height:38px;padding:0;font-size:18px;border-radius:50%}
.pfSprite{display:block;width:120px;height:168px;margin:12px auto 10px;border-radius:16px;border:3px solid #8dbfff;image-rendering:pixelated;object-fit:contain;padding:6px 10px}
.pfBig{width:132px;height:132px;border-radius:50%;border:4px solid #8dbfff;object-fit:cover;background:#0b1527;display:block;margin:4px auto 10px}
.pfName{font-size:22px;font-weight:900;letter-spacing:.08em}
.pfSub{font-size:12px;color:#a9c4e6;letter-spacing:.06em;margin-top:2px}
.pfKick{font-size:10.5px;font-weight:900;letter-spacing:.14em;color:#f4c66a;margin-top:8px}
.pfQuote{font-size:13.5px;color:#d5e2f4;font-style:italic;margin:10px 4px;line-height:1.45}
.pfRow{display:flex;gap:8px;margin-top:12px}.pfRow button{flex:1}
.pfStats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0}
.pfStats div{background:#0c1a2e;border:1px solid #ffffff14;border-radius:10px;padding:7px 4px}
.pfStats b{display:block;font-size:17px}.pfStats span{font-size:9.5px;color:#8ea3c0;letter-spacing:.1em}
.pfStats i{font-style:normal;color:#7fe0a2;font-size:11px;margin-left:3px}
.pfStats .up{color:#7fe0a2}
.pfLab{font-size:10.5px;font-weight:900;letter-spacing:.14em;color:#8ea3c0;text-align:left;margin:12px 0 6px}
.pfInput{width:100%;box-sizing:border-box;font:inherit;font-size:16px;font-weight:800;padding:10px 12px;border-radius:10px;border:1px solid #ffffff2a;background:#0b1527;color:#eaf2ff;-webkit-user-select:text;user-select:text;touch-action:manipulation}
.pfGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.pfGrid button{padding:3px;border-radius:12px;aspect-ratio:1;display:flex;align-items:center;justify-content:center}
.pfGrid button img{width:100%;height:100%;object-fit:contain}
.pfGrid button.on{outline:3px solid #f4c66a;outline-offset:-2px}
.pfFav{display:flex;align-items:center;gap:10px;background:#0c1a2e;border:1px solid #ffffff14;border-radius:10px;padding:6px 10px;text-align:left}
.pfFav img{width:48px;height:48px}
.pfList{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.pfList button{display:flex;align-items:center;gap:12px;text-align:left;padding:8px 10px}
.pfList .rvImg{width:56px;height:56px}
.pfList .lk .rvImg{filter:brightness(0) saturate(0);opacity:.7}
.pfList b{display:block;font-size:14px;letter-spacing:.08em}.pfList span{font-size:11px;color:#a9c4e6}
.pfList em{margin-left:auto;font-style:normal;font-size:11px;font-weight:900;color:#7fe0a2}
.pfMon{width:150px;height:150px;display:block;margin:0 auto 4px;object-fit:contain}
.pfMon.art{width:200px;height:200px;object-fit:cover;border-radius:16px;border:2px solid #ffd36b66;box-shadow:0 6px 22px #0008}
.mtile .pic.art,.tslot img.art{object-fit:cover}
.pfChip2{display:inline-block;font-size:10px;font-weight:900;letter-spacing:.1em;padding:3px 8px;border-radius:7px;margin:0 3px}
.pfTbl{display:grid;grid-template-columns:auto 1fr auto;gap:5px 10px;align-items:center;text-align:left;font-size:12px;margin:10px 0}
.pfTbl .bar{height:7px;border-radius:4px;background:#ffffff14;overflow:hidden}.pfTbl .bar b{display:block;height:100%;background:var(--rc,#8dbfff)}
.pfTbl em{font-style:normal;color:#7fe0a2;font-size:11px}.pfTbl .dn{color:#ff9aa9}
.pfBox{background:#0c1a2e;border:1px solid #ffffff14;border-radius:10px;padding:8px 10px;margin-top:8px;font-size:12.5px;text-align:left;line-height:1.45}
.pfBox.ab{border-color:#f4c66a55}.pfBox.sp{border-color:#b98cff55}
#rivalChip{position:fixed;right:calc(10px + var(--sar,0px));top:calc(64px + var(--sat,0px));z-index:6;padding:0;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:2px}
#rivalChip .rvImg{width:52px;height:52px}
#rivalChip span{font-size:9.5px;font-weight:900;letter-spacing:.1em;color:#eaf2ff;background:#08111dcc;padding:2px 6px;border-radius:6px}
#cPic{width:34px;height:34px;object-fit:contain;margin:-4px 2px -4px -4px;flex:none}
#cMore{margin-left:auto;font-size:10px;font-weight:900;letter-spacing:.1em;color:#f4c66a;white-space:nowrap}
#card{cursor:pointer}
.pfMenu{display:flex;align-items:center;gap:10px;text-align:left;margin-bottom:8px}
.pfMenu img{width:46px;height:46px;border-radius:50%;border:2px solid #8dbfff;object-fit:cover;background:#0b1527}
.pfMenu b{display:block;font-size:14px}.pfMenu span{font-size:11px;color:#a9c4e6}
`;

export function initProfiles(ctx) {
  const { profile, sfx, thumb, CONFIG, cfgOf, STAGES, isReached } = ctx;
  const portraitOf = ctx.portraitOf || (() => null), foeLook = ctx.foeLook || (() => null);
  const $ = (id) => document.getElementById(id);
  const click = () => { try { sfx.select(); } catch (e) { /* audio locked */ } };

  const st = document.createElement('style'); st.id = 'profileStyles'; st.textContent = CSS; document.head.appendChild(st);

  // One reusable overlay for every card.
  const ov = document.createElement('div'); ov.id = 'pfOv'; ov.className = 'overlay pfOv hidden';
  ov.innerHTML = '<div class="sheet panel pfSheet"><button class="pfX" aria-label="Close">✕</button><div id="pfBody"></div></div>';
  document.body.appendChild(ov);
  let onClose = null, stack = [];
  const close = () => { ov.classList.add('hidden'); const f = onClose; onClose = null; stack = []; if (f) f(); if (ctx.onClose) ctx.onClose(); };
  // "Back" returns to the page that opened this one (e.g. Rivals list → rival card).
  let dblClose = false;   // monster / commander cards close on a double tap anywhere (not the profile or rival pages)
  const show = (html, back, dbl = false) => {
    dblClose = dbl;
    if (back) stack.push(back); else stack = [];
    $('pfBody').innerHTML = html; ov.classList.remove('hidden'); ov.querySelector('.sheet').scrollTop = 0;
  };
  ov.querySelector('.pfX').addEventListener('click', () => { click(); if (stack.length) { const b = stack.pop(); stack = []; b(); } else close(); });
  ov.addEventListener('click', (e) => { if (e.target === ov) { click(); close(); } });
  let lastUp = null;
  ov.addEventListener('pointerup', (e) => {
    if (!dblClose || ov.classList.contains('hidden') || e.target.closest('button,input,a')) { lastUp = null; return; }
    const t = performance.now();
    if (lastUp && t - lastUp.t < 380 && Math.hypot(e.clientX - lastUp.x, e.clientY - lastUp.y) < 40) { lastUp = null; click(); close(); return; }
    lastUp = { t, x: e.clientX, y: e.clientY };
  });

  // A picture is a monster, 'cmd:<id>' = a commander's portrait (their level 2 reward), 'npc:<id>' = a story character,
  // or 'rival:<id>' = a ladder rival you have beaten.
  const avatarSrc = () => {
    const a = profile.avatar;
    if (!a) return DEFAULT_AVATAR;
    if (a.startsWith('npc:')) return STORY_AVATARS[a.slice(4)].src;
    if (a.startsWith('rival:')) return portraitURL(a.slice(6));
    if (!a.startsWith('cmd:')) return thumb(a, 'player', 128);
    const e = portraitEntry(a.slice(4)); return e ? e.src : thumb('symbol', 'player', 128, a.slice(4));
  };
  const ring = (r) => 'border-color:' + r.colors.primary + ';box-shadow:0 0 0 3px ' + r.colors.accent + ',0 0 22px ' + r.colors.primary + '88';

  /* ---------------- rival card ---------------- */
  function rivalHTML(i, withFight) {
    const r = rivalOf(i), stage = STAGES[i];
    const beaten = profile.ladderCleared > i;
    return '<div class="pfKick">STAGE ' + stage.id + ' · ' + esc(stage.name.toUpperCase()) + (i === STAGES.length - 1 ? ' · BOSS' : '') + '</div>' +
      '<img class="pfSprite" alt="' + esc(r.name) + '" src="' + esc(r.full) + '" style="' + ring(r) + ';background:radial-gradient(circle at 50% 40%,' + r.bg[0] + ',' + r.bg[1] + ')">' +
      '<div class="pfName">' + esc(r.name.toUpperCase()) + '</div><div class="pfSub">' + esc(r.title) + '</div>' +
      '<div class="pfQuote">“' + esc(r.introDialogue.join(' ')) + '”</div>' +
      '<div class="pfBox"><b>Passive · ' + esc(r.passive.name) + ':</b> ' + esc(r.passive.desc) + '</div>' +
      '<div class="pfBox ab"><b style="color:#f4c66a">ULT · ' + esc(r.ult.name) + ':</b> ' + esc(r.ult.desc) + '</div>' +
      '<div class="pfStats"><div><b>' + esc(stage.theme) + '</b><span>STYLE</span></div>' + (CARDS_ON ? '<div><b>' + (stage.cards || []).length + '</b><span>CARDS</span></div>' : '') + '<div><b class="' + (beaten ? 'up' : '') + '">' + (beaten ? 'YES' : 'NO') + '</b><span>BEATEN</span></div></div>' +
      (beaten ? '<div class="pfQuote" style="font-size:12px;color:#9fb2cc">After you won: “' + esc(r.defeatLine) + '”</div>' : '') +
      (withFight ? '<div class="pfRow"><button id="pfBack">BACK</button><button id="pfFight" class="primary">FIGHT!</button></div>' : '');
  }
  function showRival(i, opts = {}) {
    if (!rivalOf(i)) { if (opts.onFight) opts.onFight(); return; }
    show(rivalHTML(i, !!opts.onFight), opts.back);
    if (opts.onFight) {
      $('pfFight').addEventListener('click', () => { click(); const f = opts.onFight; stack = []; onClose = null; ov.classList.add('hidden'); f(); });
      $('pfBack').addEventListener('click', () => { click(); close(); });
    }
  }

  /* ---------------- rivals page ---------------- */
  function openRivals() {
    let html = '<div class="pfName" style="margin-top:6px">RIVALS</div><div class="pfSub">The five fighters of the Coliseum Ladder</div><div class="pfList">';
    COLISEUM_STAGES.forEach((_, i) => {
      const r = rivalOf(i); if (!r) return;
      const open = isReached(i), beaten = profile.ladderCleared > i;
      html += '<button data-i="' + i + '" class="' + (open ? '' : 'lk') + '"><img class="rvImg" alt="" src="' + esc(r.img) + '" style="border-color:' + (open ? r.colors.primary : '#2a3a52') + '">' +
        '<div><b>' + (open ? esc(r.name.toUpperCase()) : '???') + '</b><span>' + (open ? esc(r.title) : 'Reach stage ' + (i + 1) + ' to meet them') + '</span><br><span>Stage ' + (i + 1) + ' · ' + esc(STAGES[i].name) + '</span></div>' +
        (beaten ? '<em>✓ BEATEN</em>' : open ? '<em style="color:#f4c66a">NEXT</em>' : '<em style="color:#58708f">🔒</em>') + '</button>';
    });
    show(html + '</div>');
    $('pfBody').querySelectorAll('.pfList button').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.i;
      if (!isReached(i)) { try { sfx.error(); } catch (e) { /* */ } return; }
      click(); showRival(i, { back: openRivals });
    }));
  }

  /* ---------------- player profile ---------------- */
  function openProfile() {
    const w = profile.wins, l = profile.losses, games = w + l, fav = profile.favorite, used = profile.used;
    const unlocked = ctx.ROSTER.filter((t) => profile.isUnlocked(t));
    const next = TITLES[Math.min(TITLES.length - 1, profile.ladderCleared + 1)];
    let html = '<img class="pfBig" alt="Your picture" src="' + avatarSrc() + '" style="margin-top:12px;object-fit:' + (profile.avatar.includes(':') ? 'cover' : 'contain') + '">' +
      '<div class="pfName">' + esc((profile.name || 'Challenger').toUpperCase()) + '</div>' +
      '<div class="pfSub">' + esc(profile.title.toUpperCase()) + (profile.ladderCleared < STAGES.length ? ' · clear stage ' + (profile.ladderCleared + 1) + ' to become ' + esc(next) : ' · top of the Coliseum') + '</div>' +
      '<div class="pfStats"><div><b>' + w + '</b><span>WINS</span></div><div><b>' + l + '</b><span>LOSSES</span></div><div><b>' + (games ? Math.round(100 * w / games) + '%' : '—') + '</b><span>WIN RATE</span></div>' +
      '<div><b>' + profile.ladderCleared + '/' + STAGES.length + '</b><span>STAGES</span></div><div><b>' + unlocked.length + '/' + ctx.ROSTER.length + '</b><span>MONSTERS</span></div>' + (CARDS_ON ? '<div><b>' + Object.keys(profile.collection || {}).length + '</b><span>CARDS</span></div>' : '') + '</div>' +
      '<div class="pfLab">COLISEUM RANK</div><div class="pfFav">' + badge(profile.rank.div, 54) + '<div><b>' + rankName(profile.rank.div) + '</b><br><span style="font-size:11px;color:#a9c4e6">' + (profile.rankDone ? 'Top of the demo' : profile.rank.pts + ' points') + ' · ' + profile.rank.wins + ' won, ' + profile.rank.losses + ' lost · best ' + rankName(profile.rank.best) + (profile.rank.best === LEGEND ? ' ' + profile.rank.bestPts : '') + '</span></div></div>' +
      '<div class="pfLab">FAVORITE MONSTER</div>' +
      (fav ? '<div class="pfFav"><img alt="" src="' + thumb(fav, 'player', 128) + '"><div><b>' + esc(CONFIG.monsters[fav].name) + '</b><br><span style="font-size:11px;color:#a9c4e6">Taken into ' + used[fav] + ' fight' + (used[fav] > 1 ? 's' : '') + '</span></div></div>'
        : '<div class="pfFav" style="font-size:12px;color:#a9c4e6">Finish a fight to find out.</div>') +
      '<div class="pfLab">YOUR NAME</div><input id="pfNameIn" class="pfInput" maxlength="' + NAME_MAX + '" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Type your name" value="' + esc(profile.name) + '">' +
      '<div class="pfLab">YOUR PICTURE</div><div class="pfGrid"><button data-a="" class="' + (profile.avatar ? '' : 'on') + '" aria-label="Default picture"><img alt="" src="' + DEFAULT_AVATAR + '" style="border-radius:50%"></button>';
    for (const t of unlocked) if (profile.avatarOpen(t)) html += '<button data-a="' + t + '" class="' + (profile.avatar === t ? 'on' : '') + '" aria-label="' + esc(CONFIG.monsters[t].name) + '"><img alt="" src="' + thumb(t, 'player', 128) + '"></button>';
    for (const id of Object.keys(RELATED)) {
      const a = 'cmd:' + id, e = portraitEntry(id); if (!e || !profile.avatarOpen(a)) continue;
      html += '<button data-a="' + a + '" class="' + (profile.avatar === a ? 'on' : '') + '" aria-label="' + esc(COMMANDERS[id].name) + '"><img alt="" src="' + esc(e.src) + '" style="object-fit:cover;border-radius:10px"></button>';
    }
    for (const r of RIVALS) {
      const a = 'rival:' + r.id; if (!profile.avatarOpen(a)) continue;
      html += '<button data-a="' + a + '" class="' + (profile.avatar === a ? 'on' : '') + '" aria-label="' + esc(r.name) + '"><img alt="" src="' + esc(portraitURL(r.id)) + '" style="object-fit:cover;border-radius:10px;image-rendering:pixelated"></button>';
    }
    for (const [id, s] of Object.entries(STORY_AVATARS)) {
      const a = 'npc:' + id; if (!profile.avatarOpen(a)) continue;
      html += '<button data-a="' + a + '" class="' + (profile.avatar === a ? 'on' : '') + '" aria-label="' + esc(s.name) + '"><img alt="" src="' + esc(s.src) + '" style="object-fit:cover;border-radius:10px"></button>';
    }
    html += '</div><div class="pfRow"><button id="pfDone" class="primary">DONE</button></div>';
    show(html);
    const inp = $('pfNameIn');
    const saveName = () => { profile.setName(inp.value); };
    inp.addEventListener('change', saveName); inp.addEventListener('blur', saveName);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { inp.blur(); } });
    $('pfBody').querySelectorAll('.pfGrid button').forEach((b) => b.addEventListener('click', () => { saveName(); if (profile.setAvatar(b.dataset.a)) { click(); openProfile(); } }));
    $('pfDone').addEventListener('click', () => { saveName(); click(); close(); });
  }

  /* ---------------- monster card ---------------- */
  const LABELS = [['HP', 'hp'], ['ATK', 'atk'], ['DEF', 'def'], ['MOVE', 'move'], ['RANGE', 'range']];
  const MAX = { hp: 200, atk: 30, def: 25, move: 4, range: 4 };
  // The card of any piece on the board. On your turn it also has LOOK AROUND: stand behind them and look, nothing else (v2.209).
  function openMonster(u) {
    if (!u) return;
    if (cfgOf(u).commander) openCommander(u); else if (cfgOf(u).advisor) openAdvisor(u); else openPiece(u);
    if (!ctx.canLook || !ctx.canLook(u)) return;
    const b = document.createElement('button'); b.id = 'pfLook'; b.textContent = '👁 LOOK AROUND FROM HERE';
    b.style.cssText = 'width:100%;min-height:46px;margin-top:12px'; $('pfBody').appendChild(b);
    b.addEventListener('click', () => { click(); close(); ctx.look(u); });
  }
  // v2.233 what somebody turns into for the rest of a fight: its picture, numbers, skills and ULT on the same card.
  function otherForm(c) {
    const id = c.turnsInto, b = id && CONFIG.monsters[id]; if (!b) return ''; const m = monsterUltOf(id), pic = portraitOf(id), row = (n, v) => '<span style="margin-right:10px">' + n + ' <b>' + v + '</b></span>';
    return '<div class="pfBox ab pfForm"><b style="color:#c9a0ff">✦ TRANSFORM</b> · FREE, from turn 1 on, for the rest of the fight<div style="display:flex;gap:10px;align-items:center;margin-top:8px">' + (pic ? '<img alt="" src="' + pic + '" style="width:84px;height:84px;border-radius:12px;object-fit:cover">' : '') +
      '<div style="line-height:1.7">' + row('HP', b.hp) + row('ATK', b.atk) + row('DEF', b.def) + row('MOVE', b.move) + '<br>Health stays at the same share.</div></div></div>' +
      [b.ability, b.ability2].filter(Boolean).map((a) => '<div class="pfBox ab"><b style="color:#f4c66a">✦ ' + esc(a.name) + '</b> · ' + a.cost + ' AP · as the beast<br>' + moreHTML(shortSkill(a), a.desc) + '</div>').join('') +
      (m ? '<div class="pfBox ab"><b style="color:#ffd75a">★ ULT · ' + esc(m.name) + '</b> · as the beast, ' + usesText(m.uses) + '<br>' + moreHTML(m.short + '.', m.desc) + '</div>' : '');
  }
  function openPiece(u) {
    const base = CONFIG.monsters[u.type], c = cfgOf(u), el = CONFIG.elements[c.element] || {}, col = el.color != null ? hexOf(el.color) : '#8dbfff';
    let rows = '';
    for (const [lab, k] of LABELS) {
      const now = k === 'hp' ? u.maxHp : c[k], b0 = base[k], d = now - b0;
      rows += '<span>' + lab + '</span><span class="bar"><b style="width:' + Math.min(100, Math.round(100 * now / MAX[k])) + '%"></b></span><span><b>' + (k === 'hp' ? u.hp + '/' + u.maxHp : now) + '</b>' +
        (d ? ' <em class="' + (d < 0 ? 'dn' : '') + '">' + (d > 0 ? '+' : '') + d + '</em>' : '') + '</span>';
    }
    const perks = [c.waterWalk && 'Crosses water', c.lavaImmune && 'Lava-proof', c.lavaAttackBonus && '+' + c.lavaAttackBonus + ' ATK from lava', c.forestHeal && 'Heals ' + c.forestHeal + ' in forests',
      c.crit && Math.round(c.crit * 100) + '% crit chance', c.counter && 'Counterattacks at ' + Math.round(c.counter * 100) + '% (only monster that counters)', c.aim && 'Accuracy ' + Math.round(c.aim.acc * 100) + ' · timed shot +' + c.aim.green + '/+' + c.aim.gold + (c.aim.miss < 1 ? ' · missed shot −' + Math.round((1 - c.aim.miss) * 100) + '%' : ' · a miss still hits'), c.parries && c.parries + (c.parries > 1 ? ' parries' : ' parry') + ' per enemy turn'].filter(Boolean);
    const st = u.status || {}, tags = [st.fortify && '🛡 Fortified', st.aegis && '✦ Shielded', st.charge && '☀ Charging Nova', u.frozen && '❄ Frozen', st.stim && '💉 Stimmed', st.mark && '◎ Marked', st.stun && (st.iced ? '❄ Frozen solid' : '⚡ Stunned'), st.rime && '❄ Feet frozen', st.leash && '➰ Leashed, −1 move', st.roped && '➰ Tied down', st.tired && '💤 Tired, can\'t move', CONFIG.monsters[u.base || u.type].forms && u.id && '◆ ' + moodText(u)].filter(Boolean);
    const art = foeLook(u.type, u.team) ? null : portraitOf(u.type);   // an enemy dressed as a local shows that drawing
    const html = (art ? '<img class="pfMon art" alt="' + esc(c.name) + '" src="' + art + '" style="margin-top:8px">' : '<img class="pfMon" alt="' + esc(c.name) + '" src="' + thumb(u.type, u.team, 256) + '" style="margin-top:8px">') +
      '<div class="pfName">' + esc(c.name.toUpperCase()) + '</div>' +
      '<div style="margin-top:6px"><span class="pfChip2" style="background:' + col + '33;color:' + col + '">' + esc(((el.gear ? '⚙ ' : '') + String(c.element)).toUpperCase()) + '</span>' +
      '<span class="pfChip2" style="background:' + (u.team === 'player' ? '#12385d;color:#8fd0ff' : '#501b2b;color:#ff9aa9') + '">' + (u.team === 'player' ? 'YOURS' : 'ENEMY') + '</span>' +
      (base.rare ? '<span class="pfChip2" style="background:#4a3a10;color:#f4c66a">RARE</span>' : '') + '</div>' +
      '<div class="pfSub" style="margin-top:6px">' + esc(c.role) + (tags.length ? ' · ' + tags.join(' · ') : '') + (!u.alive ? ' · DEFEATED' : '') + '</div>' +
      '<div class="pfTbl" style="--rc:' + col + '">' + rows + '</div>' +
      '<div class="pfSub" style="text-align:left;font-size:10.5px">Green numbers are ' + (CARDS_ON ? 'bonuses from cards.' : 'active bonuses.') + '</div>' +
      (c.ability ? '<div class="pfBox ab"><b style="color:#f4c66a">✦ ' + esc(c.ability.name) + '</b> · ' + c.ability.cost + ' AP<br>' + moreHTML(shortSkill(c.ability), c.ability.desc) + '</div>' : '') +
      (c.ability2 ? '<div class="pfBox ab"><b style="color:#f4c66a">✦ ' + esc(c.ability2.name) + '</b> · ' + c.ability2.cost + ' AP<br>' + moreHTML(shortSkill(c.ability2), c.ability2.desc) + '</div>' : '') + otherForm(c) +
      (c.shield ? '<div class="pfBox ab"><b style="color:#f4c66a">✦ ' + esc(c.shield.name) + '</b> · 1 TO 3 AP<br>' + moreHTML(shortSkill(c.shield), c.shield.desc) + '</div>' : '') +
      (monsterUltOf(u.type) ? '<div class="pfBox ab"><b style="color:#ffd75a">★ ULT · ' + esc(monsterUltOf(u.type).name) + '</b> · ' + (monsterUltOf(u.type).turns ? monsterUltOf(u.type).turns + ' turns, ' : '') + usesText(monsterUltOf(u.type).uses) + ', ' + ultSpeed(monsterUltOf(u.type).charge) + '<br>' + moreHTML(monsterUltOf(u.type).short + '.', monsterUltOf(u.type).desc) + '</div>' : '') +
      (c.special ? '<div class="pfBox sp"><b style="color:#d9b8ff">◆ ' + esc(c.special.name) + '</b> · ' + c.special.cost + ' AP dash<br>' + moreHTML(shortSkill(c.special), c.special.desc) + '</div>' : '') +
      (!c.ability && !c.special && !c.turnsInto && !c.isSymbol && !/^No ability/.test(c.trait || '') ? '<div class="pfBox">No ability — this one wins with raw stats.</div>' : '') +
      (perks.length ? '<div class="pfBox"><b>Perks:</b> ' + esc(perks.join(' · ')) + '</div>' : '') +
      (c.trait ? '<div class="pfBox tr" style="color:#c6d5e9">' + moreHTML(shortTrait(c.trait), c.trait) + '</div>' : '') +
      '<div class="pfQuote">' + esc(bioOf(u.type)) + '</div>';
    show(html, null, true);
  }

  // v2.41 advisor card: the champion holding the back line for a field commander.
  function openAdvisor(u) {
    const a = advisorOf(cfgOf(u).advisor), cm = COMMANDERS[a.cmd];
    show('<img class="pfBig" alt="' + esc(a.name) + '" src="' + esc(a.img) + '" style="margin-top:12px;border-color:#9fd8ff">' +
      '<div class="pfName">' + esc(a.name.toUpperCase()) + '</div><div class="pfSub" style="color:#9fd8ff">' + esc(a.title.toUpperCase()) + ' · ' + esc(cm.name.toUpperCase()) + '\'S ADVISOR · ' + (u.team === 'player' ? 'YOURS' : 'ENEMY') + '</div>' +
      '<div class="pfStats"><div><b>' + u.hp + '/' + u.maxHp + '</b><span>HP</span></div><div><b>' + cfgOf(u).def + '</b><span>DEF</span></div><div><b>' + (u.alive ? 'YES' : 'NO') + '</b><span>STANDING</span></div></div>' +
      '<div class="pfBox"><b>Champion:</b> holds the back line while ' + esc(cm.name) + ' fights on the field. If they fall, the match is lost.</div>' +
      '<div class="pfBox ab"><b style="color:#f4c66a">Team-up · ' + esc(a.boost.name) + '</b><br>' + esc(a.desc) + '</div>' +
      '<div class="pfQuote">' + esc(a.bio) + '</div>', null, true);
  }

  // Commander card (tap the Commander's info card in a fight): passive, ULT and its meter.
  function openCommander(u) {
    const rv = cfgOf(u).rival && rivalById(cfgOf(u).rival);
    if (rv) return openRivalLeader(u, rv);
    const cm = COMMANDERS[cfgOf(u).commander], st = ctx.ultInfo ? ctx.ultInfo(u.team) : null;
    const ph = portraitEntry(cm.id), ult = (st && st.def) || cm.ult;
    show((ph ? '<img class="pfBig" alt="' + esc(cm.name) + '" src="' + esc(ph.src) + '" style="margin-top:12px;border-color:' + cm.colors.primary + (ph.pixel ? ';image-rendering:pixelated' : '') + '">'
      : '<img class="pfMon" alt="' + esc(cm.name) + '" src="' + thumb('symbol', u.team, 256, cm.id) + '" style="margin-top:8px">') +
      '<div class="pfName">' + esc(cm.name.toUpperCase()) + '</div><div class="pfSub" style="color:' + cm.colors.primary + '">' + esc(cm.district.toUpperCase()) + ' · COMMANDER · ' + (u.team === 'player' ? 'YOURS' : 'ENEMY') + '</div>' +
      '<div class="pfStats"><div><b>' + u.hp + '/' + u.maxHp + '</b><span>HP</span></div><div><b>' + (st ? (st.used ? 'USED' : st.cooldown ? (st.cd ? 'CD ' + st.cd : 'READY') : st.pct + '%') : '—') + '</b><span>' + (st && st.cooldown ? 'ACTIVE' : 'ULT CHARGE') + '</span></div><div><b>' + (u.alive ? 'YES' : 'NO') + '</b><span>STANDING</span></div></div>' +
      '<div class="pfBox"><b>Passive · ' + esc(cm.passive.name) + ':</b> ' + esc(cm.passive.desc) + '</div>' +
      (isFieldType(u.type) ? '<div class="pfBox sp"><b style="color:#9fd8ff">ON THE FIELD</b> · Move ' + cfgOf(u).move + ' · DEF ' + cfgOf(u).def + ' · ATK ' + cfgOf(u).atk + ' · Range ' + cfgOf(u).range + '<br>' + esc(cfgOf(u).trait) + '<br><b style="color:#f4c66a">✦ ' + esc(cfgOf(u).ability.name) + '</b> · ' + cfgOf(u).ability.cost + ' AP: ' + esc(cfgOf(u).ability.desc) + (ult.id === 'humanDrug' ? '' : ' The ULT is weaker on the field.') + '</div>' : '') +
      '<div class="pfBox ab"><b style="color:#f4c66a">' + (ult.cooldown ? 'ACTIVE' : 'ULT') + ' · ' + esc(ult.name) + '</b> · 0 AP, ' + (ult.cooldown ? ult.cooldown + '-turn cooldown' : usesText(ult.uses) + ', ' + ultSpeed(ult.charge)) + '<br>' + esc(ult.desc) + '</div>' +
      (cm.title ? '<div class="pfSub" style="margin-top:8px">' + esc(cm.title) + '</div>' : '') +
      (cm.bio ? '<div class="pfQuote">' + esc(cm.bio) + '</div>' : '') +
      (u.frozen ? '<div class="pfBox">❄ Frozen by Life-Break: no ULT this turn.</div>' : '') +
      (isFieldType(u.type) ? '<div class="pfQuote">On the field a commander fights like any capsule. If they fall, your ULT is gone for the fight.</div>' : '<div class="pfQuote">Commanders can walk (1 tile per AP) but never attack from the back line. If this one falls, the match is over.</div>'), null, true);
  }

  // A ladder rival on the board (tap its info card): sprite, HP, meter, its own passive and ULT.
  function openRivalLeader(u, r) {
    const st = ctx.ultInfo ? ctx.ultInfo(u.team) : null;
    show('<img class="pfSprite" alt="' + esc(r.name) + '" src="' + esc(fullURL(r.id)) + '" style="' + ring(r) + ';background:radial-gradient(circle at 50% 40%,' + r.bg[0] + ',' + r.bg[1] + ')' + (r.photo ? ';image-rendering:auto;object-fit:cover;padding:0;height:120px' : r.full ? ';image-rendering:auto;object-fit:contain;height:190px' : '') + '">' +
      '<div class="pfName">' + esc(r.name.toUpperCase()) + '</div><div class="pfSub" style="color:' + r.colors.primary + '">' + esc(r.title.toUpperCase()) + (isDrawn(r) ? ' · BOSS' : ' · RIVAL') + '</div>' +
      '<div class="pfStats"><div><b>' + u.hp + '/' + u.maxHp + '</b><span>HP</span></div><div><b>' + (st ? (st.used ? 'USED' : st.pct + '%') : '—') + '</b><span>ULT CHARGE</span></div><div><b>' + (u.alive ? 'YES' : 'NO') + '</b><span>STANDING</span></div></div>' +
      '<div class="pfBox"><b>Passive · ' + esc(r.passive.name) + ':</b> ' + esc(r.passive.desc) + '</div>' +
      '<div class="pfBox ab"><b style="color:#f4c66a">ULT · ' + esc(r.ult.name) + '</b> · once per fight<br>' + esc(r.ult.desc) + '</div>' +
      '<div class="pfQuote">The rival can walk but never attacks. Bring them down and the stage is yours.</div>');
  }

  /* ---------------- in-fight rival chip ---------------- */
  const chip = document.createElement('button'); chip.id = 'rivalChip'; chip.className = 'hidden'; chip.setAttribute('aria-label', 'Rival profile');
  document.body.appendChild(chip);
  let chipStage = -1;
  chip.addEventListener('click', () => { if (chipStage >= 0) { click(); showRival(chipStage); } });
  function syncChip(stageIdx) {
    const r = stageIdx == null || stageIdx < 0 ? null : rivalOf(stageIdx);
    if (!r) { chip.classList.add('hidden'); chipStage = -1; return; }
    if (chipStage !== stageIdx) {
      chip.innerHTML = '<img class="rvImg" alt="" src="' + esc(r.img) + '" style="' + ring(r).replace('3px', '2px') + '"><span>' + esc(r.name.toUpperCase()) + '</span>';
      chipStage = stageIdx;
    }
    chip.classList.remove('hidden');
  }

  /* ---------------- menu entry ---------------- */
  $('btnProfile').addEventListener('click', () => { click(); openProfile(); });
  $('btnRivals').addEventListener('click', () => { click(); openRivals(); });
  function paintMenuChip() {
    $('pfMenuPic').src = avatarSrc();
    $('pfMenuName').textContent = profile.name || 'Challenger';
    $('pfMenuTitle').textContent = profile.title + ' · ' + profile.wins + 'W ' + profile.losses + 'L';
  }

  /* ---------------- unit info card → monster card ---------------- */
  const card = $('card'), top = card && card.querySelector('.c-top');
  if (top) {
    const pic = document.createElement('img'); pic.id = 'cPic'; pic.alt = ''; top.insertBefore(pic, top.firstChild);
    const more = document.createElement('span'); more.id = 'cMore'; more.textContent = 'ⓘ INFO'; top.appendChild(more);
    card.addEventListener('click', () => { const u = ctx.inspected(); if (u) { click(); openMonster(u); } });
  }
  function syncCardPic(u) { const p = $('cPic'); if (p && u) { const rv = cfgOf(u).rival; const src = rv ? portraitURL(rv) : u.cmd && !u.adv ? thumb('symbol', u.team, 128, u.cmd) : thumb(u.type, u.team, 128); if (p.getAttribute('src') !== src) { p.src = src; p.style.imageRendering = rv && !isDrawn(rivalById(rv)) ? 'pixelated' : ''; p.style.borderRadius = rv ? '50%' : ''; } } }

  return { showRival, openRivals, openProfile, openMonster, syncChip, paintMenuChip, syncCardPic, isOpen: () => !ov.classList.contains('hidden'), close };
}
