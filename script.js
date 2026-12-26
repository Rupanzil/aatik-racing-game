// Three.js is loaded with import() so index.html also works when it is opened
// straight from disk (module scripts are blocked on file:// pages).
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js';

const startButton = document.getElementById('start');

import(THREE_URL).then(startGame).catch((error) => {
	console.error(error);
	startButton.textContent = "Couldn't load";
	document.getElementById('controls').textContent =
		'The 3D engine did not load. Check your internet connection and refresh.';
});

function startGame(THREE) {
	// ------------------------------------------------------------------
	// Settings: change these to tune how the game feels
	// ------------------------------------------------------------------

	const TOP_SPEED = 46; // metres per second (about 165 km/h)
	const GRASS_SPEED = 17;
	const REVERSE_SPEED = 10;
	const ACCELERATION = 22;
	const BRAKING = 38;
	const TURN_RATE = 2.0;

	const TURBO_BOOST = 1.4; // top speed is multiplied by this in turbo mode
	const TURBO_SECONDS = 3.5; // how long a full tank lasts
	const TURBO_REFILL = 9; // seconds to fill an empty tank

	// Harder maps have tighter bends, faster rivals and more laps.
	//   points      middle of the track, as [x, z] points joined into a smooth loop
	//   road, wall  distance from the middle to the road edge and to the wall
	//   grip        how well tyres hold the road (lower slides more)
	//   rivals      how fast the computer cars drive (1 = flat out)
	const MAPS = [
		{
			name: 'Green Valley', level: 'Easy', laps: 2,
			road: 7.5, wall: 13, grip: 7, rivals: 0.84, rivalTurbo: false,
			points: [
				[-90, -85], [0, -88], [85, -82], [150, -45], [162, 25], [115, 82],
				[35, 88], [-40, 72], [-115, 85], [-168, 35], [-155, -45],
			],
			look: {
				sky: ['#2b77b5', '#7dbbd6', '#ffe2b8'], ground: '#86a84a', road: '#4a4c5c', wall: ['#fff6e3', '#3b6fb5'],
				light: ['#cfe6ff', '#8a8f55', 1.7], sun: ['#ffe0ad', 2.9],
				hills: ['#6f9a63', '#5f8a70'], plants: 'forest',
			},
		},
		{
			name: 'Desert Canyon', level: 'Medium', laps: 3,
			road: 7, wall: 13, grip: 6.5, rivals: 0.92, rivalTurbo: false,
			points: [
				[-60, -90], [0, -90], [70, -88], [132, -68], [152, -12], [122, 38],
				[128, 92], [76, 122], [24, 92], [2, 42], [-42, 30], [-78, 66],
				[-126, 84], [-164, 44], [-156, -18], [-122, -72],
			],
			look: {
				sky: ['#2a86b8', '#9fcfd2', '#ffdca3'], ground: '#dba765', road: '#5b4c50', wall: ['#fff6e3', '#c2502e'],
				light: ['#ffe9cf', '#b07a4a', 1.6], sun: ['#ffd79a', 3.1],
				hills: ['#c4643c', '#b1553a'], plants: 'desert',
			},
		},
		{
			name: 'Snow Peak', level: 'Hard', laps: 4,
			road: 6, wall: 10.5, grip: 5, rivals: 0.98, rivalTurbo: true,
			points: [
				[-70, -125], [0, -125], [80, -125], [145, -118], [172, -90], [145, -62],
				[88, -64], [50, -56], [44, -28], [78, -14], [140, -16], [172, 14],
				[146, 46], [92, 44], [56, 72], [20, 108], [-18, 82], [-14, 28],
				[-44, -8], [-78, 24], [-82, 84], [-122, 112], [-162, 82], [-152, 24],
				[-122, -22], [-158, -62], [-136, -110],
			],
			look: {
				sky: ['#333a75', '#8a78ad', '#f6bfc0'], ground: '#dfe6f2', road: '#474c63', wall: ['#d8382e', '#33406b'],
				light: ['#c9d2ff', '#9a9fc4', 1.7], sun: ['#ffd0c2', 2.3],
				hills: ['#6d7aa6', '#5f6b98'], plants: 'snow',
			},
		},
	];

	// Body and cabin shapes are side views: [distance from middle, height].
	const CARS = [
		{
			name: 'Comet', color: '#e0362c', number: 7, width: 1.95, spoiler: true, stripes: '#fff6e3',
			body: [[-2.1, 0.32], [-2.15, 0.86], [-1.2, 0.95], [0.7, 0.9], [2.05, 0.68], [2.15, 0.32]],
			cabin: [[-1.45, 0.88], [-0.75, 1.32], [0.1, 1.32], [0.95, 0.8]],
		},
		{
			name: 'Pixie', color: '#f6b414', number: 3, width: 1.8, stripes: '#1c2436',
			body: [[-1.8, 0.34], [-1.85, 0.95], [0.8, 1.0], [1.75, 0.82], [1.85, 0.34]],
			cabin: [[-1.75, 0.92], [-1.4, 1.62], [0.15, 1.62], [0.95, 0.92]],
		},
		{
			name: 'Bruiser', color: '#2563d4', number: 24, width: 2.0, spoiler: true, stripes: '#fff6e3',
			body: [[-2.25, 0.36], [-2.3, 0.92], [-0.6, 0.98], [1.95, 0.92], [2.25, 0.72], [2.25, 0.36]],
			cabin: [[-1.6, 0.92], [-0.95, 1.42], [-0.05, 1.42], [0.55, 0.92]],
		},
		{
			name: 'Hauler', color: '#2f9e6e', number: 11, width: 2.05,
			body: [
				[-2.3, 0.45], [-2.35, 1.1], [-2.2, 1.1], [-2.15, 0.75], [-0.6, 0.75], [-0.5, 1.12],
				[1.35, 1.1], [2.2, 0.98], [2.25, 0.45],
			],
			cabin: [[-0.55, 1.05], [-0.45, 1.78], [0.65, 1.78], [1.25, 1.05]],
		},
	];

	// ------------------------------------------------------------------
	// Scene
	// ------------------------------------------------------------------

	const canvas = document.getElementById('game');
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.shadowMap.enabled = true;

	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog('#ffffff', 140, 560);

	const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1200);

	const daylight = new THREE.HemisphereLight();
	scene.add(daylight);
	const sun = new THREE.DirectionalLight();
	const SUN_OFFSET = new THREE.Vector3(-45, 60, -35);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	sun.shadow.camera.left = sun.shadow.camera.bottom = -60;
	sun.shadow.camera.right = sun.shadow.camera.top = 60;
	sun.shadow.camera.far = 200;
	sun.shadow.normalBias = 0.05;
	scene.add(sun, sun.target);

	const clamp = THREE.MathUtils.clamp;
	const lerp = THREE.MathUtils.lerp;
	// Same "random" world every time the game loads.
	let seed = 7;
	const random = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};

	function canvasTexture(width, height, draw) {
		const image = document.createElement('canvas');
		image.width = width;
		image.height = height;
		draw(image.getContext('2d'), width, height);
		const texture = new THREE.CanvasTexture(image);
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.anisotropy = 8;
		return texture;
	}

	// ------------------------------------------------------------------
	// Track
	// ------------------------------------------------------------------

	const SAMPLES = 720;
	let map = MAPS[0];
	let world = new THREE.Group(); // everything that belongs to the current map
	let track = [];
	let STEP = 1; // metres between samples

	const at = (i) => track[((Math.round(i) % SAMPLES) + SAMPLES) % SAMPLES];

	// Each sample: position (x, z), direction (tx, tz) and the way left (nx, nz).
	function traceTrack(points) {
		const curve = new THREE.CatmullRomCurve3(
			points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
		);
		curve.arcLengthDivisions = 2000;
		STEP = curve.getLength() / SAMPLES;
		track = [];
		for (let i = 0; i < SAMPLES; i++) {
			const p = curve.getPointAt(i / SAMPLES);
			const t = curve.getTangentAt(i / SAMPLES);
			track.push({ x: p.x, z: p.z, tx: t.x, tz: t.z, nx: t.z, nz: -t.x, bend: 0 });
		}
		track.forEach((s, i) => {
			const a = at(i - 3);
			const b = at(i + 3);
			s.bend = Math.asin(clamp(a.tz * b.tx - a.tx * b.tz, -1, 1)) / (6 * STEP);
		});
	}

	// Builds one long strip that follows the track, between two [side, height] edges.
	// colorAt(i) picks the colour of each piece; return null to leave a gap.
	function addStrip([sideA, heightA], [sideB, heightB], colorAt) {
		const positions = [];
		const colors = [];
		const color = new THREE.Color();
		for (let i = 0; i < SAMPLES; i++) {
			const pick = colorAt(i);
			if (!pick) continue;
			color.set(pick);
			const s = track[i];
			const e = at(i + 1);
			const corner = (p, side, y) => [p.x + p.nx * side, y, p.z + p.nz * side];
			const a1 = corner(s, sideA, heightA);
			const b1 = corner(s, sideB, heightB);
			const a2 = corner(e, sideA, heightA);
			const b2 = corner(e, sideB, heightB);
			positions.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2);
			for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
		geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
		geometry.computeVertexNormals();
		const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
		const mesh = new THREE.Mesh(geometry, material);
		mesh.receiveShadow = true;
		world.add(mesh);
		return mesh;
	}

	const stripes = (a, b, length) => (i) => (Math.floor(i / length) % 2 ? a : b);

	function addRoad() {
		const { road, wall, look } = map;
		addStrip([road, 0.02], [-road, 0.02], () => look.road);
		addStrip([0.12, 0.05], [-0.12, 0.05], (i) => (i % 8 < 3 ? '#e9e2d0' : null));
		for (const side of [1, -1]) {
			const edge = side * road;
			addStrip([edge + 0.5, 0.06], [edge - 0.5, 0.06], stripes('#d8382e', '#fff6e3', 2));
			const inside = side * wall;
			const outside = side * (wall + 0.6);
			const colors = stripes(...look.wall, 4);
			addStrip([inside, 0], [inside, 1], colors).castShadow = true;
			addStrip([inside, 1], [outside, 1], colors);
			addStrip([outside, 1], [outside, 0], colors);
		}
	}

	// ------------------------------------------------------------------
	// Scenery
	// ------------------------------------------------------------------

	const lambert = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });

	function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		parent.add(mesh);
		return mesh;
	}

	function distanceToTrack(x, z) {
		let best = Infinity;
		for (const s of track) best = Math.min(best, (s.x - x) ** 2 + (s.z - z) ** 2);
		return Math.sqrt(best);
	}

	const sky = new THREE.Mesh(
		new THREE.SphereGeometry(900, 24, 16),
		new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
	);
	scene.add(sky);

	const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 48), lambert('#ffffff'));
	ground.rotation.x = -Math.PI / 2;
	ground.position.y = -0.08;
	ground.receiveShadow = true;
	scene.add(ground);

	function paintSky([high, middle, low]) {
		sky.material.map?.dispose();
		sky.material.map = canvasTexture(4, 512, (ctx, w, h) => {
			const fade = ctx.createLinearGradient(0, 0, 0, h / 2);
			fade.addColorStop(0, high);
			fade.addColorStop(0.65, middle);
			fade.addColorStop(0.97, low);
			ctx.fillStyle = fade;
			ctx.fillRect(0, 0, w, h);
		});
		sky.material.needsUpdate = true;
	}

	// What grows beside each kind of track. Every plant is made of a few simple
	// parts; use(i) picks which plants get that part.
	const PLANTS = {
		forest: () => [
			{ shape: new THREE.CylinderGeometry(0.35, 0.5, 2.4, 5).translate(0, 1.2, 0), colors: ['#7a5236'] },
			{ shape: new THREE.ConeGeometry(2.5, 6.4, 7).translate(0, 5.2, 0), colors: ['#3f7d4a', '#4d8c4c', '#356e4a'], use: (i) => i % 3 },
			{ shape: new THREE.IcosahedronGeometry(2.6, 0).translate(0, 4.2, 0), colors: ['#d9893a', '#a8b545', '#e3a63f'], use: (i) => i % 3 === 0 },
		],
		desert: () => {
			const cactus = (i) => i % 5 < 2;
			const colors = ['#4f8a55', '#5d9a58'];
			return [
				{ shape: new THREE.CylinderGeometry(0.55, 0.62, 5.4, 7).translate(0, 2.7, 0), colors, use: cactus },
				{ shape: new THREE.BoxGeometry(3.2, 0.6, 0.6).translate(0, 2.4, 0), colors, use: cactus },
				{ shape: new THREE.CylinderGeometry(0.36, 0.36, 1.9, 6).translate(1.45, 3.1, 0), colors, use: cactus },
				{ shape: new THREE.CylinderGeometry(0.36, 0.36, 1.4, 6).translate(-1.45, 2.8, 0), colors, use: cactus },
				{ shape: new THREE.IcosahedronGeometry(1.5, 0).translate(0, 0.5, 0), colors: ['#b9683f', '#c98350', '#a85a3c'], use: (i) => !cactus(i) },
			];
		},
		snow: () => [
			{ shape: new THREE.CylinderGeometry(0.35, 0.5, 2.4, 5).translate(0, 1.2, 0), colors: ['#5b4640'] },
			{ shape: new THREE.ConeGeometry(2.5, 5, 7).translate(0, 4.2, 0), colors: ['#2f5f5c', '#376b62', '#2a5558'] },
			{ shape: new THREE.ConeGeometry(1.8, 3.6, 7).translate(0, 6.6, 0), colors: ['#f5f8ff'] },
		],
	};

	function addPlants() {
		const spots = [];
		// Keep a clearing around the grandstand beside the start line.
		const start = track[0];
		const standX = start.x + start.nx * (map.wall + 8) + start.tx * 14;
		const standZ = start.z + start.nz * (map.wall + 8) + start.tz * 14;
		const spot = new THREE.Object3D();
		while (spots.length < 340) {
			const x = (random() - 0.5) * 520;
			const z = (random() - 0.5) * 440;
			if (Math.hypot(x - standX, z - standZ) < 30) continue;
			if (distanceToTrack(x, z) < map.wall + 6) continue;
			spot.position.set(x, 0, z);
			spot.rotation.y = random() * Math.PI * 2;
			spot.scale.setScalar(0.8 + random() * 0.9);
			spot.updateMatrix();
			spots.push(spot.matrix.clone());
		}
		const color = new THREE.Color();
		for (const { shape, colors, use = () => true } of PLANTS[map.look.plants]()) {
			const chosen = spots.filter((_, i) => use(i));
			const mesh = new THREE.InstancedMesh(shape, lambert('#ffffff'), chosen.length);
			mesh.castShadow = true;
			chosen.forEach((matrix, i) => {
				mesh.setMatrixAt(i, matrix);
				mesh.setColorAt(i, color.set(colors[i % colors.length]));
			});
			world.add(mesh);
		}
	}

	function addHills() {
		const { hills, plants } = map.look;
		for (let i = 0; i < 26; i++) {
			const angle = (i / 26) * Math.PI * 2;
			const distance = 400 + random() * 70;
			const height = 45 + random() * 65;
			const radius = 80 + random() * 50;
			const hill = new THREE.Group();
			hill.position.set(Math.cos(angle) * distance, -3, Math.sin(angle) * distance);
			hill.rotation.y = random() * 3;
			const rock = lambert(hills[i % 2]);
			if (plants === 'desert') {
				// Flat-topped canyon rocks
				const shape = new THREE.CylinderGeometry(radius * 0.5, radius * 0.72, height * 0.75, 7);
				hill.add(new THREE.Mesh(shape.translate(0, height * 0.375, 0), rock));
			} else {
				hill.add(new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6).translate(0, height / 2, 0), rock));
			}
			if (plants === 'snow') {
				const cap = new THREE.ConeGeometry(radius * 0.42, height * 0.42, 6).translate(0, height * 0.8, 0);
				hill.add(new THREE.Mesh(cap, lambert('#f5f8ff')));
			}
			world.add(hill);
		}
	}

	// Things at the start line are built facing +z, then turned to match the track.
	function addStartArea() {
		const s = track[0];
		const area = new THREE.Group();
		area.position.set(s.x, 0, s.z);
		area.rotation.y = Math.atan2(s.tx, s.tz);
		world.add(area);

		const checks = (columns, rows) => canvasTexture(columns * 16, rows * 16, (ctx) => {
			for (let x = 0; x < columns; x++) {
				for (let y = 0; y < rows; y++) {
					ctx.fillStyle = (x + y) % 2 ? '#1c2436' : '#fff6e3';
					ctx.fillRect(x * 16, y * 16, 16, 16);
				}
			}
		});

		const line = new THREE.Mesh(
			new THREE.PlaneGeometry(map.road * 2 - 1, 2),
			new THREE.MeshLambertMaterial({ map: checks(26, 4) }),
		);
		line.rotation.x = -Math.PI / 2;
		line.position.y = 0.07;
		line.receiveShadow = true;
		area.add(line);

		const GANTRY = 16; // metres past the line, so it never blocks the start screen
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

		// Grandstand with a crowd of coloured blocks, on the left of the start line.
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

		const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 1.1, 0.6), lambert('#ffffff'), people.length);
		const shirts = ['#e0362c', '#f6b414', '#2563d4', '#fff6e3', '#2f9e6e', '#e87fa3'];
		const matrix = new THREE.Matrix4();
		const color = new THREE.Color();
		people.forEach((p, i) => {
			crowd.setMatrixAt(i, matrix.makeTranslation(...p));
			crowd.setColorAt(i, color.set(shirts[Math.floor(random() * shirts.length)]));
		});
		stand.add(crowd);
	}

	// Clears the old map and builds the chosen one.
	function buildMap(chosen) {
		map = chosen;
		scene.remove(world);
		world.traverse((thing) => {
			thing.geometry?.dispose();
			for (const material of [thing.material || []].flat()) {
				material.map?.dispose();
				material.dispose();
			}
			if (thing.isInstancedMesh) thing.dispose();
		});
		world = new THREE.Group();
		scene.add(world);

		const { look } = map;
		paintSky(look.sky);
		scene.fog.color.set(look.sky[2]);
		ground.material.color.set(look.ground);
		daylight.color.set(look.light[0]);
		daylight.groundColor.set(look.light[1]);
		daylight.intensity = look.light[2];
		sun.color.set(look.sun[0]);
		sun.intensity = look.sun[1];

		seed = 7;
		traceTrack(map.points);
		addRoad();
		addPlants();
		addHills();
		addStartArea();
	}

	// ------------------------------------------------------------------
	// Cars
	// ------------------------------------------------------------------

	// Turns a side-view outline into a solid of the given width, facing +z.
	function solidFromSide(points, width, bevel) {
		const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
		const geometry = new THREE.ExtrudeGeometry(shape, {
			depth: width - bevel * 2,
			bevelSize: bevel * 0.6,
			bevelThickness: bevel,
			bevelSegments: 2,
		});
		geometry.translate(0, 0, -(width - bevel * 2) / 2);
		geometry.rotateY(-Math.PI / 2);
		return geometry;
	}

	function buildCar(spec) {
		const model = new THREE.Group();
		const paint = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.35, metalness: 0.05 });
		const glass = new THREE.MeshStandardMaterial({ color: '#25324a', roughness: 0.15, metalness: 0.2 });
		const dark = lambert('#1d1f28');
		const trim = lambert(spec.stripes || '#fff6e3');

		addMesh(model, solidFromSide(spec.body, spec.width, 0.1), paint);
		addMesh(model, solidFromSide(spec.cabin, spec.width - 0.4, 0.12), glass);

		// Roof, a little longer than the flat top of the cabin.
		const [, roofBack, roofFront] = spec.cabin;
		const roofLength = roofFront[0] - roofBack[0];
		const roofMiddle = (roofFront[0] + roofBack[0]) / 2;
		const roofY = roofBack[1] + 0.09;
		addMesh(model, new THREE.BoxGeometry(spec.width - 0.45, 0.08, roofLength + 0.1), paint, 0, roofY, roofMiddle);

		// Number on the roof and both doors.
		const badge = new THREE.MeshLambertMaterial({
			transparent: true,
			polygonOffset: true,
			polygonOffsetFactor: -2,
			map: canvasTexture(128, 128, (ctx) => {
				ctx.fillStyle = '#fff6e3';
				ctx.beginPath();
				ctx.arc(64, 64, 62, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = '#1c2436';
				ctx.font = '900 74px "Arial Black", system-ui, sans-serif';
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText(spec.number, 64, 69);
			}),
		});
		const roofBadge = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), badge);
		roofBadge.rotation.set(-Math.PI / 2, 0, Math.PI);
		roofBadge.position.set(0, roofY + 0.05, roofMiddle);
		model.add(roofBadge);
		for (const side of [1, -1]) {
			const door = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), badge);
			door.rotation.y = side * Math.PI / 2;
			door.position.set(side * (spec.width / 2 + 0.012), 0.64, 0);
			model.add(door);
		}

		// Two stripes over the bonnet, tilted to match its slope.
		if (spec.stripes) {
			const nose = spec.body[spec.body.length - 2];
			const hood = spec.body[spec.body.length - 3];
			const from = Math.max(hood[0], spec.cabin[3][0]);
			const slope = (nose[1] - hood[1]) / (nose[0] - hood[0]);
			const length = nose[0] - from - 0.08;
			const middle = from + length / 2;
			for (const x of [-0.24, 0.24]) {
				const y = hood[1] + slope * (middle - hood[0]) + 0.075;
				const stripe = addMesh(model, new THREE.BoxGeometry(0.24, 0.03, length), trim, x, y, middle);
				stripe.rotation.x = -Math.atan(slope);
			}
		}

		if (spec.spoiler) {
			const back = spec.body[1];
			for (const x of [-0.6, 0.6]) addMesh(model, new THREE.BoxGeometry(0.1, 0.4, 0.2), dark, x, back[1] + 0.2, back[0] + 0.3);
			addMesh(model, new THREE.BoxGeometry(spec.width, 0.08, 0.45), paint, 0, back[1] + 0.42, back[0] + 0.22);
		}

		const front = Math.max(...spec.body.map((p) => p[0]));
		const rear = Math.min(...spec.body.map((p) => p[0]));
		const headlight = new THREE.MeshBasicMaterial({ color: '#fffbe0' });
		const taillight = new THREE.MeshBasicMaterial({ color: '#ff3b30' });
		for (const side of [1, -1]) {
			const x = side * (spec.width / 2 - 0.38);
			addMesh(model, new THREE.BoxGeometry(0.42, 0.14, 0.1), headlight, x, 0.55, front + 0.03);
			addMesh(model, new THREE.BoxGeometry(0.46, 0.13, 0.1), taillight, x, 0.72, rear - 0.03);
		}
		addMesh(model, new THREE.BoxGeometry(spec.width - 0.1, 0.16, 0.14), dark, 0, 0.36, front + 0.04);

		const tyre = new THREE.CylinderGeometry(0.39, 0.39, 0.34, 18).rotateZ(Math.PI / 2);
		const hub = new THREE.CylinderGeometry(0.22, 0.22, 0.36, 6).rotateZ(Math.PI / 2);
		const metal = lambert('#cfd3da');
		const wheels = [];
		for (const z of [front - 0.8, rear + 0.8]) {
			for (const side of [1, -1]) {
				const steer = new THREE.Group();
				steer.position.set(side * (spec.width / 2 - 0.08), 0.39, z);
				const spin = new THREE.Group();
				addMesh(spin, tyre, dark);
				addMesh(spin, hub, metal);
				steer.add(spin);
				model.add(steer);
				wheels.push({ steer, spin, front: z > 0 });
			}
		}
		// Turbo flames, hidden until turbo is on.
		const flames = new THREE.Group();
		for (const x of [-0.42, 0.42]) {
			for (const [size, length, color] of [[0.24, 1.9, '#ff7a1a'], [0.13, 1.2, '#fff2a8']]) {
				const shape = new THREE.ConeGeometry(size, length, 8).rotateX(-Math.PI / 2).translate(0, 0, -length / 2);
				const flame = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color }));
				flame.position.set(x, 0.42, 0);
				flames.add(flame);
			}
		}
		flames.position.z = rear - 0.05;
		flames.visible = false;
		model.add(flames);
		return { model, wheels, flames };
	}

	const PLACES = ['1st', '2nd', '3rd', '4th'];
	const PLACE_COLORS = ['#ffc72e', '#d5dbe6', '#e0935a', '#fff6e3'];

	// Signs that float above cars once they have finished.
	const placeSigns = PLACES.map((place, i) => new THREE.SpriteMaterial({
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

	// All four line up side by side behind the start line. 1 is the edge of the road.
	const GRID = [0.73, 0.243, -0.243, -0.73];
	const cars = CARS.map((spec, i) => {
		const { model, wheels, flames } = buildCar(spec);
		scene.add(model);
		const sign = new THREE.Sprite(placeSigns[0]);
		sign.position.y = 3;
		sign.scale.set(2.4, 1.2, 1);
		model.add(sign);
		return {
			spec, model, wheels, flames, sign,
			lane: GRID[i] * 0.75, // where a computer driver likes to sit on the road
			x: 0, z: 0, vx: 0, vz: 0, heading: 0, steer: 0, sample: 0, side: 0, stuck: 0,
			form: 1, // how well a computer driver is doing today, a little different every race
			turbo: 1, turboOn: false, // tank from 0 to 1
			progress: 0, // samples driven since the start line; one lap is SAMPLES
			place: 0, time: 0, // filled in at the finish
			showOff: 0, // how far it has rolled forward on the start screen
		};
	});

	const forwardSpeed = (car) => car.vx * Math.sin(car.heading) + car.vz * Math.cos(car.heading);

	function placeOnTrack(car, sample, side) {
		const s = at(sample);
		car.sample = ((sample % SAMPLES) + SAMPLES) % SAMPLES;
		car.x = s.x + s.nx * side;
		car.z = s.z + s.nz * side;
		car.heading = Math.atan2(s.tx, s.tz);
		car.side = side;
		car.vx = car.vz = car.steer = car.stuck = 0;
		car.turboOn = false;
	}

	function lineUp() {
		const start = -Math.round(4.5 / STEP);
		cars.forEach((car, i) => {
			placeOnTrack(car, start, GRID[i] * map.road);
			car.progress = start;
			car.place = car.time = 0;
			car.turbo = 1;
			car.form = 0.95 + Math.random() * 0.07;
		});
	}

	// ------------------------------------------------------------------
	// Driving
	// ------------------------------------------------------------------

	// input: gas, brake, drift (on or off), steer (-1 right to 1 left),
	// limit (share of top speed to use)
	function drive(car, input, dt) {
		const onGrass = Math.abs(car.side) > map.road + 0.8;

		car.turbo = clamp(car.turbo + (car.turboOn ? -dt / TURBO_SECONDS : dt / TURBO_REFILL), 0, 1);
		if (car.turbo === 0) car.turboOn = false;
		const boost = car.turboOn ? TURBO_BOOST : 1;
		const top = (onGrass ? GRASS_SPEED : TOP_SPEED) * (input.limit || 1) * boost;

		car.steer += (input.steer - car.steer) * Math.min(1, dt * 8);
		const before = forwardSpeed(car);
		const pace = Math.abs(before);
		const turn = TURN_RATE * Math.min(1, pace / 8) / (1 + pace / 46) * (input.drift ? 1.4 : 1);
		car.heading += car.steer * turn * Math.sign(before) * dt;

		// Split the velocity into along-the-car and sideways parts.
		const sin = Math.sin(car.heading);
		const cos = Math.cos(car.heading);
		let along = car.vx * sin + car.vz * cos;
		let sideways = car.vx * cos - car.vz * sin;

		if (input.brake) {
			if (along > 0.5) along -= BRAKING * dt;
			else along = Math.max(along - ACCELERATION * 0.5 * dt, -REVERSE_SPEED);
		} else if (input.gas || car.turboOn) {
			if (along < 0) along += BRAKING * dt;
			else if (along < top) along += ACCELERATION * boost * (1 - along / (top * 1.03)) * dt;
		} else {
			along *= Math.exp(-0.5 * dt);
		}
		if (along > top) along = Math.max(top, along - (onGrass ? 30 : 12) * dt);
		if (input.drift) along *= Math.exp(-0.35 * dt);

		const grip = input.drift ? 2 : onGrass ? 4 : map.grip;
		sideways *= Math.exp(-grip * dt);

		car.vx = sin * along + cos * sideways;
		car.vz = cos * along - sin * sideways;
		car.x += car.vx * dt;
		car.z += car.vz * dt;
	}

	// Works out where a car is on the track and keeps it inside the walls.
	function followTrack(car, dt) {
		let best = Infinity;
		let nearest = car.sample;
		for (let k = -10; k <= 10; k++) {
			const s = at(car.sample + k);
			const d = (s.x - car.x) ** 2 + (s.z - car.z) ** 2;
			if (d < best) {
				best = d;
				nearest = car.sample + k;
			}
		}
		car.progress += nearest - car.sample;
		car.sample = (nearest + SAMPLES) % SAMPLES;
		const s = track[car.sample];
		car.side = (car.x - s.x) * s.nx + (car.z - s.z) * s.nz;

		const limit = map.wall - 1.2;
		if (Math.abs(car.side) <= limit) return;
		const out = Math.sign(car.side);
		const excess = car.side - out * limit;
		car.x -= s.nx * excess;
		car.z -= s.nz * excess;
		car.side = out * limit;

		// Lose the speed going into the wall, but keep sliding along it.
		const hit = (car.vx * s.nx + car.vz * s.nz) * out;
		if (hit > 0) {
			const scrape = Math.exp(-1.2 * dt);
			car.vx = (car.vx - s.nx * out * hit) * scrape;
			car.vz = (car.vz - s.nz * out * hit) * scrape;
		}
		// Swing the nose along the wall so nobody gets stuck or spun around.
		const sin = Math.sin(car.heading);
		const cos = Math.cos(car.heading);
		if ((sin * s.nx + cos * s.nz) * out > 0) {
			const direction = sin * s.tx + cos * s.tz < 0 ? -1 : 1;
			const along = Math.atan2(s.tx * direction, s.tz * direction);
			car.heading += angleBetween(car.heading, along) * Math.min(1, dt * 6);
		}
	}

	function angleBetween(from, to) {
		return Math.atan2(Math.sin(to - from), Math.cos(to - from));
	}

	function computerInput(car, dt) {
		const speed = Math.max(0, forwardSpeed(car));
		const target = at(car.sample + (9 + speed * 0.4) / STEP);
		const tx = target.x + target.nx * car.lane - car.x;
		const tz = target.z + target.nz * car.lane - car.z;
		const steer = clamp(angleBetween(car.heading, Math.atan2(tx, tz)) * 2.6, -1, 1);
		const skill = car.place ? 0.6 : map.rivals * car.form; // finished cars cruise

		// Slow down for the tightest bend coming up.
		let bend = 0.001;
		const lookAhead = (8 + speed * 1.0) / STEP;
		for (let k = 0; k < lookAhead; k += 3) bend = Math.max(bend, Math.abs(at(car.sample + k).bend));
		const safeSpeed = Math.sqrt(26 / bend) * skill;
		if (map.rivalTurbo && !car.place && car.turbo === 1 && safeSpeed > TOP_SPEED) car.turboOn = true;
		if (speed > safeSpeed) car.turboOn = false;

		car.stuck = speed < 2 ? car.stuck + dt : 0;
		if (car.stuck > 3) placeOnTrack(car, car.sample, car.lane);

		return { gas: speed < safeSpeed, brake: speed > safeSpeed + 3, steer, drift: false, limit: skill };
	}

	// Each car is two circles, one at each end. Overlapping cars push apart.
	function bumpCars() {
		const radius = 1.05;
		for (let i = 0; i < cars.length; i++) {
			for (let j = i + 1; j < cars.length; j++) {
				const a = cars[i];
				const b = cars[j];
				if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 30) continue;
				for (const endA of [1.1, -1.1]) {
					for (const endB of [1.1, -1.1]) {
						const dx = b.x + Math.sin(b.heading) * endB - a.x - Math.sin(a.heading) * endA;
						const dz = b.z + Math.cos(b.heading) * endB - a.z - Math.cos(a.heading) * endA;
						const distance = Math.hypot(dx, dz) || 0.001;
						const overlap = radius * 2 - distance;
						if (overlap <= 0) continue;
						const nx = dx / distance;
						const nz = dz / distance;
						a.x -= nx * overlap / 2;
						a.z -= nz * overlap / 2;
						b.x += nx * overlap / 2;
						b.z += nz * overlap / 2;
						const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
						if (closing <= 0) continue;
						const push = closing * 0.65;
						a.vx -= nx * push;
						a.vz -= nz * push;
						b.vx += nx * push;
						b.vz += nz * push;
					}
				}
			}
		}
	}

	// ------------------------------------------------------------------
	// Laps and places
	// ------------------------------------------------------------------

	// Distance driven, including the bit since the last sample.
	function exactProgress(car) {
		const s = track[car.sample];
		return car.progress + ((car.x - s.x) * s.tx + (car.z - s.z) * s.tz) / STEP;
	}

	// Finished cars keep their place; the rest are ordered by distance driven.
	function ranking() {
		return cars
			.map((car) => ({ car, distance: exactProgress(car) }))
			.sort((a, b) => (a.car.place || 9) - (b.car.place || 9) || b.distance - a.distance)
			.map((entry) => entry.car);
	}

	function checkFinish() {
		const goal = map.laps * SAMPLES;
		for (const car of ranking()) {
			if (car.place || exactProgress(car) < goal) continue;
			car.place = cars.filter((other) => other.place).length + 1;
			car.time = clock - 3; // the countdown does not count
			car.turboOn = false;
			car.sign.material = placeSigns[car.place - 1];
			if (car === player) {
				finishedAt = clock;
				held.clear();
			} else if (!player.place) {
				flash(`${car.spec.name} finished ${PLACES[car.place - 1]}`, 2, true);
			}
			if (screen === 'results') showResults();
		}
	}

	const formatTime = (time) => `${Math.floor(time / 60)}:${(time % 60).toFixed(1).padStart(4, '0')}`;

	// ------------------------------------------------------------------
	// Keyboard
	// ------------------------------------------------------------------

	const KEYS = {
		ArrowUp: 'gas', KeyW: 'gas',
		ArrowDown: 'brake', KeyS: 'brake',
		ArrowLeft: 'left', KeyA: 'left',
		ArrowRight: 'right', KeyD: 'right',
		Space: 'drift',
	};
	const held = new Set();

	window.addEventListener('keydown', (event) => {
		if (screen === 'menu') return;
		if (screen === 'results') {
			// A key still held from the race must not press a button.
			if (event.repeat) event.preventDefault();
			else if (event.code === 'Escape') showMenu();
			return;
		}
		if (KEYS[event.code]) {
			held.add(event.code);
			event.preventDefault();
		}
		if (event.repeat) return;
		if (event.code === 'Escape') showMenu();
		if (screen !== 'race' || player.place) return;
		if (event.key === 'Shift') player.turboOn = !player.turboOn && player.turbo > 0.15;
		if (event.code === 'KeyR') {
			placeOnTrack(player, player.sample, 0);
			snapCamera = true;
		}
	});
	window.addEventListener('keyup', (event) => held.delete(event.code));
	window.addEventListener('blur', () => held.clear());

	function playerInput() {
		const pressed = new Set([...held].map((code) => KEYS[code]));
		return {
			gas: pressed.has('gas'),
			brake: pressed.has('brake'),
			steer: (pressed.has('left') ? 1 : 0) - (pressed.has('right') ? 1 : 0),
			drift: pressed.has('drift'),
		};
	}

	// ------------------------------------------------------------------
	// Screens
	// ------------------------------------------------------------------

	const menu = document.getElementById('menu');
	const carList = document.getElementById('car-list');
	const notice = document.getElementById('notice');
	const speedValue = document.getElementById('speed-value');

	const mapList = document.getElementById('map-list');
	const placeValue = document.getElementById('place-value');
	const lapValue = document.getElementById('lap-value');
	const timeValue = document.getElementById('time-value');
	const turboMeter = document.getElementById('turbo');
	const turboFill = document.getElementById('turbo-fill');
	const resultsTitle = document.getElementById('results-title');
	const resultsList = document.getElementById('results-list');
	const nextMapButton = document.getElementById('next-map');
	const againButton = document.getElementById('again');

	let screen = 'menu'; // 'menu', 'countdown', 'race' or 'results'
	let player = cars[0];
	let clock = 0; // seconds since the countdown started
	let wrongWay = 0;
	let lap = 1;
	let finishedAt = 0;
	let message = { text: '', until: 0, small: false };
	let snapCamera = true;

	// A small drawing of the track for its button.
	function outline(points) {
		const curve = new THREE.CatmullRomCurve3(
			points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
		);
		const line = curve.getPoints(120).map((p) => `${-p.x.toFixed(0)},${-p.z.toFixed(0)}`).join(' ');
		return `<svg viewBox="-195 -150 390 300" aria-hidden="true"><polygon points="${line}"/></svg>`;
	}

	MAPS.forEach((choice, i) => {
		const label = document.createElement('label');
		label.className = 'map-option';
		label.innerHTML = `
			<input type="radio" name="map">
			<span>${outline(choice.points)}<b>${choice.name}</b><small>${choice.level}, ${choice.laps} laps</small></span>`;
		label.querySelector('input').addEventListener('change', () => chooseMap(i));
		mapList.append(label);
	});

	function chooseMap(i) {
		mapList.querySelectorAll('input')[i].checked = true;
		buildMap(MAPS[i]);
		lineUp();
		snapCamera = true;
	}

	CARS.forEach((spec, i) => {
		const label = document.createElement('label');
		label.className = 'car-option';
		label.style.setProperty('--swatch', spec.color);
		const input = document.createElement('input');
		input.type = 'radio';
		input.name = 'car';
		input.checked = i === 0;
		input.addEventListener('change', () => choose(i));
		const name = document.createElement('span');
		name.textContent = spec.name;
		label.append(input, name);
		carList.append(label);
	});

	function choose(i) {
		player = cars[i];
		document.body.style.setProperty('--car', player.spec.color);
	}

	function showNotice(text, small = false) {
		if (notice.textContent !== text) notice.textContent = text;
		notice.classList.toggle('small', small);
	}

	function flash(text, seconds, small = false) {
		message = { text, until: clock + seconds, small };
	}

	function showResults() {
		if (screen !== 'results') {
			screen = 'results';
			document.body.dataset.screen = 'results';
			showNotice('');
			nextMapButton.hidden = map === MAPS[MAPS.length - 1];
			(nextMapButton.hidden || player.place > 1 ? againButton : nextMapButton).focus();
		}
		resultsTitle.textContent = `You finished ${PLACES[player.place - 1]}!`;
		resultsTitle.style.color = PLACE_COLORS[player.place - 1];
		resultsList.replaceChildren(...ranking().map((car, i) => {
			const row = document.createElement('li');
			row.classList.toggle('you', car === player);
			row.style.setProperty('--swatch', car.spec.color);
			const cells = [
				car.place ? PLACES[i] : '–',
				car === player ? `${car.spec.name} (you)` : car.spec.name,
				car.place ? formatTime(car.time) : 'Still racing',
			];
			for (const text of cells) {
				const cell = document.createElement('span');
				cell.textContent = text;
				row.append(cell);
			}
			return row;
		}));
	}

	function showMenu() {
		screen = 'menu';
		document.body.dataset.screen = 'menu';
		held.clear();
		showNotice('');
		lineUp();
		snapCamera = true;
		startButton.focus();
	}

	menu.addEventListener('submit', (event) => {
		event.preventDefault();
		startRace();
	});
	againButton.addEventListener('click', startRace);
	document.getElementById('to-menu').addEventListener('click', showMenu);
	nextMapButton.addEventListener('click', () => {
		chooseMap(MAPS.indexOf(map) + 1);
		startRace();
	});

	function startRace() {
		screen = 'countdown';
		document.body.dataset.screen = 'race';
		document.activeElement.blur();
		clock = 0;
		wrongWay = 0;
		lap = 1;
		message = { text: '', until: 0, small: false };
		lineUp();
		updateHud();
		snapCamera = true;
	}

	function updateHud() {
		placeValue.textContent = PLACES[ranking().indexOf(player)];
		lapValue.textContent = `${lap}/${map.laps}`;
		timeValue.textContent = formatTime(player.time || Math.max(0, clock - 3));
		speedValue.textContent = Math.round(Math.abs(forwardSpeed(player)) * 3.6);
		turboFill.style.transform = `scaleX(${player.turbo})`;
		turboMeter.classList.toggle('on', player.turboOn);
	}

	// ------------------------------------------------------------------
	// Camera
	// ------------------------------------------------------------------

	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const eye = new THREE.Vector3();
	const look = new THREE.Vector3();
	const wantedEye = new THREE.Vector3();
	const wantedLook = new THREE.Vector3();
	let chaseHeading = 0;
	const SHOW_OFF = 3.6; // metres the chosen car rolls forward on the start screen

	function moveCamera(dt, time) {
		let follow = 4;
		let fov = 50;
		if (screen === 'menu') {
			// In front of the chosen car, drifting slowly from side to side.
			const swing = player.heading + 0.42 + (calm ? 0 : Math.sin(time * 0.35) * 0.2);
			const x = player.x + Math.sin(player.heading) * SHOW_OFF;
			const z = player.z + Math.cos(player.heading) * SHOW_OFF;
			wantedEye.set(x + Math.sin(swing) * 9, 2.5, z + Math.cos(swing) * 9);
			wantedLook.set(x, 1.05, z);
		} else if (screen === 'results') {
			// Circle around the player's car while the others finish.
			const angle = player.heading + 0.6 + (calm ? 0 : (clock - finishedAt) * 0.25);
			wantedEye.set(player.x + Math.sin(angle) * 10, 3.6, player.z + Math.cos(angle) * 10);
			wantedLook.set(player.x, 1.4, player.z);
			follow = 0;
		} else {
			if (snapCamera) chaseHeading = player.heading;
			chaseHeading += angleBetween(chaseHeading, player.heading) * (1 - Math.exp(-6 * dt));
			const sin = Math.sin(chaseHeading);
			const cos = Math.cos(chaseHeading);
			const pace = clamp(forwardSpeed(player) / TOP_SPEED, 0, 1);
			wantedEye.set(player.x - sin * 7.6, 3.3, player.z - cos * 7.6);
			wantedLook.set(player.x + sin * 6, 1.1, player.z + cos * 6);
			follow = 0; // stay locked to the car; the heading does the smoothing
			fov = 62 + pace * 14 + (player.turboOn && !calm ? 14 : 0);
		}
		const amount = snapCamera || !follow ? 1 : 1 - Math.exp(-follow * dt);
		eye.lerp(wantedEye, amount);
		look.lerp(wantedLook, amount);
		camera.position.copy(eye);
		camera.lookAt(look);
		// Narrow windows need a wider view to fit the car in.
		if (camera.aspect < 1) fov = Math.min(95, fov / Math.sqrt(camera.aspect));
		camera.fov = snapCamera ? fov : lerp(camera.fov, fov, 1 - Math.exp(-4 * dt));
		camera.updateProjectionMatrix();
		snapCamera = false;

		sky.position.set(eye.x, 0, eye.z);
		sun.target.position.set(player.x, 0, player.z);
		sun.position.copy(sun.target.position).add(SUN_OFFSET);
	}

	// ------------------------------------------------------------------
	// Game loop
	// ------------------------------------------------------------------

	function step(dt) {
		clock += dt;
		if (screen === 'countdown') {
			if (clock < 3) {
				showNotice(String(3 - Math.floor(clock)));
				return;
			}
			screen = 'race';
		}
		for (const car of cars) {
			const human = car === player && !player.place;
			drive(car, human ? playerInput() : computerInput(car, dt), dt);
		}
		bumpCars();
		for (const car of cars) followTrack(car, dt);

		checkFinish();
		if (screen === 'results') return;

		if (player.place) {
			showNotice(`${PLACES[player.place - 1]}!`);
			if (clock > finishedAt + 1.8) showResults();
			return;
		}

		const nowOnLap = clamp(Math.floor(player.progress / SAMPLES) + 1, 1, map.laps);
		if (nowOnLap > lap) flash(nowOnLap === map.laps ? 'Final lap!' : `Lap ${nowOnLap}`, 1.8, true);
		lap = Math.max(lap, nowOnLap);

		const s = track[player.sample];
		const facing = Math.sin(player.heading) * s.tx + Math.cos(player.heading) * s.tz;
		wrongWay = facing < -0.3 && forwardSpeed(player) > 3 ? wrongWay + dt : 0;
		if (clock < 4) showNotice('GO!');
		else if (wrongWay > 0.8) showNotice('Wrong way! Turn around', true);
		else showNotice(clock < message.until ? message.text : '', message.small);
	}

	function drawCars(dt) {
		for (const car of cars) {
			const speed = forwardSpeed(car);
			const showOff = screen === 'menu' && car === player ? SHOW_OFF : 0;
			car.showOff = screen === 'menu' ? lerp(car.showOff, showOff, 1 - Math.exp(-5 * dt)) : 0;
			car.model.position.set(
				car.x + Math.sin(car.heading) * car.showOff, 0, car.z + Math.cos(car.heading) * car.showOff,
			);
			car.model.rotation.y = car.heading;
			car.model.rotation.z = car.steer * clamp(speed / TOP_SPEED, 0, 1) * 0.05;
			car.flames.visible = car.turboOn;
			car.flames.scale.z = 0.8 + Math.random() * 0.5;
			car.sign.visible = car.place > 0;
			for (const wheel of car.wheels) {
				wheel.spin.rotation.x += (speed / 0.39) * dt;
				if (wheel.front) wheel.steer.rotation.y = car.steer * 0.42;
			}
		}
	}

	function resize() {
		renderer.setSize(window.innerWidth, window.innerHeight, false);
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
	}
	window.addEventListener('resize', resize);
	resize();

	const TICK = 1 / 120;
	let last = performance.now();
	let pending = 0;

	renderer.setAnimationLoop(() => {
		const now = performance.now();
		const dt = Math.min(0.1, (now - last) / 1000);
		last = now;
		if (screen !== 'menu') {
			for (pending += dt; pending >= TICK; pending -= TICK) step(TICK);
			updateHud();
		}
		drawCars(dt);
		moveCamera(dt, now / 1000);
		renderer.render(scene, camera);
	});

	chooseMap(0);
	startButton.disabled = false;
	startButton.textContent = 'Start race';
}
