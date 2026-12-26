// In-battle dialog (v2.57, Justin: "very smooth small dialog between commanders and capsules, especially if they have a
// connection, be very considerate of clutter"). The words are in dialogLines.js; this file decides when and draws them.
//  - createDirector: pure (tests/chatter.test.mjs). note(kind, subject, side, now) → an exchange or null.
//  - initChatter: ONE small bubble over the speaker's head. Never blocks a tap, never pauses the fight.
// Clutter rules: one bubble at a time, a quiet gap after each exchange, at most MAX per match, no line twice, silent
// while the player aims, during cut-ins / finishes / timing prompts, and off entirely with ⚙ Character dialog.
import { PAIRS, LEADERS, VOICES } from './dialogLines.js';

export const RULES = {
  max: 10, gap: 9000, fallGap: 2500,
  bond: { start: 1, ko: 0.7, hurt: 0.9, fall: 1, help: 0.7, ult: 0.85 },   // chance for connected characters
  plain: { start: 1, ko: 0.3, hurt: 0.4, fall: 0.6 }                        // chance for everyone else
};
const index = new Map();
for (const [k, v] of Object.entries(PAIRS)) { const [a, b] = k.split('+'); index.set(a + '+' + b, v); index.set(b + '+' + a, v); }
export const pairOf = (a, b) => index.get(a + '+' + b) || null;
export const parseLine = (l) => { const i = l.indexOf(':'); return { who: l.slice(0, i), text: l.slice(i + 1).trim() }; };
export const lineMs = (text) => Math.max(1500, Math.min(3000, 950 + text.length * 42));

// side = everyone on the player's side who can speak: [{ id, who, name, leader }], the subject included unless fallen.
export function createDirector(rng = Math.random) {
  let count = 0, quietUntil = 0, used = new Set(), last = [];   // `last` outlives a match so rematches open differently
  const any = (a) => a[Math.floor(rng() * a.length)];
  const fresh = (list, textOf) => { const f = list.filter((e) => !used.has(textOf(e))), g = f.filter((e) => !last.includes(textOf(e))); return g.length ? g : f; };
  const exText = (e) => (Array.isArray(e) ? e[0] : e);

  function bonded(kind, subject, side) {
    const out = [];
    const add = (other, subj) => {
      const p = pairOf(other.who, subj.who); if (!p || !p[kind]) return;
      for (const e of p[kind]) if (parseLine(e[0]).who === other.who) out.push({ e, cast: { [other.who]: other.id, [subj.who]: subj.id } });
    };
    if (kind === 'start') { for (const a of side) for (const b of side) if (a !== b) add(a, b); }
    else for (const o of side) if (o.who !== subject.who) add(o, subject);
    const f = fresh(out, (o) => o.e[0]); if (!f.length) return null;
    const pick = any(f);
    return { bond: true, key: pick.e[0], lines: pick.e.map(parseLine).map((l) => ({ id: pick.cast[l.who], text: l.text })) };
  }
  function plain(kind, subject, side) {
    const lead = side.find((s) => s.leader), L = lead && LEADERS[lead.who];
    const voiced = kind === 'start' ? side.filter((s) => s !== lead && VOICES[s.who]) : [];
    const subj = kind === 'start' ? (voiced.length ? any(voiced) : null) : subject;
    if (!subj) return null;
    const opts = [];
    if (L && L[kind] && subj.who !== lead.who) for (const t of L[kind]) opts.push({ key: t, lines: [{ id: lead.id, text: t.replace('{name}', subj.name) }] });
    const V = VOICES[subj.who];
    if (kind === 'ko' && V && V.ko) for (const t of V.ko) opts.push({ key: subj.who + t, lines: [{ id: subj.id, text: t }] });
    const f = fresh(opts, (o) => o.key); if (!f.length) return null;
    const pick = any(f);
    if (kind === 'start' && V && V.start) pick.lines.push({ id: subj.id, text: any(V.start) });
    return pick;
  }
  return {
    reset() { count = 0; quietUntil = 0; used = new Set(); },
    note(kind, subject, side, now) {
      if (count >= RULES.max) return null;
      for (const fn of [bonded, plain]) {
        const odds = (fn === bonded ? RULES.bond : RULES.plain)[kind];
        // a connected character falling may break the quiet gap; nothing else does
        const early = kind === 'fall' && fn === bonded ? RULES.gap - RULES.fallGap : 0;
        if (!odds || now < quietUntil - early) continue;
        const x = fn(kind, subject, side); if (!x) continue;
        if (rng() >= odds) return null;
        count++; used.add(x.key); last.push(x.key); if (last.length > 12) last.shift();
        quietUntil = now + x.lines.reduce((a, l) => a + lineMs(l.text), 0) + RULES.gap;
        return x;
      }
      return null;
    }
  };
}

const CSS = `
#say{position:fixed;left:0;top:0;z-index:5;max-width:min(230px,62vw);display:flex;align-items:center;gap:7px;padding:4px 10px 4px 4px;border-radius:15px;pointer-events:none;
  background:#0b1424e6;border:1px solid #ffffff2e;color:#f2f7ff;box-shadow:0 3px 12px #0007;font:700 12.5px/1.22 system-ui,-apple-system,sans-serif;visibility:hidden;will-change:transform}
#say .in{display:contents}
#say img{flex:none;width:26px;height:26px;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#22314a}
#say b{display:block;font-size:9px;letter-spacing:.09em;font-weight:900;opacity:.68;margin-bottom:1px;text-transform:uppercase}
#say i{opacity:.85}
#say::after{content:'';position:absolute;left:var(--tail,50%);bottom:-5px;width:9px;height:9px;margin-left:-5px;background:inherit;border:solid #ffffff2e;border-width:0 1px 1px 0;transform:rotate(45deg)}
#say.far::after{display:none}
html.ink #say{background:#f6eedd;border:1.5px solid #1b1814;color:#1b1814;box-shadow:1px 2px 0 #1b181440}
html.ink #say::after{border-color:#1b1814;border-width:0 1.5px 1.5px 0}
@media (min-width:1600px) and (min-height:900px){#say{font-size:17px;max-width:330px;border-radius:20px}#say img{width:36px;height:36px}#say b{font-size:11.5px}}
`;
// The bubble slides out of the way of these (top pieces push it down, the rest push it up).
const TOP = ['topbar', 'ticker', 'rivalChip', 'btnDevWin'], BOTTOM = ['card', 'hint', 'preview', 'dock', 'ultPanel', 'jumpBar', 'ultBtn', 'subBtn', 'subPanel', 'jumpBtn', 'btnDanger', 'btnAuto'];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// deps: onLine(id, text) (a line was just spoken), enabled(), blocked() (don't show now), speaker(id) → { name, img, x, y, seen } in screen pixels or null when gone
export function initChatter({ enabled, blocked, speaker, onLine = null, reduced = false, rng = () => Math.random() }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'say'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
  const dir = createDirector(rng), history = [];
  let wait = null, talk = null, box = { w: 0, h: 0 }, walls = [], wallsAt = 0, alpha = 0;

  function paint(line, s) {
    const snd = line.text[0] === '*', t = snd ? line.text.slice(1).trim() : line.text;
    el.innerHTML = (s.img ? '<img alt="" src="' + esc(s.img) + '">' : '') + '<span><b>' + esc(s.name) + '</b>' + (snd ? '<i>' + esc(t) + '</i>' : esc(t)) + '</span>';
    box = { w: el.offsetWidth, h: el.offsetHeight }; wallsAt = 0;
  }
  function next(now) {
    const line = talk.lines.shift(), s = line && speaker(line.id);
    if (!s) { talk = null; return; }
    paint(line, s); history.push(s.name + ': ' + line.text); if (history.length > 40) history.shift();
    if (onLine) onLine(line.id, line.text);   // the battle log keeps it
    talk.id = line.id; talk.text = line.text; talk.from = now; talk.till = now + lineMs(line.text); talk.pos = null;
  }
  const stop = () => { wait = talk = null; alpha = 0; el.style.visibility = 'hidden'; };
  function measure(now) {
    if (now < wallsAt) return; wallsAt = now + 250; walls = [];
    for (const [ids, up] of [[TOP, false], [BOTTOM, true]]) for (const id of ids) {
      const e = document.getElementById(id), r = e && e.getBoundingClientRect();
      if (r && r.width && r.height && getComputedStyle(e).visibility !== 'hidden') walls.push({ l: r.left, r: r.right, t: r.top, b: r.bottom, up });
    }
  }
  function place(s, now) {
    measure(now);
    const W = innerWidth, H = innerHeight, m = 8;
    let x = Math.max(m, Math.min(W - box.w - m, s.x - box.w / 2)), y = Math.max(m, Math.min(H - box.h - m, s.y - box.h - 9));
    for (const w of walls) if (x < w.r + 4 && x + box.w > w.l - 4 && y < w.b + 6 && y + box.h > w.t - 6) y = w.up ? w.t - box.h - 7 : w.b + 7;
    const far = !s.seen || Math.abs(y + box.h + 9 - s.y) > 30;
    el.classList.toggle('far', far);
    if (!far) el.style.setProperty('--tail', Math.max(16, Math.min(box.w - 16, s.x - x)) + 'px');
    // glide after a moving speaker instead of jittering with every step
    const p = talk.pos; talk.pos = p ? { x: p.x + (x - p.x) * 0.3, y: p.y + (y - p.y) * 0.3 } : { x, y };
    const k = reduced ? 1 : alpha;
    el.style.transform = 'translate3d(' + talk.pos.x.toFixed(1) + 'px,' + (talk.pos.y + (1 - k) * 7).toFixed(1) + 'px,0) scale(' + (0.94 + 0.06 * k).toFixed(3) + ')';
  }
  return {
    reset() { dir.reset(); stop(); },
    stop, history,
    get talking() { return talk ? { id: talk.id, text: talk.text } : null; },
    // Something happened: maybe someone has a line for it. Kept for up to 3 s while a cut-in or prompt is on screen.
    note(kind, subject, side) {
      if (!enabled() || talk || wait) return false;
      const now = performance.now(), x = dir.note(kind, subject, side, now);
      if (x) wait = { lines: x.lines.slice(), from: now + 450, until: now + 3500 };
      return !!x;
    },
    // Lines that belong to one moment of a story fight: said for sure, as soon as nothing covers the board.
    tell(lines) { if (!enabled()) return; stop(); const now = performance.now(); wait = { lines: lines.slice(), from: now + 450, until: now + 12000 }; },
    // Every frame. Costs nothing while nobody talks.
    update(dt) {
      if (!talk && !wait) return;
      const now = performance.now();
      if (!enabled()) { stop(); return; }
      const off = blocked();
      if (!talk) {
        if (off) { if (now > wait.until) wait = null; return; }
        if (now < wait.from) return;   // let the damage number read first
        talk = { lines: wait.lines }; wait = null; next(now); if (!talk) return;
      }
      if (off) { stop(); return; }
      const s = speaker(talk.id);
      if (now > talk.till || !s) { alpha = Math.max(0, alpha - dt / 0.16); if (!alpha) { next(now); if (!talk) { stop(); return; } } }
      else alpha = Math.min(1, alpha + dt / 0.16);
      const at = speaker(talk.id); if (at) place(at, now);
      el.style.opacity = alpha.toFixed(2); el.style.visibility = alpha > 0 ? 'visible' : 'hidden';
    }
  };
}
