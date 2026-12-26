// The road, its kerbs and the walls: long strips that follow the track.

function addRoad(kit, track) {
	const { road, wall, look } = track.map;
	const strip = (edgeA, edgeB, colorAt) => addStrip(kit, track, edgeA, edgeB, colorAt);
	strip([road, 0.02], [-road, 0.02], () => look.road);
	strip([0.12, 0.05], [-0.12, 0.05], (i) => (i % 8 < 3 ? '#e9e2d0' : null)); // middle line
	for (const side of [1, -1]) {
		const edge = side * road;
		strip([edge + 0.5, 0.06], [edge - 0.5, 0.06], stripes('#d8382e', '#fff6e3', 2));
		const inside = side * wall;
		const outside = side * (wall + 0.6);
		const colors = stripes(...look.wall, 4);
		strip([inside, 0], [inside, 1], colors).castShadow = true;
		strip([inside, 1], [outside, 1], colors);
		strip([outside, 1], [outside, 0], colors);
	}
}

const stripes = (a, b, length) => (i) => (Math.floor(i / length) % 2 ? a : b);

// Builds one long strip that follows the track, between two [side, height] edges.
// colorAt(i) picks the colour of each piece; return null to leave a gap.
function addStrip({ THREE, group }, track, edgeA, edgeB, colorAt) {
	const positions = [];
	const colors = [];
	const color = new THREE.Color();
	const corner = (s, [side, height]) => [s.x + s.nx * side, height, s.z + s.nz * side];
	track.samples.forEach((s, i) => {
		const pick = colorAt(i);
		if (!pick) return;
		color.set(pick);
		const e = track.at(i + 1);
		const a1 = corner(s, edgeA);
		const b1 = corner(s, edgeB);
		const a2 = corner(e, edgeA);
		const b2 = corner(e, edgeB);
		positions.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2);
		for (let k = 0; k < 6; k++) colors.push(color.r, color.g, color.b);
	});
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	geometry.computeVertexNormals();
	const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
	mesh.receiveShadow = true;
	group.add(mesh);
	return mesh;
}
