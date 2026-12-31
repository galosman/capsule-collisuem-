// Capsule Coliseum: what a skill does in ONE plain sentence (v2.196). The exact rules stay in `desc` and open with MORE.
// SHORT is keyed by ability id (a `special` by its kind), so everybody with the same skill shares the sentence and the numbers come
// from the skill itself. A new skill needs a line here (tested), at most MAX characters = two lines on a phone.
import { FIRE } from './fireTherma.js';
import { RIO } from './rio.js';
export const MAX = 86;
const pct = (n) => Math.round(100 * (n - 1)) + '%';
export const SHORT = {
  fortify: (a) => `+${pct(a.defMult)} defense until your next turn, but no walking.`,
  regrowth: (a) => `Heal every friend next to it by ${a.heal}.`,
  aegis: (a) => `Shield a friend within ${a.range} tiles: the next hit on them does half damage.`,
  eruption: (a) => `Blast an enemy within ${a.range} tiles and splash their friends next to them.`,
  volley: (a) => `Shoot in a straight line, ${a.length} tiles long, and hit every enemy in it.`,
  nova: (a) => `Charge for ${a.charge} turns, then blast a whole straight line, your own people too.`,
  slam: () => 'Hit the 2 tiles on one side and push enemies back 1 tile.',
  barricade: () => 'Build a barricade next to you that blocks the way and shots.',
  stim: (a) => `+${pct(a.atkMult)} attack this turn for ${Math.round(100 * a.hpCost)}% of his health.`,
  mark: (a) => `Mark an enemy within ${a.range} tiles: they take ${pct(a.dmgMult)} more damage for ${a.turns} turns.`,
  baton: () => 'Hit an enemy next to you hard: they miss their next turn.',
  glacierWall: () => 'Put up a wall of ice, or lock somebody inside a ring of it.',
  horusStrike: () => 'Strike an enemy next to you and ignore half their defense.',
  waypoint: (a) => `Swap places with a friend within ${a.range} tiles.`,
  spot: (a) => `Point out an enemy within ${a.range} tiles: your next hit on them does double damage.`,
  offering: (a) => `Heal ${a.self ? 'yourself or ' : ''}a friend next to you by ${a.heal} and clear bad effects.`,
  mend: (a) => `Pick a spot: everybody of yours in the 3x3 around it heals ${a.heal}.`,
  formation: (a) => `Orphans within ${a.range} tiles can use their skill again this turn.`,
  hitRun: () => 'Hit an enemy next to you, then walk away for free.',
  stringLoop: (a) => `Ties two people within ${a.range} tiles together, to him, or to an object.`,
  holdLine: (a) => `Stand still: friends next to you take ${Math.round(100 * a.cut)}% less damage.`,
  longShot: (a) => `Shoot an enemy up to ${a.range} tiles away, if no enemy stands next to you.`,
  jam: (a) => `Jam an enemy within ${a.range} tiles: no skills and 1 less move on their next turn.`,
  cleanSlate: (a) => `Strip an enemy's shields and hit them, or free a friend and heal ${a.heal}.`,
  bounty: (a) => `Put a contract on an enemy. Hit them, then walk ${RIO.slip} tiles for free.`,
  quickDraw: (a) => `Watch a line ${a.length} tiles long. The first enemy who walks onto it gets shot.`,
  fetch: () => 'Charge into the 3 tiles in front and throw everybody there back 1 tile.',
  leash: (a) => `Hit an enemy up to ${a.range} tiles away: 1 less move on their next turn.`,
  arrowReign: (a) => `Mark a 3x3. Next turn arrows hit every enemy still in it for ${a.dmg}.`,
  raise: () => 'Raise a skeleton next to him that walks and hits on its own.',
  attend: (a) => `Give the king what he needs: free, shield, heal or strengthen him. Free, once a turn.`,
  decree: (a) => `Power up a friend within ${a.range} tiles: +25% damage and +1 move this turn.`,
  moodDome: (a) => `Put a dome anywhere: your people under it take ${Math.round(100 * a.cut)}% less damage.`,
  glasses: () => 'Calm two enemies so they hit softer, or fire up two friends.',
  soothe: () => 'Calm an enemy so they skip attacking, but the others get angrier.',
  cleanse: () => 'Wash a weak Quota off a worn down enemy: they leave the fight unhurt.',
  lastCall: () => 'Finish off a weak or lonely enemy next to you, then go again for free.',
  redArc: () => 'Swing the blade and hit every enemy in front of you.',
  flameBurst: () => `Burn every enemy on the 3 tiles in front of her. Costs her ${FIRE.heat} health.`,
  stayBack: (a) => `Freeze the feet of enemies up to ${a.range} tiles away: no walking on their next turn.`,
  leap: () => 'Skip diagonally over a block and land 2 tiles away.',
  phaseThrough: () => 'Step through somebody next to you to their far side.'
};
export const shortSkill = (a) => { const f = SHORT[a.id || a.kind]; return f ? f(a) : a.desc; };

// The two long traits, shortened the same way.
const STEALTH = /Stealth: 2 turns without[^]*Attacking ends it\./;
export const shortTrait = (t) => (/^[^]*Rage: \+1 each/.test(t) ? 'After 3 rounds without a knockout he snaps: stronger for 3 turns, but easier to hurt. ' + (STEALTH.test(t) ? 'Hides and heals when left alone.' : '') : t.replace(STEALTH, 'Stealth: hides and heals when left alone for 2 turns.')).trim();

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// The sentence with MORE behind it. inTile: inside something that is a button itself (Edit Team), so MORE can't be one.
export const moreHTML = (short, full, inTile = false) => (short === full ? esc(full) : '<span class="skS">' + esc(short) + '</span><span class="skF">' + esc(full) + '</span>' + (inTile ? '<span class="skMore" role="button"></span>' : '<button class="skMore" type="button" aria-expanded="false"></button>'));

export function initSkillText(sfx) {
  const st = document.createElement('style'); st.textContent = `
.skF{display:none}.skOpen>.skF{display:inline}.skOpen>.skS{display:none}
.skMore::after{content:'MORE'}.skOpen>.skMore::after{content:'LESS'}
.pfBox{position:relative}
html button.skMore{position:absolute;right:0;top:0;min-width:64px;min-height:44px;padding:9px 11px;display:flex;align-items:flex-start;justify-content:flex-end;background:none!important;border:0!important;box-shadow:none!important;color:#8dbfff!important;font-size:10.5px;font-weight:900;letter-spacing:.1em;line-height:1.5}
.pfBox.tr>.skS{display:block;padding-right:52px}.pfBox.tr.skOpen>.skS{display:none}.pfBox.tr.skOpen>.skF{display:block;padding-right:52px}
span.skMore{display:inline-block;padding:15px 12px;margin:-15px -6px;color:#8dbfff;font-size:10px;font-weight:900;letter-spacing:.1em}
body.gp .mtile .skF{display:inline}body.gp .mtile .skS,body.gp .mtile .skMore{display:none}`;
  document.head.appendChild(st);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.skMore'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); sfx.tick(); b.setAttribute('aria-expanded', String(b.parentNode.classList.toggle('skOpen')));
  }, true);
}
