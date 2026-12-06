# Punching Game

A 1–2 player co-op pixel-art platformer. Pick a level on the start screen (press **P** there to switch between 1 and 2 players):

1. **Graveyard** — zombies burst out of the ground and brick walls; jump the slime rivers.
2. **Supermarket** — skeletons drop from the ceiling or rise through the floor; jump the shelving, freezers and checkouts, ride the hanging lights, and punch trolleys into the skeletons (a trolley breaks after 3 skeletons or when it hits something).

Get to the EXIT to finish a level. `?level=2` in the URL skips the menu.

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
- `audio.js` — soundtrack and sound effects. Uses files in `assets/audio/` when listed in `assets/audio/audio-manifest.js`, otherwise synthesises its own.
- `tools/sprite-art.js` — the procedural pixel-art characters and their animation poses.
- `tools/build-sprites.js` — regenerates `assets/*.png`: `node tools/build-sprites.js`
- `tools/cut-sounds.js` — cuts the soundtrack loop and sound effects from audio files (needs ffmpeg). Run it with no arguments for usage.
- `sprites.html` / `audio-review.html` — preview every sprite animation and audio clip.
