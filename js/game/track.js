// The shape of a track, cut into evenly spaced samples.

const SAMPLES = 720;

const trackCurve = (THREE, points) => new THREE.CatmullRomCurve3(
	points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
);

function createTrack(THREE, map) {
	const curve = trackCurve(THREE, map.points);
	curve.arcLengthDivisions = 2000;
	const step = curve.getLength() / SAMPLES; // metres between samples

	// Each sample: position (x, z), direction (tx, tz) and the way left (nx, nz).
	const samples = Array.from({ length: SAMPLES }, (_, i) => {
		const p = curve.getPointAt(i / SAMPLES);
		const t = curve.getTangentAt(i / SAMPLES);
		return { x: p.x, z: p.z, tx: t.x, tz: t.z, nx: t.z, nz: -t.x, bend: 0 };
	});
	const at = (i) => samples[((Math.round(i) % SAMPLES) + SAMPLES) % SAMPLES];

	samples.forEach((s, i) => {
		const a = at(i - 3);
		const b = at(i + 3);
		s.bend = Math.asin(clamp(a.tz * b.tx - a.tx * b.tz, -1, 1)) / (6 * step);
	});

	function distanceTo(x, z) {
		let best = Infinity;
		for (const s of samples) best = Math.min(best, (s.x - x) ** 2 + (s.z - z) ** 2);
		return Math.sqrt(best);
	}

	return { map, step, samples, at, distanceTo, ramps: placeRamps(map, at) };
}
