// v2.47 see-through buildings (Justin: "make the buildings transparent"): any obstacle or building that stands
// between the camera and a piece fades to a ghost, on every arena and in both cameras, then fades back when the
// view is clear. Static scenery only, so every box is measured once when the board / surroundings are built.
//
// Tag what may fade:
//   obj.userData.occ = true       a Group/Mesh (board pillars + crates, obelisks, smokestacks, coliseum columns)
//   mesh.userData.occCards = { boxes, set(i, alpha) }  painted cards in one mesh (board trees): each fades by itself
//   inst.userData.occInst = true  an InstancedMesh of boxes (city blocks): blocking instances move into a ghost copy
// Usage: const st = createSeeThrough(); st.track(root) after every build (st.clear() first when it is swapped out),
//        st.update(camera, points, dt) each frame with the world points that must stay visible.
import * as THREE from '../vendor/three.module.min.js';

export const GHOST = 0.22;        // opacity of a faded obstacle
const FADE = 10;                  // opacity speed per second
const _ray = new THREE.Ray(), _hit = new THREE.Vector3(), _m = new THREE.Matrix4(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);

// Swap an object's materials to private transparent copies (most materials are shared), or, for a material that
// carries a shader uniform (ink sprites' hit flash), make that one see-through in place. matsOff undoes it.
export function matsOn(it) {
  it.mats = [];
  it.o.traverse((m) => {
    if (!(m.isMesh || m.isLineSegments || m.isSprite) || !m.material || Array.isArray(m.material)) return;
    const orig = m.material;
    if (orig.blending === THREE.AdditiveBlending || orig.userData.ghost) return;     // glows read fine through a ghost
    if (orig.userData.flash) {   // per-unit sprite material: edit in place (a clone would lose its shader hook)
      it.mats.push([m, orig, orig, { transparent: orig.transparent, depthWrite: orig.depthWrite, alphaTest: orig.alphaTest, opacity: orig.opacity }]);
      orig.transparent = true; orig.depthWrite = false; orig.alphaTest = Math.min(orig.alphaTest, 0.02) || 0.02; return;
    }
    const c = orig.clone(); c.transparent = true; c.depthWrite = false; c.userData = { ...orig.userData, shared: false, ghost: true, baseOpacity: orig.opacity };
    if (orig.userData.rehook) orig.userData.rehook(c);   // a clone loses its shader (Ink-Touched 3D pieces, inkGlow.js)
    m.material = c; it.mats.push([m, orig, c, null]);
  });
}
export function setAlpha(it, a) {
  for (const [, orig, c, keep] of it.mats) c.opacity = (keep ? keep.opacity : c.userData.baseOpacity) * a;
}
export function matsOff(it) {
  for (const [m, orig, c, keep] of it.mats) { if (keep) Object.assign(orig, keep); else { if (m.material === c) m.material = orig; c.dispose(); } }
  it.mats = null;
}

export function createSeeThrough() {
  let items = [], insts = [], cards = [], frameN = 0;

  function track(root) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.userData.occ) {
        const box = new THREE.Box3().setFromObject(o);
        if (!box.isEmpty()) items.push({ o, box, a: 1, want: 1, mats: null });
      } else if (o.userData.occCards) {
        const { boxes, set } = o.userData.occCards; cards.push({ o, set, list: boxes.map((box) => ({ box, a: 1, want: 1 })) });
      } else if (o.isInstancedMesh && o.userData.occInst) {
        const boxes = [], g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld); boxes.push(g.boundingBox.clone().applyMatrix4(_m)); }
        insts.push({ o, boxes, ghost: null, hidden: new Set() });
      }
    });
  }

  const ghostOn = (it) => matsOn(it), ghostOff = (it) => matsOff(it);

  // does box sit between the camera and any point (or wrap the camera)?
  function blocks(box, cam, pts, gap = 0.35) {
    if (box.containsPoint(cam)) return true;
    for (const p of pts) {
      const d = cam.distanceTo(p); if (d < 0.01) continue;
      _ray.origin.copy(cam); _ray.direction.subVectors(p, cam).multiplyScalar(1 / d);
      if (_ray.intersectBox(box, _hit) && cam.distanceTo(_hit) < d - gap) return true;
    }
    return false;
  }

  function update(camera, pts, dt) {
    const cam = camera.position;
    // the box tests run every other frame; the fade itself is smooth every frame
    if ((frameN++ & 1) === 0) {
      for (const it of items) it.want = it.o.visible !== false && blocks(it.box, cam, pts) ? GHOST : 1;
      if (cards.length) {   // trees are low: they count as in the way when they cover the body OR the legs of a piece
        const all = pts.concat(pts.map((p) => p.clone().setY(p.y - 0.5)));
        for (const s of cards) for (const it of s.list) it.want = blocks(it.box, cam, all, 0.15) ? GHOST : 1;
      }
      for (const s of insts) {
        const now = new Set();
        s.boxes.forEach((b, i) => { if (blocks(b, cam, pts)) now.add(i); });
        if (now.size !== s.hidden.size || [...now].some((i) => !s.hidden.has(i))) setInst(s, now);
      }
    }
    for (const s of cards) s.list.forEach((it, i) => {
      if (it.a === it.want) return;
      it.a += Math.sign(it.want - it.a) * Math.min(Math.abs(it.want - it.a), dt * FADE * (1 - GHOST) || 1); s.set(i, it.a);
    });
    for (const it of items) {
      if (Math.abs(it.a - it.want) < 0.001) continue;
      it.a += Math.sign(it.want - it.a) * Math.min(Math.abs(it.want - it.a), dt * FADE * (1 - GHOST) || 1);
      if (it.a < 1 && !it.mats) ghostOn(it);
      if (it.mats) {
        if (it.a >= 0.999) { it.a = 1; ghostOff(it); }
        else setAlpha(it, it.a);
      }
    }
  }

  // InstancedMesh: blocking instances shrink to nothing in the real mesh and show in a see-through copy
  function setInst(s, now) {
    const o = s.o;
    if (!s.ghost) {
      const gm = o.material.clone(); gm.transparent = true; gm.opacity = GHOST; gm.depthWrite = false;
      s.ghost = new THREE.InstancedMesh(o.geometry, gm, o.count); s.ghost.count = 0; s.ghost.userData.ghostOf = true;
      s.orig = []; for (let i = 0; i < o.count; i++) { const mm = new THREE.Matrix4(); o.getMatrixAt(i, mm); s.orig.push(mm); }
      s.ghost.matrixAutoUpdate = false; s.ghost.matrix.copy(o.matrix); o.parent.add(s.ghost);
    }
    for (const i of s.hidden) if (!now.has(i)) o.setMatrixAt(i, s.orig[i]);
    let k = 0; for (const i of now) { o.setMatrixAt(i, _zero); s.ghost.setMatrixAt(k++, s.orig[i]); }
    s.ghost.count = k; s.hidden = now;
    o.instanceMatrix.needsUpdate = true; s.ghost.instanceMatrix.needsUpdate = true;
  }

  // forget everything under root (its meshes are being disposed); restore shared materials first
  function clear(root) {
    items = items.filter((it) => { let inside = false; for (let p = it.o; p; p = p.parent) if (p === root) { inside = true; break; } if (inside && it.mats) ghostOff(it); return !inside; });
    cards = cards.filter((s) => { for (let p = s.o; p; p = p.parent) if (p === root) return false; return true; });
    insts = insts.filter((s) => { let inside = false; for (let p = s.o; p; p = p.parent) if (p === root) { inside = true; break; } if (inside && s.ghost) { s.ghost.material.dispose(); s.ghost.removeFromParent(); } return !inside; });
  }

  const stats = () => ({ items: items.length, cards: cards.reduce((n, s) => n + s.list.length, 0), cardsFaded: cards.reduce((n, s) => n + s.list.filter((c) => c.a < 1).length, 0), faded: items.filter((i) => i.a < 1).length, inst: insts.reduce((n, s) => n + s.hidden.size, 0) });
  return { track, update, clear, stats };
}
