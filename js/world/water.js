// The river. Hollows in the land that go below height 0 fill up with it.

function addWater(kit, land) {
	const { THREE } = kit;
	const { points, length } = land.river;
	const reach = 16; // the banks hide the extra width
	const lake = points[points.length - 1];
	const shore = lake.width + reach; // one more row, so the lake reaches its far side
	const banks = [...points, { ...lake, x: lake.x + lake.tx * shore, z: lake.z + lake.tz * shore }];
	const rows = banks.map((p) => [1, 0.5, 0, -0.5, -1].map((share) => {
		const across = share * (p.width + reach);
		return [p.x + p.tz * across, 0, p.z - p.tx * across];
	}));
	const waves = wavePicture(kit);
	const material = new THREE.MeshStandardMaterial({
		color: kit.look.water, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.8, side: THREE.DoubleSide,
		envMap: kit.reflection, envMapIntensity: 0.9, normalMap: waves, normalScale: new THREE.Vector2(0.28, 0.28),
	});
	const metres = length / (points.length - 1);
	addSheet(kit, rows, {
		material,
		uvAt: (i, j) => [((j - 2) * 0.5 * (banks[i].width + reach)) / 13, (i * metres) / 20],
	});
	return (dt) => { waves.offset.y -= dt * 0.28; }; // it flows
}

// Waves as a repeating normal map: each dot's colour says which way the water leans.
function wavePicture({ THREE, canvasTexture, random }, size = 256) {
	// Many waves in different directions. Whole turns make the edges join up.
	const turn = (Math.PI * 2) / size;
	const waves = Array.from({ length: 16 }, (_, i) => {
		const angle = random() * Math.PI;
		const often = 2 + i * 1.1;
		return { x: Math.round(Math.cos(angle) * often), y: Math.round(Math.sin(angle) * often), start: random() * 6, tall: 1 / often ** 0.7 };
	});
	const texture = canvasTexture(size, size, (ctx) => {
		const image = ctx.createImageData(size, size);
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				let leanX = 0;
				let leanY = 0;
				for (const wave of waves) {
					const steep = Math.cos((x * wave.x + y * wave.y) * turn + wave.start) * wave.tall;
					leanX += steep * wave.x;
					leanY += steep * wave.y;
				}
				image.data.set([128 + leanX * 9, 128 + leanY * 9, 235, 255], (y * size + x) * 4);
			}
		}
		ctx.putImageData(image, 0, 0);
	});
	texture.colorSpace = THREE.NoColorSpace;
	texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
	return texture;
}
