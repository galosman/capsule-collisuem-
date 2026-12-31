// In-battle dialog (v2.57): every line the characters say during a fight. PLACEHOLDER WRITING by Claude for Justin
// to rewrite. Only the text matters here; when and how lines show lives in chatter.js.
//
// How to edit
//  - A line is 'speaker: text'. Speakers are commander ids (cleo, orphan...) or unit types (veiledSpy, bram...).
//  - Keep a line under 60 characters (tests/chatter.test.mjs checks), so the bubble stays small on a phone.
//  - An exchange is a list of 1 or 2 lines. Several exchanges per moment = one is picked, no repeats in a match.
//  - Text starting with * is a sound, drawn in italics ('* low growl').
//
// PAIRS: characters with a connection, when both stand on your side ('a+b', any order; a commander counts on the back
// line, on the field, or as an advisor). The FIRST speaker always reacts to the OTHER one:
//   start = the fight opens            ko   = the other one knocked out an enemy
//   hurt  = the other one is badly hurt   fall = the other one was knocked out (so only one line, no answer)
//   help  = the other one shielded, healed or covered the speaker     ult = the other one used their ULT
export const PAIRS = {
  // Cleo and her protégé, the nameless refugee she named and dressed with the staff
  'cleo+phattra': {
    start: [['cleo: Stand where I can see you, Phattra.', 'phattra: Always, my queen.'], ['phattra: You gave me a name. Watch me use it.', 'cleo: I expect nothing less.']],
    ko: [['cleo: I chose well when I named you.'], ['phattra: They forgot who they were facing.', 'cleo: Then remind the rest.']],
    hurt: [['cleo: Phattra! You do not fall today.', 'phattra: Not today.'], ['phattra: Cleo, get behind me!', 'cleo: A queen does not hide.']],
    fall: [['cleo: Phattra... they will pay for that.'], ['phattra: Cleo! No...']],
    help: [['phattra: You did not have to do that.', 'cleo: I protect what is mine.'], ['cleo: Good. You were watching.', 'phattra: I never stopped.']],
    ult: [['phattra: That is the staff I remember.'], ['cleo: Hold them still, Phattra. Beautiful.']]
  },
  'cleo+horusBlade': {
    start: [['horusBlade: The Eye is open, my queen.', 'cleo: Then show me their cracks.']],
    ko: [['cleo: Clean. As always.', 'horusBlade: Every armour has a seam.']],
    hurt: [['cleo: My blade does not break.', 'horusBlade: It only gets sharper.'], ['horusBlade: Shield the queen!', 'cleo: Look forward, not at me.']],
    fall: [['cleo: My blade... who dared?'], ['horusBlade: The queen has fallen!']],
    help: [['cleo: Well placed, my blade.']],
    ult: [['horusBlade: The staff burns. I see everything.']]
  },
  'cleo+compassScout': {
    start: [['cleo: Where does it point, Scout?', 'compassScout: To you, my queen. As always.']],
    ko: [['cleo: You found the way through.', 'compassScout: There is always one.']],
    hurt: [['cleo: Scout, come back to me.', 'compassScout: Already on the path.'], ['compassScout: The needle is shaking. Cleo?', 'cleo: Keep walking.']],
    fall: [['cleo: Who will find the way now?']],
    help: [['cleo: A better view. Thank you, Scout.']],
    ult: [['compassScout: Even my needle turned for that.']]
  },
  'cleo+veiledSpy': {
    start: [['cleo: What do you see?', 'veiledSpy: Fear. They saw you first.'], ['veiledSpy: I counted them twice, my queen.', 'cleo: Count them again when I am done.']],
    ko: [['cleo: They never saw you.', 'veiledSpy: Nobody does.']],
    hurt: [['cleo: You were seen, my eyes. Hide.', 'veiledSpy: It will not happen twice.'], ['veiledSpy: My queen, they are too close!', 'cleo: Then tell me which one first.']],
    fall: [['cleo: They have blinded me. Make them regret it.']],
    help: [['cleo: Nothing escapes my eyes.']],
    ult: [['veiledSpy: Oh, I wish you could see their faces.']]
  },
  'cleo+trayServant': {
    start: [['trayServant: Wine before or after, my queen?', 'cleo: After. This will be quick.']],
    ko: [['cleo: And they thought you only poured.', 'trayServant: I also serve knives.']],
    hurt: [['cleo: Put the tray down and breathe.', 'trayServant: Not a drop spilled.'], ['trayServant: My queen, you are bleeding!', 'cleo: Then bring me something red.']],
    fall: [['cleo: No one touches my table and walks away.']],
    help: [['cleo: You always know when.', 'trayServant: It is my job to listen.']],
    ult: [['trayServant: I will need a bigger tray.']]
  },
  'horusBlade+compassScout': {
    start: [['compassScout: I find them.', 'horusBlade: I end them.']],
    ko: [['compassScout: Told you. Left side.', 'horusBlade: You said right.']],
    hurt: [['compassScout: Blade, fall back to me!', 'horusBlade: Point me forward.']],
    fall: [['horusBlade: Scout! Hold on!']],
    help: [['horusBlade: Good step, Scout.']]
  },
  'veiledSpy+trayServant': {
    start: [['trayServant: Hear anything good lately?', 'veiledSpy: Later. They read lips.']],
    ko: [['veiledSpy: Nice hands.', 'trayServant: Years of practice.']],
    hurt: [['veiledSpy: Behind you, always behind you!', 'trayServant: Then say it sooner!']],
    fall: [['trayServant: No. Not you. Please, not you.'], ['veiledSpy: I should have seen it coming.']],
    help: [['veiledSpy: You are an angel with a tray.', 'trayServant: Drink. Then shoot.']]
  },

  // Orphan Man and the five from the cellar
  'orphan+kira': {
    start: [['kira: I already ran the numbers.', 'orphan: And?', 'kira: We win.'], ['orphan: Your call, Kira.', 'kira: Then stay close and keep up.']],
    ko: [['orphan: You saw that three moves ago.', 'kira: Four.']],
    hurt: [['orphan: Kira, behind my wall. Now.', 'kira: I can still count. Keep going.'], ['kira: You are taking too many hits!', 'orphan: That is the design.']],
    fall: [['orphan: Kira! Somebody get to her!'], ['kira: Get up. You promised us.']],
    help: [['kira: You could have warned me.', 'orphan: No time. You are covered.']],
    ult: [['kira: Everyone inside the ward. Move!']]
  },
  'orphan+talia': {
    start: [['talia: Race you to the far side.', 'orphan: Walk. Please.']],
    ko: [['orphan: Talia, that was reckless.', 'talia: That was fast. Different thing.']],
    hurt: [['orphan: Talia! Get back here!', 'talia: Okay, okay. Coming.']],
    fall: [['orphan: Too far. She went too far...'], ['talia: No no no. Get up!']],
    help: [['talia: I had that one!', 'orphan: I know. Humor me.']],
    ult: [['talia: Shiny. Can I run in this?']]
  },
  'orphan+bram': {
    start: [['bram: I stand in front today.', 'orphan: We stand in front.']],
    ko: [['orphan: Solid work, Bram.', 'bram: They walked into me.']],
    hurt: [['orphan: Bram, let me take the next one.', 'bram: Get in line.'], ['bram: Old man, you are cracking.', 'orphan: Walls crack. They still stand.']],
    fall: [['orphan: Bram... I had you. I had you.'], ['bram: Who holds the wall now?']],
    help: [['bram: That one was mine to take.', 'orphan: We share the weight.']],
    ult: [['bram: Now that is a wall.']]
  },
  'orphan+ezra': {
    start: [['orphan: Ezra, find a high spot.', 'ezra: Found it an hour ago.']],
    ko: [['orphan: Good eye, Ezra.', 'ezra: Good wind.']],
    hurt: [['orphan: They are on Ezra! Cover him!', 'ezra: Too close. Way too close.']],
    fall: [['orphan: I left him alone up there.'], ['ezra: Nameless is down. I repeat...']],
    help: [['ezra: Did not see that one. Thanks.']],
    ult: [['ezra: Clear shot, no wind. Perfect.']]
  },
  'orphan+jude': {
    start: [['jude: I made something. It might explode.', 'orphan: At them, Jude.']],
    ko: [['orphan: Was that supposed to happen?', 'jude: Sure. Yes. Totally.']],
    hurt: [['orphan: Jude, stay behind the barrier!', 'jude: My good parka!']],
    fall: [['orphan: Jude! He is just a kid!'], ['jude: I can fix him. I can fix this!']],
    help: [['jude: How do you build those so fast?', 'orphan: Practice. Eyes up.']],
    ult: [['jude: I want the schematics for that.']]
  },
  'kira+bram': {
    start: [['kira: Bram, two steps left.', 'bram: Always two steps left.']],
    ko: [['kira: Textbook.', 'bram: I do not read.'], ['bram: Remind me never to argue with you.', 'kira: You will anyway.']],
    hurt: [['kira: Bram, that is enough. Swap out.', 'bram: One more minute.'], ['bram: Get behind me, Kira!', 'kira: Only until I count to ten.']],
    fall: [['kira: Bram! ...Stay in formation. Stay.'], ['bram: Not Kira. NOT KIRA!']],
    help: [['bram: Heard you, boss.']]
  },
  'talia+jude': {
    start: [['jude: Do not step on my wires.', 'talia: Do not leave them where I run.']],
    ko: [['talia: You got one! With science!', 'jude: Told you it works.'], ['jude: I blinked and missed it.', 'talia: Everyone does.']],
    hurt: [['talia: Hey! Pick on someone faster!', 'jude: Yes! Pick on her!']],
    fall: [['talia: Jude? This is not funny.'], ['jude: Talia never gets caught. Never...']],
    help: [['talia: Nice timing, spark plug.']]
  },
  'kira+ezra': {
    start: [['kira: Ezra, eyes on the tall one.', 'ezra: Which tall one?', 'kira: All of them.']],
    ko: [['kira: Confirmed. Next target.', 'ezra: Already on it.']],
    hurt: [['kira: Ezra, relocate!', 'ezra: Relocating!']],
    fall: [['ezra: Kira? Kira, answer me.'], ['kira: We lost our eyes. Tighten up.']],
    help: [['ezra: Reloaded. Thanks, Kira.']]
  },

  // Arbiter Enforcers: Kael and Seraphina both wear the uniform and hate it
  'kael+enforcerRecruit': {
    start: [['enforcerRecruit: Sir! Ready, sir!', 'kael: Lose the salute. Keep the shield.']],
    ko: [['kael: You learn fast. Pity.']],
    hurt: [['kael: Recruit. Breathe. Step back.', 'enforcerRecruit: Yes, sir. Breathing, sir.']],
    fall: [['kael: Another one I could not reach.']],
    ult: [['enforcerRecruit: The academy never taught us THAT.']]
  },
  // Therma's assistants (v2.229, placeholders like everything in here; the running jokes are the ones from thermaTeam.js)
  'therma+kwame': {
    start: [['therma: Kwame. Is your radio off?', 'kwame: Yes. ...Now it is.'], ['kwame: I can go and talk to them first, Mayor.', 'therma: Take the rope.']],
    ko: [['therma: That was your talking voice?', 'kwame: My inside voice.']],
    hurt: [['therma: Kwame, breathe. Step back.', 'kwame: I am breathing. Loudly.']],
    fall: [['therma: Kwame? Answer your radio. Please.'], ['kwame: Mayor? Mayor, talk to me!']],
    help: [['therma: I owe you one.', 'kwame: Four. I count.']]
  },
  'therma+sora': {
    start: [['sora: Everybody drink some water!', 'therma: You heard the medic.'], ['therma: Sora, what happened to your hand?', 'sora: Paper cut. Four of them.']],
    ko: [['sora: Is he okay? I mean, good!', 'therma: Good.']],
    hurt: [['therma: Sora, you first. Then the others.', 'sora: That is not how it works!']],
    fall: [['therma: Medic! ...Oh, no. Sora.'], ['sora: Mayor! Hold still, I am coming!']],
    help: [['sora: Doctor\'s orders: stop getting hit.', 'therma: I will bring it up with them.']]
  },
  'seraphina+lucienHealer': {   // best friends since art school (Justin's canon); "Lucy" is her nickname
    start: [['seraphina: Got your book, Lucy?', 'lucienHealer: Always. Got mine, got yours.'], ['lucienHealer: Together?', 'seraphina: Together.']],
    ko: [['lucienHealer: Show-off.', 'seraphina: You were watching, though.'], ['seraphina: Lucy! With the book?!', 'lucienHealer: It is a heavy book.']],
    hurt: [['seraphina: Lucy, behind me. Now.', 'lucienHealer: I am fine. I am fine!'], ['lucienHealer: Sera, you are hurt. Hold still.', 'seraphina: In a minute.']],
    fall: [['seraphina: Lucy? LUCY!'], ['lucienHealer: Sera, no. Get up. Please.']],
    help: [['seraphina: What did you draw this time?', 'lucienHealer: Us. Hold still.']],
    ult: [['lucienHealer: Now THAT is a finished piece.']]
  },
  'seraphina+enforcerRecruit': {
    start: [['enforcerRecruit: Is it true you never miss?', 'seraphina: Watch the brushwork.']],
    ko: [['seraphina: Rough lines. Good instinct.']],
    hurt: [['seraphina: Stay behind me, recruit.', 'enforcerRecruit: Gladly.']],
    fall: [['seraphina: He did not choose this uniform.']],
    ult: [['enforcerRecruit: That was... art.']]
  }
};

// LEADERS: what your commander says about any capsule without a connection. {name} = that capsule's name.
export const LEADERS = {
  cleo: {
    start: ['{name}. Make them kneel.', 'Win this for your queen, {name}.'],
    ko: ['Lovely. Another, {name}.', 'They should have bowed.'],
    hurt: ['{name}, I did not say you could fall.'],
    fall: ['Someone will answer for {name}.']
  },
  phattra: {
    start: ['No one owns us here, {name}.', 'Walk with me, {name}.'],
    ko: ['Well struck, {name}.', 'One less chain.'],
    hurt: ['{name}, come to my side!'],
    fall: ['I will remember your name, {name}.']
  },
  therma: {
    start: ['Deep breath, {name}. In... and out.', 'How are we feeling, {name}? Good.'],
    ko: ['Healthy way to let it out, {name}!', 'Feel that? That is progress.'],
    hurt: ['Stay with me, {name}. Eyes on me.'],
    fall: ['Rest now, {name}. We carry on.']
  },
  kael: {
    start: ['Stay sharp, {name}.', 'No speeches. Move, {name}.'],
    ko: ['Next.', 'Clean work, {name}.'],
    hurt: ['{name}, fall back. That is an order.'],
    fall: ['Not again...']
  },
  seraphina: {
    start: ['Blank canvas, {name}. Shall we?', 'Precise strokes, {name}.'],
    ko: ['A fine stroke, {name}.', 'Leave the canvas clean.'],
    hurt: ['Hold your form, {name}.'],
    fall: ['Unfinished. Forgive me, {name}.']
  },
  orphan: {
    start: ['Stay in range, {name}. I have you.', 'Every number adds up, {name}.'],
    ko: ['Good. Now back in cover, {name}.', 'That holds. Keep going.'],
    hurt: ['{name}, get behind the barrier!'],
    fall: ['I was one step short, {name}.']
  }
};

// VOICES: what a capsule says for itself. start = the answer to the commander's opening line, ko = after its own KO.
export const VOICES = {
  thermaMoods: { start: ['Stay close to me. All of you.'], ko: ['Breathe. It\'s over.'] },
  thermaIce: { start: ['Could you... not stand so close?'], ko: ['I\'m sorry. I\'m so sorry.'] },
  thermaFire: { start: ['Everybody. Step back.'], ko: ['I said STEP BACK.'] },
  kael: { start: ['I go first. Try to keep up.'], ko: ['Stay down.', 'Next.'] },   // v2.228 the four as characters on the squad
  seraphina: { start: ['Fresh canvas. Let me start.'], ko: ['And that is the last stroke.', 'Clean.'] },
  orphan: { start: ['Stay close to me. I will take it.'], ko: ['I did not think that would work.'] },
  phattra: { start: ['Hold still. This is quicker if you hold still.'], ko: ['Nobody\'s vessel.', 'She taught me that one.'] },
  cleo: { start: ['I came myself. Be grateful.'], ko: ['Kneeling suits you.', 'Who else?'] },
  valen: { start: ['...'], ko: ['...I don\'t lose.'] },   // words of all three: Justin's, these are placeholders. The two royals don't speak.
  firstMaiden: { start: ['* lifts her lantern'], ko: ['* bows her head'] },
  cassius: { start: ['* armor creaks'], ko: ['* rests the axe on his shoulder'] },
  kwame: { start: ['I tried talking to them. Rope it is.'], ko: ['Stay down. I\'ll untie you later.'] },
  sora: { start: ['Bandages, check. Tape, check. Ow. Check.'], ko: ['Does anybody need a medic? Not you.'] },
  rio: { start: ['Six shots. Try to be worth one.', 'Somebody here has a price. I read the list twice.'], ko: ['Paid in full.', 'Nothing personal. It never is.'] },
  sphinxBull: { start: ['Our own water bowl. That is all we asked for.', 'Whoever wins gets to throw the ball. Right, Ruffy?'], ko: ['Bad human.'] },
  sphinxBullBig: { start: ['How do YOU like the leash?'], ko: ['Did you ever fill the bowl? No.', 'Stay. Good human.'] },
  lucienHealer: { start: ['There is room on this page for everybody.'], ko: ['Sorry! Sorry. Are you all right?'] },
  londonBeak: { start: ['No rush. I can wait.'], ko: ['There. That is better.'] },
  kaelYoung: { start: ['Point me at them.'], ko: ['Stay down. Please.'] },
  flameDragon: { start: ['* eager crackle'], ko: ['* smug puff of smoke'] },
  ironKnight: { start: ['The line will hold.'], ko: ['None shall pass.'] },
  seaSerpent: { start: ['* bubbling laugh'], ko: ['* bubbling laugh'] },
  shadowFiend: { start: ['* flickers'], ko: ['* gone before it lands'] },
  forestGolem: { start: ['* mossy rumble'], ko: ['* slow, pleased rumble'] },
  valkyrie: { start: ['By my oath.'], ko: ['My oath stands.'] },
  wraith: { start: ['I never left.'], ko: ['Stay a while...'] },
  pyroclast: { start: ['* bubbles over'], ko: ['* happy splash of lava'] },
  tidewarden: { start: ['The tide is patient.'], ko: ['The tide hits back.'] },
  briarbow: { start: ['* a string draws tight'], ko: ['* rustles proudly'] },
  solarion: { start: ['* deep engine hum'], ko: ['* the hum grows louder'] },
  enforcer: { start: ['CROWD CONTROL ACTIVE.'], ko: ['GATE SECURED.'] },
  rimeback: { start: ['* cracking ice'], ko: ['* slow frosty snort'] },
  scrapper: { start: ['Got pipes. Got tape. Good.'], ko: ['And I am keeping the parts.'] },
  thug: { start: ['You are paying, right?'], ko: ['No refunds.'] },
  bountyHunter: { start: ['Contract accepted.'], ko: ['Target closed.'] },
  enforcerRecruit: { start: ['Helmet on!'], ko: ['Did you see that?!'] },
  horusBlade: { start: ['I see the cracks.'], ko: ['The Eye saw it first.'] },
  compassScout: { start: ['Path found.'], ko: ['Right where it pointed.'] },
  veiledSpy: { start: ['Already watching.'], ko: ['Too easy to read.'] },
  trayServant: { start: ['At your service.'], ko: ['Compliments of the house.'] },
  kira: { start: ['I have a plan.'], ko: ['As calculated.'] },
  talia: { start: ['Catch me later!'], ko: ['Too slow!'] },
  bram: { start: ['Behind me.'], ko: ['Stay down.'] },
  ezra: { start: ['Scope is clear.'], ko: ['One shot.'] },
  jude: { start: ['Batteries charged!'], ko: ['It worked? It WORKED!'] }
};
