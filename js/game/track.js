// The shape of a track, cut into evenly spaced samples: where it goes, how high
// it is, how wide it is and what it is made of.

const SAMPLES = 720;
const TUNNEL_VERGE = 1.6; // metres from the road edge to the wall inside a tunnel

const trackCurve = (THREE, points) => new THREE.CatmullRomCurve3(
	points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
);

function createTrack(THREE, map) {
	const curve = trackCurve(THREE, map.points);
	curve.arcLengthDivisions = 2000;
	const step = curve.getLength() / SAMPLES; // metres between samples

	const samples = Array.from({ length: SAMPLES }, (_, i) => {
		const share = i / SAMPLES;
		const p = curve.getPointAt(share);
		const t = curve.getTangentAt(share);
		const outside = metresOutside(map.tunnels, share, step);
		return {
			x: p.x, z: p.z,
			tx: t.x, tz: t.z, // direction
			nx: t.z, nz: -t.x, // the way left
			y: heightAlong(map.heights, share),
			slope: 0, // metres climbed for each metre forward
			bend: 0, // how tightly it turns; 1 / bend is the radius
			wall: lerp(map.road + TUNNEL_VERGE, map.wall, smoothBetween(3, 18, outside)),
			cover: 1 - smoothBetween(0, 14, outside), // 1 inside a tunnel, fading out near its ends
			surface: 'road',
		};
	});
	const at = (i) => samples[((Math.round(i) % SAMPLES) + SAMPLES) % SAMPLES];

	samples.forEach((s, i) => {
		const a = at(i - 3);
		const b = at(i + 3);
		s.bend = Math.asin(clamp(a.tz * b.tx - a.tx * b.tz, -1, 1)) / (6 * step);
		s.slope = (at(i + 1).y - at(i - 1).y) / (2 * step);
		if (s.y < -0.05) s.surface = 'water';
		else if (metresOutside(map.gravel, i / SAMPLES, step) === 0) s.surface = 'gravel';
	});

	function distanceTo(x, z) {
		let best = Infinity;
		for (const s of samples) best = Math.min(best, (s.x - x) ** 2 + (s.z - z) ** 2);
		return Math.sqrt(best);
	}

	// How high the road is at a spot, given the nearest sample.
	function heightAt(sample, x, z) {
		const s = at(sample);
		const ahead = ((x - s.x) * s.tx + (z - s.z) * s.tz) / step;
		return lerp(s.y, at(sample + Math.sign(ahead)).y, Math.min(1, Math.abs(ahead)));
	}

	return { map, step, samples, at, distanceTo, heightAt, ramps: placeRamps(map, at) };
}

// The height at a share of the lap, going smoothly from one point to the next.
function heightAlong(heights, share) {
	let i = heights.length - 1;
	while (heights[i][0] > share) i--;
	const [from, low] = heights[i];
	const [to, high] = heights[i + 1] || [1 + heights[0][0], heights[0][1]];
	return lerp(low, high, smoothBetween(from, to, share));
}

// How far a share of the lap is from the nearest [from, to] stretch; 0 is inside.
function metresOutside(stretches, share, step) {
	const gaps = stretches.map(([from, to]) => Math.max(from - share, share - to, 0));
	return Math.min(...gaps) * SAMPLES * step;
}
