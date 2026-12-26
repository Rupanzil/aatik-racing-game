// The rules of a race: countdown, laps, places and the finish.
//
// It knows nothing about the screen or sounds. It announces what happens:
//   stage, countdown, go, lap, finish, nitro, nitroEmpty, reset, crash, splash, takeOff, land

function createRace(cars, events) {
	const race = {
		stage: 'menu', // 'menu', 'countdown', 'race' or 'results'
		track: null,
		cars,
		player: cars[0],
		clock: 0, // seconds since the countdown started
		count: 0, // the number showing in the countdown
		lap: 1,
		wrongWay: 0, // seconds spent driving backwards
		finishedAt: 0,
		// Swapped by the page for the player's real controls
		readControls: () => ({ gas: false, brake: false, steer: 0, drift: false }),
		setTrack, choosePlayer, start, showMenu, step, ranking, toggleNitro, backOnTrack,
	};

	const racing = () => race.stage === 'race' && !race.player.place;

	function setStage(stage) {
		race.stage = stage;
		events.emit('stage', { stage });
	}

	function setTrack(track) {
		race.track = track;
		lineUp(cars, track);
		events.emit('reset');
	}

	function choosePlayer(i) {
		race.player = cars[i];
	}

	function showMenu() {
		lineUp(cars, race.track);
		setStage('menu');
		events.emit('reset');
	}

	function start() {
		Object.assign(race, { clock: 0, count: 0, wrongWay: 0, lap: 1 });
		lineUp(cars, race.track);
		setStage('countdown');
		events.emit('reset');
	}

	// Moves everything on by one tick.
	function step(dt) {
		race.clock += dt;
		if (race.stage === 'countdown') {
			if (race.clock < COUNTDOWN) {
				countDown();
				return;
			}
			setStage('race');
			events.emit('go');
		}
		moveCars(dt);
		checkFinish();
		if (race.stage === 'results') return;
		if (race.player.place) {
			if (race.clock > race.finishedAt + 1.8) setStage('results');
			return;
		}
		checkLap();
		checkDirection(dt);
	}

	function countDown() {
		const count = COUNTDOWN - Math.floor(race.clock);
		if (count === race.count) return;
		race.count = count;
		events.emit('countdown');
	}

	function moveCars(dt) {
		const { track, player } = race;
		for (const car of cars) {
			const human = car === player && !player.place;
			drive(car, human ? race.readControls() : computerInput(car, track, dt), track, dt);
		}
		bumpCars(cars, events);
		for (const car of cars) {
			followTrack(car, track, events, dt);
			climbAndFly(car, track, events, dt);
		}
	}

	// Distance driven, including the bit since the last sample.
	function exactProgress(car) {
		const s = race.track.samples[car.sample];
		return car.progress + ((car.x - s.x) * s.tx + (car.z - s.z) * s.tz) / race.track.step;
	}

	// Finished cars keep their place; the rest are ordered by distance driven.
	function ranking() {
		return cars
			.map((car) => ({ car, distance: exactProgress(car) }))
			.sort((a, b) => (a.car.place || 9) - (b.car.place || 9) || b.distance - a.distance)
			.map((entry) => entry.car);
	}

	function checkFinish() {
		const goal = race.track.map.laps * SAMPLES;
		for (const car of ranking()) {
			if (car.place || exactProgress(car) < goal) continue;
			car.place = cars.filter((other) => other.place).length + 1;
			car.time = race.clock - COUNTDOWN;
			car.nitroOn = false;
			if (car === race.player) race.finishedAt = race.clock;
			events.emit('finish', { car });
		}
	}

	function checkLap() {
		const { laps } = race.track.map;
		const lap = clamp(Math.floor(race.player.progress / SAMPLES) + 1, 1, laps);
		if (lap <= race.lap) return;
		race.lap = lap;
		events.emit('lap', { lap, last: lap === laps });
	}

	function checkDirection(dt) {
		const { player, track } = race;
		const s = track.samples[player.sample];
		const facing = Math.sin(player.heading) * s.tx + Math.cos(player.heading) * s.tz;
		race.wrongWay = facing < -0.3 && forwardSpeed(player) > 3 ? race.wrongWay + dt : 0;
	}

	function toggleNitro() {
		if (!racing()) return;
		const { player } = race;
		const turnOn = !player.nitroOn;
		player.nitroOn = turnOn && player.nitro > NITRO.minimum;
		if (player.nitroOn) events.emit('nitro');
		else if (turnOn) events.emit('nitroEmpty');
	}

	function backOnTrack() {
		if (!racing()) return;
		placeOnTrack(race.player, race.track, race.player.sample, 0);
		events.emit('reset');
	}

	return race;
}
