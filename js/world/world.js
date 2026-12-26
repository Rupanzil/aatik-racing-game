// Builds everything that belongs to one map, and clears it away for the next.

function createWorld(graphics, scene) {
	const { THREE } = graphics;
	let group = new THREE.Group();

	function build(track) {
		scene.remove(group);
		graphics.dispose(group);
		group = new THREE.Group();
		scene.add(group);

		// The kit is what each builder needs: drawing helpers, a place to put
		// things, and random numbers that are the same every time.
		const kit = { ...graphics, group, random: createRandom(7) };
		addRoad(kit, track);
		addRampModels(kit, track);
		addPlants(kit, track);
		addHills(kit, track);
		addStartArea(kit, track);
	}

	return { build };
}
