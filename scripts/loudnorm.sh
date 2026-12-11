#!/bin/sh
# Brings a render to -16 LUFS with peaks under -1.5 dBTP, the usual level for
# video played from slides or the web. Two passes (measure, then a linear
# gain) so the mix keeps its dynamics; the video stream is copied untouched.
# Usage: scripts/loudnorm.sh in.mp4 out.mp4

set -e
in=$1
out=$2
target="I=-16:TP=-1.5:LRA=11"

stats=$(ffmpeg -hide_banner -nostats -i "$in" -af "loudnorm=$target:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$stats" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }

ffmpeg -hide_banner -loglevel error -y -i "$in" -c:v copy -c:a aac -b:a 256k -af \
  "loudnorm=$target:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true" \
  "$out"
echo "$out: $(ffmpeg -hide_banner -nostats -i "$out" -af ebur128 -f null - 2>&1 | grep -E '^ +I:' | tail -1 | tr -s ' ')"
