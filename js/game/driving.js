// How cars move: engine, brakes, steering, sliding, walls and bumping.

// input: gas, brake, drift (on or off), steer (-1 right to 1 left),
// limit (share of top speed to use)
function drive(car, input, track, dt) {
	useNitro(car, dt);
	car.steer += (input.steer - car.steer) * Math.min(1, dt * 8);
	if (car.flying) coast(car, dt);
	else driveOnGround(car, input, track, dt);
	car.x += car.vx * dt;
	car.z += car.vz * dt;
}

function useNitro(car, dt) {
	car.nitro = clamp(car.nitro + (car.nitroOn ? -dt / NITRO.seconds : dt / NITRO.refill), 0, 1);
	if (car.nitro === 0) car.nitroOn = false;
}

// No grip in the air: the car keeps going the way it was thrown.
function coast(car, dt) {
	car.heading += car.steer * 0.35 * dt;
	car.braking = false;
	car.push = car.slip = 0;
}

function driveOnGround(car, input, track, dt) {
	const before = forwardSpeed(car);
	const pace = Math.abs(before);
	const turn = DRIVING.turnRate * Math.min(1, pace / 8) / (1 + pace / 46) * (input.drift ? 1.4 : 1);
	car.heading += car.steer * turn * Math.sign(before) * dt;

	// Split the velocity into along-the-car and sideways parts.
	const sin = Math.sin(car.heading);
	const cos = Math.cos(car.heading);
	const along = newSpeed(car, input, car.vx * sin + car.vz * cos, dt);
	const grip = input.drift ? 2 : car.surface === 'grass' ? 4 : track.map.grip * SURFACES[car.surface].grip;
	const sideways = (car.vx * cos - car.vz * sin) * Math.exp(-grip * dt);

	car.slip = Math.abs(sideways);
	car.braking = Boolean(input.brake) && before > 0.5;
	car.push = lerp(car.push, (along - before) / dt, Math.min(1, dt * 6));
	car.vx = sin * along + cos * sideways;
	car.vz = cos * along - sin * sideways;
}

// The forward speed after this step of gas, brakes and drag.
function newSpeed(car, input, along, dt) {
	const grass = car.surface === 'grass';
	const boost = car.nitroOn ? NITRO.boost : 1;
	const top = topSpeed(car) * (input.limit || 1) * boost;
	if (input.brake) {
		if (along > 0.5) along -= DRIVING.braking * dt;
		else along = Math.max(along - DRIVING.acceleration * 0.5 * dt, -DRIVING.reverseSpeed);
	} else if (input.gas || car.nitroOn) {
		if (along < 0) along += DRIVING.braking * dt;
		else if (along < top) along += DRIVING.acceleration * boost * (1 - along / (top * 1.03)) * dt;
	} else {
		along *= Math.exp(-0.5 * dt);
	}
	if (along > top) along = Math.max(top, along - (grass ? 30 : 12) * dt);
	if (input.drift) along *= Math.exp(-0.35 * dt);
	if (!grass) along *= Math.exp(-SURFACES[car.surface].drag * dt);
	// Slopes pull on a moving car, but one that is parked stays where it is.
	if (input.gas || Math.abs(along) > 0.5) along -= DRIVING.hillPull * car.slope * dt;
	return along;
}

// Going downhill, a car can go faster than usual.
function topSpeed(car) {
	if (car.surface === 'grass') return DRIVING.grassSpeed;
	return DRIVING.topSpeed * SURFACES[car.surface].speed * (1 + 0.5 * Math.max(0, -car.slope));
}

// Works out where a car is on the track and keeps it inside the walls.
function followTrack(car, track, events, dt) {
	findSample(car, track);
	const s = track.samples[car.sample];
	car.side = (car.x - s.x) * s.nx + (car.z - s.z) * s.nz;
	const limit = s.wall - 1.2;
	if (Math.abs(car.side) > limit) slideAlongWall(car, s, limit, events, dt);

	const before = car.surface;
	feelGround(car, track);
	if (car.surface === 'water' && before !== 'water' && !car.flying) {
		events.emit('splash', { car, force: Math.abs(forwardSpeed(car)) });
	}
}

function findSample(car, track) {
	let best = Infinity;
	let nearest = car.sample;
	for (let k = -10; k <= 10; k++) {
		const s = track.at(car.sample + k);
		const distance = (s.x - car.x) ** 2 + (s.z - car.z) ** 2;
		if (distance < best) {
			best = distance;
			nearest = car.sample + k;
		}
	}
	car.progress += nearest - car.sample;
	car.sample = (nearest + SAMPLES) % SAMPLES;
}

function slideAlongWall(car, s, limit, events, dt) {
	const out = Math.sign(car.side);
	const excess = car.side - out * limit;
	car.x -= s.nx * excess;
	car.z -= s.nz * excess;
	car.side = out * limit;

	// Lose the speed going into the wall, but keep sliding along it.
	const force = (car.vx * s.nx + car.vz * s.nz) * out;
	if (force > 0) {
		if (force > 3) events.emit('crash', { cars: [car], force });
		const scrape = Math.exp(-1.2 * dt);
		car.vx = (car.vx - s.nx * out * force) * scrape;
		car.vz = (car.vz - s.nz * out * force) * scrape;
	}
	// Swing the nose along the wall so nobody gets stuck or spun around.
	const sin = Math.sin(car.heading);
	const cos = Math.cos(car.heading);
	if ((sin * s.nx + cos * s.nz) * out > 0) {
		const direction = sin * s.tx + cos * s.tz < 0 ? -1 : 1;
		const along = Math.atan2(s.tx * direction, s.tz * direction);
		car.heading += angleBetween(car.heading, along) * Math.min(1, dt * 6);
	}
}

// Overlapping cars push apart.
function bumpCars(cars, events) {
	for (let i = 0; i < cars.length; i++) {
		for (let j = i + 1; j < cars.length; j++) {
			const a = cars[i];
			const b = cars[j];
			if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 30 || Math.abs(a.y - b.y) > 1.1) continue;
			bump(a, b, events);
		}
	}
}

// Each car is two circles, one at each end.
function bump(a, b, events) {
	const radius = 1.05;
	const ends = [1.1, -1.1];
	for (const endA of ends) {
		for (const endB of ends) {
			const dx = b.x + Math.sin(b.heading) * endB - a.x - Math.sin(a.heading) * endA;
			const dz = b.z + Math.cos(b.heading) * endB - a.z - Math.cos(a.heading) * endA;
			const distance = Math.hypot(dx, dz) || 0.001;
			const overlap = radius * 2 - distance;
			if (overlap <= 0) continue;
			const nx = dx / distance;
			const nz = dz / distance;
			a.x -= nx * overlap / 2;
			a.z -= nz * overlap / 2;
			b.x += nx * overlap / 2;
			b.z += nz * overlap / 2;
			const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
			if (closing <= 0) continue;
			if (closing > 2) events.emit('crash', { cars: [a, b], force: closing });
			const push = closing * 0.65;
			a.vx -= nx * push;
			a.vz -= nz * push;
			b.vx += nx * push;
			b.vz += nz * push;
		}
	}
}
