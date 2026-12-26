// The shape of the land: hills between the roads, river valleys, and how it all
// meets the track. Only numbers here; js/world/ground.js draws it.

const VERGE = 9; // metres past the wall where the land has fully taken over from the road

function createLand(THREE, track) {
	const river = createRiver(THREE, track);
	const { bumps } = track.map.look;
	const nearby = track.samples.filter((_, i) => i % 2 === 0);
	const start = track.samples[0];
	const stand = grandstandSpot(track);

	// The road's height spread out over the land, and the nearest bit of road.
	function roadsAround(x, z) {
		let nearest = null;
		let best = Infinity;
		let total = 0;
		let weights = 0;
		for (const s of nearby) {
			const d2 = (s.x - x) ** 2 + (s.z - z) ** 2;
			const weight = 1 / (d2 + 60) ** 2;
			total += weight * s.y;
			weights += weight;
			if (d2 < best) {
				best = d2;
				nearest = s;
			}
		}
		return { nearest, distance: Math.sqrt(best), height: total / weights };
	}

	function describe(x, z) {
		const { nearest, distance, height } = roadsAround(x, z);
		const pastWall = distance - nearest.wall;
		let land = height + bumps * rolling(x, z) * smoothBetween(8, 60, pastWall);
		land = lerp(land, 4, smoothBetween(300, 420, Math.hypot(x, z)));
		land = lerp(start.y, land, smoothBetween(28, 50, Math.hypot(x - stand.x, z - stand.z)));
		land = Math.max(land, 0.8); // dry land stays above the river
		land = lerp(-1.6, land, smoothBetween(-3, 15, river.distanceTo(x, z)));
		return { land, pastWall, road: nearest.y, blend: smoothBetween(2, VERGE, pastWall) };
	}

	// The height you would stand at.
	function heightAt(x, z) {
		const { land, road, blend } = describe(x, z);
		return lerp(road, land, blend);
	}

	// The same, but tucked under the road so the ground never pokes through it.
	function buriedHeightAt(x, z) {
		const { land, road, blend } = describe(x, z);
		return lerp(road - 1.4, land, blend);
	}

	return { heightAt, buriedHeightAt, river };
}

// Gentle hills made of a few overlapping waves, from about -1 to 1.
const rolling = (x, z) => (
	Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.026 - 0.4) * 0.6
	+ Math.sin(x * 0.047 + z * 0.039) * 0.3
	+ Math.sin(x * 0.11 - z * 0.083 + 2) * 0.12
);

function grandstandSpot({ map, samples: [start] }) {
	return {
		x: start.x + start.nx * (map.wall + 8) + start.tx * 14,
		z: start.z + start.nz * (map.wall + 8) + start.tz * 14,
	};
}

// The river's middle line, as points with the way it flows and half its width.
function createRiver(THREE, track) {
	const { crosses, from, to } = track.map.river;
	const s = track.at(crosses * SAMPLES);
	// Straight across the road. from is outside the track, so work out which side that is.
	const [x, z] = from[from.length - 1];
	const side = Math.sign((x - s.x) * s.nx + (z - s.z) * s.nz);
	const beside = (metres) => [s.x + s.nx * metres, s.z + s.nz * metres, 9];
	const corners = [...from, beside(side * (s.wall + 6)), beside(0), beside(-side * (s.wall + 6)), ...to];
	const curve = new THREE.CatmullRomCurve3(corners.map(([cx, cz, width]) => new THREE.Vector3(cx, width, cz)), false, 'centripetal');
	const count = 120;
	const points = Array.from({ length: count + 1 }, (_, i) => {
		const p = curve.getPointAt(i / count);
		const t = curve.getTangentAt(i / count);
		const flat = Math.hypot(t.x, t.z);
		return { x: p.x, z: p.z, width: p.y, tx: t.x / flat, tz: t.z / flat };
	});

	// Metres from the water's edge; less than 0 is in the river.
	function distanceTo(px, pz) {
		let best = Infinity;
		for (const p of points) best = Math.min(best, Math.hypot(p.x - px, p.z - pz) - p.width);
		return best;
	}

	return { points, distanceTo, length: curve.getLength() };
}
