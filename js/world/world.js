// Builds everything that belongs to one map, and clears it away for the next.

function createWorld(graphics, scene) {
	const { THREE } = graphics;
	let group = new THREE.Group();
	let land = null;
	let flow = () => {};

	// reflection is what shiny things in this map mirror.
	function build(track, reflection) {
		scene.remove(group);
		graphics.dispose(group);
		group = new THREE.Group();
		scene.add(group);
		land = createLand(THREE, track);

		// The kit is what each builder needs: drawing helpers, a place to put
		// things, the shape of the land, the map's colours, and random numbers
		// that are the same every time.
		const kit = { ...graphics, group, land, reflection, look: track.map.look, random: createRandom(7) };
		addGround(kit, track, land);
		addRoad(kit, track);
		addTunnels(kit, track);
		flow = addWater(kit, land);
		addRampModels(kit, track);
		addPlants(kit, track);
		addHills(kit, track);
		addStartArea(kit, track);
	}

	return {
		build,
		update: (dt) => flow(dt),
		heightAt: (x, z) => land.heightAt(x, z),
	};
}
