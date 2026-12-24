#!/bin/sh
# Puts one of Justin's story clips (tall 9:16) into the game: sh tools/square-art/clip.sh CLIP.mp4 sera_floor
# Writes assets/cutscenes/NAME.mp4 (no sound), NAME.mp3 (its sound), NAME.jpg (its first picture). squareStory.js `film(NAME)` uses them.
# sera_floor cuts straight to sera_tree: its LAST picture has to show her where the FIRST one of sera_tree does.
set -e; O="$(dirname "$0")/../../assets/cutscenes/$2"
ffmpeg -v error -y -i "$1" -an -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart "$O.mp4"
ffmpeg -v error -y -i "$1" -vn -ac 2 -ar 44100 -b:a 80k "$O.mp3"
ffmpeg -v error -y -i "$1" -vf scale=720:1280 -frames:v 1 -q:v 4 "$O.jpg"
