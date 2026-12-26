# AATIK's RACING GAME

A Three.js racing game in plain HTML, CSS and JavaScript. There is no build step.

## Always push changes

Whenever a new change is made, commit it and push it to the remote (`origin`, branch `main`) without waiting to be asked.

1. Check that the game still loads and plays without console errors.
2. Commit only the files that belong to the change, with a short message saying what changed.
3. Run `git push origin main`.
4. Tell the user that it was pushed, or why it was not.

This repository is public, so never commit passwords, keys or personal details. If the push is rejected, pull the newer changes and sort out any conflicts. Never force-push.

## Files

- `index.html`: the page, start screen, race display and touch controls
- `style.css`: all styling, including tablet and phone layouts
- `cars.js`: builds the 3D cars; colours, numbers and shapes are in `CAR_SPECS` at the top
- `sounds.js`: all sound effects, made in code with Web Audio (no audio files)
- `script.js`: maps, ramps (jump and barrel roll), driving, rivals, laps, ranking, controls and camera; settings and `MAPS` are at the top

The game must keep working when `index.html` is opened straight from disk, so keep the `.js` files as ordinary scripts, not modules.
