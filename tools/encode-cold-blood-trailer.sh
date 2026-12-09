#!/bin/sh
# Makes the web copies of the Cold Blood trailer that the homepage plays, from one source file.
#
#   sh tools/encode-cold-blood-trailer.sh /path/to/trailer_1080p.mp4 [still-seconds]
#
# Run it from the repository root. It writes into next/media/studio/:
#   cold-blood-trailer.mp4       1280x720, for phones and laptops
#   cold-blood-trailer-1080.mp4  1920x1080, for large screens
#   cold-blood-trailer.jpg       the still shown until the film is moving
# and sets data-still-at on the trailer's <video> in next/index.html to the still's time, because
# the page starts its first play on that same frame (so the change from still to film is unseen).
#
# To put a newer cut on the site: run this on the new file and commit what changed. Nothing else.
#
# The still (default 3.9 s) is the last moment of the opening shot: the temple fills the frame and
# the opening caption has gone. If a later cut opens differently, pass another time and look at
# the JPEG before committing.
#
# The page plays the trailer without sound, so no sound track is kept. The picture is dense line
# art, which needs more bits than ordinary video: at -crf 31 the files come to about 9 MB and
# 23 MB for a 63 second cut. A higher number is smaller and softer; 34 is where the brickwork
# starts to smear.
set -eu
src="${1:?usage: sh tools/encode-cold-blood-trailer.sh <trailer.mp4> [still-seconds]}"
still_at="${2:-3.9}"
out="next/media/studio"
page="next/index.html"
[ -f "$page" ] || { echo "run this from the repository root" >&2; exit 1; }

encode() { # <height> <output>
  ffmpeg -y -loglevel error -i "$src" -an -map_metadata -1 \
    -vf "fps=30,scale=-2:$1:flags=lanczos" \
    -c:v libx264 -profile:v high -pix_fmt yuv420p -preset slow -crf 31 -g 60 \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart "$2"
}
encode 720 "$out/cold-blood-trailer.mp4"
encode 1080 "$out/cold-blood-trailer-1080.mp4"
ffmpeg -y -loglevel error -ss "$still_at" -i "$src" -frames:v 1 -map_metadata -1 \
  -vf "scale=1280:-2:flags=lanczos" -q:v 10 "$out/cold-blood-trailer.jpg"

node -e '
const fs = require("fs");
const [file, at] = process.argv.slice(1);
const html = fs.readFileSync(file, "utf8");
if (!/data-still-at="[^"]*"/.test(html)) { console.error("no data-still-at in " + file); process.exit(1); }
const next = html.replace(/data-still-at="[^"]*"/, "data-still-at=\"" + at + "\"");
if (next !== html) fs.writeFileSync(file, next);
' "$page" "$still_at"

ls -l "$out"/cold-blood-trailer*
echo "still at $still_at s; look at $out/cold-blood-trailer.jpg before committing"
