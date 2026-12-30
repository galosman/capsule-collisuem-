// Talking scenes that bring their own music: scene id -> theme in music.js. Every other scene keeps the music of its place.
// 'darkTalk' is Justin's "Midnight Quota" (2026-12-26: "dark talking music, like the vp phone call scene, or any scenes that fit").
// 'coldTalk' is Justin's cat and dog track (2026-12-30: "for serious / dark talk scenes or colder missions").
// A whole stretch of a mission instead of one scene: `music: 'coldTalk'` on its steps (quotaBeast.js, beakHunt.js, valenFight.js).
// The phone call itself isn't a scene, main.js updateMusic gives it the same theme.
export const SCENE_MUSIC = {
  'cold-office': 'darkTalk',   // Cleo's prologue: the Bond Table, up to the fight
  'cold-table': 'darkTalk',
  'cold-guards': 'darkTalk',
  'cold-bond': 'darkTalk',     // and the signing after it
  'bh-brother': 'coldTalk'     // The Night Walk: the man whose sister he killed
};
