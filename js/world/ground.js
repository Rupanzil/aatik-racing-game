// Draws the land from js/world/land.js.

const LAND_SIZE = 900; // metres from the middle to the far edge
const LAND_CELLS = 150;

function addGround(kit, track, land) {
	const colorAt = groundColor(kit, track.map.look);
	addVerges(kit, track, land, colorAt);
	addLandscape(kit, land, colorAt);
}

// Grass from wall to wall, then a slope down or up to meet the land outside.
function addVerges(kit, track, land, colorAt) {
	const flat = (s) => (s.cover === 1 ? '#5c554d' : colorAt(s.x, s.z, s.y + 1));
	const { road } = track.map;
	addStrip(kit, track, [road, -0.5], [-road, -0.5], (i, s) => flat(s)); // safely below the road
	for (const side of [1, -1]) {
		addStrip(kit, track, (s) => [side * (s.wall + 0.6), -0.02], [side * road, -0.02], (i, s) => flat(s));
		const outer = (s) => {
			// On the inside of a tight bend the slope must stop before it folds over.
			const room = s.bend * side > 0 ? 0.9 / Math.abs(s.bend) : Infinity;
			const across = side * Math.max(s.wall + 1.2, Math.min(s.wall + VERGE + 1, room));
			const height = land.heightAt(s.x + s.nx * across, s.z + s.nz * across);
			return [across, height - 0.3 - s.y];
		};
		addStrip(kit, track, (s) => [side * (s.wall + 0.6), -0.02], outer, (i, s) => (s.cover === 1 ? null : flat(s)));
	}
}

// One big sheet, with small squares near the track and big ones far away.
function addLandscape(kit, land, colorAt) {
	const { THREE, group } = kit;
	const geometry = new THREE.PlaneGeometry(2, 2, LAND_CELLS, LAND_CELLS).rotateX(-Math.PI / 2);
	const position = geometry.attributes.position;
	const colors = new Float32Array(position.count * 3);
	const spread = (u) => Math.sign(u) * (Math.abs(u) < 0.85 ? Math.abs(u) * 300 : 255 + ((Math.abs(u) - 0.85) / 0.15) ** 2 * (LAND_SIZE - 255));
	for (let i = 0; i < position.count; i++) {
		const x = spread(position.getX(i));
		const z = spread(position.getZ(i));
		const y = land.buriedHeightAt(x, z);
		position.setXYZ(i, x, y, z);
		colorAt(x, z, y).toArray(colors, i * 3);
	}
	geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	geometry.computeVertexNormals();
	const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
	mesh.receiveShadow = true;
	group.add(mesh);
}

// Grass, sand or snow in patches, turning to a beach near the water.
function groundColor({ THREE }, look) {
	const grass = new THREE.Color(look.ground);
	const bank = new THREE.Color(look.bank);
	const color = new THREE.Color();
	return (x, z, y) => {
		const patch = Math.sin(x * 0.09 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.08 - x * 0.03);
		return color.lerpColors(bank, grass, smoothBetween(0.2, 1.6, y)).multiplyScalar(1 + patch * 0.07);
	};
}
