// Builds the 3D cars. script.js calls createCarBuilder(THREE), then buildCar(spec).
//
// Cars face +z, with y up and the ground at 0. All sizes are in metres.
// A body is made by "lofting": working out the outline of a slice across the car
// at many points along its length, then joining the slices with a smooth skin.

// pitch is how high the engine sounds.
const CAR_SPECS = [
	{
		name: 'Comet', color: '#d3202a', pitch: 1.15, number: 7, stripes: '#f4efe2', // low supercar
		width: 1.96, front: 2.2, rear: -2.15, sill: 0.2,
		top: [[-2.15, 0.86], [-1.7, 0.95], [-1.1, 0.96], [-0.2, 0.86], [0.7, 0.88], [1.4, 0.85], [1.85, 0.72], [2.2, 0.52]],
		cabin: { rear: -1.6, roofRear: -0.5, roofFront: 0.1, front: 1.2, height: 1.2, windows: [[-0.62, 0.72]], roofWidth: 0.6 },
		axles: [1.34, -1.3], wheel: 0.335, rim: '#c8cdd6', door: [-0.62, 0.62],
		headlight: { x: [0.5], y: 0.475, width: 0.36, height: 0.06 },
		taillight: { y: 0.74, width: 0.5, height: 0.06 },
		grille: { y: 0.33, width: 1.1, height: 0.12 },
		pipes: [[-0.16, 0.42], [0.16, 0.42]], pipeSize: 0.065, wing: 'race',
	},
	{
		name: 'Pixie', color: '#f2a90c', pitch: 1.3, number: 3, stripes: '#1b1e26', // small hot hatch
		width: 1.8, front: 1.92, rear: -1.86, sill: 0.24,
		top: [[-1.86, 0.88], [-1.6, 0.95], [0.6, 0.96], [1.2, 0.93], [1.65, 0.85], [1.92, 0.7]],
		cabin: { rear: -1.84, roofRear: -1.32, roofFront: 0.1, front: 0.98, height: 1.47, windows: [[-1.28, -0.5], [-0.4, 0.62]], roofWidth: 0.7 },
		axles: [1.22, -1.2], wheel: 0.325, rim: '#f1f1ee', door: [-0.45, 0.68],
		headlight: { x: [0.52], y: 0.6, width: 0.21, height: 0.21 },
		taillight: { y: 0.72, width: 0.2, height: 0.2 },
		grille: { y: 0.4, width: 0.96, height: 0.13 },
		pipes: [[-0.1, 0.33], [0.1, 0.33]], pipeSize: 0.06, wing: 'roof',
	},
	{
		name: 'Bruiser', color: '#1b4fc0', pitch: 0.8, number: 24, stripes: '#f4efe2', // muscle car
		width: 2.0, front: 2.36, rear: -2.34, sill: 0.24,
		top: [[-2.34, 0.9], [-2.1, 0.97], [-1.3, 0.99], [-0.4, 0.93], [0.6, 0.95], [1.6, 0.92], [2.15, 0.85], [2.36, 0.74]],
		cabin: { rear: -1.95, roofRear: -0.8, roofFront: -0.05, front: 0.78, height: 1.33, windows: [[-0.98, 0.42]], roofWidth: 0.64 },
		axles: [1.5, -1.42], wheel: 0.355, rim: '#5b616c', door: [-0.72, 0.52],
		headlight: { x: [0.4, 0.6], y: 0.62, width: 0.16, height: 0.16 },
		taillight: { y: 0.74, width: 0.52, height: 0.11 },
		grille: { y: 0.62, width: 1.4, height: 0.21 },
		pipes: [[-0.66, 0.33], [-0.5, 0.33], [0.5, 0.33], [0.66, 0.33]], pipeSize: 0.058, wing: 'lip', scoop: true,
	},
	{
		name: 'Hauler', color: '#1f7d56', pitch: 0.7, number: 11, // pickup truck
		width: 2.06, front: 2.42, rear: -2.5, sill: 0.42,
		top: [[-2.5, 1.08], [-2.3, 1.12], [-0.6, 1.12], [0.9, 1.14], [1.8, 1.1], [2.2, 1.04], [2.42, 0.92]],
		cabin: { rear: -0.72, roofRear: -0.58, roofFront: 0.42, front: 1.12, height: 1.76, windows: [[-0.5, 0.0], [0.09, 0.84]], roofWidth: 0.74 },
		axles: [1.5, -1.5], wheel: 0.42, rim: '#8d939e', door: [0.04, 0.96],
		headlight: { x: [0.62], y: 0.78, width: 0.2, height: 0.24 },
		taillight: { y: 0.86, width: 0.12, height: 0.28 },
		grille: { y: 0.78, width: 0.96, height: 0.28 },
		pipes: [[-0.62, 0.46], [0.62, 0.46]], pipeSize: 0.075, bed: true,
	},
];

function createCarBuilder(THREE) {
	const clamp = THREE.MathUtils.clamp;
	const lerp = THREE.MathUtils.lerp;

	const standard = (color, roughness, metalness, extra) =>
		new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
	const rubber = standard('#17181b', 0.85, 0);
	const plastic = standard('#1b1d22', 0.6, 0.1);
	const chrome = standard('#dfe3ea', 0.18, 1);
	const pipeMetal = standard('#aeb4bf', 0.25, 1, { side: THREE.DoubleSide });
	const steel = standard('#8f949c', 0.35, 1);
	const glass = standard('#0d131c', 0.06, 0.35, { envMapIntensity: 1.3 });
	const black = new THREE.MeshBasicMaterial({ color: '#0b0c0f', side: THREE.DoubleSide });
	const inside = new THREE.MeshBasicMaterial({ color: '#0b0c0f', side: THREE.BackSide });
	const headlight = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#dfe9ff', emissiveIntensity: 0.75, roughness: 0.1 });

	function add(parent, geometry, material, x = 0, y = 0, z = 0) {
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		parent.add(mesh);
		return mesh;
	}

	// A smooth line through [position, value] points.
	function smoothLine(points, softness) {
		const straight = (z) => {
			if (z <= points[0][0]) return points[0][1];
			for (let i = 1; i < points.length; i++) {
				const [z0, v0] = points[i - 1];
				const [z1, v1] = points[i];
				if (z <= z1) return lerp(v0, v1, (z - z0) / (z1 - z0));
			}
			return points[points.length - 1][1];
		};
		return (z) => {
			let sum = 0;
			let total = 0;
			for (let k = -10; k <= 10; k++) {
				const weight = 1 + Math.cos((k / 11) * Math.PI);
				sum += weight * straight(z + (k / 11) * softness * 1.6);
				total += weight;
			}
			return sum / total;
		};
	}

	// Joins slices into a skin. Each slice is a list of [x, y, z] from the right-hand
	// bottom edge up to the middle; the other half is mirrored. paintedAt(i, j) says
	// which material (0 or 1) covers the piece after slice i and point j.
	function skin(slices, materialAt) {
		const rows = slices[0].length;
		const across = rows * 2 - 1;
		const positions = [];
		for (const slice of slices) {
			for (let j = 0; j < across; j++) {
				const [x, y, z] = slice[j < rows ? j : across - 1 - j];
				positions.push(j < rows ? x : -x, y, z);
			}
		}
		const faces = [[], []];
		for (let i = 0; i < slices.length - 1; i++) {
			for (let j = 0; j < across - 1; j++) {
				const a = i * across + j;
				const b = a + across;
				const list = faces[materialAt(i, j < rows - 1 ? j : across - 2 - j)];
				list.push(a, a + 1, b, b, a + 1, b + 1);
			}
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
		geometry.setIndex([...faces[0], ...faces[1]]);
		geometry.addGroup(0, faces[0].length, 0);
		geometry.addGroup(faces[0].length, faces[1].length, 1);
		geometry.computeVertexNormals();
		return geometry;
	}

	// The flat panel closing the front or back of a body.
	function endPanel(slice, facing) {
		const positions = [];
		const index = [];
		slice.forEach(([x, y, z]) => positions.push(x, y, z, -x, y, z));
		for (let j = 0; j < slice.length - 1; j++) {
			const a = j * 2;
			if (facing > 0) index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
			else index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
		geometry.setIndex(index);
		geometry.computeVertexNormals();
		return geometry;
	}

	// Bends a flat grid onto the car: place(u, v) returns [x, y, z] for u, v from 0 to 1.
	function sheet(columns, rows, place) {
		const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
		const position = geometry.attributes.position;
		for (let i = 0; i < position.count; i++) {
			position.setXYZ(i, ...place(position.getX(i) + 0.5, position.getY(i) + 0.5));
		}
		geometry.computeVertexNormals();
		return geometry;
	}

	function roundedPanel(width, height, depth, radius) {
		const r = Math.min(radius, height / 2, width / 2);
		const x = width / 2;
		const y = height / 2;
		const shape = new THREE.Shape();
		shape.moveTo(-x + r, -y);
		shape.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0);
		shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
		shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
		shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
		return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -depth / 2);
	}

	function drawing(width, height, draw) {
		const image = document.createElement('canvas');
		image.width = width;
		image.height = height;
		const ctx = image.getContext('2d');
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		draw(ctx);
		const texture = new THREE.CanvasTexture(image);
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.anisotropy = 8;
		return texture;
	}

	// ---------- Wheels ----------

	function buildWheel(spec, side, rimMetal) {
		const radius = spec.wheel;
		const half = 0.125; // half the tyre's width
		const rim = radius * 0.7;
		const steer = new THREE.Group();
		const spin = new THREE.Group();
		steer.add(spin);

		const profile = [
			[rim, -half * 0.8], [rim + 0.03, -half], [radius - 0.035, -half], [radius - 0.008, -half * 0.8], [radius, -half * 0.5],
			[radius, half * 0.5], [radius - 0.008, half * 0.8], [radius - 0.035, half], [rim + 0.03, half], [rim, half * 0.8],
		].map(([r, x]) => new THREE.Vector2(r, x));
		add(spin, new THREE.LatheGeometry(profile, 36).rotateZ(-Math.PI / 2), rubber);

		// Everything below sits towards the outside of the car.
		const barrel = new THREE.CylinderGeometry(rim, rim, half * 1.6, 32, 1, true).rotateZ(Math.PI / 2);
		add(spin, barrel, new THREE.MeshStandardMaterial({ color: '#3a3e46', roughness: 0.5, metalness: 0.8, side: THREE.BackSide })).castShadow = false;
		add(spin, new THREE.TorusGeometry(rim, 0.014, 8, 36).rotateY(Math.PI / 2), rimMetal, side * half * 0.8);
		add(spin, new THREE.CylinderGeometry(rim * 0.8, rim * 0.8, 0.02, 28).rotateZ(Math.PI / 2), steel, side * half * 0.05);
		add(spin, new THREE.CylinderGeometry(rim * 0.26, rim * 0.3, 0.05, 16).rotateZ(-side * Math.PI / 2), rimMetal, side * half * 0.62);
		for (let i = 0; i < 5; i++) {
			for (const split of [-0.13, 0.13]) {
				const spoke = new THREE.BoxGeometry(0.03, rim * 0.8, 0.028).translate(0, rim * 0.58, 0);
				const mesh = add(spin, spoke, rimMetal, side * half * 0.62);
				mesh.rotation.x = (i / 5) * Math.PI * 2 + split;
				mesh.castShadow = false;
			}
		}
		const caliper = new THREE.BoxGeometry(0.05, rim * 0.7, 0.09);
		add(steer, caliper, standard('#e3b21c', 0.4, 0.2), side * half * 0.2, 0, -rim * 0.62);
		return { steer, spin };
	}

	// ---------- Nitrous ----------

	// One flame: a tube that swells, then tapers to nothing, fading as it goes.
	function flameShape(radius, length, from, to) {
		const points = [];
		for (let i = 0; i <= 14; i++) {
			const t = i / 14;
			points.push(new THREE.Vector2(radius * (0.55 + 0.9 * Math.sin(Math.min(1, t * 3) * Math.PI / 2) * 0.5) * (1 - t ** 1.6), t));
		}
		const geometry = new THREE.LatheGeometry(points, 14);
		const position = geometry.attributes.position;
		const colors = [];
		const start = new THREE.Color(from);
		const end = new THREE.Color(to);
		const mix = new THREE.Color();
		for (let i = 0; i < position.count; i++) {
			const t = position.getY(i);
			mix.lerpColors(start, end, Math.min(1, t * 1.6));
			colors.push(mix.r, mix.g, mix.b, 0.95 * (1 - t ** 2.2));
		}
		geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
		return geometry.scale(1, length, 1).rotateX(-Math.PI / 2);
	}
	const flameMaterial = new THREE.MeshBasicMaterial({
		vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
	});
	const outerFlame = flameShape(0.17, 1.9, '#2f9dff', '#0a32ff');
	const innerFlame = flameShape(0.085, 1.15, '#ffffff', '#7fe3ff');

	// ---------- The whole car ----------

	function buildCar(spec) {
		const { front, rear, sill, cabin, axles } = spec;
		const half = spec.width / 2;
		const model = new THREE.Group();
		const body = new THREE.Group(); // leans in corners; the wheels do not
		model.add(body);

		const paint = new THREE.MeshPhysicalMaterial({
			color: spec.color, roughness: 0.38, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.75,
		});
		paint.color.multiplyScalar(0.8); // a deeper base colour makes the gloss stand out
		const decal = (color) => new THREE.MeshPhysicalMaterial({
			color, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide,
			polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
		});

		// ---- Body shell ----
		const topLine = smoothLine(spec.top, 0.14);
		const plan = smoothLine([
			[rear, 0.88], [rear + 0.15, 0.95], [rear + 0.5, 0.99], [-0.1, 0.965], [front - 0.8, 0.99], [front - 0.3, 0.93], [front, 0.78],
		], 0.08);
		const archSize = spec.wheel + 0.055;

		// The lower edge of the body, which curves up over each wheel.
		const lowerEdge = (z) => {
			for (const axle of axles) {
				const away = Math.abs(z - axle);
				if (away <= archSize) return Math.max(sill, spec.wheel + Math.sqrt(archSize ** 2 - away ** 2));
			}
			return sill;
		};
		const halfWidth = (z) => {
			let flare = 0;
			for (const axle of axles) flare += 0.032 * Math.exp(-(((z - axle) / 0.42) ** 2));
			return half * plan(z) + flare - 0.02;
		};
		const slice = (z) => {
			const low = lowerEdge(z);
			const high = topLine(z);
			const shoulder = Math.max(high - 0.1, low + 0.025);
			const w = halfWidth(z);
			const points = [];
			// The doors are pressed in a little between the wheels.
			const scoop = 0.045 * Math.exp(-(((z - (axles[0] + axles[1]) / 2) / 0.75) ** 4));
			for (let k = 0; k <= 9; k++) {
				const y = lerp(low, shoulder, k / 9);
				const up = clamp((y - sill) / (shoulder - sill), 0, 1);
				const press = scoop * Math.exp(-(((up - 0.36) / 0.24) ** 2));
				points.push([w * (0.94 + 0.06 * Math.sin(Math.PI * (0.16 + 0.62 * up))) - press, y, z]);
			}
			points.push([w * 0.955, lerp(shoulder, high, 0.5), z]);
			points.push([w * 0.9, lerp(shoulder, high, 0.86), z]);
			points.push([w * 0.8, high, z]);
			points.push([w * 0.4, high + 0.014, z]);
			points.push([0, high + 0.02, z]);
			return points;
		};

		const cuts = [front, rear];
		for (let z = rear + 0.07; z < front - 0.03; z += 0.07) cuts.push(z);
		for (const axle of axles) {
			cuts.push(axle - archSize - 0.002, axle + archSize + 0.002);
			for (let k = 0; k <= 16; k++) cuts.push(axle + archSize * Math.cos((k / 16) * Math.PI));
		}
		cuts.sort((a, b) => a - b);
		// Shrinks the first or last slice to round off the nose and tail.
		const rounded = (z, out, amount) => {
			const points = slice(z);
			const middle = (points[0][1] + points[points.length - 1][1]) / 2;
			return points.map(([x, y]) => [x * (1 - amount * 0.7), lerp(y, middle, amount), z + out]);
		};
		const nose = front + 0.06;
		const back = rear - 0.05;
		const shell = skin([
			rounded(rear, -0.05, 0.1), rounded(rear, -0.035, 0.04), ...cuts.map(slice),
			rounded(front, 0.04, 0.05), rounded(front, 0.06, 0.12),
		], () => 0);
		add(body, shell, paint).receiveShadow = true;
		add(body, shell, inside).castShadow = false;
		add(body, endPanel(rounded(front, 0.06, 0.12), 1), paint);
		add(body, endPanel(rounded(rear, -0.05, 0.1), -1), paint);

		// ---- Underneath, which shows during a barrel roll ----
		const underside = standard('#3a3f49', 0.7, 0.3);
		const archEnds = [axles[0] + archSize, axles[1] - archSize];
		const floorHeight = spec.wheel * 2 - sill + 0.02;
		// Between the wheels, then thin panels under the nose and tail
		add(body, new THREE.BoxGeometry(spec.width - 0.62, floorHeight, archEnds[0] - archEnds[1]), underside, 0, sill + floorHeight / 2, (axles[0] + axles[1]) / 2);
		add(body, new THREE.BoxGeometry(half * 1.94, 0.03, axles[0] - axles[1] - archSize * 2), underside, 0, sill + 0.03, (axles[0] + axles[1]) / 2);
		for (const [from, to] of [[archEnds[0], front], [rear, archEnds[1]]]) {
			add(body, new THREE.BoxGeometry(half * 1.6, 0.03, to - from), underside, 0, sill + 0.03, (from + to) / 2);
		}
		for (const axle of axles) {
			add(body, new THREE.CylinderGeometry(0.05, 0.05, spec.width - 0.5, 10).rotateZ(Math.PI / 2), steel, 0, spec.wheel - 0.08, axle);
			add(body, new THREE.SphereGeometry(0.15, 14, 10), steel, 0, sill + 0.06, axle);
		}
		const pipeLength = axles[0] - rear - 0.4;
		add(body, new THREE.CylinderGeometry(0.045, 0.045, pipeLength, 12).rotateX(Math.PI / 2), pipeMetal, 0.2, sill, rear + 0.2 + pipeLength / 2);
		add(body, new THREE.CylinderGeometry(0.11, 0.11, 0.6, 16).rotateX(Math.PI / 2), pipeMetal, 0.2, sill + 0.02, axles[1] + 0.95);

		// Where the body surface is, for sticking things onto it.
		const sideAt = (z, y) => {
			const points = slice(z);
			for (let i = 1; i < points.length - 3; i++) {
				if (y <= points[i][1]) {
					const t = clamp((y - points[i - 1][1]) / (points[i][1] - points[i - 1][1]), 0, 1);
					return lerp(points[i - 1][0], points[i][0], t);
				}
			}
			return points[points.length - 4][0];
		};
		const topAt = (z, x) => topLine(z) + 0.02 - 0.02 * clamp(Math.abs(x) / (halfWidth(z) * 0.8), 0, 1);

		// ---- Cabin: windows, pillars and roof in one skin ----
		const belt = topLine((cabin.roofRear + cabin.roofFront) / 2);
		const roofLine = smoothLine([
			[cabin.rear, topLine(cabin.rear) - 0.05], [cabin.roofRear, cabin.height - 0.015],
			[(cabin.roofRear + cabin.roofFront) / 2, cabin.height + 0.012],
			[cabin.roofFront, cabin.height - 0.01], [cabin.front, topLine(cabin.front) - 0.05],
		], 0.07);
		const cabinWidth = (y) => half * lerp(0.87, cabin.roofWidth, clamp((y - belt) / (cabin.height - belt), 0, 1));
		const cabinSlice = (z) => {
			const low = topLine(z) - 0.05;
			const high = Math.max(roofLine(z), low + 0.002);
			const tall = high - low;
			const w = cabinWidth(high);
			// Glass curves outwards in the middle, front and back.
			const bulge = 0.13 * clamp((z - cabin.roofFront) / (cabin.front - cabin.roofFront), 0, 1)
				- 0.08 * clamp((cabin.roofRear - z) / (cabin.roofRear - cabin.rear), 0, 1);
			const windowLow = low + Math.min(0.09, tall * 0.3);
			const windowHigh = high - Math.min(0.085, tall * 0.3);
			const corner = Math.min(0.03, tall * 0.2);
			return [
				[cabinWidth(low) + 0.015, low, z],
				[cabinWidth(windowLow), windowLow, z],
				[cabinWidth(windowHigh), windowHigh, z],
				[w - 0.025, high - corner, z],
				[w - 0.085, high, z],
				[w * 0.5, high + 0.012, z + bulge * 0.75],
				[0, high + 0.018, z + bulge],
			];
		};
		const cabinCuts = [cabin.rear, cabin.front, ...cabin.windows.flat(), cabin.roofFront + 0.03, cabin.roofRear - 0.03];
		for (let z = cabin.rear + 0.05; z < cabin.front; z += 0.05) cabinCuts.push(z);
		cabinCuts.sort((a, b) => a - b);
		const cabinSkin = skin(cabinCuts.map(cabinSlice), (i, j) => {
			const z = (cabinCuts[i] + cabinCuts[i + 1]) / 2;
			if (j === 1) return cabin.windows.some(([from, to]) => z > from && z < to) ? 1 : 0;
			if (j >= 4 && roofLine(z) - topLine(z) > 0.03) return z > cabin.roofFront + 0.03 || z < cabin.roofRear - 0.03 ? 1 : 0;
			return 0;
		});
		add(body, cabinSkin, [paint, glass]).receiveShadow = true;

		// ---- Racing stripes and numbers ----
		if (spec.stripes) {
			const stripe = decal(spec.stripes);
			const lay = (from, to, height) => {
				for (const x of [-0.17, 0.17]) {
					add(body, sheet(2, 24, (u, v) => {
						const px = x + (0.5 - u) * 0.2;
						const z = lerp(from, to, v);
						return [px, height(z, px) + 0.004, z];
					}), stripe).castShadow = false;
				}
			};
			lay(cabin.front + 0.08, front - 0.01, topAt);
			lay(cabin.roofRear - 0.02, cabin.roofFront + 0.02, (z) => roofLine(z) + 0.016);
			if (cabin.rear - rear > 0.25) lay(rear + 0.02, cabin.rear - 0.06, topAt);
		}

		const badge = new THREE.MeshStandardMaterial({
			transparent: true, roughness: 0.4, side: THREE.DoubleSide,
			polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
			map: drawing(256, 256, (ctx) => {
				ctx.fillStyle = '#f7f3e8';
				ctx.beginPath();
				ctx.arc(128, 128, 122, 0, Math.PI * 2);
				ctx.fill();
				ctx.lineWidth = 9;
				ctx.strokeStyle = '#15181f';
				ctx.stroke();
				ctx.fillStyle = '#15181f';
				ctx.font = '900 140px "Arial Black", system-ui, sans-serif';
				ctx.fillText(spec.number, 128, 138);
			}),
		});
		const doorMiddle = (spec.door[0] + spec.door[1]) / 2;
		const badgeY = lerp(sill, topLine(doorMiddle), 0.54);
		for (const side of [1, -1]) {
			add(body, sheet(12, 12, (u, v) => {
				const z = doorMiddle - side * (u - 0.5) * 0.44;
				const y = badgeY + (v - 0.5) * 0.44;
				return [side * (sideAt(z, y) + 0.006), y, z];
			}), badge).castShadow = false;
		}
		const roofMiddle = (cabin.roofRear + cabin.roofFront) / 2;
		add(body, sheet(8, 8, (u, v) => {
			const z = roofMiddle + (v - 0.5) * 0.52;
			return [(0.5 - u) * 0.52, roofLine(z) + 0.026, z];
		}), badge).castShadow = false;

		// ---- Doors, handles, mirrors and skirts ----
		for (const side of [1, -1]) {
			for (const edge of spec.door) {
				add(body, sheet(1, 10, (u, v) => {
					const y = lerp(sill + 0.06, topLine(edge) - 0.05, v);
					const z = edge + (u - 0.5) * 0.014;
					return [side * (sideAt(z, y) + 0.003), y, z];
				}), black).castShadow = false;
			}
			const handleY = topLine(spec.door[0]) - 0.17;
			const handleZ = spec.door[0] + 0.17;
			add(body, new THREE.BoxGeometry(0.03, 0.028, 0.17), plastic, side * (sideAt(handleZ, handleY) + 0.008), handleY, handleZ);

			const mirrorZ = lerp(cabin.roofFront, cabin.front, 0.62);
			const mirrorY = topLine(mirrorZ) + 0.12;
			const mirrorX = side * (half * 0.87 + 0.13);
			add(body, new THREE.SphereGeometry(1, 16, 10).scale(0.11, 0.07, 0.065), paint, mirrorX, mirrorY, mirrorZ);
			add(body, new THREE.BoxGeometry(0.17, 0.02, 0.05), plastic, side * (half * 0.87 + 0.02), mirrorY - 0.05, mirrorZ);
			add(body, new THREE.BoxGeometry(0.16, 0.09, 0.01), chrome, mirrorX, mirrorY, mirrorZ - 0.062);

			const skirtLength = axles[0] - axles[1] - archSize * 2 - 0.04;
			add(body, new THREE.BoxGeometry(0.1, 0.07, skirtLength), plastic, side * (half - 0.09), sill, (axles[0] + axles[1]) / 2);
		}

		// ---- Front ----
		const { grille } = spec;
		const lights = spec.headlight;
		add(body, roundedPanel(grille.width, grille.height, 0.05, 0.05), plastic, 0, grille.y, nose - 0.01);
		const slats = Math.round(grille.height / 0.045);
		for (let i = 1; i < slats; i++) {
			const y = grille.y - grille.height / 2 + (i / slats) * grille.height;
			add(body, new THREE.BoxGeometry(grille.width - 0.06, 0.008, 0.012), steel, 0, y, nose + 0.016).castShadow = false;
		}
		add(body, roundedPanel(half * 1.5, 0.05, 0.32, 0.02), plastic, 0, sill + 0.01, front - 0.04);
		for (const side of [1, -1]) {
			for (const x of lights.x) {
				const corner = lights.width === lights.height ? lights.width / 2 : 0.035;
				add(body, roundedPanel(lights.width + 0.035, lights.height + 0.035, 0.05, corner + 0.018), chrome, side * x, lights.y, nose);
				add(body, roundedPanel(lights.width, lights.height, 0.05, corner), headlight, side * x, lights.y, nose + 0.012);
			}
		}

		// ---- Back ----
		const tail = new THREE.MeshStandardMaterial({ color: '#a80f12', emissive: '#ff1a12', emissiveIntensity: 0.55, roughness: 0.2 });
		const { taillight } = spec;
		const tailX = half * 0.79 - taillight.width / 2 - 0.03;
		for (const side of [1, -1]) {
			add(body, roundedPanel(taillight.width + 0.04, taillight.height + 0.04, 0.03, 0.05), plastic, side * tailX, taillight.y, back);
			add(body, roundedPanel(taillight.width, taillight.height, 0.04, 0.04), tail, side * tailX, taillight.y, back - 0.012);
		}
		const plate = new THREE.MeshStandardMaterial({
			roughness: 0.5,
			map: drawing(256, 64, (ctx) => {
				ctx.fillStyle = '#f7f3e8';
				ctx.fillRect(0, 0, 256, 64);
				ctx.fillStyle = '#15181f';
				ctx.font = '900 42px "Arial Black", system-ui, sans-serif';
				ctx.fillText(`AATIK ${spec.number}`, 128, 35);
			}),
		});
		add(body, new THREE.PlaneGeometry(0.44, 0.11).rotateY(Math.PI), plate, 0, taillight.y - (spec.bed ? 0.1 : 0.14), back - 0.008);

		// Diffuser: dark panel with fins, where the exhaust pipes come out.
		const pipeY = spec.pipes[0][1];
		const diffuserHeight = pipeY + 0.1 - sill;
		add(body, roundedPanel(half * 1.56, diffuserHeight, 0.06, 0.05), plastic, 0, sill + diffuserHeight / 2, back);
		for (const x of [-0.36, 0.36, -0.26, 0.26]) {
			if (spec.pipes.every(([px]) => Math.abs(px - x) > 0.1)) {
				add(body, new THREE.BoxGeometry(0.018, diffuserHeight * 0.6, 0.12), plastic, x, sill + diffuserHeight * 0.3, back - 0.04);
			}
		}

		// ---- Exhaust pipes, each with its own nitrous flame ----
		const flames = new THREE.Group();
		flames.visible = false;
		body.add(flames);
		for (const [x, y] of spec.pipes) {
			const size = spec.pipeSize;
			const tip = back - 0.12;
			add(body, new THREE.CylinderGeometry(size, size, 0.3, 24, 1, true).rotateX(Math.PI / 2), pipeMetal, x, y, tip + 0.15);
			add(body, new THREE.TorusGeometry(size, 0.011, 10, 28), chrome, x, y, tip);
			add(body, new THREE.CircleGeometry(size, 20).rotateY(Math.PI), black, x, y, tip + 0.07);
			for (const shape of [outerFlame, innerFlame]) {
				const flame = new THREE.Mesh(shape, flameMaterial);
				flame.position.set(x, y, tip + 0.04);
				flame.renderOrder = shape === innerFlame ? 2 : 1;
				flames.add(flame);
			}
		}

		// ---- Wings, scoop and truck bed ----
		if (spec.wing === 'race') {
			const y = topLine(rear + 0.25) + 0.27;
			const z = rear + 0.2;
			for (const x of [-0.5, 0.5]) add(body, new THREE.BoxGeometry(0.03, 0.3, 0.14), plastic, x, y - 0.14, z + 0.04);
			const blade = add(body, roundedPanel(spec.width - 0.2, 0.03, 0.34, 0.015), paint, 0, y, z);
			blade.rotation.x = 0.12;
			for (const side of [1, -1]) add(body, new THREE.BoxGeometry(0.02, 0.15, 0.4), plastic, side * (half - 0.1), y - 0.02, z);
		} else if (spec.wing === 'roof') {
			const blade = add(body, roundedPanel(half * cabin.roofWidth * 1.9, 0.035, 0.3, 0.015), paint, 0, cabin.height - 0.01, cabin.roofRear - 0.06);
			blade.rotation.x = 0.03;
		} else if (spec.wing === 'lip') {
			const blade = add(body, roundedPanel(spec.width * 0.82, 0.09, 0.16, 0.03), paint, 0, topLine(rear + 0.12) + 0.035, rear + 0.1);
			blade.rotation.x = 0.25;
		}
		if (spec.scoop) {
			const z = lerp(cabin.front, front, 0.42);
			add(body, new THREE.SphereGeometry(1, 20, 12).scale(0.3, 0.09, 0.42), paint, 0, topAt(z, 0) + 0.005, z);
			add(body, roundedPanel(0.4, 0.055, 0.05, 0.025), black, 0, topAt(z, 0) + 0.045, z + 0.31);
		}
		if (spec.bed) {
			// A ribbed cover over the load bed, and a roll bar behind the cab.
			const from = rear + 0.14;
			const to = cabin.rear - 0.08;
			add(body, roundedPanel(half * 1.56, to - from, 0.03, 0.05).rotateX(-Math.PI / 2), plastic, 0, topLine(-1.5) + 0.025, (from + to) / 2);
			for (let i = 1; i < 6; i++) {
				add(body, new THREE.BoxGeometry(half * 1.5, 0.012, 0.03), rubber, 0, topLine(-1.5) + 0.045, lerp(from, to, i / 6));
			}
			const bar = new THREE.CatmullRomCurve3([
				[-0.72, 1.1], [-0.68, 1.45], [-0.56, 1.6], [0, 1.62], [0.56, 1.6], [0.68, 1.45], [0.72, 1.1],
			].map(([x, y]) => new THREE.Vector3(x, y, cabin.rear - 0.2)));
			add(body, new THREE.TubeGeometry(bar, 30, 0.035, 10), chrome);
		}

		// ---- Wheels ----
		const rimMetal = standard(spec.rim, 0.28, 0.85);
		const wheels = [];
		for (const z of axles) {
			for (const side of [1, -1]) {
				const { steer, spin } = buildWheel(spec, side, rimMetal);
				steer.position.set(side * (half - 0.135), spec.wheel, z);
				model.add(steer);
				wheels.push({ steer, spin, front: z > 0 });
			}
		}
		return { model, body, wheels, flames, tail };
	}

	// Gives everything shiny on a car the surroundings to reflect.
	function reflect(car, texture) {
		car.model.traverse((thing) => {
			for (const material of [thing.material || []].flat()) {
				if (!material.isMeshStandardMaterial) continue;
				material.envMap = texture;
				material.needsUpdate = true;
			}
		});
	}

	return { buildCar, reflect };
}
