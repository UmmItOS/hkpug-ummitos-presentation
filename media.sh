#!/usr/bin/env bash
# Cut the deck's clips and pictures into media/. Needs ffmpeg, ImageMagick and
# python3, plus the UmmItOS, Video and www repos beside this one (or UMMITOS_ROOT).
# The film and pop.wav are gitignored in Video, so they must already be rendered.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
root=${UMMITOS_ROOT:-$here/..}
film=$root/Video/out/ummitos-film.mp4
out=$here/media
mkdir -p "$out/scenes"

ff() { ffmpeg -nostdin -loglevel error -y "$@"; }
encode=(-vf scale=1280:720 -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart)
clip() { ff -ss "$2" -t "$3" -i "$film" "${encode[@]}" -crf 20 "$out/$1.mp4"; }
frame() { ff -ss "$2" -i "$3" -frames:v 1 "$out/$1.png"; }

# name, start and length in seconds, cover frame within the clip
while read -r name start len cover; do
    clip "$name" "$start" "$len"
    frame "$name-cover" "$cover" "$out/$name.mp4"
done <<'CLIPS'
timecode 62 2 1
shot 107 5 1.6
accent 26 4 1.8
tile 73 4 2.5
end 172 6 4.5
CLIPS

ff -i "$film" "${encode[@]}" -preset slow -crf 27 "$out/film.mp4"
frame film-cover 176.5 "$film"
frame code 159.6 "$film"
frame threads 108 "$film"

cp "$root/www/public/ummitos-displays.mp4" "$out/displays.mp4"
cp "$root/www/public/ummitos-bar.mp4" "$out/bar.mp4"
cp "$root/www/public/docs-install-menu.png" "$out/install.png"
frame displays-cover 3 "$out/displays.mp4"
frame bar-cover 6 "$out/bar.mp4"
ff -ss 6.8 -i "$out/displays.mp4" -frames:v 1 -vf 'crop=1280:720:0:40,scale=1920:1080:flags=lanczos' "$out/title.png"

# One frame per scene, 60% of the way through it.
find "$out/scenes" -name '*.jpg' -delete
python3 -I - "$root/Video/src/film/scenes.json" <<'PY' | while read -r n t; do
import json, sys
beat = 0
for i, (_, beats, *_) in enumerate(s for c in json.load(open(sys.argv[1]))["chapters"] for s in c["scenes"]):
    print(f"{i:02d} {(beat + beats * 0.6) / 2}")
    beat += beats
PY
    ff -ss "$t" -i "$film" -frames:v 1 -vf scale=640:-1 "$out/scenes/$n.jpg"
done
montage "$out"/scenes/*.jpg -tile 8x -geometry 320x180+3+3 -background '#141423' -quality 88 "$out/grid.jpg"

cp "$root/Video/public/film/pop.wav" "$out/pop.wav"
ff -i "$out/pop.wav" -filter_complex 'aformat=channel_layouts=mono,showwavespic=s=1280x500:colors=#B27AF5' -frames:v 1 "$out/wave-raw.png"
magick -size 1280x500 xc:'#241F3D' "$out/wave-raw.png" -composite "$out/wave.png"
magick -size 480x180 xc:'#5003C0' -fill '#E8E8F0' -draw 'polygon 50,50 50,130 115,90' \
    -font "$(fc-match -f '%{file}' 'sans:bold')" -pointsize 52 -gravity West -annotate +145+0 'Play pop' "$out/play.png"
echo "media ready: $out"
