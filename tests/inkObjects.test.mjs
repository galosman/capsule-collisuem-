import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { SURFACES, TREES, treeSpots } from '../src/inkObjects.js';
import { INK_ART } from '../src/inkArt.js';
import { createSeeThrough, GHOST } from '../src/seeThrough.js';

test('every painted skin a map asks for is on the sheet', () => {
  assert.ok(fs.existsSync('assets/ink/surfaces.webp'));
  const src = ['arenaLook', 'storyArenas', 'blackMarketLook', 'levelFiveLook', 'southLook', 'ruinsLook', 'storyRoomsLook'].map((f) => fs.readFileSync(`src/${f}.js`, 'utf8')).join('\n');
  for (const [, k] of src.matchAll(/\bMT\('(\w+)'/g)) assert.ok(SURFACES.includes(k), k);
  const painter = fs.readFileSync('tools/ink-art/surfaces.js', 'utf8'), order = [...painter.matchAll(/^  (\w+)\(g\) \{/gm)].map((m) => m[1]);
  assert.deepEqual(order, SURFACES, 'sheet order');
});
test('trees stay on their own tile, leave the middle free and use painted pieces', () => {
  for (const theme of ['coliseum', ...Object.keys(TREES)]) {
    const ts = 1.35, { set, list } = treeSpots(theme, [{ x: 0, y: 0, z: 0, tx: 3, tz: 5 }, { x: ts, y: 0, z: 0, tx: 4, tz: 5 }], ts);
    assert.equal(list.length, 8);
    list.forEach((p, i) => { const cx = i < 4 ? 0 : ts, d = Math.max(Math.abs(p.x - cx), Math.abs(p.z)); assert.ok(d < ts / 2 && d > ts * 0.2, `${theme} ${d}`); assert.ok(INK_ART[set].items[p.art], p.art); assert.ok(p.h < 1.5); });
  }
});
test('a tree between the camera and a piece fades, the others stay, and it comes back', () => {
  const st = createSeeThrough(), a = [1, 1], o = new THREE.Object3D(), root = new THREE.Group(); root.add(o);
  const box = (x, z) => new THREE.Box3(new THREE.Vector3(x - 0.2, 0, z - 0.2), new THREE.Vector3(x + 0.2, 1, z + 0.2));
  o.userData.occCards = { boxes: [box(0, 1), box(5, 1)], set: (i, v) => { a[i] = v; } }; st.track(root);
  const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 2, 6);
  for (let i = 0; i < 40; i++) st.update(cam, [new THREE.Vector3(0, 0.8, 0)], 0.05);
  assert.ok(Math.abs(a[0] - GHOST) < 1e-6); assert.equal(a[1], 1); assert.equal(st.stats().cardsFaded, 1);
  for (let i = 0; i < 40; i++) st.update(cam, [new THREE.Vector3(5, 0.8, 8)], 0.05);
  assert.equal(a[0], 1); st.clear(root); assert.equal(st.stats().cards, 0);
});
