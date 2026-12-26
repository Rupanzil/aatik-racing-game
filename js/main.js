// Starts the game: loads Three.js, creates each part and joins them together.
//
// Three.js is loaded with import() so index.html also works when it is opened
// straight from disk (module scripts are blocked on file:// pages).
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js';

import(THREE_URL).then(startGame).catch((error) => {
	console.error(error);
	document.getElementById('start').textContent = "Couldn't load";
	document.getElementById('controls').textContent =
		'The 3D engine did not load. Check your internet connection and refresh.';
});

function startGame(THREE) {
	const events = createEvents();
	const race = createRace(CAR_SPECS.map(createCar), events);

	// What you see
	const graphics = createGraphics(THREE);
	const stage = createStage(graphics, document.getElementById('game'));
	const world = createWorld(graphics, stage.scene);
	const carViews = createCarViews(graphics, stage.scene, race);
	const camera = createRaceCamera(THREE, stage.camera, race, events, world.heightAt);
	const spray = createSpray(graphics, stage, race, events);

	// What you hear
	const sounds = createSounds();
	const raceSounds = createRaceSounds(sounds, race, events);
	const soundButton = createSoundButton(sounds);

	// What you press
	const fullScreen = createFullScreen();
	const controls = createControls({
		getStage: () => race.stage,
		actions: {
			menu: race.showMenu,
			nitro: race.toggleNitro,
			reset: race.backOnTrack,
			sound: soundButton.toggle,
			fullScreen: fullScreen.toggle,
			leaveFullScreen: fullScreen.escape,
		},
		onSwitch: stage.resize,
	});
	race.readControls = controls.read;

	// Screens. This comes first, so a screen is visible before its buttons get focus.
	events.on('stage', ({ stage: name }) => {
		document.body.dataset.screen = name === 'countdown' ? 'race' : name;
		if (name === 'countdown') document.activeElement.blur();
		if (name === 'menu') {
			controls.release();
			menu.focus();
		}
	});

	const menu = createMenu(THREE, { onMap: chooseMap, onCar: chooseCar, onStart: race.start });
	const hud = createHud(race, events);
	createResults(race, events, {
		onNextMap() {
			chooseMap(MAPS.indexOf(race.track.map) + 1);
			race.start();
		},
		onAgain: race.start,
		onMenu: race.showMenu,
	});

	events.on('finish', ({ car }) => {
		if (car === race.player) controls.release();
	});

	function chooseMap(i) {
		const map = MAPS[i];
		const track = createTrack(THREE, map);
		menu.selectMap(i);
		stage.dress(map.look);
		const reflection = stage.reflectionOf(map.look);
		carViews.reflect(reflection);
		world.build(track, reflection);
		race.setTrack(track);
	}

	function chooseCar(i) {
		race.choosePlayer(i);
		document.body.style.setProperty('--car', race.player.spec.color);
	}

	window.addEventListener('resize', stage.resize);
	stage.resize();
	chooseMap(0);
	runLoop();
	menu.ready();

	function runLoop() {
		let last = performance.now();
		let waiting = 0; // time not yet turned into ticks
		stage.renderer.setAnimationLoop(() => {
			const now = performance.now();
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			if (race.stage !== 'menu') {
				for (waiting += dt; waiting >= TICK; waiting -= TICK) race.step(TICK);
			}
			hud.update();
			raceSounds.update();
			world.update(dt);
			carViews.update(dt);
			spray.update(dt);
			camera.update(dt, now / 1000);
			stage.follow(race.player, race.track, dt);
			stage.render();
		});
	}
}
