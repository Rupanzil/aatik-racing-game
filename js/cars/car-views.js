// Draws the cars: puts each 3D model where the race says its car is.

function createCarViews(graphics, scene, race) {
	const { THREE } = graphics;
	const { buildCar, reflect } = createCarBuilder(THREE);
	const signs = createPlaceSigns(graphics);

	const views = race.cars.map((car) => {
		const view = { car, ...buildCar(car.spec), showOff: 0 };
		view.model.rotation.order = 'YXZ'; // turn first, then tilt nose up or down
		view.sign = new THREE.Sprite(signs[0]);
		view.sign.position.y = 3;
		view.sign.scale.set(2.4, 1.2, 1);
		view.model.add(view.sign);
		scene.add(view.model);
		return view;
	});

	// Blue glow on the road behind the player's flames.
	const glow = new THREE.PointLight('#3d8bff', 0, 9, 1.6);
	scene.add(glow);

	function update(dt) {
		placeGlow();
		for (const view of views) {
			placeModel(view, dt);
			moveBody(view);
			flickerFlames(view);
			turnWheels(view, dt);
			showSign(view);
		}
	}

	function placeGlow() {
		const { player } = race;
		const behind = player.spec.rear - 0.9;
		glow.position.set(player.x + Math.sin(player.heading) * behind, player.ground + player.y + 1, player.z + Math.cos(player.heading) * behind);
		glow.intensity = player.nitroOn ? 12 + Math.random() * 5 : 0;
	}

	function placeModel(view, dt) {
		const { car, model } = view;
		const inMenu = race.stage === 'menu';
		// On the start screen the chosen car rolls forward.
		view.showOff = inMenu ? lerp(view.showOff, car === race.player ? SHOW_OFF : 0, easing(5, dt)) : 0;
		// Barrel rolls turn around the middle of the car, not its wheels.
		const middle = car.flying ? 0.65 : 0;
		const aside = middle * Math.sin(car.roll);
		const sin = Math.sin(car.heading);
		const cos = Math.cos(car.heading);
		model.position.set(
			car.x + sin * view.showOff + cos * aside,
			car.ground + car.y + middle * (1 - Math.cos(car.roll)),
			car.z + cos * view.showOff - sin * aside,
		);
		// Follow the hill: nose up when climbing, leaning when parked across it.
		const s = race.track.samples[car.sample];
		const leftUp = s.slope * (cos * s.tx - sin * s.tz);
		model.rotation.set(-car.tilt - Math.atan(car.slope), car.heading, car.roll + Math.atan(leftUp));
	}

	// The body leans in corners and tips when speeding up or braking.
	function moveBody({ car, body, tail }) {
		body.position.y = -car.squash;
		body.rotation.z = car.steer * clamp(forwardSpeed(car) / DRIVING.topSpeed, 0, 1) * 0.05;
		body.rotation.x = -clamp(car.push, -40, 40) * 0.0007;
		tail.emissiveIntensity = car.braking ? 2.6 : 0.55;
	}

	function flickerFlames({ car, flames }) {
		flames.visible = car.nitroOn;
		for (const flame of flames.children) {
			flame.scale.set(1, 1, 0.8 + Math.random() * 0.45);
			flame.scale.x = flame.scale.y = 0.88 + Math.random() * 0.24;
		}
	}

	function turnWheels({ car, wheels }, dt) {
		for (const wheel of wheels) {
			wheel.spin.rotation.x += (forwardSpeed(car) / car.spec.wheel) * dt;
			if (wheel.front) wheel.steer.rotation.y = car.steer * 0.42;
		}
	}

	// The big message shows the player's place first, then the sign takes over.
	function showSign({ car, sign }) {
		sign.visible = car.place > 0 && (car !== race.player || race.stage === 'results');
		if (car.place) sign.material = signs[car.place - 1];
	}

	return {
		update,
		reflect: (texture) => views.forEach((view) => reflect(view, texture)),
	};
}

// Signs that float above cars once they have finished.
const createPlaceSigns = ({ THREE, canvasTexture }) => PLACES.map((place, i) => new THREE.SpriteMaterial({
	fog: false,
	map: canvasTexture(256, 128, (ctx, w, h) => {
		ctx.fillStyle = '#1c2436';
		ctx.beginPath();
		ctx.roundRect(4, 4, w - 8, h - 8, 28);
		ctx.fill();
		ctx.fillStyle = PLACE_COLORS[i];
		ctx.font = '900 84px "Arial Black", system-ui, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(place, w / 2, h / 2 + 6);
	}),
}));
