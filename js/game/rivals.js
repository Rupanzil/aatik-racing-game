// The computer drivers: where they steer and how fast they dare to go.

function computerInput(car, track, dt) {
	const { map } = track;
	const speed = Math.max(0, forwardSpeed(car));
	const skill = car.place ? 0.6 : map.rivals * car.form; // finished cars cruise
	const safeSpeed = Math.sqrt(26 / hardestBend(car, track, speed)) * skill;

	if (map.rivalNitro && !car.place && car.nitro === 1 && safeSpeed > DRIVING.topSpeed) car.nitroOn = true;
	if (speed > safeSpeed) car.nitroOn = false;

	const steer = steerAlong(car, track, speed);
	car.stuck = speed < 2 ? car.stuck + dt : 0;
	if (car.stuck > 3) placeOnTrack(car, track, car.sample, car.lane * map.road);

	return { gas: speed < safeSpeed, brake: speed > safeSpeed + 3, steer, drift: false, limit: skill };
}

function steerAlong(car, track, speed) {
	const target = track.at(car.sample + (9 + speed * 0.4) / track.step);
	const lane = laneFor(car, track);
	const dx = target.x + target.nx * lane - car.x;
	const dz = target.z + target.nz * lane - car.z;
	return clamp(angleBetween(car.heading, Math.atan2(dx, dz)) * 2.6, -1, 1);
}

// Cars in the middle take the ramps; the outer ones go around.
function laneFor(car, track) {
	const lane = car.lane * track.map.road;
	if (!nearRamp(car, track)) return lane;
	return Math.abs(lane) < 2 ? lane * 0.8 : Math.sign(lane) * (JUMPING.rampWidth / 2 + 1.7);
}

// The tightest bend coming up, further ahead at higher speed. Bends on slippery
// surfaces count as tighter than they are.
function hardestBend(car, track, speed) {
	let bend = 0.001;
	const lookAhead = (8 + speed) / track.step;
	for (let k = 0; k < lookAhead; k += 3) {
		const s = track.at(car.sample + k);
		bend = Math.max(bend, Math.abs(s.bend) / SURFACES[s.surface].grip);
	}
	return bend;
}
