// The panel at the end: who came 1st, 2nd, 3rd and 4th.

function createResults(race, events, { onNextMap, onAgain, onMenu }) {
	const title = document.getElementById('results-title');
	const list = document.getElementById('results-list');
	const nextMapButton = document.getElementById('next-map');
	const againButton = document.getElementById('again');

	nextMapButton.addEventListener('click', onNextMap);
	againButton.addEventListener('click', onAgain);
	document.getElementById('to-menu').addEventListener('click', onMenu);

	events.on('stage', ({ stage }) => {
		if (stage !== 'results') return;
		nextMapButton.hidden = race.track.map === MAPS[MAPS.length - 1];
		(nextMapButton.hidden || race.player.place > 1 ? againButton : nextMapButton).focus();
		show();
	});
	// Rivals can still finish while the panel is open.
	events.on('finish', () => {
		if (race.stage === 'results') show();
	});

	function show() {
		const { place } = race.player;
		title.textContent = `You finished ${PLACES[place - 1]}!`;
		title.style.color = PLACE_COLORS[place - 1];
		list.replaceChildren(...race.ranking().map(row));
	}

	function row(car, i) {
		const item = document.createElement('li');
		const you = car === race.player;
		item.classList.toggle('you', you);
		item.style.setProperty('--swatch', car.spec.color);
		const cells = [
			car.place ? PLACES[i] : '–',
			you ? `${car.spec.name} (you)` : car.spec.name,
			car.place ? formatTime(car.time) : 'Still racing',
		];
		item.append(...cells.map((text) => {
			const cell = document.createElement('span');
			cell.textContent = text;
			return cell;
		}));
		return item;
	}
}
