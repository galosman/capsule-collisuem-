// Story campaign screens (v2.65): Origin Select (your character, your ULT, "Have you played before?"), the squad picker
// before a mission fight, the number lock, and the "prologue complete" card. All markup + CSS from here; data and rules
// live in campaign.js / storyBattles.js. One overlay (#cgOv); every open() returns a promise with the answer.
import { originList, originOpen, MISSIONS, ORIGINS, WARNINGS, storyCard } from './campaign.js';
import { getEffectiveCommanderLevel, syncRules } from './levelSync.js';
import { HERO_ULTS } from './commanders.js';
import { CONFIG, squadCost } from './rules.js';
import { STORY_BATTLES, squadPool, fixSquad, freeSlots, fixedSquad } from './storyBattles.js';

const CSS = `
#cgOv{z-index:32}#cgOv.hidden{display:none}#cgOv .sheet{width:min(560px,100%);text-align:left;position:relative;padding:18px 16px calc(16px + var(--sab))}
#cgOv .logo-kicker,#cgOv .logo{text-align:center}#cgOv .logo{font-size:25px}#cgOv p.nt{font-size:12.5px;line-height:1.4;color:#c9d6ea;margin:6px 0 10px;text-align:center}
#cgOv .pfX{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:50%;font-size:17px;padding:0;z-index:2}
#cgOv h5{margin:14px 0 6px;font-size:11px;letter-spacing:.16em;color:#ffd27a}
.cgO{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.cgO button{position:relative;display:flex;gap:9px;align-items:center;text-align:left;padding:7px;min-height:84px;border-radius:12px;white-space:normal;text-transform:none;letter-spacing:0}
.cgO button:only-child{grid-column:1/-1}.cgO button.on{outline:2.5px solid #ffc860;outline-offset:-1px}.cgO button.lock{opacity:.5;min-height:0}.cgO button.lock i{display:none}.cgO button.lock .pic{height:52px}
.cgO .pic{flex:none;width:56px;height:70px;border-radius:9px;overflow:hidden;background:#1c222e}.cgO .pic img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;display:block}.cgO .pic img.spr{object-position:50% 0}
.cgO b{display:block;font-size:15px;line-height:1.1}.cgO small{display:block;font-size:10.5px;font-weight:800;color:#ffd27a;margin:2px 0 3px;letter-spacing:.03em}.cgO i{font-style:normal;font-size:11px;font-weight:600;line-height:1.25;display:block;opacity:.85}
.cgO .tag{display:inline-block;margin-top:4px;font-size:9px;font-weight:900;letter-spacing:.06em;padding:2px 6px;border-radius:8px;background:#0a0d14;color:#ffd27a}
#cgOv .cgO .tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}#cgOv .cgO .tags .tag{margin:0;line-height:1.3}#cgOv .cgO .tag.sy{white-space:nowrap}#cgOv .cgO .tag.warn{background:#4a2308;color:#ffb27a;letter-spacing:0;padding:2px 5px}
#cgOv .cgO .tag.sy{margin-left:4px;background:#12304f;color:#a9d4ff}#cgOv .cgO .tag.sy:empty{display:none}
#cgSync{display:flex;gap:10px;align-items:center;margin-top:10px;padding:9px 10px;border-radius:12px;background:#0c1a2e;border:1.5px solid #ffffff26}#cgSync.hidden{display:none}#cgSync div{flex:1;min-width:0;font-size:12px;line-height:1.35;color:#c6d5e9}#cgSync b{display:block;font-size:13px;color:#eef4ff}#cgSync button{flex:none;width:118px;min-height:44px;padding:4px 6px;font-size:11.5px;white-space:normal}
#cgWarn{color:#ffb27a!important}#cgWarn.hidden{display:none}
#cgHero{display:flex;gap:10px;align-items:center}#cgHero .pic{flex:none;width:52px;height:66px;border-radius:9px;overflow:hidden;background:#1c222e}#cgHero .pic img{width:100%;height:100%;object-fit:cover;object-position:50% 0}
#cgName{flex:1;min-width:0;font:inherit;font-size:16px;font-weight:800;padding:12px;border-radius:10px;border:1.5px solid #c9a96a;background:#0d1119;color:#fff}
.cgU{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.cgU button{padding:9px 4px;font-size:12px;min-height:44px}.cgU button.on,.cgP button.on{outline:2.5px solid #ffc860;outline-offset:-1px}
.cgP{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cgP button{min-height:52px;font-size:14px;padding:6px}.cgP small{display:block;font-size:10.5px;font-weight:700;opacity:.8;letter-spacing:0;text-transform:none}
#cgOv #cgGo.go{position:sticky;bottom:0;z-index:3}#cgOv .logo{padding:0 40px}
#cgOv .go{width:100%;margin-top:14px;min-height:52px;font-size:16px}
.cgS{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cgS button{display:flex;gap:8px;align-items:center;text-align:left;min-height:66px;padding:6px;white-space:normal;text-transform:none;letter-spacing:0}
.cgS button.on{outline:2.5px solid #5fe0ff;outline-offset:-1px}.cgS button.lead{outline:2.5px solid #ffc860;outline-offset:-1px}.cgS img{flex:none;width:48px;height:54px;object-fit:cover;object-position:50% 10%;border-radius:8px;background:#1c222e}
.cgS b{display:block;font-size:13px;line-height:1.15}.cgS small{display:block;font-size:10.5px;line-height:1.25;opacity:.85;font-weight:600}
.cgL{display:flex;justify-content:center;gap:12px;margin:14px 0}.cgL div{display:flex;flex-direction:column;align-items:center;gap:6px}.cgL button{width:64px;min-height:48px;font-size:18px;padding:0}.cgL b{width:64px;height:70px;border-radius:10px;border:2px solid #c9a96a;background:#0a0d14;display:grid;place-items:center;font-size:36px;color:#ffd27a}
.cgL.bad{animation:cgShake .35s}@keyframes cgShake{25%{transform:translateX(-7px)}60%{transform:translateX(7px)}}
#cgOv .cgR{display:grid;gap:7px}#cgOv .cgR button{display:flex;gap:10px;align-items:center;text-align:left;min-height:56px;padding:6px 10px 6px 7px;border-radius:12px;white-space:normal;text-transform:none;letter-spacing:0}#cgOv .cgR button.on{outline:2.5px solid #ffc860;outline-offset:-1px}
.cgR em{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:900 15px/1 system-ui,sans-serif;background:#0a0d14;color:#ffd27a;border:1.5px solid #c9a96a}.cgR .past em{background:#b98217;color:#fff}.cgR span{flex:1;min-width:0}.cgR b{display:block;font-size:15px;line-height:1.15}.cgR small{display:block;font-size:11px;font-weight:700;opacity:.85;margin-top:2px}.cgR .tag{flex:none;font-size:9px;font-weight:900;letter-spacing:.06em;padding:3px 7px;border-radius:8px;background:#0a0d14;color:#ffd27a}
#cgDone{text-align:center}#cgDone img{width:120px;height:150px;object-fit:cover;object-position:50% 0;border-radius:12px;border:2px solid #ffc860;background:#1c222e}
@media (max-height:540px){#cgDone img{width:64px;height:76px}}
@media (orientation:landscape) and (max-height:540px){.cgO{grid-template-columns:repeat(3,1fr)}.cgS{grid-template-columns:repeat(3,1fr)}}
@media (min-width:900px) and (min-height:600px){#cgOv .sheet{width:min(820px,100%)}.cgO,.cgS{grid-template-columns:repeat(3,1fr)}}
`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function initCampaignUI({ save, sfx, thumb, portrait, owns, cmdName, level = () => 1, tester = false }) {
  const can = (id) => originOpen(id, tester);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'cgOv'; ov.className = 'overlay hidden'; document.body.appendChild(ov);
  let settle = null;
  const $ = (s) => ov.querySelector(s), all = (s) => [...ov.querySelectorAll(s)];
  const close = (v) => { ov.classList.add('hidden'); ov.innerHTML = ''; const s = settle; settle = null; if (s) s(v); };
  const open = (html, back = null) => new Promise((res) => {
    if (settle) close(null);
    settle = res; ov.innerHTML = '<div class="sheet panel">' + html + '</div>'; ov.classList.remove('hidden'); ov.firstChild.scrollTop = 0;
    const x = $('.pfX'); if (x) x.addEventListener('click', () => { sfx.deselect(); close(back); });
  });
  const X = '<button class="pfX" aria-label="Close">✕</button>';
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ov.classList.contains('hidden') && $('.pfX')) { e.preventDefault(); $('.pfX').click(); } });

  // Resolves with { origin, restart } or null.
  // `only` = the first screen of a new game: that one prologue, no others to pick from.
  function origins(only = null) {
    const list = originList(), next = list.find((o) => can(o.id) && !save.done(o.id)) || list[0];
    let pick = only || (can(save.current) && !save.done(save.current) ? save.current : next.id), played = save.played;
    const p = open(X + '<div class="logo-kicker">STORY · PROLOGUES</div><div class="logo">WHERE IT STARTS</div><p class="nt">You give the orders. ' + (only ? 'Your story begins in The Square.' : 'Pick whose story you walk into.') + '</p><div class="cgO">' +
      list.filter((o) => !only || o.id === only).map((o) => '<button data-o="' + o.id + '" class="' + (can(o.id) ? '' : 'lock') + '"><span class="pic"><img alt="" src="' + o.img + '" class="' + (o.sprite ? 'spr' : '') + '"></span><span><b>' + esc(o.name) + '</b><small>' + esc(o.place) + '</small><i>' + esc(o.line) + '</i>' +
        '<span class="tags">' + (o.difficultyWarning ? '<span class="tag warn">⚠ ' + WARNINGS[o.difficultyWarning].tag + '</span>' : '') + '<span class="tag">' + (!can(o.id) ? 'COMING SOON' : save.done(o.id) ? '✓ DONE' : save.started(o.id) ? 'CONTINUE' : 'PLAY') + '</span><span class="tag sy" data-sy="' + o.id + '"></span></span></span></button>').join('') + '</div><p class="nt hidden" id="cgWarn"></p><div id="cgSync" class="hidden"><div></div><button></button></div>' +
      '<h5>YOUR CHARACTER</h5><div id="cgHero"><span class="pic"><img alt="" src="assets/sprites/hero.png"></span><input id="cgName" maxlength="16" placeholder="Your name" autocomplete="off" aria-label="Your name" value="' + esc(save.hero.name) + '"></div>' +
      '<h5>YOUR ULT</h5><div class="cgU">' + save.hero.ults.map((u) => '<button data-u="' + u + '">' + esc(HERO_ULTS[u].ult.name) + '</button>').join('') + '</div><p class="nt" id="cgUd"></p>' +
      '<h5 id="cgQ">HAVE YOU PLAYED BEFORE?</h5><div class="cgP"><button data-p="0">NO<small>Show me the basics as I go</small></button><button data-p="1">YES<small>Just the story</small></button></div>' +
      '<button class="primary go" id="cgGo"></button><button class="go hidden" id="cgRe" style="margin-top:8px">START OVER</button>');
    const paint = () => {
      all('.cgO button').forEach((b) => b.classList.toggle('on', b.dataset.o === pick));
      all('.cgU button').forEach((b) => b.classList.toggle('on', b.dataset.u === save.hero.ult)); $('#cgUd').textContent = HERO_ULTS[save.hero.ult].ult.desc;
      all('.cgP button').forEach((b) => b.classList.toggle('on', played !== null && (b.dataset.p === '1') === played));
      all('.cgO [data-sy]').forEach((e) => { const id = e.dataset.sy, y = getEffectiveCommanderLevel(level(), syncRules({ origin: ORIGINS[id], full: save.fullLevel(id) })); e.textContent = !can(id) || y.reason === 'none' || y.reason === 'under' ? '' : y.isClamped ? 'LV ' + y.effectiveLevel + ' SYNC' : 'FULL LV ' + y.trueLevel; });
      const o = ORIGINS[pick], w = WARNINGS[o.difficultyWarning]; $('#cgWarn').textContent = w ? '⚠ ' + w.text : ''; $('#cgWarn').classList.toggle('hidden', !w);
      const full = save.fullLevel(pick), y = getEffectiveCommanderLevel(level(), syncRules({ origin: o, full })), box = $('#cgSync'); box.classList.toggle('hidden', !y.isClamped && y.reason !== 'off');
      box.firstChild.innerHTML = full ? '<b>FULL LEVEL ' + y.trueLevel + '</b>This beginning will be easy.' : '<b>LEVEL ' + y.effectiveLevel + ' IN HERE</b>Your level ' + y.trueLevel + ' is back right after.';
      box.lastChild.textContent = full ? 'SYNC TO LEVEL ' + y.syncCap : 'USE FULL LEVEL';
      const cont = save.started(pick) && !save.done(pick);
      $('#cgGo').textContent = played === null ? 'ANSWER YES OR NO TO START' : (save.done(pick) ? 'PLAY AGAIN: ' : cont ? 'CONTINUE: ' : 'START: ') + ORIGINS[pick].name.toUpperCase();
      $('#cgRe').classList.toggle('hidden', !cont);
    };
    all('.cgO button').forEach((b) => b.addEventListener('click', () => { if (!can(b.dataset.o)) { sfx.error(); return; } sfx.select(); pick = b.dataset.o; paint(); }));
    all('.cgU button').forEach((b) => b.addEventListener('click', () => { sfx.select(); save.setHero({ ult: b.dataset.u }); paint(); }));
    all('.cgP button').forEach((b) => b.addEventListener('click', () => { sfx.select(); played = b.dataset.p === '1'; save.setPlayed(played); paint(); }));
    $('#cgSync button').addEventListener('click', () => { sfx.select(); save.setFullLevel(pick, !save.fullLevel(pick)); paint(); });
    $('#cgName').addEventListener('change', (e) => { e.target.value = save.setHero({ name: e.target.value }).name; });
    const go = (restart) => { save.setHero({ name: $('#cgName').value }); sfx.turn(); close({ origin: pick, restart }); };
    $('#cgGo').addEventListener('click', () => { if (played === null) { sfx.error(); $('#cgQ').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } go(save.done(pick)); });   // unanswered: show them the question
    $('#cgRe').addEventListener('click', () => go(true));
    paint(); return p;
  }

  // Before a mission fight: the lead is fixed, you fill the other slots. Resolves with the picks, or null (back).
  const kept = {};
  function squad(fight) {
    const b = STORY_BATTLES[fight], pool = squadPool(b, owns), room = freeSlots(b); let picks = fixSquad(b, kept[fight], owns);
    if (fixedSquad(b, owns)) return Promise.resolve(picks);   // Justin's fixed squads: straight into the fight
    const used = () => picks.reduce((n, t) => n + squadCost(t), 0), pic = (t) => portrait(t, fight) || thumb(t, 'player', 128);
    const card = (t, lead) => { const m = CONFIG.monsters[t]; return '<button data-t="' + t + '" class="' + (lead ? 'lead' : '') + '"' + (lead ? ' disabled style="opacity:1"' : '') + '><img alt="" src="' + pic(t) + '"><span><b>' + esc(m.name) + '</b><small>' + (lead ? 'Leads the fight · ' + squadCost(t) + (squadCost(t) === 1 ? ' slot' : ' slots') : esc(m.role || '') + (m.ability ? ' · ' + esc(m.ability.name) : '')) + '</small></span></button>'; };
    const p = open(X + '<div class="logo-kicker">CHOOSE YOUR SQUAD</div><div class="logo">' + esc(b.name.toUpperCase()) + '</div><p class="nt">' + esc(b.goalText) + '</p><div class="cgS">' + card(b.lead, true) + pool.map((t) => card(t)).join('') + '</div>' +
      '<p class="nt" id="cgN"></p><button class="primary go" id="cgGo">FIGHT</button>');
    const paint = () => { all('.cgS button:not(.lead)').forEach((e) => e.classList.toggle('on', picks.includes(e.dataset.t))); $('#cgN').textContent = used() + ' of ' + room + ' slots filled. You hold the back line.'; $('#cgGo').disabled = used() !== room; };
    all('.cgS button:not(.lead)').forEach((e) => e.addEventListener('click', () => {
      const t = e.dataset.t; sfx.select();
      if (picks.includes(t)) picks = picks.filter((q) => q !== t); else { while (used() + squadCost(t) > room) picks.shift(); picks.push(t); }
      paint();
    }));
    $('#cgGo').addEventListener('click', () => { kept[fight] = picks.slice(); close(picks.slice()); });
    paint(); return p;
  }

  // Number lock. After 3 wrong tries someone helps. Resolves true once it opens, false if you walk away.
  function lock({ code, hint, title }) {
    const v = code.map(() => 0); let tries = 0;
    const p = open(X + '<div class="logo-kicker">' + code.length + ' NUMBERS</div><div class="logo">' + esc(title) + '</div><div class="cgL">' + v.map((_, i) => '<div><button data-i="' + i + '" data-d="1" aria-label="Up">▲</button><b></b><button data-i="' + i + '" data-d="9" aria-label="Down">▼</button></div>').join('') + '</div><p class="nt" id="cgN">Count what the kids told you to count.</p><button class="primary go" id="cgGo">TRY IT</button>', false);
    const paint = () => all('.cgL b').forEach((e, i) => { e.textContent = v[i]; });
    all('.cgL button').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; v[i] = (v[i] + +b.dataset.d) % 10; sfx.tick ? sfx.tick() : sfx.select(); paint(); }));
    $('#cgGo').addEventListener('click', () => {
      if (v.every((n, i) => n === code[i])) { sfx.bright(); close(true); return; }
      sfx.error(); tries++; const l = $('.cgL'); l.classList.remove('bad'); void l.offsetWidth; l.classList.add('bad');
      $('#cgN').textContent = tries >= 3 ? hint : 'It doesn\'t move.';
    });
    paint(); return p;
  }

  // The whole story in one go (storyRun.js): its parts in order. Resolves with { part, fresh } or null.
  function storyRun(run) {
    const at = run.at(), firstPart = run.parts[0]; let pick = at || firstPart;
    const p = open(X + '<div class="logo-kicker">START TO FINISH</div><div class="logo">' + esc(run.def.name.toUpperCase()) + '</div><p class="nt">One part leads into the next. Leave whenever you like, you go on where you stopped. Tap a part to start from there.</p><div class="cgR">' +
      run.parts.map((id, i) => { const c = storyCard(id), past = run.passed(id); return '<button data-r="' + id + '" class="' + (past ? 'past' : '') + '"><em>' + (past ? '✓' : i + 1) + '</em><span><b>' + esc(i ? c.name : 'Prologue: ' + MISSIONS[id].name) + '</b><small>' + esc(c.place) + '</small></span>' + (id === at ? '<i class="tag">YOU ARE HERE</i>' : '') + '</button>'; }).join('') +
      '</div><button class="primary go" id="cgGo"></button><button class="go' + (at ? '' : ' hidden') + '" id="cgRe" style="margin-top:8px">START OVER FROM PART 1</button>');
    const paint = () => { all('.cgR button').forEach((b) => b.classList.toggle('on', b.dataset.r === pick)); $('#cgGo').textContent = pick === at ? 'CONTINUE PART ' + run.number(pick) : pick === firstPart ? 'START FROM THE BEGINNING' : 'START FROM PART ' + run.number(pick); };
    all('.cgR button').forEach((b) => b.addEventListener('click', () => { sfx.select(); pick = b.dataset.r; paint(); }));
    let sure = false;
    $('#cgGo').addEventListener('click', () => { sfx.turn(); close({ part: pick, fresh: false }); });
    $('#cgRe').addEventListener('click', () => { if (!sure) { sure = true; sfx.select(); $('#cgRe').textContent = 'TAP AGAIN TO START OVER'; return; } sfx.turn(); close({ part: firstPart, fresh: true }); });
    paint(); return p;
  }
  // Between two parts. Resolves true = go on, false = stop here for now.
  function runPart(id, { n, of, next }, run, unlocked = '') {
    const o = storyCard(id), d = MISSIONS[id], c = next && storyCard(next);
    const p = open('<div id="cgDone"><div class="logo-kicker">' + (next ? 'PART ' + n + ' OF ' + of + ' DONE' : 'THE END') + '</div><div class="logo">' + esc((next ? (n === 1 ? d.name : o.name) : run.def.name).toUpperCase()) + '</div><img alt="" src="' + o.img + '">' + (next ? '' : '<p class="nt"><b>' + esc(run.def.end) + '</b></p>') + (unlocked ? '<p class="nt">' + unlocked + '</p>' : '') +
      (d.part ? '<p class="nt">' + esc(d.part) + ' For now the story goes on right after that fight.</p>' : '') + (d.coda ? '<p class="nt"><i>' + esc(d.coda) + '</i></p>' : '') + '</div><button class="primary go" id="cgGo">' + (next ? 'NEXT: ' + esc(c.name.toUpperCase()) : 'BACK TO THE MENU') + '</button>' + (next ? '<button class="go" id="cgRe" style="margin-top:8px">STOP HERE FOR NOW</button>' : ''));
    $('#cgGo').addEventListener('click', () => { sfx.select(); close(!!next); });
    if (next) $('#cgRe').addEventListener('click', () => { sfx.deselect(); close(false); });
    return p;
  }

  function complete(id, { first, origin, held }) {
    const o = storyCard(id);
    if (o.chapter && STORY_BATTLES[id] && STORY_BATTLES[id].end) {   // v2.88 a mission you finish by losing: say plainly that it counts
      const e = STORY_BATTLES[id].end, p = open('<div id="cgDone"><div class="logo-kicker">' + esc(e.kicker) + '</div><div class="logo">' + esc(e.title) + '</div><img alt="" src="' + o.img + '"><p class="nt">' + (held ? '<b>' + esc(e.held(held)) + '</b><br>' : '') + esc(e.note) + '</p>' + (MISSIONS[id].coda ? '<p class="nt"><i>' + esc(MISSIONS[id].coda) + '</i></p>' : '') + '</div><button class="primary go" id="cgGo">CONTINUE</button>');
      $('#cgGo').addEventListener('click', () => { sfx.select(); close(true); }); return p;
    }
    if (o.chapter) {
      const p = open('<div id="cgDone"><div class="logo-kicker">' + (MISSIONS[id].part ? 'TO BE CONTINUED' : 'CHAPTER COMPLETE') + '</div><div class="logo">' + esc(o.name.toUpperCase()) + '</div><img alt="" src="' + o.img + '">' + (MISSIONS[id].part ? '<p class="nt">' + esc(MISSIONS[id].part) + '</p>' : '') + (MISSIONS[id].coda ? '<p class="nt"><i>' + esc(MISSIONS[id].coda) + '</i></p>' : '') + '</div><button class="primary go" id="cgGo">CONTINUE</button>');
      $('#cgGo').addEventListener('click', () => { sfx.select(); close(true); }); return p;
    }
    const p = open('<div id="cgDone"><div class="logo-kicker">' + (MISSIONS[id].part ? 'TO BE CONTINUED' : 'PROLOGUE COMPLETE') + '</div><div class="logo">' + esc(MISSIONS[id].name.toUpperCase()) + '</div><img alt="" src="' + o.img + '"><p class="nt">' +
      (MISSIONS[id].part ? esc(MISSIONS[id].part) : first ? '<b>' + esc(cmdName(MISSIONS[id].base)) + '</b> can now lead you in Story mode.' + (MISSIONS[id].recruit ? '<br><b>' + esc(CONFIG.monsters[MISSIONS[id].recruit].name) + '</b> joins your Story team (EDIT TEAM).' : '') : 'Played again.') + (origin ? '<br>This is your origin: the later episodes will remember it.' : '') + '</p>' + (MISSIONS[id].coda ? '<p class="nt"><i>' + esc(MISSIONS[id].coda) + '</i></p>' : '') + '</div><button class="primary go" id="cgGo">CONTINUE</button>');
    $('#cgGo').addEventListener('click', () => { sfx.select(); close(true); });
    return p;
  }
  return { origins, squad, lock, complete, storyRun, runPart, get open() { return !ov.classList.contains('hidden'); }, el: ov };
}
