// Short voice lines in fights (v2.253, Justin 2026-12-31: "basic voice lines like what?, seriously, hi, ahhh, dangerous!").
// REAL VOICES ONLY (Justin: no AI voices). Everything stays silent, and nothing is loaded, until recordings are in:
//   python3 -I tools/voice-lines.py RECORDING.m4a everyone      one phone recording with all LINES in order (its header says how)
// It writes assets/audio/voices/<voice>/<line>_<n>.mp3 and voices.json (= which files exist, with their length in seconds).
// A <voice> is looked up from special to general: a character's own id ('kira'), then 'woman' / 'man' / 'beast', then 'everyone'.
// So one set of recordings under 'everyone' gives everybody a voice, a little higher or lower each (PITCH), and a character
// gets their own the day somebody records it: nothing to change here.
// From main.js: bark(unitId, line, n). A new moment = a line in LINES + one call there.

// say = what to record, when = where it plays (both also go into the recording list), pri = a higher one cuts off a lower one,
// odds = how often, gap = seconds before the same character says this again, words = a real word (beasts only make sounds).
// The first five are Justin's, the last three Claude's.
export const LINES = {
  hi: { say: 'Hi!', when: 'you pick a character', pri: 1, odds: 0.35, gap: 12, words: true },
  what: { say: 'What?', when: 'you keep tapping them, or they have nothing left to do', pri: 1, odds: 1, gap: 5, words: true },
  seriously: { say: 'Seriously?', when: 'their attack misses or gets blocked', pri: 2, odds: 0.8, gap: 6, words: true },
  ahhh: { say: 'Ahhh!', when: 'they get knocked out', pri: 5, odds: 1, gap: 0 },
  dangerous: { say: 'Dangerous!', when: 'they are almost out of health, or a boss aims a big attack at them', pri: 3, odds: 1, gap: 8, words: true },
  ow: { say: 'Ow!', when: 'they take a hard hit', pri: 1, odds: 0.5, gap: 4 },
  crit: { say: 'Boom!', when: 'they land a crit', pri: 4, odds: 1, gap: 0, words: true },
  ko: { say: 'Too easy.', when: 'they knock somebody out', pri: 2, odds: 0.6, gap: 10, words: true }
};
export const LINE_IDS = Object.keys(LINES);
export const HARD_HIT = 0.2;   // 'ow' from this share of their full health on

const list = (s) => s.split(' ');
const MAN = new Set(list('orphan kael kaelYoung bram ezra jude horusBlade scrapper thug enforcerRecruit londonBeak valen rio kwame roadRafi huntBrother cleoBrother gatekeeper ashborn ironwood champion'));
const WOMAN = new Set(list('kira talia cleo phattra therma seraphina lucien sora warNadia compassScout veiledSpy trayServant valkyrie tidecaller warden'));
const BEAST = new Set(list('flameDragon seaSerpent shadowFiend forestGolem wraith pyroclast tidewarden solarion rimeback aethelSerpent sphinxBull sphinxBullBig petBeast petBeastBig crimsonShade crimsonWraith'));
// Nobody hears these: their story says they don't speak, or their voice is still Justin's to decide.
const SILENT = new Set(list('boneSoldier smBoss firstMaiden undeadMaiden cassius undeadCassius valenBoss seraDad waterArcher symbol'));
// Only sounds, no words: London Beak has his own recorded voice, Valen's words are locked.
const SOUNDS = new Set(list('londonBeak valen'));
// The same person under other ids.
const SAME = { fieldOrphan: 'orphan', fieldCleo: 'cleo', cleoHood: 'cleo', fieldPhattra: 'phattra', fieldKael: 'kael', kaelArbiter: 'kael', fieldTherma: 'therma', rescueTherma: 'therma', thermaMoods: 'therma', thermaFire: 'therma', thermaIce: 'therma', mayor: 'therma',
  roadSera: 'seraphina', huntSeraphina: 'seraphina', seraphinaYoung: 'seraphina', roadLucien: 'lucien', huntLucien: 'lucien', lucienHealer: 'lucien', warKwame: 'kwame', rescueKwame: 'kwame', huntGuard: 'kwame', warSora: 'sora', rescueSora: 'sora',
  youngKira: 'kira', youngBram: 'bram', youngTalia: 'talia', youngEzra: 'ezra', youngJude: 'jude', beakBoss: 'londonBeak' };
// How high a borrowed voice is played (1 = as recorded). Not used for a character's own recordings.
const PITCH = { orphan: 0.94, kael: 0.92, kaelYoung: 1.08, bram: 0.88, ezra: 1.04, jude: 1.14, thug: 0.86, scrapper: 1.05, kwame: 0.95, rio: 0.98, enforcer: 0.82, ironKnight: 0.86, valen: 0.86, londonBeak: 0.9,
  kira: 1.06, talia: 1.1, cleo: 0.97, phattra: 0.94, therma: 1, seraphina: 1.04, lucien: 1.08, sora: 1.05, trayServant: 1.12, veiledSpy: 1.02, compassScout: 1.07, valkyrie: 0.96,
  flameDragon: 0.62, forestGolem: 0.6, seaSerpent: 0.68, rimeback: 0.64, aethelSerpent: 0.66, solarion: 0.72, pyroclast: 0.7, tidewarden: 0.72, wraith: 0.8, shadowFiend: 0.76 };

export function voiceOf(id) {
  const who = SAME[id] || id, beast = BEAST.has(who), group = beast ? 'beast' : WOMAN.has(who) ? 'woman' : MAN.has(who) ? 'man' : null;
  return { who, own: [...new Set([id, who])], shared: [...(group ? [group] : []), 'everyone'], rate: PITCH[who] || (beast ? 0.72 : 1), silent: SILENT.has(id) || SILENT.has(who), sounds: beast || SOUNDS.has(who) };
}
// Which recording: { voice, takes: [seconds, ...], rate } or null while there is none.
export function findLine(have, id, line) {
  const v = voiceOf(id), L = LINES[line]; if (!L || v.silent || (v.sounds && L.words)) return null;
  for (const [set, rate] of [[v.own, 1], [v.shared, v.rate]]) for (const voice of set) { const takes = have[voice] && have[voice][line]; if (takes && takes.length) return { voice, takes, rate }; }
  return null;
}
export const clipPath = (voice, line, n) => 'assets/audio/voices/' + voice + '/' + line + '_' + (n + 1) + '.mp3';

// play(url, rate) → stop(fade); load(url) fetches ahead; now() in ms; rng 0-1.
export function createBarks({ play, load = () => {}, now, rng = Math.random }) {
  let have = {}, cur = null, last = new Map(), take = new Map();
  const log = [];
  return {
    log,
    setHave(h) { have = h || {}; },
    get any() { return Object.keys(have).length > 0; },
    reset() { last = new Map(); if (cur) cur.stop(0.1); cur = null; },
    // Fetch what the people in this fight can say.
    ready(ids) { const urls = new Set(); for (const id of new Set(ids)) for (const line of LINE_IDS) { const f = findLine(have, id, line); if (f) f.takes.forEach((_, n) => urls.add(clipPath(f.voice, line, n))); } urls.forEach(load); return urls.size; },
    // unit = who exactly (two Kiras are two people), id = whose voice. true = you hear it.
    say(unit, id, line, { sure = false } = {}) {
      const L = LINES[line], f = L && findLine(have, id, line); if (!f) return false;
      const t = now(), key = unit + line;
      if (cur && t < cur.till && cur.pri >= L.pri) return false;   // one voice at a time
      if (t - (last.has(key) ? last.get(key) : -1e9) < L.gap * 1000) return false;
      if (!sure && rng() >= L.odds) return false;
      // never the same take twice in a row
      const k = f.voice + line, n = f.takes.length > 1 ? ((take.has(k) ? take.get(k) : Math.floor(rng() * f.takes.length)) + 1 + Math.floor(rng() * (f.takes.length - 1))) % f.takes.length : 0; take.set(k, n);
      if (cur && t < cur.till) cur.stop(0.05);
      const rate = f.rate * (0.98 + 0.04 * rng());
      last.set(key, t); cur = { pri: L.pri, till: t + 1000 * f.takes[n] / rate + 250, stop: play(clipPath(f.voice, line, n), rate) || (() => {}) };
      log.push({ unit, line, voice: f.voice, n }); if (log.length > 40) log.shift();
      return true;
    }
  };
}
// Picking somebody: the first time in a fight they say hi for sure, later now and then; pestered or used up = "What?".
export function pickLine(seen, unit, t, usedUp) {
  const p = seen.get(unit) || { n: 0, at: -1e9, quick: 0 };
  p.quick = t - p.at < 4000 ? p.quick + 1 : 0; p.at = t; p.n++; seen.set(unit, p);
  return p.n > 1 && (usedUp || p.quick >= 2) ? { line: 'what' } : { line: 'hi', sure: p.n === 1 };
}
