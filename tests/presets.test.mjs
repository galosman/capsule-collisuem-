// The ready-made teams for new players (src/presets.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { PRESETS, PRESET_IDS, presetTeam, presetOf } from '../src/presets.js';
import { ROSTER, isValidTeam } from '../src/rules.js';
import { COMMANDERS } from '../src/commanders.js';
import { DEMO } from '../src/demo.js';
import { createProfile } from '../src/profile.js';

test('five teams, each a full valid squad at every size, with exactly 3 short tips', () => {
  assert.equal(PRESET_IDS.length, 5);
  for (const id of PRESET_IDS) {
    const p = PRESETS[id];
    assert.ok(COMMANDERS[p.cmd] && !COMMANDERS[p.cmd].hidden, id); assert.ok(p.squad.every((t) => ROSTER.includes(t)), id);
    for (let n = 1; n <= 8; n++) { assert.ok(isValidTeam(presetTeam(id, n), n), id + ' ' + n); if (n >= 3) assert.equal(presetOf(presetTeam(id, n).reverse(), n), id, 'told apart at ' + n); }
    assert.equal(p.tips.length, 3); for (const t of p.tips) assert.ok(t.length > 20 && t.length <= 115, t.length + ' ' + t);
  }
  assert.equal(new Set(PRESET_IDS.map((id) => PRESETS[id].cmd)).size, 5, 'five different leaders');
});
test('whoever a tip names is in the team at 3v3, 5v5 and 6v6', () => {
  const says = { rush: ['flameDragon'], wall: ['bram', 'kira'], shooters: ['tidewarden', 'ezra'], healers: ['lucienHealer'], combo: ['veiledSpy', 'horusBlade'] };
  for (const [id, l] of Object.entries(says)) for (const n of [3, 5, 6]) for (const t of l) assert.ok(presetTeam(id, n).includes(t), id + n + t);
});
test('two of them are in the demo, with nobody from outside its list', () => {
  const l = PRESET_IDS.filter((id) => PRESETS[id].demo); assert.equal(l.length, 2);
  for (const id of l) { assert.ok(DEMO.commanders.includes(PRESETS[id].cmd)); assert.ok(PRESETS[id].squad.every((t) => DEMO.units.includes(t)), id); }
  const p = createProfile(null, { demo: DEMO });
  for (const id of l) for (let n = 1; n <= 8; n++) { assert.ok(p.setTeamFor(n, presetTeam(id, n)), id + n); assert.ok(p.setCommander(PRESETS[id].cmd)); }
  assert.ok(!p.setTeamFor(5, presetTeam('healers', 5)), 'the others can\'t be used in the demo');
});
test('a squad you built yourself is told apart from the original five and a ready-made one', () => {
  const p = createProfile(null); assert.equal(p.ownTeam(5), null); assert.equal(p.ownTeam(3), null);
  p.setTeamFor(5, presetTeam('wall')); assert.equal(p.ownTeam(5), null);
  p.setTeamFor(3, ['wraith', 'talia', 'jude']); assert.deepEqual(p.ownTeam(3), ['wraith', 'talia', 'jude']);
});
test('own teams: saved, renamed, kept over a reload, cleaned up, 12 at most', () => {
  const m = {}, store = { getItem: (k) => m[k] || null, setItem: (k, v) => { m[k] = v; } }; let p = createProfile(store);
  const id = p.saveMine({ name: '  Kira & co <x>', cmd: 'orphan', adv: 'bram', squad: ['kira', 'jude', 'talia', 'ezra'] }); assert.equal(id, 'my1');
  assert.equal(p.saveMine({ name: 'x', cmd: 'cleo', squad: ['jude', 'jude'] }), null, 'no squad anybody could field'); assert.equal(p.saveMine({ name: 'x', cmd: 'nobody', squad: ['jude'] }), null);
  p = createProfile(store); assert.deepEqual(p.myTeams, [{ id: 'my1', name: 'Kira & co x', cmd: 'orphan', adv: 'bram', squad: ['kira', 'jude', 'talia', 'ezra'] }]);
  for (let n = 1; n <= 8; n++) assert.ok(isValidTeam(p.fitTeam(p.myTeams[0].squad, n), n), 'fits ' + n);
  p.setTeamFor(5, ['kira', 'enforcer', 'jude']); p = createProfile(store); assert.deepEqual(p.team, ['kira', 'enforcer', 'jude'], 'Kira and the Enforcer together survive a reload');
  assert.equal(p.saveMine({ name: 'New' }, 'my1'), 'my1'); assert.equal(p.myTeams[0].name, 'New'); assert.equal(p.saveMine({ name: '' }, 'my1'), null);
  for (let i = 0; i < 11; i++) assert.ok(p.saveMine({ name: '', cmd: 'cleo', squad: ['jude'] })); assert.equal(p.saveMine({ name: '', cmd: 'cleo', squad: ['jude'] }), null);
  p.dropMine('my3'); assert.equal(p.myTeams.length, 11); assert.equal(p.saveMine({ name: '', cmd: 'cleo', squad: ['jude'] }), 'my3');
  m['capsule.profile.v1'] = JSON.stringify({ myTeams: [null, { cmd: 'cleo' }, { cmd: 'cleo', squad: ['nobody'] }, { cmd: 'cleo', squad: ['jude', 'gone'] }] }); assert.deepEqual(createProfile(store).myTeams.map((t) => t.squad), [['jude']]);
});
