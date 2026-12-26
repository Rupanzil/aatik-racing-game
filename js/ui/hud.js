// What shows over the race: place, lap, time, speed, nitrous and messages.

function createHud(race, events) {
	const notice = document.getElementById('notice');
	const placeValue = document.getElementById('place-value');
	const lapValue = document.getElementById('lap-value');
	const timeValue = document.getElementById('time-value');
	const speedValue = document.getElementById('speed-value');
	const nitroMeter = document.getElementById('nitro');
	const nitroFill = document.getElementById('nitro-fill');
	const nitroButton = document.getElementById('touch-nitro');
	let message = { text: '', until: 0, small: false };

	const showing = () => race.clock < message.until;

	function flash(text, seconds, small = false) {
		message = { text, until: race.clock + seconds, small };
	}

	events.on('stage', ({ stage }) => {
		if (stage === 'countdown') message = { text: '', until: 0, small: false };
	});
	events.on('lap', ({ lap, last }) => flash(last ? 'Final lap!' : `Lap ${lap}`, 1.8, true));
	events.on('land', ({ car, goodJump, rolled }) => {
		if (car !== race.player || car.place || !goodJump) return;
		if (rolled) flash('Barrel roll!', 1.6);
		else if (!showing()) flash('Nice jump! Extra nitrous', 1.3, true);
	});
	events.on('finish', ({ car }) => {
		if (car !== race.player && !race.player.place) flash(`${car.spec.name} finished ${PLACES[car.place - 1]}`, 2, true);
	});

	// The big words in the middle: [text, small]
	function currentNotice() {
		const { stage, player, clock, count, wrongWay } = race;
		if (stage === 'menu' || stage === 'results') return [''];
		if (stage === 'countdown') return [String(count || COUNTDOWN)];
		if (player.place) return [`${PLACES[player.place - 1]}!`];
		if (clock < COUNTDOWN + 1) return ['GO!'];
		if (wrongWay > 0.8) return ['Wrong way! Turn around', true];
		return showing() ? [message.text, message.small] : ['', message.small];
	}

	function update() {
		const { player, lap, clock, track } = race;
		const [text, small = false] = currentNotice();
		if (notice.textContent !== text) notice.textContent = text;
		notice.classList.toggle('small', small);

		placeValue.textContent = PLACES[race.ranking().indexOf(player)];
		lapValue.textContent = `${lap}/${track.map.laps}`;
		timeValue.textContent = formatTime(player.time || Math.max(0, clock - COUNTDOWN));
		speedValue.textContent = Math.round(Math.abs(forwardSpeed(player)) * 3.6);

		nitroFill.style.transform = `scaleX(${player.nitro})`;
		nitroMeter.classList.toggle('on', player.nitroOn);
		nitroButton.classList.toggle('on', player.nitroOn);
		nitroButton.classList.toggle('empty', !player.nitroOn && player.nitro <= NITRO.minimum);
		nitroButton.style.setProperty('--fill', `${player.nitro * 360}deg`);
	}

	return { update };
}
