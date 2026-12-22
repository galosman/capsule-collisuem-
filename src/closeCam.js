// Capsule Coliseum — framing maths for the close battle camera (v2.61). Pure: no DOM, no Three.js.
// The camera orbits a point T on the ground at distance d; `theta`/`phi` are the orbit angles (phi from straight up).

// Distance that makes one tile (world size `ts`) `px` pixels wide at the centre of the view.
export function distForTile(px, ts, tanH, H) { return ts * H / (2 * tanH * px); }

// How wide a tile should look when nothing asks for more room: a bit over 4 tiles across the free area, whatever the
// board size. `free` = the part of the screen the HUD leaves open.
export function closeTilePx(free) { return Math.max(44, Math.min(free.w / 4.3, free.h / 4.3)); }

// Smallest move that puts every point {x, y, z} inside a `free.w` x `free.h` pixel window: returns the ground
// point to look at and the distance, never closer than `base` nor farther than `max`. `bias` (0-1) then slides the
// view toward the board centre (0, 0) as far as the points allow, so a corner squad looks out over the field.
export function framePoints(pts, { theta, phi, tanH, H, free, base, max, bias = 0 }) {
  const st = Math.sin(theta), ct = Math.cos(theta), sp = Math.sin(phi), cp = Math.max(0.2, Math.cos(phi));
  const o = [st * sp, cp, ct * sp], r = [ct, 0, -st], u = [-st * cp, sp, -ct * cp];
  const dot = (p, a, T) => (p.x - T.x) * a[0] + p.y * a[1] + (p.z - T.z) * a[2];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const T = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; let d = base;
  for (let i = 0; i < 14; i++) {
    let l = Infinity, R = -Infinity, b = Infinity, t = -Infinity;
    for (const p of pts) {
      const k = H / (2 * tanH * Math.max(1, d - dot(p, o, T))), sx = dot(p, r, T) * k, sy = dot(p, u, T) * k;
      l = Math.min(l, sx); R = Math.max(R, sx); b = Math.min(b, sy); t = Math.max(t, sy);
    }
    const w = 2 * d * tanH / H, cx = (l + R) / 2 * w, cy = (b + t) / 2 * w / cp;
    T.x += r[0] * cx - st * cy; T.z += r[2] * cx - ct * cy;
    d = Math.max(base, Math.min(max, d * Math.max((R - l) / free.w, (t - b) / free.h)));
  }
  if (bias > 0) {
    const fits = (Q) => pts.every((p) => { const k = H / (2 * tanH * Math.max(1, d - dot(p, o, Q))); return Math.abs(dot(p, r, Q) * k) <= free.w / 2 + 1 && Math.abs(dot(p, u, Q) * k) <= free.h / 2 + 1; });
    // up the screen first, then sideways, each as far as it goes
    for (const [ax, az] of [[-st, -ct], [ct, -st]]) {
      const len = -(T.x * ax + T.z * az), at = (t) => ({ x: T.x + ax * len * t, z: T.z + az * len * t });
      if (!fits(T)) break;
      let lo = 0, hi = 1;
      if (fits(at(1))) lo = 1; else for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (fits(at(m))) lo = m; else hi = m; }
      const q = at(lo * bias); T.x = q.x; T.z = q.z;
    }
  }
  return { x: T.x, z: T.z, d };
}
