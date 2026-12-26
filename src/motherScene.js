// The mother with her child, leaving the South for good (v2.170, Justin's clip and words; the child's last line is Claude's,
// Justin said yes to it). It belongs right after the fight against the Black Market crew in the South, which isn't built yet.
// Until then it opens The Night Walk. To move it: take MOTHER_STEP out of beakHunt.js and put it into the other mission's steps.
// The words are part of the movie. To change them: LINES in /mnt/project-files/the-south/mother-and-child/words.py, then a new
// file name here. The movie starts black, so its still picture only stands in when a phone can't play it (`dark`).
export const MOTHER_STEP = { k: 'video', id: 'south-mother', src: 'assets/cutscenes/south_mother.mp4', poster: 'assets/cutscenes/south_mother.jpg', dark: true };
