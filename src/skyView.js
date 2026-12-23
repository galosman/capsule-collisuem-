// Capsule Coliseum — the sky view while you aim a ULT (v2.101, Justin: "isn't smooth enough, being able to zoom in would
// help"). Pure maths: no DOM, no Three.js. A pose is {x, y, z, d, th, ph}: the point looked at, the distance, and the orbit
// angles (ph from straight up). The camera swings from any pose into the sky pose on one curve, so it never twists or
// jumps; pinch / wheel / right stick then change `zoom` and `pan`, which the view follows softly.
export const SKY = { ms: 720, tilt: 0.05, follow: 13, frame: 7 };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (k) => k * k * k * (k * (k * 6 - 15) + 10);

export function mixPose(a, b, k) {
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), d: lerp(a.d, b.d, k), th: a.th + wrap(b.th - a.th) * k, ph: lerp(a.ph, b.ph, k) };
}

// goal = the frame the game picks {x, z, d}; full = distance that shows the whole board; near = closest allowed distance;
// half = half the board. wpp(d) = world units per screen pixel at distance d.
export function createSky() {
  let from = null, t = 0, g = null, lim = null, zoom = 1, px = 0, pz = 0, cur = null;
  const range = () => [Math.min(1, g.d / lim.full), Math.max(1, g.d / lim.near)];
  // how far the view may slide: nowhere while the whole board shows, to the edge tiles when zoomed in
  const hold = () => {
    const [a, b] = range(); zoom = clamp(zoom, a, b);
    const room = lim.half * Math.max(0, 1 - g.d / zoom / lim.full), rx = Math.max(room, Math.abs(g.x)), rz = Math.max(room, Math.abs(g.z));
    px = clamp(g.x + px, -rx, rx) - g.x; pz = clamp(g.z + pz, -rz, rz) - g.z;
  };
  return {
    get on() { return !!cur; }, get zoom() { return zoom; }, get settled() { return !!cur && t >= 1; }, get pose() { return cur; }, get want() { return cur && { x: g.x + px, z: g.z + pz, d: g.d / zoom }; },
    start(pose) { from = pose; t = 0; g = null; zoom = 1; px = pz = 0; cur = { ...pose }; this.v = null; },
    stop() { cur = null; },
    // One frame. Returns the pose to draw.
    step(dt, goal, limits) {
      if (!lim || !g || zoom <= 1.02) lim = limits;
      if (!g) g = { ...goal }; else if (zoom <= 1.02) {   // zoomed in by hand: the distance stays yours
        const k = 1 - Math.exp(-dt * SKY.frame); g.x = lerp(g.x, goal.x, k); g.z = lerp(g.z, goal.z, k); g.d = lerp(g.d, goal.d, k); }
      hold();
      const w = { x: g.x + px, z: g.z + pz, d: g.d / zoom }, k = 1 - Math.exp(-dt * SKY.follow);
      if (!this.v) this.v = { ...w }; else for (const q of ['x', 'z', 'd']) this.v[q] = lerp(this.v[q], w[q], k);
      t = Math.min(1, t + Math.min(dt, 0.05) * 1000 / SKY.ms);
      cur = mixPose(from, { x: this.v.x, y: 0, z: this.v.z, d: this.v.d, th: 0, ph: SKY.tilt }, smooth(t));
      return cur;
    },
    // Slide by world units / zoom by a factor around a point (mx, mz in pixels from the middle of the view).
    slide(dx, dz) { if (g) { px += dx; pz += dz; hold(); } },
    zoomBy(f, mx = 0, mz = 0, wpp = () => 0) {
      if (!g) return;
      const d0 = g.d / zoom, [a, b] = range(); zoom = clamp(zoom * f, a, b); const d1 = g.d / zoom, s = wpp(d0) - wpp(d1);
      px += mx * s; pz += mz * s; hold();
    }
  };
}
