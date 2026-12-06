# Punching Game

A 2-player co-op pixel-art platformer. Punch your way through zombies that burst out of the ground and walls, jump the slime rivers, and get both players to the EXIT.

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

**R** restart · **M** mute · **F** fullscreen. Stand next to a downed partner to revive them.

## Files

- `index.html` — the game. Difficulty settings are in the `DIFF` table near the top.
- `audio.js` — soundtrack and sound effects. Uses files in `assets/audio/` when listed in `assets/audio/audio-manifest.js`, otherwise synthesises its own.
- `tools/sprite-art.js` — the procedural pixel-art characters and their animation poses.
- `tools/build-sprites.js` — regenerates `assets/*.png`: `node tools/build-sprites.js`
- `tools/cut-sounds.js` — cuts the soundtrack loop and sound effects from audio files (needs ffmpeg). Run it with no arguments for usage.
- `sprites.html` / `audio-review.html` — preview every sprite animation and audio clip.
