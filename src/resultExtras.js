// Capsule Coliseum: two small lines on the result screen: the bonus goal (goals.js) and the best play (bestPlay.js).
import { goalText } from './goals.js';
import { starsNote } from './streak.js';

const css = `
#resultExtras{display:flex;flex-direction:column;gap:8px;max-width:380px;margin:0 auto 12px}#resultExtras.hidden{display:none}
#resultExtras>div{display:flex;gap:11px;align-items:center;text-align:left;padding:9px 12px;border-radius:12px;background:#0b1527;border:1px solid #2a4468}
#resultExtras img{flex:none;width:50px;height:50px;object-fit:cover;object-position:top;border-radius:10px;border:2px solid #e5b85b;background:#12233c;box-sizing:border-box}
#resultExtras .st{flex:none;width:50px;text-align:center;font-size:26px;line-height:1}
#resultExtras small{display:block;font-size:10px;letter-spacing:.14em;font-weight:900;color:#e5b85b}#resultExtras b{display:block;font-size:14px;line-height:1.3;color:#fff}#resultExtras span{display:block;font-size:12px;line-height:1.35;color:#b9c8dd}
#resultExtras .miss{opacity:.75}`;
export function initResultExtras() {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'resultExtras'; box.className = 'hidden'; document.getElementById('resultXp').before(box);
  const row = (cls, icon, kick, head, line) => { const d = document.createElement('div'), t = document.createElement('div'); d.className = cls; for (const [tag, x] of [['small', kick], ['b', head], ['span', line]]) if (x) { const e = document.createElement(tag); e.textContent = x; t.appendChild(e); } d.append(icon, t); box.appendChild(d); };
  // goal: { goal, met, paid: this one counts, stars } | null; best: { name, text, img } | null
  return function paint(goal, best) {
    box.innerHTML = ''; box.classList.toggle('hidden', !goal && !best);
    if (goal) {
      const s = document.createElement('div'); s.className = 'st'; s.textContent = goal.met ? '⭐' : '☆'; const t = goalText(goal.goal);
      row('goal' + (goal.met ? '' : ' miss'), s, goal.met ? 'BONUS GOAL DONE' : 'BONUS GOAL MISSED', t[0].toUpperCase() + t.slice(1) + '.', goal.met && goal.paid ? starsNote(goal.stars) : '');
    }
    if (best) { const i = document.createElement('img'); i.alt = ''; i.src = best.img; row('best', i, 'BEST PLAY', best.name, best.text); }
  };
}
