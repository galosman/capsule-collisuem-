// How a crit looks (v2.254, Justin 2026-12-31: "a split-second camera punch-in, a sharp voice bark ... so a lucky streak feels electric rather
// than just a slightly bigger yellow number"). Rules and numbers of the bonus: STREAK in multiHit.js. Here: STEPS = what the 1st, 2nd and
// 3rd crit of ONE attack do on screen; `n` = which crit of the attack it is (1 for everybody who hits once).
//   punch: how far the camera jumps toward the victim (0.1 = a tenth of the way), roll: how much it tilts, stop: freeze in ms (main.js hitStop)
import { pace } from './pace.js';

export const STEPS = [
  { punch: 0.16, roll: 0, stop: 70, kick: 0.3, size: 1.35, color: '#ffd75a', word: 'CRIT', bits: 42 },
  { punch: 0.3, roll: 0.03, stop: 100, kick: 0.45, size: 1.45, color: '#ff9a2e', word: 'CRIT ×2', bits: 60 },
  { punch: 0.4, roll: -0.05, stop: 140, kick: 0.6, size: 1.55, color: '#ff4a36', word: 'CRIT ×3', bits: 80 }
];
export const IN = 50, OUT = 230;   // ms: the jump in, the glide back (the freeze is held in between)
export const stepOf = (ev) => (ev.crit ? STEPS[Math.min(STEPS.length, ev.streak || 1) - 1] : null);
// 0..1: how far in the camera is, `t` ms after the blow, with a freeze of `stop` ms.
export function punchAt(t, stop) {
  if (t < 0 || t >= IN + stop + OUT) return 0;
  if (t < IN) return 1 - (1 - t / IN) ** 2;
  const k = Math.max(0, (t - IN - stop) / OUT); return (1 - k) ** 2 * (1 + 2 * k);
}

const CSS = `#critOv{position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;overflow:hidden;box-shadow:inset 0 0 70px -8px var(--cc)}
#critOv::before{content:'';position:absolute;inset:-20%;background:repeating-conic-gradient(from 3deg at 50% 50%,transparent 0deg 4.6deg,#fff 5.2deg 6deg,transparent 6.5deg 10.6deg,var(--cc) 11.4deg 13deg,transparent 13.6deg 17deg);
-webkit-mask-image:radial-gradient(ellipse at 50% 50%,transparent 34%,#000 62%);mask-image:radial-gradient(ellipse at 50% 50%,transparent 34%,#000 62%)}`;

export function createCritShow({ calm }) {
  let now = null, ov = null; const pos = { x: 0, y: 0, z: 0 }, q = [0, 0, 0, 1]; let moved = false;
  function lines(step) {   // speed lines at the edges of the screen, from the second crit on
    if (!ov) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); ov = document.createElement('div'); ov.id = 'critOv'; document.body.append(ov); }
    ov.style.setProperty('--cc', step.color);
    if (ov.animate) ov.animate([{ opacity: 0.9, transform: 'scale(1.12)' }, { opacity: 0.75, transform: 'scale(1)', offset: 0.45 }, { opacity: 0, transform: 'scale(1.04)' }], { duration: (IN + step.stop + OUT) / pace(), easing: 'ease-out' });
  }
  return {
    // A crit lands at `at` (world position).
    hit(ev, at) {
      const step = stepOf(ev); if (!step || calm()) return;
      now = { t0: performance.now(), at: { x: at.x, y: at.y + 0.8, z: at.z }, step }; if (ev.streak > 1) lines(step);
    },
    // Right before the render the camera jumps in, right after it stands where it was: nobody else has to know.
    apply(camera) {
      if (!now) return; const s = now.step, k = punchAt((performance.now() - now.t0) * pace(), s.stop);
      if (!k) { if (performance.now() > now.t0) now = null; return; }
      const p = camera.position, c = camera.quaternion; Object.assign(pos, { x: p.x, y: p.y, z: p.z }); c.toArray(q); moved = true;
      p.set(p.x + (now.at.x - p.x) * s.punch * k, p.y + (now.at.y - p.y) * s.punch * k, p.z + (now.at.z - p.z) * s.punch * k); if (s.roll) camera.rotateZ(s.roll * k);
    },
    restore(camera) { if (!moved) return; moved = false; camera.position.set(pos.x, pos.y, pos.z); camera.quaternion.fromArray(q); },
    get on() { return now ? now.step.word : ''; }
  };
}
