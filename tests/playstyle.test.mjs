// The playstyle of a squad (playstyle.js) and when Ranked hides the squad itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER, mulberry32, randomTeam } from '../src/rules.js';
import { playstyle, STYLES } from '../src/playstyle.js';
import { hidesSquad, freshRank, LEGEND } from '../src/ranked.js';

test('the playstyle says what the squad really is', () => {
  assert.equal(playstyle(['ezra', 'bountyHunter', 'veiledSpy']), 'far');
  assert.equal(playstyle(['shadowFiend', 'wraith', 'talia']), 'rush');
  assert.equal(playstyle(['ironKnight', 'tidewarden', 'bram', 'cassius', 'rimeback']), 'wall');
  assert.equal(playstyle(['pyroclast', 'thug', 'horusBlade', 'cassius']), 'power');
  assert.equal(playstyle(['trayServant', 'sora', 'lucienHealer', 'compassScout']), 'care');
  assert.equal(playstyle(['jude', 'kwame', 'enforcerRecruit', 'rimeback']), 'hold');
});
test('every squad has one, and none swallows the others', () => {
  const rng = mulberry32(9);
  for (const size of [3, 5, 6]) { const n = {}; for (let i = 0; i < 600; i++) { const p = playstyle(randomTeam(size, rng)); assert.ok(STYLES[p]); n[p] = (n[p] || 0) + 1; } assert.equal(Object.keys(n).length, 7); assert.ok(Math.max(...Object.values(n)) < 200, JSON.stringify(n)); }
  for (const t of ROSTER) assert.ok(STYLES[playstyle([t])]);
});
test('Bronze shows the squad, Silver and up hide it, a drop back to Bronze shows it again', () => {
  for (let div = 0; div <= LEGEND; div++) assert.equal(hidesSquad({ ...freshRank(), div }), div > 2);
});
