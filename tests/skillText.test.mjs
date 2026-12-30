import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/rules.js'; import { MONSTER_ULTS } from '../src/monsterUlts.js';
import { SHORT, MAX, shortSkill, shortTrait, moreHTML } from '../src/skillText.js';
const all = Object.entries(CONFIG.monsters).flatMap(([id, c]) => ['ability', 'ability2', 'zerkAbility', 'special'].filter((k) => c[k]).map((k) => [id, c[k]]));

test('every skill has one plain sentence that fits two lines on a phone', () => {
  for (const [id, a] of all) {
    assert.ok(SHORT[a.id || a.kind], id + ': add ' + (a.id || a.kind) + ' to SHORT'); const t = shortSkill(a);
    assert.ok(t.length <= MAX, id + ' ' + t.length + ': ' + t); assert.ok(!/undefined|NaN/.test(t), id + ': ' + t); assert.match(t, /\.$/);
  }
  for (const [id, u] of Object.entries(MONSTER_ULTS)) assert.ok(u.short.length < MAX, id);
});
test('numbers in the short text are the ones in the full text', () => {
  for (const [id, a] of all) for (const n of shortSkill(a).match(/\d+/g) || []) assert.ok(a.desc.includes(n) || +n === a.range, id + ' ' + n + ': ' + shortSkill(a) + ' / ' + a.desc);
});
test('long traits shrink, MORE keeps every word', () => {
  assert.ok(shortTrait(CONFIG.monsters.londonBeak.trait).length < 130); assert.match(shortTrait(CONFIG.monsters.wraith.trait), /22% critical chance\. Stealth: hides/);
  assert.equal(shortTrait(CONFIG.monsters.bram.trait), CONFIG.monsters.bram.trait);
  assert.equal(moreHTML('a', 'a'), 'a'); assert.match(moreHTML('a', 'b <c>'), /skS">a<.*skF">b &lt;c&gt;<.*<button/);
});
