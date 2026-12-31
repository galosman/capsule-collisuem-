// Arrow Reign on screen (rules: arrowReign.js): the marked tiles, two draw calls at most (red = theirs, get out; blue = yours), and the arrows themselves.
import { THREE, TS, world } from './models.js';

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; };
// Three arrows pointing down, so the sign reads without its colour.
const mark = (fill, line) => canvas(128, 128, (g) => {
  g.fillStyle = fill; g.fillRect(4, 4, 120, 120); g.strokeStyle = line; g.lineWidth = 7; g.setLineDash([22, 12]); g.strokeRect(9, 9, 110, 110); g.setLineDash([]);
  for (const [col, w] of [['rgba(10,6,14,.85)', 15], ['#ffffff', 7]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (const [x, y] of [[38, 26], [64, 40], [90, 26]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 52); g.moveTo(x - 11, y + 39); g.lineTo(x, y + 53); g.lineTo(x + 11, y + 39); g.stroke(); } }
});
const arrow = () => canvas(32, 256, (g) => {   // tip at the bottom
  g.lineJoin = 'round'; g.fillStyle = '#5a4030'; g.fillRect(13, 14, 6, 214); g.strokeStyle = '#120c10'; g.lineWidth = 3; g.strokeRect(12, 14, 8, 214);
  g.fillStyle = '#a02838'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16, 24 + i * 16); g.lineTo(2, 8 + i * 16); g.lineTo(2, 28 + i * 16); g.lineTo(16, 44 + i * 16); g.lineTo(30, 28 + i * 16); g.lineTo(30, 8 + i * 16); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = '#d8dce4'; g.beginPath(); g.moveTo(16, 254); g.lineTo(4, 214); g.lineTo(16, 222); g.lineTo(28, 214); g.closePath(); g.fill(); g.stroke();
});

export function createReignLook(scene) {
  const group = new THREE.Group(); scene.add(group); let shown = '', list = [], lap = [], tex = null, texA = null;
  const wipe = () => { for (const m of group.children) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } group.clear(); };
  return {
    // list = rains(state). Called when somebody calls the arrows, when they have landed, and by frame() while nothing else plays.
    // over = the tiles a boss shows for his own attack (state.tell): both land there, so theirs is drawn smaller on top of the purple (v2.260).
    sync(l, over = []) {
      const k = l.map((r) => r.by + ':' + r.x + ',' + r.z).join('|') + (l.length ? '/' + over.map((t) => t.x + ',' + t.z).join(' ') : ''); list = l; lap = over; if (k === shown) return; shown = k; wipe(); if (!l.length) return;
      tex = tex || { enemy: mark('rgba(214,22,40,.62)', '#ffd0c8'), player: mark('rgba(38,104,190,.55)', '#cfe6ff') };
      for (const team of ['player', 'enemy']) {
        const tiles = [...new Map(l.filter((r) => r.team === team).flatMap((r) => r.tiles).map((t) => [t.x + ',' + t.z, t])).values()]; if (!tiles.length) continue;
        const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(TS - 0.05, TS - 0.05).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex[team], transparent: true, depthWrite: false, toneMapped: false }), tiles.length), M = new THREE.Matrix4();
        tiles.forEach((t, i) => { const p = world(t.x, t.z), both = team === 'enemy' && over.some((q) => q.x === t.x && q.z === t.z), k = both ? 0.66 : 1; m.setMatrixAt(i, M.makeScale(k, 1, k).setPosition(p.x, p.y + (both ? 0.12 : team === 'enemy' ? 0.082 : 0.078), p.z)); }); m.renderOrder = over.length ? 4 : 2; m.frustumCulled = false; m.userData.team = team; group.add(m);
      }
    },
    // While something plays, only a caster who falls takes his marks away.
    keep(alive) { if (list.some((r) => !alive(r.by))) this.sync(list.filter((r) => alive(r.by)), lap); },
    aims: (id) => list.some((r) => r.by === id),
    frame(T) { for (const m of group.children) m.material.opacity = 0.84 + 0.16 * Math.sin(T * 4); },
    // The volley: an item for fx.add. They come in at a slant, stick in the ground and fade.
    volley(tiles, per = 7) {
      texA = texA || arrow(); const n = tiles.length * per, L = 0.95, geo = new THREE.BufferGeometry(), w = 0.06;
      geo.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w, L, 0, -w, L, 0, 0, 0, -w, 0, 0, w, 0, L, w, 0, L, -w], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
      const mat = new THREE.MeshBasicMaterial({ map: texA, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
      const a = Array.from({ length: n }, (_, i) => { const p = world(tiles[i % tiles.length].x, tiles[i % tiles.length].z); return { x: p.x + (Math.random() - 0.5) * TS * 0.85, y: p.y, z: p.z + (Math.random() - 0.5) * TS * 0.85, at: Math.random() * 0.5, tilt: 0.24 + Math.random() * 0.16 }; });
      const q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4(); let t = 0;
      return {
        update(dt) {
          t += dt; mat.opacity = Math.min(1, Math.max(0, (1.75 - t) / 0.35));
          a.forEach((o, i) => { const k = (t - o.at) / 0.24, up = Math.max(0, 1 - k) * 7; q.setFromEuler(E.set(0, 0, o.tilt)); S.set(1, k < 1 ? 1.5 : 0.8, 1).multiplyScalar(k < 0 ? 0 : 1); P.set(o.x - up * Math.tan(o.tilt), o.y + up, o.z); m.setMatrixAt(i, M.compose(P, q, S)); }); m.instanceMatrix.needsUpdate = true; return t < 1.75;
        },
        dispose() { scene.remove(m); geo.dispose(); mat.dispose(); m.dispose(); }
      };
    },
    info: () => ({ marks: Object.fromEntries(group.children.map((m) => [m.userData.team, m.count])) })
  };
}
