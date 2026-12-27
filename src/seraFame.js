// Seraphina is famous (Justin, 2026-12-27: "sera is damn near famous at this point ... people bump into her and ask is it true
// she cleans quotas?"). In a zone with `fans: FANS` you walk as her whenever she leads your Story team, and passers-by who
// come close speak up. People with a name have their own `sera` lines (hubZones.js). ALL words are placeholders by Claude.
// Keep a line under 44 letters, it has to fit on a phone in one row.
export const FANS = [
  'Is it true? You cleanse Quotas?', 'Oh! Sorry. Wait. Are you HER?', 'That’s her. That’s the Art Cleanser.', 'My brother has one. Could you… look at him?',
  'She’s shorter than I thought.', 'Don’t stare. Okay, stare a little.', 'You bumped into me! I’m never washing this.', 'Would you sign my Quota notice?', 'Did it hurt, when you took it off them?', 'Act normal. Act NORMAL.'
];

// Who speaks up when (pure). list = the crowd, me = where you stand. Gives { p, text } or null.
export function fanTalk(lines, rnd = Math.random) {
  let bag = [], now = null, until = 0, quiet = 1;
  return (t, list, me) => {
    if (now && t < until && Math.hypot(now.p.x - me.x, now.p.z - me.z) < 4) return now;
    if (now) { now = null; quiet = t + 1.5 + rnd() * 2.5; }
    if (t < quiet) return null;
    let p = null, d = 2.2; for (const q of list) { const e = Math.hypot(q.x - me.x, q.z - me.z); if (q.a > 0.9 && e < d) { d = e; p = q; } }
    if (!p) return null;
    if (!bag.length) bag = [...lines];
    now = { p, text: bag.splice(Math.floor(rnd() * bag.length), 1)[0] }; until = t + 1.6 + now.text.length * 0.05; return now;
  };
}
