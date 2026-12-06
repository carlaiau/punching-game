# Punching Game

A 1–2 player co-op pixel-art platformer for kids.

It starts on a character select screen with five fighters: Lenny, Goldie, Sarah (long brunette hair), Frankie (long blonde hair) and Carl. Each player changes character with left/right and picks with down (up to change your mind); two players can't pick the same one. Press **1** or **2** there, or in the menu room, for one or two players — with one player, either key set works.

The menu is a little room you play in: jump up to a doorway and stand in it to start that level. Press **Esc** there to go back and change characters. Finishing a level brings you back to the room and ticks its door.

1. **Graveyard** — zombies burst out of the ground and brick walls; jump the slime rivers.
2. **Pak n Save** — skeletons drop from the ceiling or rise through the floor; jump the shelving, freezers and checkouts, ride the hanging lights, and punch trolleys into the skeletons (a trolley breaks after 3 skeletons or when it hits something).
3. **The Farm** — everyone starts on a quad bike. Hop the hay bales, cows and the hatchback; for the farmhouse, garage and ute, take a run-up and hit the ramp fast (too slow and you bounce off and try again), or get off and climb the ladders. **Hold W / ↑ for 2 seconds** to get on or off your quad, or into or out of the ute (driver + one in the back) or the black car (driver + passenger). Inside a car the sheep can't get you, but you can't punch; cars can jump. Crazy sheep charge in from the sides.

4. **The Esplanade** — a long seafront promenade. Jump the handrails, parked cars, benches and the seal monument. Seagulls and seals are friendly; sharks fin through the surf, leap onto the promenade and come after you with massive teeth.

Get to the EXIT to finish a level. `?level=3` in the URL jumps straight into a level.

## Play

The game loads image and sound files, so serve the folder rather than opening `index.html` directly:

```bash
python3 -m http.server
```

Then open http://localhost:8000.

| | Move | Jump | Punch |
|---|---|---|---|
| **P1** | A / D | W | S |
| **P2** | ← / → | ↑ | ↓ |

**R** restart · **Esc** menu · **M** mute · **F** fullscreen. In 1-player mode either key set works. With 2 players, stand next to a downed partner to revive them.

## Files

- `index.html` — the game. Difficulty settings are in the `DIFF` table near the top.
- `supermarket.js` — level 2: store art and the punchable trolleys.
- `farm.js` — level 3: farm art, the quad bike, ramps, ladders and drivable cars.
- `beach.js` — level 4: seafront art, seagulls and seals.
- `audio.js` — soundtrack and sound effects. Uses files in `assets/audio/` when listed in `assets/audio/audio-manifest.js`, otherwise synthesises its own.
- `tools/sprite-art.js` — the procedural pixel-art characters and their animation poses.
- `tools/build-sprites.js` — regenerates `assets/*.png`: `node tools/build-sprites.js`
- `tools/cut-sounds.js` — cuts the soundtrack loop and sound effects from audio files (needs ffmpeg). Run it with no arguments for usage.
- `sprites.html` / `audio-review.html` — preview every sprite animation and audio clip.
