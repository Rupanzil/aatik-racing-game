// Everything at the start line: the checked line, the START sign and the grandstand.
// It is all built facing +z, then turned to match the track.

const GANTRY = 16; // metres past the line, so the sign never blocks the start screen

function addStartArea(kit, track) {
	const s = track.samples[0];
	const area = new kit.THREE.Group();
	area.position.set(s.x, s.y, s.z);
	area.rotation.y = Math.atan2(s.tx, s.tz);
	kit.group.add(area);
	addStartLine(kit, area, track.map);
	addGantry(kit, area, track.map);
	addGrandstand(kit, area, track.map);
}

const checkerboard = ({ canvasTexture }, columns, rows) => canvasTexture(columns * 16, rows * 16, (ctx) => {
	for (let x = 0; x < columns; x++) {
		for (let y = 0; y < rows; y++) {
			ctx.fillStyle = (x + y) % 2 ? '#1c2436' : '#fff6e3';
			ctx.fillRect(x * 16, y * 16, 16, 16);
		}
	}
});

function addStartLine(kit, area, map) {
	const { THREE } = kit;
	const line = new THREE.Mesh(
		new THREE.PlaneGeometry(map.road * 2 - 1, 2),
		new THREE.MeshLambertMaterial({ map: checkerboard(kit, 26, 4) }),
	);
	line.rotation.x = -Math.PI / 2;
	line.position.y = 0.07;
	line.receiveShadow = true;
	area.add(line);
}

function addGantry({ THREE, lambert, canvasTexture, addMesh }, area, map) {
	const post = lambert('#1c2436');
	for (const side of [1, -1]) {
		addMesh(area, new THREE.BoxGeometry(0.6, 8, 0.6), post, side * (map.road + 1.6), 4, GANTRY);
	}
	const banner = new THREE.MeshLambertMaterial({
		map: canvasTexture(1024, 128, (ctx, w, h) => {
			ctx.fillStyle = '#ffc72e';
			ctx.fillRect(0, 0, w, h);
			for (let x = 0; x < 6; x++) {
				for (let y = 0; y < 4; y++) {
					ctx.fillStyle = (x + y) % 2 ? '#1c2436' : '#fff6e3';
					ctx.fillRect(x * 32, y * 32, 32, 32);
					ctx.fillRect(w - 192 + x * 32, y * 32, 32, 32);
				}
			}
			ctx.fillStyle = '#1c2436';
			ctx.font = '900 92px "Arial Black", system-ui, sans-serif';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText('START', w / 2, h / 2 + 6);
		}),
	});
	addMesh(area, new THREE.BoxGeometry(map.road * 2 + 3.8, 2.1, 0.5), [post, post, post, post, banner, banner], 0, 7.4, GANTRY);
}

// A crowd of coloured blocks on the left of the start line.
function addGrandstand({ THREE, random, lambert, addMesh, addCopies }, area, map) {
	const post = lambert('#1c2436');
	const stand = new THREE.Group();
	stand.position.set(map.wall + 4, 0, 14);
	area.add(stand);
	const concrete = lambert('#d9cdb6');
	const people = [];
	for (let row = 0; row < 5; row++) {
		addMesh(stand, new THREE.BoxGeometry(1.8, 1 + row, 44), concrete, row * 1.8, (1 + row) / 2, 0);
		for (let seat = 0; seat < 34; seat++) {
			if (random() < 0.8) people.push([row * 1.8, 1.55 + row, -20.5 + seat * 1.25]);
		}
	}
	addMesh(stand, new THREE.BoxGeometry(11, 0.3, 46), lambert('#d8382e'), 4.2, 9.4, 0);
	for (const z of [-21, 0, 21]) addMesh(stand, new THREE.BoxGeometry(0.4, 9.4, 0.4), post, 8.6, 4.7, z);

	const shirts = ['#e0362c', '#f6b414', '#2563d4', '#fff6e3', '#2f9e6e', '#e87fa3'];
	const seats = people.map((seat) => new THREE.Matrix4().makeTranslation(...seat));
	addCopies(stand, new THREE.BoxGeometry(0.6, 1.1, 0.6), seats, () => shirts[Math.floor(random() * shirts.length)]);
}
