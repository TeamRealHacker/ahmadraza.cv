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
| `rift.mp3` | Rift page transition (0.7 s: airy rising whoosh + soft pentatonic "pixel" blips as the blocks cover, a falling breath + quiet two-note glass tick as they dissolve) | **Original**, synthesised for this site by `scripts/gen-rift-sound.mjs` (no samples) | CC0 1.0 (dedicated to the public domain) |

The projector recording is the only non-CC0 file. It is credited in the site
footer ("Projector sound: Work With Sounds, CC BY 4.0"). Swap it for a CC0
recording and remove the credit if you prefer no attribution.

Processing: `ffmpeg -ac 1 -ar 44100 -b:a 48k` (projector: `-ss 14 -t 2.6`,
fade in 0.35 s, fade out 0.7 s, loudness-normalised to −20 LUFS).

### Re-making `rift.mp3`

```bash
node scripts/gen-rift-sound.mjs            # writes rift.wav (44.1 kHz mono, peak −3 dBFS)
ffmpeg -y -i rift.wav -af "loudnorm=I=-20:TP=-2:LRA=7" -ac 1 -ar 44100 -b:a 48k public/sounds/rift.mp3
```

The script is plain Node (no dependencies): band-passed noise sweeps, short sine grains on
a pentatonic set (E6–G7), and a decaying two-partial tone. Change the seed (`seed = 7`) for
a different scatter of blips, or the sweep ranges for a darker/brighter whoosh. Volume in the
site is `rift: 0.2` in `src/lib/sound.ts`; like every sound it is skipped when muted
(`ar_sound = off`) or under reduced motion, and it is fetched the first time a link is
hovered/touched so the first transition plays on time.
