# Media

Slides 2, 5, 6, 9, 11, 12, 13 and 15 play video; slide 14 plays `pop.wav` behind a "Play pop" button. Each has a cover frame.

## Sub-features

- `media.video`: 8 mp4 parts that decode.
- `media.audio`: one wav part.
- `media.cover`: every clip shows a cover image before it plays.

## How to get to it (user POV)

- In slideshow mode, click the video or the Play pop button.

## Driving it with verify.sh

Preconditions: doctor ok.

- Run: `verify.sh run`. `media.txt` lists 8 mp4 and 1 wav with durations: the film is about 178 s, the clips 2 to 20 s, the wav 0.16 s.
- Look: on `sheet.png` each media slide shows a cover frame, not a blank box.

## Gotchas

- LibreOffice headless cannot play media, so playback in PowerPoint stays unverified.
- Never use footage of the real desktop, the lock screen or the battery screen: they show personal data. Media comes from the film and www only.
