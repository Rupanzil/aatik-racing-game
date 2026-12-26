// Moves cars up ramps, through the air and back down.

function climbAndFly(car, track, events, dt) {
	const surface = { height: 0, slope: 0, lean: 0 }; // what is under the car
	if (!car.flying) car.ramp = null;
	for (const ramp of track.ramps) meetRamp(car, ramp, surface, events, dt);

	if (!car.flying && surface.height < car.y - 0.1) takeOff(car, events);
	if (car.flying) {
		car.airTime += dt;
		car.rise -= JUMPING.gravity * dt;
		car.y += car.rise * dt;
		if (car.y <= surface.height) land(car, surface.height, events);
	} else {
		car.y = surface.height;
	}
	turnBody(car, surface, dt);
	car.lastRamp = car.ramp;
	car.squash *= Math.exp(-9 * dt);
}

// Stands the car on the ramp, or pushes it off if it hit the side.
function meetRamp(car, ramp, surface, events, dt) {
	const dx = car.x - ramp.x;
	const dz = car.z - ramp.z;
	const along = dx * ramp.tx + dz * ramp.tz;
	const across = dx * ramp.tz - dz * ramp.tx;
	const halfWidth = JUMPING.rampWidth / 2;
	const reach = halfWidth + 0.9; // the car's own half width
	if (along < -1.3 || along > ramp.length + 2.1 || Math.abs(across) > reach) return;

	const height = rampHeight(ramp, clamp(along, 0, ramp.length));
	const onTop = along <= ramp.length && Math.abs(across) <= halfWidth;
	if (onTop && height <= car.y + 0.35) standOnRamp(car, ramp, along, surface);
	else if (height > car.y + 0.35) slideOffRamp(car, ramp, along, across, reach, events, dt);
}

function standOnRamp(car, ramp, along, surface) {
	// Front and back wheels each follow the surface.
	const facing = Math.sin(car.heading) * ramp.tx + Math.cos(car.heading) * ramp.tz;
	const front = rampHeight(ramp, along + 1.3 * facing);
	const back = rampHeight(ramp, along - 1.3 * facing);
	surface.height = (front + back) / 2;
	surface.slope = (front - back) / 2.6;
	if (car.flying) return;
	car.ramp = ramp;
	surface.lean = rampLean(ramp, along) * facing;
	const steepness = (rampHeight(ramp, along + 0.1) - rampHeight(ramp, along - 0.1)) / 0.2;
	car.rise = clamp(steepness * (car.vx * ramp.tx + car.vz * ramp.tz), 0, ramp.twist ? 11 : 9.5);
}

function slideOffRamp(car, ramp, along, across, reach, events, dt) {
	const beside = reach - Math.abs(across);
	const behind = ramp.length + 2.1 - along;
	const [nx, nz, depth] = beside < behind
		? [ramp.tz * Math.sign(across), -ramp.tx * Math.sign(across), beside]
		: [ramp.tx, ramp.tz, behind];
	const push = Math.min(depth, 8 * dt + depth * 0.2);
	car.x += nx * push;
	car.z += nz * push;
	const force = -(car.vx * nx + car.vz * nz);
	if (force <= 0) return;
	car.vx += nx * force;
	car.vz += nz * force;
	if (force > 3) events.emit('crash', { cars: [car], force });
}

function takeOff(car, events) {
	car.flying = true;
	car.airTime = 0;
	car.rollTime = 0;
	if (car.lastRamp?.twist && car.rise > 0 && forwardSpeed(car) > JUMPING.rollSpeed) {
		// Work out how long the flight will last, so one full turn fits exactly.
		car.rise = Math.max(car.rise, 9);
		car.rollTime = (car.rise + Math.sqrt(car.rise ** 2 + 2 * JUMPING.gravity * car.y)) / JUMPING.gravity;
		car.rollFrom = car.roll;
	}
	events.emit('takeOff', { car });
}

function land(car, height, events) {
	const force = -car.rise;
	const rolled = car.rollTime > 0;
	const goodJump = car.airTime > 0.45;
	if (goodJump) car.nitro = Math.min(1, car.nitro + (car.lastRamp?.reward || 0));
	Object.assign(car, {
		y: height, rise: 0, flying: false, roll: 0, rollTime: 0,
		squash: Math.min(0.13, force * 0.012),
	});
	events.emit('land', { car, force, goodJump, rolled });
}

// Points the nose along the slope or the flight, and does the barrel roll.
function turnBody(car, surface, dt) {
	const speed = Math.max(8, Math.abs(forwardSpeed(car)));
	const tilt = car.flying ? Math.atan2(car.rise, speed) * 0.7 : Math.atan(surface.slope);
	car.tilt += (tilt - car.tilt) * Math.min(1, dt * (car.flying ? 5 : 16));
	if (car.flying && car.rollTime) {
		const u = clamp(car.airTime / car.rollTime, 0, 1);
		car.roll = lerp(car.rollFrom, Math.PI * 2, u * u * (3 - 2 * u));
	} else {
		car.roll += (surface.lean - car.roll) * Math.min(1, dt * 14);
	}
}
