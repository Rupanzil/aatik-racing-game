// The start screen: pick a map and a car, then start.

function createMenu(THREE, { onMap, onCar, onStart }) {
	const form = document.getElementById('menu');
	const mapList = document.getElementById('map-list');
	const carList = document.getElementById('car-list');
	const startButton = document.getElementById('start');

	MAPS.forEach((map, i) => mapList.append(mapOption(map, () => onMap(i))));
	CAR_SPECS.forEach((spec, i) => carList.append(carOption(spec, i === 0, () => onCar(i))));
	form.addEventListener('submit', (event) => {
		event.preventDefault();
		onStart();
	});

	function mapOption(map, onPick) {
		const label = document.createElement('label');
		label.className = 'map-option';
		label.innerHTML = `
			<input type="radio" name="map">
			<span>${outline(map.points)}<b>${map.name}</b><small>${map.level}, ${map.laps} laps</small></span>`;
		label.querySelector('input').addEventListener('change', onPick);
		return label;
	}

	// A small drawing of the track.
	function outline(points) {
		const line = trackCurve(THREE, points).getPoints(120).map((p) => `${-p.x.toFixed(0)},${-p.z.toFixed(0)}`).join(' ');
		return `<svg viewBox="-195 -150 390 300" aria-hidden="true"><polygon points="${line}"/></svg>`;
	}

	function carOption(spec, checked, onPick) {
		const label = document.createElement('label');
		label.className = 'car-option';
		label.style.setProperty('--swatch', spec.color);
		const input = document.createElement('input');
		Object.assign(input, { type: 'radio', name: 'car', checked });
		input.addEventListener('change', onPick);
		const name = document.createElement('span');
		name.textContent = spec.name;
		label.append(input, name);
		return label;
	}

	return {
		selectMap(i) {
			mapList.querySelectorAll('input')[i].checked = true;
		},
		ready() {
			startButton.disabled = false;
			startButton.textContent = 'Start race';
		},
		focus: () => startButton.focus(),
	};
}
