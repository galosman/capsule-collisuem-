// Therma's four main assistants (Justin, 2026-12-27) and how they talk to each other in the war room: very serious, very strong
// people who are clumsy at the same time. ALL words are placeholders by Claude, Justin rewrites them right here.
// The running jokes: Kwame's radio is always on when he talks about somebody. Sora is a medic who keeps hurting herself.
// Rafi's calming voice makes everybody angrier. Nadia knocks things over with her baton and never admits it.
//
// BANTER = little talks, one after another, in any order. A line = [who, what they say] or [who, what they say, 'crash'] =
// something falls over and that person jumps. Keep a line under 44 letters, it has to fit on a phone in one row.
export const TEAM = [
  { id: 'wKwame', art: 'tcKwame', x: 14, z: 6, coat: 0x5a5a34, hat: 0x1e1814, lines: ['Mayor. I’ll go and talk to them first.', 'My radio is off. I checked. Twice.'] },
  { id: 'wSora', art: 'tcSora', x: 5, z: 6, coat: 0xd86a2a, hat: 0x15161c, lines: ['You haven’t slept. Doctor’s orders: sleep.', 'This bandage? Paper cut. Four of them.'] },
  { id: 'wRafi', art: 'tcRafi', x: 8, z: 11, coat: 0x8a2030, hat: 0x1e1814, lines: ['Breathe in, Mayor. No? People hate that.', 'Everybody is calm. I made sure. Loudly.'] },
  { id: 'wNadia', art: 'tcNadia', x: 12, z: 3, coat: 0x34302c, hat: 0x1e1814, lines: ['Room is secure. That vase was a risk.', 'If I say move, you move. Mind the baton.'] }
];
export const BANTER = [
  [['wKwame', 'Rafi can’t calm down a houseplant.'], ['wRafi', 'Your radio is on, Kwame.'], ['wKwame', '…How long?'], ['wRafi', 'The whole east side agrees with you.']],
  [['wNadia', 'Perimeter secure.', 'crash'], ['wSora', 'What was that?'], ['wNadia', 'The enemy.'], ['wSora', 'That was the coffee machine.'], ['wNadia', 'It was very close to the Mayor.']],
  [['wSora', 'Safety first. Always lift with the kn— OW.', 'crash'], ['wKwame', 'Do you need a medic?'], ['wSora', 'I AM the medic.'], ['wKwame', 'That’s what worries me.']],
  [['wRafi', 'Nadia. Let’s all take one deep breath.'], ['wNadia', 'I was calm until you said that.'], ['wRafi', 'I hear your anger.'], ['wNadia', 'You’re about to.']],
  [['wKwame', 'Nadia, the lamp behind you.'], ['wNadia', 'What lamp?', 'crash'], ['wKwame', 'Never mind.']],
  [['wSora', 'Rafi, hold still. One small stitch.'], ['wRafi', 'You’re stitching my sleeve to yours.'], ['wSora', '…We walk to the clinic together. Slowly.']],
  [['wRafi', 'The dock workers and I had a good talk.'], ['wKwame', 'They threw you in the river.'], ['wRafi', 'Calmly.']],
  [['wNadia', 'Nobody gets past me.'], ['wSora', 'You’re standing on my bag.'], ['wNadia', 'And it didn’t get past me.']],
  [['wKwame', 'I negotiate. I never raise my voice.'], ['wKwame', '…WHO took my clipboard?'], ['wNadia', 'It’s under your arm.'], ['wKwame', 'Good. It’s been found. Well done, everyone.']],
  [['wSora', 'Day nine without an accident.'], ['wRafi', 'Yours or everybody’s?'], ['wSora', 'Careful with th—', 'crash'], ['wSora', 'Day zero.']]
];

// Who says what when (pure). `now` in seconds; gives { who, text, fresh, crash } or null while it is quiet.
export function banterTalk(list, rnd = Math.random) {
  let bag = [], talk = null, i = 0, until = 0, quiet = 2.5;
  return {
    pause(now, s) { talk = null; quiet = Math.max(quiet, now + s); },
    at(now) {
      if (!talk) {
        if (now < quiet) return null;
        if (!bag.length) bag = list.map((_, k) => k); talk = list[bag.splice(Math.floor(rnd() * bag.length), 1)[0]]; i = -1; until = 0;
      }
      const next = now >= until; if (next) { i++; if (i >= talk.length) { talk = null; quiet = now + 5 + rnd() * 5; return null; } until = now + 1.3 + talk[i][1].length * 0.05; }
      return { who: talk[i][0], text: talk[i][1], fresh: next, crash: next && talk[i][2] === 'crash' };
    }
  };
}
