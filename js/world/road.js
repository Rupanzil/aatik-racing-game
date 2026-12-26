// The road, its kerbs, the gravel stretches and the walls.

function addRoad(kit, track) {
	addTarmac(kit, track);
	addGravel(kit, track);
	for (const side of [1, -1]) {
		addWall(kit, track, side);
		addRiverRail(kit, track, side);
	}
}

const stripes = (a, b, length) => (i) => (Math.floor(i / length) % 2 ? a : b);
const onTarmac = (colorAt) => (i, s) => (s.surface === 'gravel' ? null : colorAt(i, s));

function addTarmac(kit, track) {
	const { road, look } = track.map;
	const kerb = stripes('#d8382e', '#fff6e3', 2);
	addStrip(kit, track, [road, 0.02], [-road, 0.02], onTarmac(() => look.road));
	addStrip(kit, track, [0.12, 0.05], [-0.12, 0.05], onTarmac((i) => (i % 8 < 3 ? '#e9e2d0' : null)));
	for (const edge of [road, -road]) addStrip(kit, track, [edge + 0.5, 0.06], [edge - 0.5, 0.06], onTarmac(kerb));
}

function addGravel(kit, track) {
	const { THREE, random } = kit;
	const { road, look } = track.map;
	const onGravel = (color) => (i, s) => (s.surface === 'gravel' ? color : null);
	// The edges wander a little, because nobody painted them.
	const ragged = track.samples.map(() => [road + random() * 0.9, -road - random() * 0.9]);
	const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: gravelPicture(kit, look) });
	const sides = [road / 4, -road / 4];
	addStrip(kit, track, (s, i) => [ragged[i][0], 0.03], (s, i) => [ragged[i][1], 0.03], onGravel('#ffffff'), {
		material,
		uvAt: (i, j) => [sides[j], (i * track.step) / 4],
	});
	// Ruts worn by other cars
	const rut = `#${new THREE.Color(look.gravel).multiplyScalar(0.72).getHexString()}`;
	for (const middle of [2.9, 1.3, -1.3, -2.9]) {
		addStrip(kit, track, [middle + 0.24, 0.045], [middle - 0.24, 0.045], onGravel(rut));
	}
	addStones(kit, track);
}

// A repeating patch of small stones
const gravelPicture = ({ THREE, canvasTexture, random }, look) => {
	const texture = canvasTexture(256, 256, (ctx, w, h) => {
		ctx.fillStyle = look.gravel;
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 2600; i++) {
			const size = 1 + random() * 3.2;
			ctx.fillStyle = random() < 0.5 ? `rgba(255, 246, 225, ${random() * 0.4})` : `rgba(40, 28, 20, ${random() * 0.35})`;
			ctx.fillRect(random() * w, random() * h, size, size);
		}
	});
	texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
	return texture;
};

// Loose stones along the edges of the gravel
function addStones({ THREE, group, random, addCopies }, track) {
	const { road, look } = track.map;
	const spot = new THREE.Object3D();
	const stones = [];
	for (const s of track.samples) {
		if (s.surface !== 'gravel') continue;
		for (const side of [1, -1]) {
			const across = side * (road + 0.3 + random() * 2.4);
			spot.position.set(s.x + s.nx * across, s.y + 0.03, s.z + s.nz * across);
			spot.rotation.set(random() * 3, random() * 3, 0);
			spot.scale.setScalar(0.1 + random() * 0.28);
			spot.updateMatrix();
			stones.push(spot.matrix.clone());
		}
	}
	addCopies(group, new THREE.IcosahedronGeometry(1, 0), stones, (i) => (i % 3 ? look.gravel : look.cliff)).castShadow = true;
}

// The river has to run under the wall, so there it is only a rail on posts.
const RAIL_BELOW = 0.35;
const overRiver = (s) => s.y < RAIL_BELOW;

function addWall(kit, track, side) {
	const inside = (height) => (s) => [side * s.wall, height];
	const outside = (height) => (s) => [side * (s.wall + 0.6), height];
	const striped = stripes(...track.map.look.wall, 4);
	const colors = (i, s) => (overRiver(s) ? null : striped(i));
	addStrip(kit, track, inside(0), inside(1), colors).castShadow = true;
	addStrip(kit, track, inside(1), outside(1), colors);
	addStrip(kit, track, outside(1), outside(-0.4), colors);
}

function addRiverRail(kit, track, side) {
	const { THREE, group, addCopies } = kit;
	const striped = stripes(...track.map.look.wall, 4);
	const colors = (i, s) => (overRiver(s) ? striped(i) : null);
	const rail = (across, height) => (s) => [side * (s.wall + across), height];
	addStrip(kit, track, rail(0, 0.7), rail(0, 1), colors).castShadow = true;
	addStrip(kit, track, rail(0, 1), rail(0.25, 1), colors);
	addStrip(kit, track, rail(0.25, 1), rail(0.25, 0.7), colors);
	const posts = track.samples.filter((s, i) => overRiver(s) && i % 3 === 0).map((s) => (
		new THREE.Matrix4().makeTranslation(s.x + s.nx * side * (s.wall + 0.13), s.y, s.z + s.nz * side * (s.wall + 0.13))
	));
	addCopies(group, new THREE.BoxGeometry(0.24, 2, 0.24), posts, () => '#fff6e3').castShadow = true;
}
