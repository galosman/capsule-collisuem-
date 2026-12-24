// Graphics quality (v2.125, Justin: "controls and quality option would help"). Settings: 'auto' (default) | 'high' | 'low'.
// HIGH is the full picture, exactly as before. LOW draws fewer pixels, without shadows and without blurred panels.
// AUTO starts at the full picture and only steps down while the game really runs slowly; it climbs back up later.
// Pure (no DOM, no Three.js): main.js measures the frames, applies the level and paints the buttons.

export const QUALITY_MODES = ['auto', 'high', 'low'];
// scale = share of the screen's own sharpness (capped at 2x), shadow = moving shadows, lite = no blur behind panels
export const LEVELS = [
  { name: 'HIGH', scale: 1, shadow: true, lite: false },
  { name: 'MEDIUM', scale: 0.8, shadow: true, lite: true },
  { name: 'MEDIUM', scale: 0.75, shadow: false, lite: true },
  { name: 'LOW', scale: 0.6, shadow: false, lite: true }
];
export const LOWEST = LEVELS.length - 1;
export const ratioFor = (level, dpr) => Math.min(dpr || 1, 2) * LEVELS[level].scale;

// Milliseconds per picture. slow = under about 40 a second, crawl = under 18, smooth = good enough to try more.
export const TUNE = { slow: 25, crawl: 55, smooth: 19, window: 1500, least: 8, settle: 700, up: 25000, upMax: 400000, helps: 0.88, rest: 60000 };

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

// push(ms, now) with every picture's time; returns the level to use. The median ignores single hiccups (loading, shader work).
export function createTuner(t = TUNE) {
  let level = 0, buf = [], since = null, from = null, good = 0, up = t.up, upAt = -Infinity, restUntil = -Infinity, rest = t.rest;
  const go = (l, now) => { level = l; buf = []; since = now + t.settle; good = 0; };
  return {
    get level() { return level; },
    push(ms, now) {
      if (since === null) since = now + t.settle;
      if (now < since) return level;
      buf.push(ms);
      if (now - since < t.window || buf.length < t.least) return level;
      const m = median(buf), span = now - since; buf = []; since = now;
      if (m > t.slow) {
        good = 0;
        if (now - upAt < 8000) { up = Math.min(t.upMax, up * 2); upAt = -Infinity; }   // the step up was too much: wait longer before the next try
        if (level < LOWEST) {
          if (now < restUntil) return level;
          if (!from) from = { level, ms: m };
          go(m > t.crawl ? LOWEST : level + 1, now);
        } else if (from) {
          // Lowest and still slow. If it hardly helped, the graphics aren't what's slow (a phone in Low Power Mode shows
          // 30 pictures a second whatever we do): give the good picture back and leave it alone for a while.
          if (m > from.ms * t.helps) { restUntil = now + rest; rest *= 5; go(from.level, now); }
          from = null;
        }
        return level;
      }
      from = null;
      good = m < t.smooth ? good + span : 0;
      if (level > 0 && good >= up) { upAt = now; go(level - 1, now); }
      return level;
    }
  };
}
