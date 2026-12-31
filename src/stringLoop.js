// String Loop, Kwame's thing (Justin 2026-12-29: "you can tie two people together attach them to yourself or against an object").
// How it works and ALL numbers are Claude's picks. Pure data + small helpers; the rules live in rules.js ("the string"), looks in stringLook.js.
// v2.244 (Justin 2026-12-30: "update kwame so he can do multiple ties"): every throw is a string of its own, up to `max` at once; the oldest one goes first.
//   two enemies        a hit on one also hurts the other (carry), and they can't get farther apart than when they were tied
//   an enemy + a friend (or Kwame)   what the enemy side does to your end, the tied enemy feels too (carry); same leash
//   two of yours       every blow is split between them (split); the string itself never knocks anybody out
//   an enemy + an object right next to them   no walking on their next turn; fighting is fine; nobody two turns in a row
// Bosses are too strong for the leash: they share damage, but walking away snaps the string. No commander at the back can be tied.
export const STRING = { cost: 1, range: 3, len: 3, carry: 0.4, split: 0.5, max: 3 };
export const STRING_ABILITY = {
  id: 'stringLoop', name: 'String Loop', kind: 'string', cost: STRING.cost, range: STRING.range,
  desc: `Pick two ends within ${STRING.range} tiles of him and of each other; it holds until his next turn. Two enemies: a hit on one also deals ${STRING.carry * 100}% to the other, and they can't walk farther apart. Enemy + friend (or him): the enemy feels ${STRING.carry * 100}% of every hit on that friend. Two friends: they split every hit, and the string never knocks them out. Enemy + an object next to them (pillar, crate, wall): they can't walk next turn, but not twice in a row. Up to ${STRING.max} strings at once, one per throw. Bosses can walk away, which snaps it.`
};
// The other end as text, so the state stays plain JSON and an action can carry it: 'me', 'u:<unit id>' or 't:<x>,<z>'
export const endOf = (o) => (o.x !== undefined && o.id === undefined ? `t:${o.x},${o.z}` : 'u:' + o.id);
export const spotOf = (how) => { if (!how || how[0] !== 't') return null; const [x, z] = how.slice(2).split(',').map(Number); return { x, z }; };
export const stringsOf = (s) => s.strings || [];
export const stringsBy = (s, u) => stringsOf(s).filter((t) => t.by === u.id && !t.knot);
// These two are tied together already (whoever threw it): `how` is the other end as text.
export const tiedPair = (s, a, how) => stringsOf(s).some((t) => (t.b ? (t.a === a.id && how === 'u:' + t.b) || (t.b === a.id && how === 'u:' + t.a) : t.a === a.id && how === `t:${t.at.x},${t.at.z}`));
