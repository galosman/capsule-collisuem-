// A boss you have to tie up first, and people who are only DOWN instead of out (Justin 2026-12-30, for the smuggler in the South).
// Pure data + what the header of a battle can switch on; the rules live in rules.js ("tie him up", "down, not out").
//
// goal.wrap (Justin: "tie him up twice or three times then you have a window to hit him", "one-two turns to hit him with a sera cleanse move"):
//   need    strings that have to be on him at the same time
//   turns   how many of your turns the window lasts, the one it opens in included
//   shell   the share of every hit that gets through while he is loose
//   tear    how many strings he tears off at the end of each of his turns, the oldest first
//   wash    Art Cleanse, once per window: this share of his full health, whatever armor he has
//   loose   damage to everybody next to him as he breaks out
// His strings hold longer than the others: they stay until he tears them, until whoever is at the other end falls, or until the thrower falls.
// He has to be goal.who. While he is tied up he does nothing at all.
//
// goal.downs: true (Justin: "when people are downed in boss fights you have a turn to heal them with Lucien or any heal move"): whoever of yours falls
// lies on the ground through your next turn. Any healing skill that reaches them gets them up with as much health as it heals, ready to act.
// Nobody comes: out for good. goal.needs = [unit types]: if one of these is out for good, the fight is lost, so nobody is ever stuck.
export const WRAP = { need: 3, turns: 2, shell: 0.25, tear: 1, wash: 0.3, loose: 14 };
