# Stillwater — one quiet lake, twelve fish, one long golden day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/netsupertwo-hub/stillwater-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/netsupertwo-hub/stillwater-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete, original fishing game that plays offline in a desktop browser
from its own files. No build step, no network, no image or audio assets —
the lake is painted with canvas paths and every sound is synthesized.

![An Epic Moon Koi leaping on the line at golden hour](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in Chrome, or run `node serve.ts` and visit the
printed address. Keyboard, mouse and touch all work.

- **Cast by depth.** Hold SPACE / mouse to charge, release to throw. Where
  the bobber lands decides what can bite: the reed shallows (small, quick),
  open water (honest fighters), or the deep channel (the big secrets).
- **Hook on the blink.** Fish shadows cruise in, the bobber dips, "!" pops.
  Hook within the first blink for a *perfect hook* bonus; hesitate and the
  bait is gone.
- **Read the fight.** Hold to reel, ease off while the fish pulls. The
  tension bar runs green → gold → red: sit in the red and the line snaps,
  give it too much slack and it shakes the hook. Tired fish pull weakly and
  leap at the surface with their rarity showing.
- **One long golden day.** Dawn to dusk in about three and a half minutes:
  the sky, sun, cabin lamps and stars all move, weather turns (clear,
  breeze, soft rain, mist), and Epic and Legendary fish only stir at
  golden hour.
- **What the day was worth.** 12 species from Sun Perch to the Legendary
  Stillwater King, a catch log with counts and best weights, four daily
  quests, a streak bonus up to +50%, and a lakeside shop of 8 items —
  rods, baits, a rowboat that changes where you fish from, a landing net,
  a dusk lantern, a lucky bobber. Day-end score with an S–D grade.
  Progress saves in `localStorage`.

Keys: `SPACE` cast / hook / reel · `B` shop · `L` log · `P` pause · `M` mute.

## Design notes

- **Spots and times matter:** species live in depth zones, weather shifts
  bite speed and rare rates, and the two rarest fish are golden-hour
  creatures — the same cast is a different bet at 07:00 and at 19:00.
- **Gear changes the cast, not just the numbers:** the rowboat moves the
  angler onto the water and every cast lands deeper; the lantern stretches
  golden hour; bait changes both bite speed and who notices.
- **A catch needs reading:** the fight is a rhythm of pull and rest that
  weakens as the fish tires, so mashing the reel button snaps lines.
- **Structure:** `game/src/config.js` (species, zones, gear, sky),
  `game/src/render.js` (the painted lake, fish, HUD, panels),
  `game/src/main.js` (state and rules), `game/src/audio.js` (synthesized
  sound). `main.ts` hands the game in with the kit's dossier library.

## Screenshots

| | |
|---|---|
| ![Title](screenshots/2-title.jpg) | ![Shop](screenshots/3-shop.jpg) |
| ![Legendary catch](screenshots/4-caught.jpg) | |

MIT licensed. Built for make.fun's best fishing game bounty.
