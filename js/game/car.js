// One car in the race: numbers only. js/cars/car-views.js draws it.

// All four line up side by side behind the start line. 1 is the edge of the road.
const GRID = [0.73, 0.243, -0.243, -0.73];

function createCar(spec, i) {
	return {
		spec,
		grid: GRID[i],
		lane: GRID[i] * 0.75, // where a computer driver likes to sit; 1 is the edge of the road
		form: 1, // how well a computer driver is doing today, a little different every race

		x: 0, z: 0, vx: 0, vz: 0, heading: 0, steer: 0,
		sample: 0, side: 0, // the nearest track sample, and metres left of the middle
		stuck: 0, // seconds without moving
		braking: false,
		push: 0, // how hard it is speeding up or slowing down
		slip: 0, // sideways sliding speed
		nitro: 1, nitroOn: false, // tank from 0 to 1

		ground: 0, slope: 0, // height of the road here, and how steeply the car is climbing it
		surface: 'road', // 'road', 'gravel', 'water' or 'grass'
		y: 0, rise: 0, tilt: 0, squash: 0, // height above the road, climbing speed, nose up or down, springs
		flying: false, airTime: 0,
		roll: 0, rollTime: 0, rollFrom: 0, // for barrel rolls
		ramp: null, lastRamp: null,

		progress: 0, // samples driven since the start line; one lap is SAMPLES
		place: 0, time: 0, // filled in at the finish
	};
}

const forwardSpeed = (car) => car.vx * Math.sin(car.heading) + car.vz * Math.cos(car.heading);

// Puts a car down standing still, facing along the track.
function placeOnTrack(car, track, sample, side) {
	const s = track.at(sample);
	Object.assign(car, {
		sample: ((sample % SAMPLES) + SAMPLES) % SAMPLES,
		side,
		x: s.x + s.nx * side,
		z: s.z + s.nz * side,
		heading: Math.atan2(s.tx, s.tz),
		vx: 0, vz: 0, steer: 0, stuck: 0, push: 0, slip: 0,
		nitroOn: false, braking: false, flying: false,
		y: 0, rise: 0, tilt: 0, squash: 0, roll: 0, rollTime: 0,
		ramp: null, lastRamp: null,
	});
	feelGround(car, track);
}

// Works out what is under the car: how high, how steep and what it is made of.
function feelGround(car, track) {
	const s = track.samples[car.sample];
	const facing = Math.sin(car.heading) * s.tx + Math.cos(car.heading) * s.tz;
	const offRoad = Math.abs(car.side) > track.map.road + 0.8;
	car.ground = track.heightAt(car.sample, car.x, car.z);
	car.slope = s.slope * facing;
	car.surface = offRoad && s.surface !== 'water' ? 'grass' : s.surface;
}

function lineUp(cars, track) {
	const start = -Math.round(4.5 / track.step);
	for (const car of cars) {
		placeOnTrack(car, track, start, car.grid * track.map.road);
		car.progress = start;
		car.place = car.time = 0;
		car.nitro = 1;
		car.form = 0.95 + Math.random() * 0.07;
	}
}
