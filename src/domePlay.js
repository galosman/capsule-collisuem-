// The commander's domes on screen: they grow out of the ground, shake when hit, burst, fade out; and the small numbers that show
// stacks on people and turns left on a dome. Rules + numbers: domes.js, looks: domeLook.js.   const domes = createDomePlay({...}) in main.js
import * as THREE from '../vendor/three.module.min.js';
import { DOME, DOMES_CONFIG, isDome, stackBonus } from './domes.js';
import { buildDome, tag, dropTag } from './domeLook.js';

const pc = (n) => Math.round(n * 100);
export const stackText = (u) => { const b = stackBonus(u); return [b.def && '−' + pc(b.def) + '% damage taken', b.atk && '+' + pc(b.atk) + '% damage'].filter(Boolean).join(', '); };
export const domeHint = (d) => DOMES_CONFIG[d.type].name + ' · ' + (DOMES_CONFIG[d.type].solid ? 'can\'t be broken' : d.hp + ' of ' + d.maxHp + ' HP') + ' · ' + (d.life > 1 ? 'stands for ' + d.life + ' more enemy turns' : 'gone after the next enemy turn');

export function createDomePlay({ state, views, unit, isProp, name, at, scene, TS, fx, sfx, tween, wait, camWait, log, hurt, flash, sync, ease }) {
  const up = (p, y) => p.clone().setY(p.y + y), hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const sound = { woodDome: () => sfx.thud(), steelDome: () => sfx.block(), iceDome: () => sfx.shatter(), quotaDome: () => sfx.bright() };
  function setTag(v, slot, list, y, left = 0) {   // left = so far left of the middle on screen
    const old = v[slot], key = list && list.map((q) => q[0]).join('|');
    if (old && old.userData.key === key) return;
    if (old) { dropTag(old); v[slot] = null; }
    if (list) { const s = tag(list); s.position.y = y; if (left) s.center.x = 0.5 + left / s.scale.x + 0.5; v.root.add(s); v[slot] = s; }
  }
  // Called with every refresh: stacks next to a person's health bar, turns left on top of a dome.
  function tags() {
    const s = state(); if (!s.domes && !s.units.some((u) => u.stack)) return;
    for (const u of s.units) {
      const v = views.get(u.id); if (!v) continue;
      if (isDome(u)) { setTag(v, 'lifeTag', u.alive && u.life > 0 ? [['⏳' + u.life, '#ffffff']] : null, v.hp.sprite.position.y, DOMES_CONFIG[u.type].solid ? 0 : 0.8); continue; }
      const k = u.alive && u.stack; if (!k && !v.stackTag) continue;
      setTag(v, 'stackTag', k ? [k.atk && ['▲' + k.atk, '#ff9a6a'], k.def && ['◆' + k.def, '#8fd0ff']].filter(Boolean) : null, v.hp.sprite.position.y + 0.3);
    }
  }
  // Where the picked dome would stand, before you put it up (red = not there).
  let shade = null;
  function ghost(kind, pos, bad) {
    const k = kind && pos ? kind : null; if (shade && shade.kind !== k) { scene.remove(shade.body); for (const m of shade.body.children) m.material.dispose(); shade = null; }
    if (!k) return;
    if (!shade) { shade = { kind: k, body: buildDome(k, TS) }; scene.add(shade.body); }
    const { skin, rib } = shade.body.userData.dome, c = bad ? 0xff3b3b : DOMES_CONFIG[k].color; shade.body.position.copy(pos);
    skin.material.opacity = 0.75; skin.material.color.setHex(bad ? 0xff8a8a : 0xffffff); rib.material.color.setHex(c); rib.material.emissive.setHex(c); rib.material.emissiveIntensity = 0.9; rib.castShadow = false;
  }
  const grow = (v, k) => { v.body.scale.set(0.86 + 0.14 * k, Math.max(0.001, k), 0.86 + 0.14 * k); };
  async function rise(ev) {
    const d = unit(ev.unitId), c = DOMES_CONFIG[ev.kind], mine = ev.team === 'player'; await camWait(ev.tiles, 60);
    sync(); const v = views.get(ev.unitId); if (!v) return;
    const p = at(d); v.hp.sprite.visible = false; grow(v, 0);
    for (const t of ev.tiles) fx.burst(up(at({ x: t.x, z: t.z }), 0.1), c.color, { count: 5, speed: 1.4, size: 0.18, life: 0.5 });
    sound[ev.kind](); fx.kick(0.22);
    await tween(460, (k) => grow(v, ease.back ? ease.back(k) : ease.out(k)));
    grow(v, 1); v.hp.sprite.visible = !c.solid; fx.ring(p, c.color, { max: 3.6, life: 0.6 }); fx.text(c.name.toUpperCase(), up(p, 1.1), { color: hex(c.color), size: 0.95, life: 1.2 }); sfx.thud();
    const who = ev.inside.map(unit).filter((u) => u && !isProp(u)), foes = who.filter((u) => u.team !== ev.team), own = who.filter((u) => u.team === ev.team), names = (l) => l.map((u) => '<b>' + name(u) + '</b>').join(', ');
    log('<b>' + c.name + '</b>' + (own.length ? ' protects ' + names(own) : '') + (foes.length ? (own.length ? ' and' : '') + ' locks in ' + names(foes) : '') + (who.length ? '.' : ' blocks the way.'), mine ? 'p' : 'e');
    tags(); await wait(260);
  }
  async function tick(ev) {
    const c = DOMES_CONFIG[ev.kind], list = [...ev.stacked.map((q) => q.unitId), ...ev.hits.map((h) => h.unitId)].map(unit).filter(Boolean); if (list.length) await camWait(list, 60);
    for (const h of ev.hits) { hurt(h); await wait(110); }
    if (ev.stacked.length) sfx.bright();
    for (const q of ev.stacked) { const u = unit(q.unitId); if (!u || !u.alive) continue; const p = at(u); fx.ring(p, c.color, { max: 1.3, life: 0.5 }); fx.text([q.atk && '▲' + q.atk, q.def && '◆' + q.def].filter(Boolean).join(' '), up(p, 0.7), { color: hex(c.color), size: 0.9, life: 1.1 }); }
    tags();
    if (ev.stacked.length) log('Inside the ' + c.name + ': ' + ev.stacked.map((q) => unit(q.unitId)).filter((u) => u && u.alive).map((u) => '<b>' + name(u) + '</b> ' + stackText(u)).join(' · ') + '.', ev.team === 'player' ? 'p' : 'e');
    if (ev.hits.length) log('The ' + c.name + ' drains ' + ev.hits.map((h) => name(unit(h.unitId)) + ' ' + h.damage).join(', ') + '.', ev.team === 'player' ? 'p' : 'e');
    await wait(340);
  }
  const over = (s) => s.units.some((u) => u.alive && u.stack && u.stack.turns > 0);
  function fade(v, to = 1) { const m = v.body.userData.dome; m.skin.material.opacity = to; m.rib.material.opacity = to; }
  async function gone(ev) {
    const v = views.get(ev.unitId), c = DOMES_CONFIG[ev.kind]; if (!v) return;
    v.hp.sprite.visible = false; setTag(v, 'lifeTag', null); sfx.swoosh();
    await tween(420, (k) => { fade(v, 1 - k); v.body.scale.setScalar(1 + 0.12 * k); });
    v.root.visible = false; tags(); log('The ' + c.name + ' is gone.' + (over(state()) ? ' Its stacks last ' + DOME.keep + ' more of your turns.' : ''), ev.team === 'player' ? 'p' : 'e');
  }
  // Broken by the other side (main.js deathAnim).
  async function shatter(v) {
    const u = unit(v.id), c = DOMES_CONFIG[u.type], p = at(u); v.hp.sprite.visible = false; setTag(v, 'lifeTag', null);
    (u.type === 'iceDome' ? sfx.shatter : sfx.crit)(); fx.kick(0.35);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; fx.burst(up(p, 0.7).add(new THREE.Vector3(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4)), c.color, { count: 12, speed: 3, size: 0.26, life: 0.8 }); }
    fx.text('BROKEN', up(p, 1.6), { color: hex(c.color), size: 1.1, life: 1.2 });
    await tween(300, (k) => { fade(v, 1 - k); v.body.scale.set(1 + 0.3 * k, 1 - 0.5 * k, 1 + 0.3 * k); });
    v.root.visible = false;
    const cold = u.type === 'iceDome' ? state().units.filter((o) => o.alive && o.status && o.status.chill) : [];
    for (const o of cold) { const q = at(o); fx.burst(up(q, 0.5), 0xcff6ff, { count: 14, speed: 1.2, life: 0.7 }); fx.text('CHILLED', up(q, 0.6), { color: '#bfefff', size: 0.7, life: 1.1 }); }
    log('The ' + c.name + ' breaks!' + (cold.length ? ' ' + cold.map((o) => name(o)).join(', ') + (cold.length > 1 ? ' are' : ' is') + ' chilled: walking costs double.' : '') + (over(state()) ? ' Its stacks last ' + DOME.keep + ' more of your turns.' : ''), u.team === 'player' ? 'p' : 'e');
    tags(); await wait(180);
  }
  // A blow lands on the shell: it lights up and shakes in place.
  async function hit(v) { const m = v.body.userData.dome.rib.material, e = m.emissiveIntensity; await tween(240, (k) => { m.emissiveIntensity = e + 1.4 * (1 - k); v.body.position.x = Math.sin(k * 34) * 0.07 * (1 - k); }); m.emissiveIntensity = e; v.body.position.x = 0; }
  return { tags, ghost, hit, shatter, play: (ev) => (ev.phase === 'cast' ? rise(ev) : ev.phase === 'tick' ? tick(ev) : gone(ev)) };
}
