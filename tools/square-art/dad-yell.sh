#!/bin/sh
# Dad's yells from Justin's recordings (originals: story-refs/seraphina-prologue/dad-yell-originals in the project folder).
# Run: sh tools/square-art/dad-yell.sh RECORDING NAME FROM SECONDS      e.g. "New Recording 3.m4a" dad_yell_2 0.35 1.8
# PITCH = the voice (1 = untouched), CURSE = how loud the deep growl under it is (0 = off), ROOM = how much the tiles echo (0 = off)
set -e; mkdir -p "$(dirname "$0")/../../assets/audio"; PITCH=${PITCH:-0.88}; CURSE=${CURSE:-0.32}; ROOM=${ROOM:-1}
out="$(dirname "$0")/../../assets/audio/$2.mp3"; tmp=$(mktemp -d)
ffmpeg -v error -y -ss "$3" -t "$4" -i "$1" -filter_complex "[0:a]aformat=sample_rates=44100:channel_layouts=mono,highpass=f=85,afftdn=nr=10:nf=-45,afade=t=in:d=0.03,areverse,afade=t=in:d=0.12,areverse,apad=pad_dur=0.55,asplit[a][b];\
[a]rubberband=pitch=$PITCH[voice];[b]rubberband=pitch=0.56,asoftclip=type=tanh,lowpass=f=1400,tremolo=f=17:d=0.35,volume=$CURSE[curse];\
[voice][curse]amix=inputs=2:normalize=0,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,asplit[dry][w];\
[w]highpass=f=300,lowpass=f=5200,aecho=1:0.7:23|37|53|71|97|131:0.42|0.36|0.3|0.24|0.17|0.11,volume=$(awk "BEGIN{print 0.4*$ROOM}")[wet];[dry][wet]amix=inputs=2:normalize=0" -ar 44100 "$tmp/a.wav"
gain=$(ffmpeg -hide_banner -i "$tmp/a.wav" -af ebur128 -f null - 2>&1 | awk '/^ *I:/{v=$2} END{print -14-v}')   # every yell equally loud
ffmpeg -v error -y -i "$tmp/a.wav" -af "volume=${gain}dB,alimiter=limit=0.89:level=0" -t "$(awk "BEGIN{print $4+0.35}")" -ac 1 -b:a 80k -map_metadata -1 "$out"; rm -r "$tmp"; ls -l "$out"
