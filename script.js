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

	const NITRO_BOOST = 1.4; // top speed is multiplied by this while nitrous is on
	const NITRO_SECONDS = 3.5; // how long a full tank lasts
	const NITRO_REFILL = 9; // seconds to fill an empty tank

	const GRAVITY = 22;
	const RAMP_WIDTH = 5;
	// twist is how much higher the left edge ends up than the middle; reward is
	// the share of a nitrous tank earned by a good jump
	const JUMP_RAMP = { length: 9, height: 1.4, twist: 0, reward: 0.25, color: '#ff9d1c' };
	const ROLL_RAMP = { length: 10, height: 1.9, twist: 0.5, reward: 0.5, color: '#b14dff' };
	const ROLL_SPEED = 14; // slower than this is just a hop, with no barrel roll

	// How the camera behind the car moves. Set any of the extras to 0 to turn it off.
	const CAMERA = {
		distance: 7.6, // metres behind the car
		weight: 0.045, // how far it falls back when speeding up and closes in when braking
		look: 2.4, // metres it looks into a bend
		lean: 0.045, // how much it tips over in a bend
		swing: 0.55, // how far it swings round to show the side of a sliding car
		shake: 1, // crashes, hard landings and the rumble at top speed
		drop: 0.9, // metres it drops during a jump, so the jump looks higher
		pullBack: 2.6, // extra metres of distance during a barrel roll
	};

	// Harder maps have tighter bends, faster rivals and more laps.
	//   points      middle of the track, as [x, z] points joined into a smooth loop
	//   road, wall  distance from the middle to the road edge and to the wall
	//   grip        how well tyres hold the road (lower slides more)
	//   ramps       where the jump ramps end, as a share of the lap; keep them on straights
	//   rolls       the same, for barrel roll ramps
	//   rivals      how fast the computer cars drive (1 = flat out)
	const MAPS = [
		{
			name: 'Green Valley', level: 'Easy', laps: 2,
			road: 7.5, wall: 13, grip: 7, rivals: 0.76, rivalNitro: false,
			ramps: [0.108, 0.42], rolls: [0.578],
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
			road: 7, wall: 13, grip: 6.5, rivals: 0.87, rivalNitro: false,
			ramps: [0.069, 0.286, 0.533], rolls: [0.846],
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
			road: 6, wall: 10.5, grip: 5, rivals: 0.95, rivalNitro: true,
			ramps: [0.057, 0.333, 0.581, 0.842], rolls: [0.222],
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

	// ------------------------------------------------------------------
	// Scene
	// ------------------------------------------------------------------

	const canvas = document.getElementById('game');
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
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

	const sounds = createSounds();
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

	// Shiny car paint and glass reflect this small copy of the surroundings.
	const reflections = new THREE.PMREMGenerator(renderer);
	const mirrorScene = new THREE.Scene();
	const mirrorSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
	const mirrorGround = new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
	mirrorGround.position.y = -1;
	const mirrorSun = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial());
	mirrorSun.position.copy(SUN_OFFSET).setLength(40);
	mirrorSun.material.color.setRGB(14, 12, 9);
	mirrorScene.add(mirrorSky, mirrorGround, mirrorSun);
	let reflection = null;

	function updateReflections(look) {
		mirrorSky.material.map = sky.material.map;
		mirrorSky.material.needsUpdate = true;
		mirrorGround.material.color.set(look.road).lerp(new THREE.Color(look.ground), 0.35);
		reflection?.dispose();
		reflection = reflections.fromScene(mirrorScene, 0.01);
		for (const car of cars) reflect(car, reflection.texture);
	}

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

	// ------------------------------------------------------------------
	// Ramps
	// ------------------------------------------------------------------

	let ramps = []; // each has its start (x, z) and the direction it points (tx, tz)

	// How high the ramp is, some distance along it. It gets steeper towards the end.
	function rampHeight({ length, height }, along) {
		const u = along / length;
		if (u <= 0) return 0;
		if (u > 1) return height * (1 + 1.6 * (u - 1));
		return height * (0.4 * u + 0.6 * u * u);
	}

	// How far a barrel roll ramp leans over, as an angle, some distance along it.
	function rampLean({ length, twist }, along) {
		return Math.atan((twist * clamp(along / length, 0, 1) ** 2) / (RAMP_WIDTH / 2));
	}

	function addRamps() {
		const paintSurface = (kind) => canvasTexture(256, 512, (ctx, w, h) => {
			ctx.fillStyle = kind.color;
			ctx.fillRect(0, 0, w, h);
			ctx.fillStyle = '#1c2436';
			ctx.fillRect(0, 0, 14, h);
			ctx.fillRect(w - 14, 0, 14, h);
			if (kind.twist) {
				// A big curling arrow: this one spins you.
				ctx.strokeStyle = '#fff6e3';
				ctx.lineWidth = 26;
				ctx.beginPath();
				ctx.ellipse(w / 2, h * 0.5, w * 0.27, h * 0.2, 0, Math.PI * 0.75, Math.PI * 2.3);
				ctx.stroke();
				ctx.fillStyle = '#fff6e3';
				ctx.beginPath();
				for (const [px, py] of [[0.52, 0.66], [0.8, 0.57], [0.73, 0.76]]) ctx.lineTo(w * px, h * py);
				ctx.fill();
				return;
			}
			for (let y = 40; y < h; y += 118) {
				ctx.beginPath();
				for (const [px, py] of [[0.5, 0], [0.85, 60], [0.85, 100], [0.5, 40], [0.15, 100], [0.15, 60]]) ctx.lineTo(w * px, y + py);
				ctx.fill();
			}
		});
		const places = [
			...map.ramps.map((share) => ({ share, kind: JUMP_RAMP })),
			...map.rolls.map((share) => ({ share, kind: ROLL_RAMP })),
		];
		ramps = places.map(({ share, kind }) => {
			const { length } = kind;
			const lip = at(share * SAMPLES);
			const { tx, tz } = lip;
			const ramp = { ...kind, x: lip.x - tx * length, z: lip.z - tz * length, tx, tz, sample: Math.round(share * SAMPLES) };
			const group = new THREE.Group();
			group.position.set(ramp.x, 0, ramp.z);
			group.rotation.y = Math.atan2(tx, tz);
			world.add(group);
			const lift = (x, along) => x * Math.tan(rampLean(kind, along));

			const outline = new THREE.Shape();
			outline.moveTo(0, 0);
			for (let i = 1; i <= 12; i++) outline.lineTo((i / 12) * length, rampHeight(kind, (i / 12) * length));
			outline.lineTo(length, 0);
			const block = new THREE.ExtrudeGeometry(outline, { depth: RAMP_WIDTH, bevelEnabled: false });
			block.translate(0, 0, -RAMP_WIDTH / 2).rotateY(-Math.PI / 2);
			const corners = block.attributes.position;
			for (let i = 0; i < corners.count; i++) {
				if (corners.getY(i) > 0.01) corners.setY(i, corners.getY(i) + lift(corners.getX(i), corners.getZ(i)));
			}
			block.computeVertexNormals();
			addMesh(group, block, [lambert(kind.twist ? '#5b1f9e' : '#d8382e'), lambert('#2b3042')], 0, 0.02, 0);

			const top = new THREE.PlaneGeometry(RAMP_WIDTH, length, 8, 16);
			const position = top.attributes.position;
			for (let i = 0; i < position.count; i++) {
				const along = position.getY(i) + length / 2;
				const x = -position.getX(i);
				position.setXYZ(i, x, rampHeight(kind, along) + lift(x, along) + 0.05, along);
			}
			top.computeVertexNormals();
			addMesh(group, top, new THREE.MeshLambertMaterial({ map: paintSurface(kind) }));

			// Arrows painted on the road leading up to it
			const arrow = new THREE.Shape([[0, 1], [1.5, -0.2], [1.5, -1], [0, 0.2], [-1.5, -1], [-1.5, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
			for (const z of [-4, -7.5, -11]) {
				const mark = addMesh(group, new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(Math.PI), lambert(kind.twist ? kind.color : '#ffc72e'), 0, 0.07, z);
				mark.castShadow = false;
			}
			return ramp;
		});
	}

	// Moves a car up ramps, through the air and back down.
	function climbAndFly(car, dt) {
		let ground = 0;
		let slope = 0;
		let lean = 0;
		if (!car.flying) car.ramp = null;
		for (const ramp of ramps) {
			const dx = car.x - ramp.x;
			const dz = car.z - ramp.z;
			const along = dx * ramp.tx + dz * ramp.tz;
			const across = dx * ramp.tz - dz * ramp.tx;
			const reach = RAMP_WIDTH / 2 + 0.9; // the car's own half width
			if (along < -1.3 || along > ramp.length + 2.1 || Math.abs(across) > reach) continue;

			const solid = rampHeight(ramp, clamp(along, 0, ramp.length));
			const onTop = along <= ramp.length && Math.abs(across) <= RAMP_WIDTH / 2;
			if (onTop && solid <= car.y + 0.35) {
				// Front and back wheels each follow the surface.
				const facing = Math.sin(car.heading) * ramp.tx + Math.cos(car.heading) * ramp.tz;
				const front = rampHeight(ramp, along + 1.3 * facing);
				const back = rampHeight(ramp, along - 1.3 * facing);
				ground = (front + back) / 2;
				slope = (front - back) / 2.6;
				if (!car.flying) {
					car.ramp = ramp;
					lean = rampLean(ramp, along) * facing;
				}
				if (!car.flying) car.rise = clamp(((rampHeight(ramp, along + 0.1) - rampHeight(ramp, along - 0.1)) / 0.2) * (car.vx * ramp.tx + car.vz * ramp.tz), 0, ramp.twist ? 11 : 9.5);
			} else if (solid > car.y + 0.35) {
				// Hit the side or the back: slide off it.
				const beside = reach - Math.abs(across);
				const behind = ramp.length + 2.1 - along;
				const [nx, nz, depth] = beside < behind
					? [ramp.tz * Math.sign(across), -ramp.tx * Math.sign(across), beside]
					: [ramp.tx, ramp.tz, behind];
				const push = Math.min(depth, 8 * dt + depth * 0.2);
				car.x += nx * push;
				car.z += nz * push;
				const hit = -(car.vx * nx + car.vz * nz);
				if (hit > 0) {
					car.vx += nx * hit;
					car.vz += nz * hit;
					if (car === player && hit > 3) crash(hit);
				}
			}
		}

		if (!car.flying && ground < car.y - 0.1) {
			car.flying = true;
			car.airTime = 0;
			car.rollTime = 0;
			if (car.lastRamp?.twist && car.rise > 0 && forwardSpeed(car) > ROLL_SPEED) {
				// Work out how long the flight will last, so one full turn fits exactly.
				car.rise = Math.max(car.rise, 9);
				car.rollTime = (car.rise + Math.sqrt(car.rise ** 2 + 2 * GRAVITY * car.y)) / GRAVITY;
				car.rollFrom = car.roll;
			}
			if (car === player && car.rollTime) sounds.roll(car.rollTime);
			else if (car === player && car.rise > 3) sounds.jump();
		}
		if (car.flying) {
			car.airTime += dt;
			car.rise -= GRAVITY * dt;
			car.y += car.rise * dt;
			if (car.y <= ground) land(car, ground);
		} else {
			car.y = ground;
		}
		const speed = Math.max(8, Math.abs(forwardSpeed(car)));
		const tilt = car.flying ? Math.atan2(car.rise, speed) * 0.7 : Math.atan(slope);
		car.tilt += (tilt - car.tilt) * Math.min(1, dt * (car.flying ? 5 : 16));
		if (car.flying && car.rollTime) {
			const u = clamp(car.airTime / car.rollTime, 0, 1);
			car.roll = lerp(car.rollFrom, Math.PI * 2, u * u * (3 - 2 * u));
		} else {
			car.roll += (lean - car.roll) * Math.min(1, dt * 14);
		}
		car.lastRamp = car.ramp;
		car.squash *= Math.exp(-9 * dt);
	}

	function land(car, ground) {
		const force = -car.rise;
		car.y = ground;
		car.rise = 0;
		car.flying = false;
		car.roll = 0;
		const rolled = car.rollTime > 0;
		const reward = car.lastRamp?.reward || 0;
		car.rollTime = 0;
		car.squash = Math.min(0.13, force * 0.012);
		if (car.airTime > 0.45) car.nitro = Math.min(1, car.nitro + reward);
		if (car === player) {
			landing.at = clock;
			landing.size = clamp(force * 0.04, 0, 0.5);
			shake = Math.max(shake, clamp((force - 4) * 0.05, 0, 0.45));
		}
		if (car !== player || car.place) return;
		sounds.land(force);
		if (car.airTime > 0.45) {
			sounds.reward();
			if (rolled) flash('Barrel roll!', 1.6);
			else if (clock > message.until) flash('Nice jump! Extra nitrous', 1.3, true);
		}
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
		updateReflections(look);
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
		addRamps();
		addPlants();
		addHills();
		addStartArea();
	}

	// ------------------------------------------------------------------
	// Cars
	// ------------------------------------------------------------------

	const { buildCar, reflect } = createCarBuilder(THREE);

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
	const cars = CAR_SPECS.map((spec, i) => {
		const { model, body, wheels, flames, tail } = buildCar(spec);
		scene.add(model);
		const sign = new THREE.Sprite(placeSigns[0]);
		sign.position.y = 3;
		sign.scale.set(2.4, 1.2, 1);
		model.add(sign);
		model.rotation.order = 'YXZ'; // turn first, then tilt nose up or down
		return {
			spec, model, body, wheels, flames, tail, sign,
			lane: GRID[i] * 0.75, // where a computer driver likes to sit; 1 is the edge of the road
			x: 0, z: 0, vx: 0, vz: 0, heading: 0, steer: 0, sample: 0, side: 0, stuck: 0,
			form: 1, // how well a computer driver is doing today, a little different every race
			nitro: 1, nitroOn: false, // tank from 0 to 1
			progress: 0, // samples driven since the start line; one lap is SAMPLES
			place: 0, time: 0, // filled in at the finish
			braking: false, push: 0, // push is how hard it is speeding up or slowing down
			y: 0, rise: 0, tilt: 0, flying: false, airTime: 0, // for ramps and jumps
			roll: 0, rollTime: 0, rollFrom: 0, ramp: null, lastRamp: null, // for barrel rolls
			squash: 0, slip: 0, // springs on landing; sideways sliding speed
			showOff: 0, // how far it has rolled forward on the start screen
		};
	});

	// Blue glow on the road behind the player's flames.
	const glow = new THREE.PointLight('#3d8bff', 0, 9, 1.6);
	scene.add(glow);

	const forwardSpeed = (car) => car.vx * Math.sin(car.heading) + car.vz * Math.cos(car.heading);

	function placeOnTrack(car, sample, side) {
		const s = at(sample);
		car.sample = ((sample % SAMPLES) + SAMPLES) % SAMPLES;
		car.x = s.x + s.nx * side;
		car.z = s.z + s.nz * side;
		car.heading = Math.atan2(s.tx, s.tz);
		car.side = side;
		car.vx = car.vz = car.steer = car.stuck = car.push = 0;
		car.nitroOn = car.braking = car.flying = false;
		car.y = car.rise = car.tilt = car.squash = car.slip = car.roll = car.rollTime = 0;
		car.ramp = car.lastRamp = null;
	}

	function lineUp() {
		const start = -Math.round(4.5 / STEP);
		cars.forEach((car, i) => {
			placeOnTrack(car, start, GRID[i] * map.road);
			car.progress = start;
			car.place = car.time = 0;
			car.nitro = 1;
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

		car.nitro = clamp(car.nitro + (car.nitroOn ? -dt / NITRO_SECONDS : dt / NITRO_REFILL), 0, 1);
		if (car.nitro === 0) car.nitroOn = false;
		const boost = car.nitroOn ? NITRO_BOOST : 1;
		const top = (onGrass ? GRASS_SPEED : TOP_SPEED) * (input.limit || 1) * boost;

		car.steer += (input.steer - car.steer) * Math.min(1, dt * 8);
		if (car.flying) {
			// No grip in the air: the car keeps going the way it was thrown.
			car.heading += car.steer * 0.35 * dt;
			car.braking = false;
			car.push = car.slip = 0;
			car.x += car.vx * dt;
			car.z += car.vz * dt;
			return;
		}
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
		} else if (input.gas || car.nitroOn) {
			if (along < 0) along += BRAKING * dt;
			else if (along < top) along += ACCELERATION * boost * (1 - along / (top * 1.03)) * dt;
		} else {
			along *= Math.exp(-0.5 * dt);
		}
		if (along > top) along = Math.max(top, along - (onGrass ? 30 : 12) * dt);
		if (input.drift) along *= Math.exp(-0.35 * dt);

		const grip = input.drift ? 2 : onGrass ? 4 : map.grip;
		sideways *= Math.exp(-grip * dt);

		car.slip = Math.abs(sideways);
		car.braking = Boolean(input.brake) && before > 0.5;
		car.push = lerp(car.push, (along - before) / dt, Math.min(1, dt * 6));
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
			if (car === player && hit > 3) crash(hit);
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

	// Computer cars in the middle take the ramps; the outer ones go around.
	function laneFor(car) {
		const near = ramps.some((ramp) => {
			const ahead = (((ramp.sample - car.sample) % SAMPLES) + SAMPLES) % SAMPLES;
			return ahead * STEP < 60 || (SAMPLES - ahead) * STEP < 6;
		});
		const lane = car.lane * map.road;
		if (!near) return lane;
		return Math.abs(lane) < 2 ? lane * 0.8 : Math.sign(lane) * (RAMP_WIDTH / 2 + 1.7);
	}

	function computerInput(car, dt) {
		const speed = Math.max(0, forwardSpeed(car));
		const target = at(car.sample + (9 + speed * 0.4) / STEP);
		const lane = laneFor(car);
		const tx = target.x + target.nx * lane - car.x;
		const tz = target.z + target.nz * lane - car.z;
		const steer = clamp(angleBetween(car.heading, Math.atan2(tx, tz)) * 2.6, -1, 1);
		const skill = car.place ? 0.6 : map.rivals * car.form; // finished cars cruise

		// Slow down for the tightest bend coming up.
		let bend = 0.001;
		const lookAhead = (8 + speed * 1.0) / STEP;
		for (let k = 0; k < lookAhead; k += 3) bend = Math.max(bend, Math.abs(at(car.sample + k).bend));
		const safeSpeed = Math.sqrt(26 / bend) * skill;
		if (map.rivalNitro && !car.place && car.nitro === 1 && safeSpeed > TOP_SPEED) car.nitroOn = true;
		if (speed > safeSpeed) car.nitroOn = false;

		car.stuck = speed < 2 ? car.stuck + dt : 0;
		if (car.stuck > 3) placeOnTrack(car, car.sample, car.lane);

		return { gas: speed < safeSpeed, brake: speed > safeSpeed + 3, steer, drift: false, limit: skill };
	}

	// Each car is two circles, one at each end. Overlapping cars push apart.
	// The player hit something: how hard is in metres per second.
	function crash(hard) {
		sounds.crash(hard);
		shake = Math.max(shake, Math.min(1, hard / 20));
	}

	function bumpCars() {
		const radius = 1.05;
		for (let i = 0; i < cars.length; i++) {
			for (let j = i + 1; j < cars.length; j++) {
				const a = cars[i];
				const b = cars[j];
				if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 30 || Math.abs(a.y - b.y) > 1.1) continue;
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
						if (closing > 2 && (a === player || b === player)) crash(closing);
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
			car.nitroOn = false;
			car.sign.material = placeSigns[car.place - 1];
			if (car === player) {
				finishedAt = clock;
				sounds.finish(car.place);
				letGo();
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

	function letGo() {
		held.clear();
		sticks.forEach((stick) => stick.release());
		touchDrift = false;
	}

	function toggleNitro() {
		if (screen !== 'race' || player.place) return;
		const turnOn = !player.nitroOn;
		player.nitroOn = turnOn && player.nitro > 0.15;
		if (player.nitroOn) sounds.nitro();
		else if (turnOn) sounds.empty();
	}

	function backOnTrack() {
		if (screen !== 'race' || player.place) return;
		placeOnTrack(player, player.sample, 0);
		snapCamera = true;
	}

	window.addEventListener('keydown', (event) => {
		if (event.code === 'KeyM' && !event.repeat) toggleSound();
		if (screen === 'menu') return;
		if (screen === 'results') {
			// A key still held from the race must not press a button.
			if (event.repeat) event.preventDefault();
			else if (event.code === 'Escape') showMenu();
			return;
		}
		if (KEYS[event.code]) {
			useControls('keys');
			held.add(event.code);
			event.preventDefault();
		}
		if (event.repeat) return;
		if (event.code === 'Escape') showMenu();
		if (event.code === 'KeyX') toggleNitro();
		if (event.code === 'KeyR') backOnTrack();
	});
	window.addEventListener('keyup', (event) => held.delete(event.code));
	window.addEventListener('blur', letGo);

	// ------------------------------------------------------------------
	// Touch: two joysticks and two buttons
	// ------------------------------------------------------------------

	// Tablets and phones start with touch controls. After that the game follows
	// whatever the player uses: touching the screen or pressing a driving key.
	function useControls(kind) {
		if (document.body.dataset.controls === kind) return;
		document.body.dataset.controls = kind;
		letGo();
		resize();
	}

	// A joystick that jumps to wherever the thumb lands inside its zone.
	// x and y go from -1 to 1, with y up.
	function makeStick(zone) {
		const base = zone.querySelector('.stick');
		const knob = zone.querySelector('.knob');
		const stick = { x: 0, y: 0, release };
		let finger = null;
		let middle = { x: 0, y: 0 };

		function release() {
			finger = null;
			stick.x = stick.y = 0;
			base.style.transform = knob.style.transform = '';
			base.classList.remove('held');
		}

		function move(event) {
			const reach = base.offsetWidth * 0.36;
			let dx = event.clientX - middle.x;
			let dy = event.clientY - middle.y;
			const far = Math.hypot(dx, dy);
			if (far > reach) {
				dx *= reach / far;
				dy *= reach / far;
			}
			knob.style.transform = `translate(${dx}px, ${dy}px)`;
			stick.x = dx / reach;
			stick.y = -dy / reach;
		}

		zone.addEventListener('pointerdown', (event) => {
			if (finger !== null) return;
			finger = event.pointerId;
			zone.setPointerCapture(finger);
			const home = base.getBoundingClientRect();
			const size = home.width / 2;
			// Keep the whole joystick on the screen.
			middle = {
				x: clamp(event.clientX, size, window.innerWidth - size),
				y: clamp(event.clientY, size, window.innerHeight - size),
			};
			base.style.transform = `translate(${middle.x - home.left - size}px, ${middle.y - home.top - size}px)`;
			base.classList.add('held');
			move(event);
		});
		zone.addEventListener('pointermove', (event) => {
			if (event.pointerId === finger) move(event);
		});
		for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
			zone.addEventListener(type, (event) => {
				if (event.pointerId === finger) release();
			});
		}
		return stick;
	}

	const steerStick = makeStick(document.getElementById('steer-zone'));
	const pedalStick = makeStick(document.getElementById('pedal-zone'));
	const sticks = [steerStick, pedalStick];
	const nitroButton = document.getElementById('touch-nitro');
	const driftButton = document.getElementById('touch-drift');
	let touchDrift = false;

	nitroButton.addEventListener('pointerdown', toggleNitro);
	driftButton.addEventListener('pointerdown', (event) => {
		driftButton.setPointerCapture(event.pointerId);
		touchDrift = true;
	});
	for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
		driftButton.addEventListener(type, () => { touchDrift = false; });
	}
	document.getElementById('touch-exit').addEventListener('click', () => showMenu());
	document.getElementById('touch-reset').addEventListener('click', backOnTrack);

	// Stop the browser zooming, selecting text or showing its own menu mid-race.
	for (const part of document.querySelectorAll('.stick-zone, .touch-button')) {
		part.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
	}
	document.addEventListener('gesturestart', (event) => event.preventDefault());
	document.getElementById('hud').addEventListener('contextmenu', (event) => event.preventDefault());

	window.addEventListener('pointerdown', (event) => {
		if (event.pointerType !== 'mouse') useControls('touch');
	}, true);
	useControls(window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');

	// ------------------------------------------------------------------
	// Sound
	// ------------------------------------------------------------------

	for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(type, sounds.unlock, true);
	document.addEventListener('visibilitychange', () => sounds.pause(document.hidden));

	const soundButton = document.getElementById('sound');
	function toggleSound() {
		sounds.toggle();
		showSoundState();
	}
	function showSoundState() {
		soundButton.textContent = sounds.muted ? 'Sound off' : 'Sound on';
	}
	soundButton.addEventListener('click', toggleSound);
	showSoundState();
	document.addEventListener('change', sounds.click);
	document.addEventListener('click', (event) => {
		if (event.target.closest('button')) sounds.click();
	});

	// Tells the sound engine what the cars are doing. Runs once per frame.
	function playDriving() {
		const driving = screen === 'countdown' || screen === 'race';
		const others = cars.filter((car) => car !== player)
			.map((car) => ({ car, distance: Math.hypot(car.x - player.x, car.z - player.z) }))
			.sort((a, b) => a.distance - b.distance);
		const { car: rival, distance } = others[0];
		// Which side the rival is on: -1 is left, 1 is right
		const right = (player.x - rival.x) * Math.cos(player.heading) - (player.z - rival.z) * Math.sin(player.heading);
		const speed = Math.abs(forwardSpeed(player));
		const grass = Math.abs(player.side) > map.road + 0.8;
		const braking = player.braking && speed > 14 ? 0.35 : 0;
		sounds.update({
			driving,
			car: {
				speed, grass,
				pitch: player.spec.pitch,
				gas: player.nitroOn || Boolean(player.place) || playerInput().gas,
				nitro: player.nitroOn,
				flying: player.flying,
				skid: grass ? 0 : Math.max(braking, clamp((player.slip - 4) / 6, 0, 1)),
			},
			other: { speed: Math.abs(forwardSpeed(rival)), pitch: rival.spec.pitch, distance, pan: clamp(right / 12, -0.8, 0.8) },
		});
	}

	// Keyboard and touch together
	function playerInput() {
		const pressed = new Set([...held].map((code) => KEYS[code]));
		const brake = pressed.has('brake') || pedalStick.y < -0.3;
		const keySteer = (pressed.has('left') ? 1 : 0) - (pressed.has('right') ? 1 : 0);
		// Small wobbles near the middle of the stick are ignored.
		const push = Math.max(0, Math.abs(steerStick.x) - 0.1) / 0.75;
		return {
			// The drift button keeps the car going, so one thumb can do both.
			gas: pressed.has('gas') || pedalStick.y > 0.2 || (touchDrift && !brake),
			brake,
			steer: clamp(keySteer - Math.sign(steerStick.x) * push, -1, 1),
			drift: pressed.has('drift') || touchDrift,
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
	const nitroMeter = document.getElementById('nitro');
	const nitroFill = document.getElementById('nitro-fill');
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

	CAR_SPECS.forEach((spec, i) => {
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
		letGo();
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
		nitroFill.style.transform = `scaleX(${player.nitro})`;
		nitroMeter.classList.toggle('on', player.nitroOn);
		nitroButton.classList.toggle('on', player.nitroOn);
		nitroButton.classList.toggle('empty', !player.nitroOn && player.nitro <= 0.15);
		nitroButton.style.setProperty('--fill', `${player.nitro * 360}deg`);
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
	let cameraHeight = 0;
	let lookHeight = 0;
	let gap = 0; // extra metres between the camera and the car
	let bending = 0; // -1 in a hard right turn to 1 in a hard left turn
	let shake = 0; // 1 is a big crash; fades away by itself
	const landing = { at: -9, size: 0 }; // when the car last landed, and how deep the camera dips
	const SHOW_OFF = 3.6; // metres the chosen car rolls forward on the start screen

	function moveCamera(dt, time) {
		let follow = 4;
		let fov = 50;
		let lean = 0;
		let shaking = 0;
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
			// Looking low keeps the car above the results panel.
			wantedEye.set(player.x + Math.sin(angle) * 11, 3.6, player.z + Math.cos(angle) * 11);
			wantedLook.set(player.x, -0.7, player.z);
			follow = 0;
		} else {
			if (snapCamera) Object.assign(landing, { at: clock, size: 0 });
			const speed = forwardSpeed(player);
			const pace = clamp(speed / TOP_SPEED, 0, 1);
			const ease = (rate) => (snapCamera ? 1 : 1 - Math.exp(-rate * dt));

			// Swing towards the way the car is really moving, which shows its side in a slide.
			const slide = calm || speed < 6 ? 0 : clamp(angleBetween(player.heading, Math.atan2(player.vx, player.vz)), -0.8, 0.8);
			if (snapCamera) chaseHeading = player.heading;
			chaseHeading += angleBetween(chaseHeading, player.heading + slide * CAMERA.swing) * ease(6);
			const sin = Math.sin(chaseHeading);
			const cos = Math.cos(chaseHeading);

			// The camera has weight: it lags when the car surges and catches up when it brakes.
			const rolling = player.flying && player.rollTime > 0;
			const surge = clamp(player.push, -38, 32) * CAMERA.weight + (player.nitroOn ? 0.7 : 0);
			const wantedGap = calm ? 0 : surge + (rolling ? CAMERA.pullBack : 0);
			gap += (wantedGap - gap) * ease(rolling ? 6 : 3.2);
			bending += ((calm ? 0 : player.steer * pace) - bending) * ease(3.5);

			// Rises with a jump, but less than the car, and looks up at it.
			const drop = player.flying && !calm ? CAMERA.drop : 0;
			cameraHeight += (player.y * 0.75 - drop - cameraHeight) * ease(drop ? 5 : 9);
			lookHeight += (player.y * 0.75 - lookHeight) * ease(9);
			const since = (clock - landing.at) / 0.09;
			const dip = calm ? 0 : landing.size * since * Math.exp(1 - since);

			const back = CAMERA.distance + gap;
			const aside = bending * CAMERA.look;
			wantedEye.set(player.x - sin * back, 3.3 + cameraHeight - dip, player.z - cos * back);
			wantedLook.set(player.x + sin * 6 + cos * aside, 1.1 + lookHeight - dip * 0.6, player.z + cos * 6 - sin * aside);
			follow = 0; // stay locked to the car; the smoothing is done above
			fov = 62 + pace * 14 + (player.nitroOn && !calm ? 14 : 0);

			lean = bending * CAMERA.lean;
			const rumble = player.flying ? 0 : clamp((speed / TOP_SPEED - 0.8) * 0.16, 0, 0.09);
			shaking = calm ? 0 : (shake + rumble) * CAMERA.shake;
		}
		shake = snapCamera ? 0 : shake * Math.exp(-5 * dt);
		const amount = snapCamera || !follow ? 1 : 1 - Math.exp(-follow * dt);
		eye.lerp(wantedEye, amount);
		look.lerp(wantedLook, amount);
		camera.position.copy(eye);
		camera.lookAt(look);
		// Two waves of different speeds never quite repeat, so the shake looks random.
		const wobble = (fast, slow) => (Math.sin(time * fast) + Math.sin(time * slow + fast)) * 0.5 * shaking;
		camera.rotateX(wobble(71, 43) * 0.03);
		camera.rotateY(wobble(59, 37) * 0.025);
		camera.rotateZ(lean + wobble(53, 31) * 0.03);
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
				const count = String(3 - Math.floor(clock));
				if (notice.textContent !== count) sounds.count();
				showNotice(count);
				return;
			}
			screen = 'race';
			sounds.go();
		}
		for (const car of cars) {
			const human = car === player && !player.place;
			drive(car, human ? playerInput() : computerInput(car, dt), dt);
		}
		bumpCars();
		for (const car of cars) {
			followTrack(car, dt);
			climbAndFly(car, dt);
		}

		checkFinish();
		if (screen === 'results') return;

		if (player.place) {
			showNotice(`${PLACES[player.place - 1]}!`);
			if (clock > finishedAt + 1.8) showResults();
			return;
		}

		const nowOnLap = clamp(Math.floor(player.progress / SAMPLES) + 1, 1, map.laps);
		if (nowOnLap > lap) {
			const last = nowOnLap === map.laps;
			flash(last ? 'Final lap!' : `Lap ${nowOnLap}`, 1.8, true);
			if (last) sounds.finalLap();
			else sounds.lap();
		}
		lap = Math.max(lap, nowOnLap);

		const s = track[player.sample];
		const facing = Math.sin(player.heading) * s.tx + Math.cos(player.heading) * s.tz;
		wrongWay = facing < -0.3 && forwardSpeed(player) > 3 ? wrongWay + dt : 0;
		if (clock < 4) showNotice('GO!');
		else if (wrongWay > 0.8) showNotice('Wrong way! Turn around', true);
		else showNotice(clock < message.until ? message.text : '', message.small);
	}

	function drawCars(dt) {
		const behind = player.spec.rear - 0.9;
		glow.position.set(player.x + Math.sin(player.heading) * behind, player.y + 1, player.z + Math.cos(player.heading) * behind);
		glow.intensity = player.nitroOn ? 12 + Math.random() * 5 : 0;
		for (const car of cars) {
			const speed = forwardSpeed(car);
			const showOff = screen === 'menu' && car === player ? SHOW_OFF : 0;
			car.showOff = screen === 'menu' ? lerp(car.showOff, showOff, 1 - Math.exp(-5 * dt)) : 0;
			// Barrel rolls turn around the middle of the car, not its wheels.
			const middle = car.flying ? 0.65 : 0;
			const aside = middle * Math.sin(car.roll);
			const sin = Math.sin(car.heading);
			const cos = Math.cos(car.heading);
			car.model.position.set(
				car.x + sin * car.showOff + cos * aside,
				car.y + middle * (1 - Math.cos(car.roll)),
				car.z + cos * car.showOff - sin * aside,
			);
			car.model.rotation.set(-car.tilt, car.heading, car.roll);
			car.body.position.y = -car.squash;
			// The body leans in corners and tips when speeding up or braking.
			car.body.rotation.z = car.steer * clamp(speed / TOP_SPEED, 0, 1) * 0.05;
			car.body.rotation.x = -clamp(car.push, -40, 40) * 0.0007;
			car.tail.emissiveIntensity = car.braking ? 2.6 : 0.55;
			car.flames.visible = car.nitroOn;
			for (const flame of car.flames.children) {
				flame.scale.set(1, 1, 0.8 + Math.random() * 0.45);
				flame.scale.x = flame.scale.y = 0.88 + Math.random() * 0.24;
			}
			// The big message shows the player's place first, then the sign takes over.
			car.sign.visible = car.place > 0 && (car !== player || screen === 'results');
			for (const wheel of car.wheels) {
				wheel.spin.rotation.x += (speed / car.spec.wheel) * dt;
				if (wheel.front) wheel.steer.rotation.y = car.steer * 0.42;
			}
		}
	}

	function resize() {
		// Tablet screens have far more dots than they need for a moving picture.
		const sharpest = document.body.dataset.controls === 'touch' ? 1.5 : 2;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, sharpest));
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
		playDriving();
		drawCars(dt);
		moveCamera(dt, now / 1000);
		renderer.render(scene, camera);
	});

	chooseMap(0);
	startButton.disabled = false;
	startButton.textContent = 'Start race';
}
