# Sounds

All sound effects live in `public/sounds/` as small mono MP3s (48 kbps). They are
lazy-loaded on the first interaction, played at low volume, muted with the
speaker toggle (choice saved in `localStorage` as `ar_sound`), and skipped when
the visitor prefers reduced motion.

| File | Used for | Source | License |
|---|---|---|---|
| `bulb.mp3` | Pulling the bulb cord (theme switch) | Kenney — *RPG Audio* pack, `metalClick.ogg` (real recorded metal click) — https://kenney.nl/assets/rpg-audio | CC0 1.0 |
| `projector.mp3` | Projector starting / running (2.6 s cut with fades) | *Super 8 movie projector – projection*, Work With Sounds project, Wikimedia Commons — https://commons.wikimedia.org/wiki/File:WWS_Super8MovieProjector8211Projection.ogg | **CC BY 4.0** (attribution required: "Work With Sounds / Wikimedia Commons") |
| `clack.mp3` | Projector slide change | Kenney — *RPG Audio* pack, `metalLatch.ogg` — https://kenney.nl/assets/rpg-audio | CC0 1.0 |
| `folder.mp3` | Opening the projects folder (paper flip) | Kenney — *RPG Audio* pack, `bookFlip1.ogg` — https://kenney.nl/assets/rpg-audio | CC0 1.0 |
| `press.mp3` | CV button press | Kenney — *UI Audio* pack, `switch3.ogg` — https://kenney.nl/assets/ui-audio | CC0 1.0 |
| `tick.mp3` | Dock hover / tap tick | Kenney — *Interface Sounds* pack, `tick_001.ogg` — https://kenney.nl/assets/interface-sounds | CC0 1.0 |

The projector recording is the only non-CC0 file. It is credited in the site
footer ("Projector sound: Work With Sounds, CC BY 4.0"). Swap it for a CC0
recording and remove the credit if you prefer no attribution.

Processing: `ffmpeg -ac 1 -ar 44100 -b:a 48k` (projector: `-ss 14 -t 2.6`,
fade in 0.35 s, fade out 0.7 s, loudness-normalised to −20 LUFS).
