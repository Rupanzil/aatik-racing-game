// Tunnels: a hill over the road, a stone arch at each end, and lamps inside.

const TUNNEL = {
	hillWidth: 26, // metres from the middle of the road to the foot of the hill
	hillHeight: 15,
	straightWall: 3.4, // where the walls start to curve into the roof
	roof: 8.4,
	lampGap: 11, // metres between lamps
};

function addTunnels(kit, track) {
	for (const [from, to] of track.map.tunnels) {
		const range = { from: Math.round(from * SAMPLES), to: Math.round(to * SAMPLES) };
		addLining(kit, track, range);
		addTunnelHill(kit, track, range);
		addPortal(kit, track, track.at(range.from), -1);
		addPortal(kit, track, track.at(range.to), 1);
		addLamps(kit, track, range);
	}
}

const samplesIn = (track, { from, to }) => track.samples.slice(from, to + 1);
const lampEvery = (track) => Math.round(TUNNEL.lampGap / track.step);

// How bright the road and walls are: 1 outside, less in a tunnel between lamps.
function tunnelLight(track, i) {
	const s = track.at(i);
	if (s.cover < 1) return 1;
	const every = lampEvery(track);
	const gap = Math.abs(((i + every / 2) % every) - every / 2) / (every / 2); // 0 under a lamp, 1 between two
	return lerp(0.95, 0.42, smoothBetween(0, 1, gap));
}

// The inside of the tunnel, cut across, as [metres left, height] from left to right.
function archShape(width, grow = 0) {
	const { straightWall, roof } = TUNNEL;
	const points = [[width + grow, -0.5]];
	for (let k = 0; k <= 12; k++) {
		const angle = (k / 12) * Math.PI;
		points.push([Math.cos(angle) * (width + grow), straightWall + Math.sin(angle) * (roof - straightWall + grow)]);
	}
	points.push([-width - grow, -0.5]);
	return points;
}

const placeAcross = (s, [side, height]) => [s.x + s.nx * side, s.y + height, s.z + s.nz * side];

function addLining(kit, track, range) {
	const { THREE } = kit;
	const color = new THREE.Color();
	const rows = samplesIn(track, range).map((s) => archShape(s.wall + 0.6).map((point) => placeAcross(s, point)));
	const last = rows[0].length - 2;
	addSheet(kit, rows, {
		colorAt(i, j) {
			// Pale tiles up to head height, bare rock above
			const tiles = j === 0 || j === last;
			return color.set(tiles ? '#cfc8b8' : '#857a6c').multiplyScalar(tunnelLight(track, range.from + i));
		},
	});
}

// The hill, cut across: high in the middle, meeting the land at both sides.
function hillShape(kit, s, height, rough) {
	const { hillWidth } = TUNNEL;
	const count = 12;
	return Array.from({ length: count + 1 }, (_, k) => {
		const share = 1 - (2 * k) / count; // 1 on the left to -1 on the right
		const inner = s.bend * share > 0 ? Math.min(hillWidth, 0.85 / Math.abs(s.bend)) : hillWidth;
		const side = share * inner;
		const foot = kit.land.heightAt(s.x + s.nx * side, s.z + s.nz * side) - s.y - 2;
		const rise = Math.cos(share * Math.PI / 2) ** 0.75;
		const lumps = k === 0 || k === count ? 0 : (kit.random() - 0.5) * rough;
		return [side, lerp(foot, height, rise) + lumps];
	});
}

function addTunnelHill(kit, track, range) {
	const { THREE, look } = kit;
	const samples = samplesIn(track, range);
	const every = 4; // big flat faces look like rock
	const picked = samples.filter((_, i) => i % every === 0 || i === samples.length - 1);
	const shapes = picked.map((s, i) => {
		const end = i === 0 || i === picked.length - 1;
		const share = i / (picked.length - 1);
		return hillShape(kit, s, TUNNEL.hillHeight - 3 + Math.sin(share * Math.PI) * 5, end ? 0 : 3);
	});
	const rock = new THREE.Color(look.cliff);
	const top = new THREE.Color(look.ground);
	const color = new THREE.Color();
	const hill = addSheet(kit, shapes.map((shape, i) => shape.map((point) => placeAcross(picked[i], point))), {
		// Steep sides are bare rock, the top is overgrown
		colorAt: (i, j) => color.lerpColors(rock, top, smoothBetween(5, 11, shapes[i][j][1])).multiplyScalar(0.92 + kit.random() * 0.16),
	});
	hill.castShadow = true;
	addHillFace(kit, picked[0], shapes[0]);
	addHillFace(kit, picked[picked.length - 1], shapes[shapes.length - 1]);
}

// The flat end of the hill, with a hole for the road.
function addHillFace({ THREE, group, look, lambert, addMesh }, s, shape) {
	const lowest = Math.min(...shape.map(([, height]) => height), -2) - 1;
	const face = new THREE.Shape(shape.map(([side, height]) => new THREE.Vector2(side, height)));
	face.lineTo(shape[shape.length - 1][0], lowest);
	face.lineTo(shape[0][0], lowest);
	face.holes.push(new THREE.Path(archShape(s.wall + 0.6).map(([side, height]) => new THREE.Vector2(side, height))));
	const material = lambert(look.cliff);
	material.side = THREE.DoubleSide;
	const holder = facingTrack(THREE, s);
	group.add(holder);
	addMesh(holder, new THREE.ShapeGeometry(face), material);
}

// A stone frame around the opening. out is -1 at the way in and 1 at the way out.
function addPortal({ THREE, group, lambert, addMesh }, track, s, out) {
	const width = s.wall + 0.6;
	const outline = (points) => points.map(([side, height]) => new THREE.Vector2(side, height));
	const frame = new THREE.Shape([...outline(archShape(width, 1.3)), ...outline(archShape(width)).reverse()]);
	const depth = 1.6;
	const holder = facingTrack(THREE, s);
	group.add(holder);
	addMesh(holder, new THREE.ExtrudeGeometry(frame, { depth, bevelEnabled: false }), lambert('#d8cfbd'), 0, 0, out > 0 ? -0.2 : -depth + 0.2);
}

function facingTrack(THREE, s) {
	const holder = new THREE.Group();
	holder.position.set(s.x, s.y, s.z);
	holder.rotation.y = Math.atan2(s.tx, s.tz);
	return holder;
}

function addLamps({ THREE, group }, track, { from, to }) {
	const every = lampEvery(track);
	const spot = new THREE.Object3D();
	const places = [];
	for (let i = from; i <= to; i++) {
		if (i % every) continue;
		const s = track.at(i);
		for (const side of [2.6, -2.6]) {
			spot.position.set(s.x + s.nx * side, s.y + TUNNEL.roof - 0.42, s.z + s.nz * side);
			spot.rotation.y = Math.atan2(s.tx, s.tz);
			spot.updateMatrix();
			places.push(spot.matrix.clone());
		}
	}
	const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.14, 2.6), new THREE.MeshBasicMaterial({ color: '#fff1c9' }), places.length);
	places.forEach((matrix, i) => lamps.setMatrixAt(i, matrix));
	group.add(lamps);
}

// Whether a spot is on or too near a tunnel's hill.
function nearTunnel(track, x, z, room) {
	return track.samples.some((s) => s.cover === 1 && Math.hypot(s.x - x, s.z - z) < TUNNEL.hillWidth + room);
}
