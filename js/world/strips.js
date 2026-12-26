// Long strips that follow the track or the river: road, kerbs, walls, tunnel walls, water.

// Joins neighbouring rows of corners with a skin. Each row is a list of [x, y, z].
// colorAt(i, j) colours the piece after row i, corner j; return null to leave a gap.
// uvAt(i, j) places a repeating picture on it.
function addSheet({ THREE, group }, rows, { colorAt, uvAt, material, closed = false }) {
	const positions = [];
	const colors = [];
	const uvs = [];
	const color = new THREE.Color();
	const last = closed ? rows.length : rows.length - 1;
	for (let i = 0; i < last; i++) {
		const next = (i + 1) % rows.length;
		for (let j = 0; j < rows[i].length - 1; j++) {
			const pick = colorAt ? colorAt(i, j) : '#ffffff';
			if (!pick) continue;
			color.set(pick);
			for (const [row, corner] of [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) {
				positions.push(...rows[row === i ? i : next][corner]);
				colors.push(color.r, color.g, color.b);
				if (uvAt) uvs.push(...uvAt(row, corner));
			}
		}
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	if (uvAt) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
	geometry.computeVertexNormals();
	const mesh = new THREE.Mesh(geometry, material || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
	mesh.receiveShadow = true;
	group.add(mesh);
	return mesh;
}

// A strip along the track between two edges. Each edge is [metres left of the
// middle, height above the road], or a function of the sample that returns it.
function addStrip(kit, track, edgeA, edgeB, colorAt, options = {}) {
	const corner = (s, i, edge) => {
		const [side, height] = typeof edge === 'function' ? edge(s, i) : edge;
		return [s.x + s.nx * side, s.y + height, s.z + s.nz * side];
	};
	const rows = track.samples.map((s, i) => [corner(s, i, edgeA), corner(s, i, edgeB)]);
	const shaded = new kit.THREE.Color();
	return addSheet(kit, rows, {
		closed: true,
		...options,
		colorAt(i) {
			const pick = colorAt(i, track.samples[i]);
			// Tunnels are dark, with pools of light under the lamps.
			return pick && shaded.set(pick).multiplyScalar(tunnelLight(track, i));
		},
	});
}
