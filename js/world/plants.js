// Trees, cactuses and rocks beside the track.

// Every plant is made of a few simple parts; use(i) picks which plants get that part.
const PLANTS = {
	forest: (THREE) => [
		{ shape: new THREE.CylinderGeometry(0.35, 0.5, 2.4, 5).translate(0, 1.2, 0), colors: ['#7a5236'] },
		{ shape: new THREE.ConeGeometry(2.5, 6.4, 7).translate(0, 5.2, 0), colors: ['#3f7d4a', '#4d8c4c', '#356e4a'], use: (i) => i % 3 },
		{ shape: new THREE.IcosahedronGeometry(2.6, 0).translate(0, 4.2, 0), colors: ['#d9893a', '#a8b545', '#e3a63f'], use: (i) => i % 3 === 0 },
	],
	desert: (THREE) => {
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
	snow: (THREE) => [
		{ shape: new THREE.CylinderGeometry(0.35, 0.5, 2.4, 5).translate(0, 1.2, 0), colors: ['#5b4640'] },
		{ shape: new THREE.ConeGeometry(2.5, 5, 7).translate(0, 4.2, 0), colors: ['#2f5f5c', '#376b62', '#2a5558'] },
		{ shape: new THREE.ConeGeometry(1.8, 3.6, 7).translate(0, 6.6, 0), colors: ['#f5f8ff'] },
	],
};

function addPlants(kit, track) {
	const { THREE, group, addCopies } = kit;
	const spots = plantSpots(kit, track);
	for (const { shape, colors, use = () => true } of PLANTS[track.map.look.plants](THREE)) {
		const chosen = spots.filter((_, i) => use(i));
		addCopies(group, shape, chosen, (i) => colors[i % colors.length]).castShadow = true;
	}
}

function plantSpots({ THREE, random }, track) {
	const { wall } = track.map;
	const spots = [];
	// Keep a clearing around the grandstand beside the start line.
	const start = track.samples[0];
	const standX = start.x + start.nx * (wall + 8) + start.tx * 14;
	const standZ = start.z + start.nz * (wall + 8) + start.tz * 14;
	const spot = new THREE.Object3D();
	while (spots.length < 340) {
		const x = (random() - 0.5) * 520;
		const z = (random() - 0.5) * 440;
		if (Math.hypot(x - standX, z - standZ) < 30) continue;
		if (track.distanceTo(x, z) < wall + 6) continue;
		spot.position.set(x, 0, z);
		spot.rotation.y = random() * Math.PI * 2;
		spot.scale.setScalar(0.8 + random() * 0.9);
		spot.updateMatrix();
		spots.push(spot.matrix.clone());
	}
	return spots;
}
