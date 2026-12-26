// The ring of mountains far away on the horizon.

function addHills({ THREE, group, random, lambert }, track) {
	const { hills, plants } = track.map.look;
	for (let i = 0; i < 26; i++) {
		const angle = (i / 26) * Math.PI * 2;
		const distance = 400 + random() * 70;
		const height = 45 + random() * 65;
		const radius = 80 + random() * 50;
		const hill = new THREE.Group();
		hill.position.set(Math.cos(angle) * distance, -1, Math.sin(angle) * distance);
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
		group.add(hill);
	}
}
