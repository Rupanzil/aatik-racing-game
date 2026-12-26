# AATIK's RACING GAME

A Three.js racing game in plain HTML, CSS and JavaScript. There is no build step.

## Always push changes

Whenever a new change is made, commit it and push it to the remote (`origin`, branch `main`) without waiting to be asked.

1. Check that the game still loads and plays without console errors.
2. Commit only the files that belong to the change, with a short message saying what changed.
3. Run `git push origin main`.
4. Tell the user that it was pushed, or why it was not.

This repository is public, so never commit passwords, keys or personal details. If the push is rejected, pull the newer changes and sort out any conflicts. Never force-push.

## How the code is organised

Each file does one job and says what it is at the top.

- `index.html`: the page. It lists every script in the order it loads.
- `css/`: one stylesheet per screen; `screen-sizes.css` holds the tablet and phone layouts.
- `js/main.js`: creates every part, joins them together and runs the loop.
- `js/config/`: numbers to tune. `settings.js` (driving, nitrous, ramps, camera), `maps.js`, `cars.js`.
- `js/game/`: the rules. Track shape, driving, jumping, rivals and the race itself. No drawing, page or sound code in here.
- `js/world/`: draws a map. `world.js` calls one builder per thing (ground, road, tunnels, water, ramps, plants, hills, start area). `land.js` works out the shape of the land; `strips.js` makes anything long that follows the track.
- `js/cars/`: draws the cars.
- `js/view/`: the camera, and the water and dust that cars throw up.
- `js/controls/`: keyboard and touch.
- `js/audio/`: sound effects made in code (no audio files), and which one plays when.
- `js/ui/`: start screen, race display and results.
- `js/lib/`: small shared helpers.

## Heights

- A car's `y` is its height above the road. `ground` is the road's own height there. Add them to get where it is in the world.
- Each map's `heights`, `tunnels`, `gravel` and `river` are in `js/config/maps.js`. The river is always at height 0.

## Rules for new code

- The game rules announce what happened with `events.emit('land', …)`; sounds, camera and messages listen with `events.on`. Rules never call them directly.
- Give each file one job, and each function one short task with a clear name.
- Put numbers someone might want to tune in `js/config/`.
- Each file adds plain functions such as `createHud(…)`, and gets what it needs as arguments. Add new files to `index.html`.
- The game must keep working when `index.html` is opened straight from disk, so keep the `.js` files as ordinary scripts, not modules.
