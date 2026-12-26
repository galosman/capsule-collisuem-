// The commander's auras (White, Fire, Tree: ultDrops.js) as Justin asked for them (2026-12-26): not flames, "a glowing circle
// going in and out" on the ground. The bright edge stays where the effect really ends, only the glow inside breathes.
import * as THREE from '../vendor/three.module.min.js';

let glowTex = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,0.18)'); r.addColorStop(0.55, 'rgba(255,255,255,0.42)'); r.addColorStop(0.9, 'rgba(255,255,255,0.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return (glowTex = new THREE.CanvasTexture(c));
}
// radius in world units; the same small group for all three, only the colour differs. 3 draw calls while an aura is up.
export function createAuraRing(color, radius) {
  const group = new THREE.Group(); group.name = 'auraRing';
  const flat = (geo, o, order) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o })); m.rotation.x = -Math.PI / 2; m.renderOrder = order; group.add(m); return m; };
  const soft = flat(new THREE.PlaneGeometry(2 * radius, 2 * radius), { map: glow(), color, opacity: 0.5 }, 3);
  flat(new THREE.RingGeometry(radius - 0.13, radius + 0.03, 72), { color: 0x141018, opacity: 0.55 }, 4);   // dark line under the edge: white has to show on pale stone too
  flat(new THREE.RingGeometry(radius - 0.1, radius, 72), { color, opacity: 0.95 }, 5);
  return {
    group, radius,
    // T = seconds; k = how much of it is there (fades in and out with the aura)
    tick(T, k = 1) { const b = 0.5 + 0.5 * Math.sin(T * 2.2); soft.scale.setScalar(0.62 + 0.38 * b); soft.material.opacity = (0.5 + 0.45 * b) * k; group.children[1].material.opacity = 0.55 * k; group.children[2].material.opacity = 0.95 * k; },
    dispose() { group.removeFromParent(); for (const m of group.children) { m.geometry.dispose(); m.material.dispose(); } }
  };
}
