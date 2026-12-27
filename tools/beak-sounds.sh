#!/bin/sh
# London Beak's sounds, cut from Justin's two recordings (originals: london-beak/sounds/originals in the project folder).
# PLACEHOLDERS until a real voice is recorded: put the new recordings there under the same names and run it again.
# Run: sh tools/beak-sounds.sh FOLDER_WITH_ORIGINALS
# After a new recording: check the FROM / SECONDS numbers here and the times in src/snapScene.js (SNAP_SCENE, BEAK_SOUNDS).
set -e; IN=$1; OUT="$(dirname "$0")/../assets/audio"; tmp=$(mktemp -d)
cut() {   # file, name, from, seconds, fade out
  ffmpeg -v error -y -ss "$3" -t "$4" -i "$IN/$1.wav" -af "aformat=sample_rates=44100:channel_layouts=mono,highpass=f=60,afade=t=in:d=0.02,areverse,afade=t=in:d=$5,areverse" "$tmp/a.wav"
  gain=$(ffmpeg -hide_banner -i "$tmp/a.wav" -af ebur128 -f null - 2>&1 | awk '/^ *I:/{v=$2} END{print -16-v}')   # all equally loud; how loud they play is in snapScene.js
  ffmpeg -v error -y -i "$tmp/a.wav" -af "volume=${gain}dB,alimiter=limit=0.89:level=0" -ac 1 -b:a 80k -map_metadata -1 "$OUT/$2.mp3"; ls -l "$OUT/$2.mp3"
}
cut you_are_perfect  londonBeak_snap   0    3.4  0.08   # his line
cut crash_out_animal londonBeak_rattle 0.42 1.4  0.08   # the dry crackle before it breaks out of him
cut crash_out_animal londonBeak_snarl  2.02 1.4  0.15   # two short bursts
cut crash_out_animal londonBeak_roar   3.68 3.0  0.5    # the long one
rm -r "$tmp"
# The clip for the first time he goes berserk in Sera's boss fight = the last 4 seconds of the video, from the scream on.
MOVIE="$(dirname "$0")/../assets/cutscenes/londonBeak_crashout"; F=3.7; V="$IN/london-beak-crashout.mp4"
gain=$(ffmpeg -hide_banner -ss $F -t 4 -i "$V" -vn -af ebur128 -f null - 2>&1 | awk '/^ *I:/{v=$2} END{print -20-v}')   # a little under the other movies (Justin: not too loud)
ffmpeg -v error -y -ss $F -t 4 -i "$V" -af "volume=${gain}dB,afade=t=in:d=0.03,afade=t=out:st=3.8:d=0.2" -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart -map_metadata -1 "$MOVIE.mp4"
ffmpeg -v error -y -i "$MOVIE.mp4" -frames:v 1 -q:v 4 "$MOVIE.jpg"; ls -l "$MOVIE".*
