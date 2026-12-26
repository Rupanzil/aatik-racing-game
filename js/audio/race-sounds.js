// Plays the right sound for whatever happens in the race.

function createRaceSounds(sounds, race, events) {
	events.on('countdown', () => sounds.count());
	events.on('go', () => sounds.go());
	events.on('nitro', () => sounds.nitro());
	events.on('nitroEmpty', () => sounds.empty());
	events.on('lap', ({ last }) => (last ? sounds.finalLap() : sounds.lap()));
	events.on('finish', ({ car }) => {
		if (car === race.player) sounds.finish(car.place);
	});
	events.on('crash', ({ cars, force }) => {
		if (cars.includes(race.player)) sounds.crash(force);
	});
	events.on('splash', ({ car, force }) => {
		if (car === race.player) sounds.splash(force);
	});
	events.on('takeOff', ({ car }) => {
		if (car !== race.player) return;
		if (car.rollTime) sounds.roll(car.rollTime);
		else if (car.rise > 3) sounds.jump();
	});
	events.on('land', ({ car, force, goodJump }) => {
		if (car !== race.player || car.place) return;
		sounds.land(force);
		if (goodJump) sounds.reward();
	});

	// Engines, tyres and wind follow the driving. Runs once per frame.
	function update() {
		const { stage, player } = race;
		sounds.update({
			driving: stage === 'countdown' || stage === 'race',
			car: playerSound(player),
			other: nearestRivalSound(player),
		});
	}

	function playerSound(player) {
		const speed = Math.abs(forwardSpeed(player));
		const grass = player.surface === 'grass';
		const braking = player.braking && speed > 14 ? 0.35 : 0;
		return {
			speed, grass,
			gravel: player.surface === 'gravel',
			water: player.surface === 'water',
			echo: race.track.samples[player.sample].cover,
			pitch: player.spec.pitch,
			gas: player.nitroOn || Boolean(player.place) || race.readControls().gas,
			nitro: player.nitroOn,
			flying: player.flying,
			skid: grass ? 0 : Math.max(braking, clamp((player.slip - 4) / 6, 0, 1)),
		};
	}

	function nearestRivalSound(player) {
		const [{ car, distance }] = race.cars
			.filter((other) => other !== player)
			.map((other) => ({ car: other, distance: Math.hypot(other.x - player.x, other.z - player.z) }))
			.sort((a, b) => a.distance - b.distance);
		// Which side the rival is on: -1 is left, 1 is right
		const right = (player.x - car.x) * Math.cos(player.heading) - (player.z - car.z) * Math.sin(player.heading);
		return { speed: Math.abs(forwardSpeed(car)), pitch: car.spec.pitch, distance, pan: clamp(right / 12, -0.8, 0.8) };
	}

	return { update };
}
