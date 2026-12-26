// Where the ramps are and what shape they have. js/world/ramp-models.js draws them.

// Each ramp has its start (x, z) and the direction it points (tx, tz).
function placeRamps(map, at) {
	const place = (kind) => (share) => {
		const lip = at(share * SAMPLES);
		const { tx, tz } = lip;
		return {
			...kind, tx, tz,
			x: lip.x - tx * kind.length,
			z: lip.z - tz * kind.length,
			sample: Math.round(share * SAMPLES),
		};
	};
	return [...map.ramps.map(place(RAMP_KINDS.jump)), ...map.rolls.map(place(RAMP_KINDS.roll))];
}

// How high the ramp is, some distance along it. It gets steeper towards the end.
function rampHeight({ length, height }, along) {
	const u = along / length;
	if (u <= 0) return 0;
	if (u > 1) return height * (1 + 1.6 * (u - 1));
	return height * (0.4 * u + 0.6 * u * u);
}

// How far a barrel roll ramp leans over, as an angle, some distance along it.
function rampLean({ length, twist }, along) {
	return Math.atan((twist * clamp(along / length, 0, 1) ** 2) / (JUMPING.rampWidth / 2));
}

// Whether a car is at a ramp or will be soon.
function nearRamp(car, track) {
	return track.ramps.some((ramp) => {
		const ahead = (((ramp.sample - car.sample) % SAMPLES) + SAMPLES) % SAMPLES;
		return ahead * track.step < 60 || (SAMPLES - ahead) * track.step < 6;
	});
}
