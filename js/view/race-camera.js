// The camera: beside the car on the start screen, behind it in the race, and
// circling it at the end.

function createRaceCamera(THREE, camera, race, events, heightAt) {
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const eye = new THREE.Vector3();
	const look = new THREE.Vector3();
	const wantedEye = new THREE.Vector3();
	const wantedLook = new THREE.Vector3();

	let snap = true; // jump straight to the right place instead of gliding there
	let chaseHeading = 0;
	let cameraHeight = 0;
	let lookHeight = 0;
	let climb = 0; // how steep the road is, catching up slowly
	let gap = 0; // extra metres between the camera and the car
	let bending = 0; // -1 in a hard right turn to 1 in a hard left turn
	let shake = 0; // 1 is a big crash; fades away by itself
	let landing = { at: 0, size: 0 }; // when the car last landed, and how deep the camera dips

	events.on('reset', () => { snap = true; });
	events.on('crash', ({ cars, force }) => {
		if (cars.includes(race.player)) shake = Math.max(shake, Math.min(1, force / 20));
	});
	events.on('splash', ({ car, force }) => {
		if (car === race.player) shake = Math.max(shake, clamp(force / 90, 0, 0.4));
	});
	events.on('land', ({ car, force }) => {
		if (car !== race.player) return;
		landing = { at: race.clock, size: clamp(force * 0.04, 0, 0.5) };
		shake = Math.max(shake, clamp((force - 4) * 0.05, 0, 0.45));
	});

	// Each view sets wantedEye and wantedLook, and returns:
	// fov (how wide it sees), glide (0 stays locked on), lean and shaking.

	// In front of the chosen car, drifting slowly from side to side.
	function menuView(time) {
		const { player } = race;
		const swing = player.heading + 0.42 + (calm ? 0 : Math.sin(time * 0.35) * 0.2);
		const x = player.x + Math.sin(player.heading) * SHOW_OFF;
		const z = player.z + Math.cos(player.heading) * SHOW_OFF;
		wantedEye.set(x + Math.sin(swing) * 9, player.ground + 2.5, z + Math.cos(swing) * 9);
		wantedLook.set(x, player.ground + 1.05, z);
		return { fov: 50, glide: 4 };
	}

	// Circles around the player's car while the others finish.
	function resultsView() {
		const { player } = race;
		const angle = player.heading + 0.6 + (calm ? 0 : (race.clock - race.finishedAt) * 0.25);
		wantedEye.set(player.x + Math.sin(angle) * 11, player.ground + 3.6, player.z + Math.cos(angle) * 11);
		wantedLook.set(player.x, player.ground - 0.7, player.z); // looking low keeps the car above the results panel
		stayClear();
		return { fov: 50 };
	}

	function chaseView(dt) {
		const { player } = race;
		const speed = forwardSpeed(player);
		const pace = clamp(speed / DRIVING.topSpeed, 0, 1);
		const ease = (rate) => (snap ? 1 : easing(rate, dt));
		if (snap) landing = { at: race.clock, size: 0 };

		turnWithCar(speed, ease);
		stretchGap(ease);
		followHeight(ease);
		bending += ((calm ? 0 : player.steer * pace) - bending) * ease(3.5);
		const since = (race.clock - landing.at) / 0.09;
		const dip = calm ? 0 : landing.size * since * Math.exp(1 - since);

		const sin = Math.sin(chaseHeading);
		const cos = Math.cos(chaseHeading);
		const back = CAMERA.distance + gap;
		const aside = bending * CAMERA.look;
		const eyeHeight = player.ground + 3.3 + cameraHeight - dip - climb * back * CAMERA.hills;
		const lookAt = player.ground + 1.1 + lookHeight - dip * 0.6 + climb * 6 * CAMERA.hills;
		wantedEye.set(player.x - sin * back, eyeHeight, player.z - cos * back);
		wantedLook.set(player.x + sin * 6 + cos * aside, lookAt, player.z + cos * 6 - sin * aside);
		stayClear();

		const rumble = player.flying ? 0 : clamp((speed / DRIVING.topSpeed - 0.8) * 0.16, 0, 0.09);
		return {
			fov: 62 + pace * 14 + (player.nitroOn && !calm ? 14 : 0),
			lean: bending * CAMERA.lean,
			shaking: calm ? 0 : (shake + rumble) * CAMERA.shake,
		};
	}

	// Swings towards the way the car is really moving, which shows its side in a slide.
	function turnWithCar(speed, ease) {
		const { player } = race;
		const moving = Math.atan2(player.vx, player.vz);
		const slide = calm || speed < 6 ? 0 : clamp(angleBetween(player.heading, moving), -0.8, 0.8);
		if (snap) chaseHeading = player.heading;
		chaseHeading += angleBetween(chaseHeading, player.heading + slide * CAMERA.swing) * ease(6);
	}

	// The camera has weight: it lags when the car surges and catches up when it brakes.
	function stretchGap(ease) {
		const { player } = race;
		const rolling = player.flying && player.rollTime > 0;
		const surge = clamp(player.push, -38, 32) * CAMERA.weight + (player.nitroOn ? 0.7 : 0);
		const wanted = calm ? 0 : surge + (rolling ? CAMERA.pullBack : 0);
		gap += (wanted - gap) * ease(rolling ? 6 : 3.2);
	}

	// Rises with a jump, but less than the car, and looks up at it.
	function followHeight(ease) {
		const { player } = race;
		const drop = player.flying && !calm ? CAMERA.drop : 0;
		cameraHeight += (player.y * 0.75 - drop - cameraHeight) * ease(drop ? 5 : 9);
		lookHeight += (player.y * 0.75 - lookHeight) * ease(9);
		climb += (player.slope - climb) * ease(4);
	}

	// Keeps the camera out of the ground, and inside the walls of a tunnel.
	function stayClear() {
		const { player, track } = race;
		let s = track.samples[player.sample];
		const far = Math.ceil(16 / track.step);
		for (let k = -far; k <= far; k++) {
			const other = track.at(player.sample + k);
			if (distanceFrom(other) < distanceFrom(s)) s = other;
		}
		const side = (wantedEye.x - s.x) * s.nx + (wantedEye.z - s.z) * s.nz;
		const limit = s.wall - 0.7 + (1 - s.cover) * 14;
		const inside = clamp(side, -limit, limit) - side;
		wantedEye.x += s.nx * inside;
		wantedEye.z += s.nz * inside;
		if (s.cover < 1) wantedEye.y = Math.max(wantedEye.y, heightAt(wantedEye.x, wantedEye.z) + 1.4);
	}

	const distanceFrom = (s) => (s.x - wantedEye.x) ** 2 + (s.z - wantedEye.z) ** 2;

	function chooseView(dt, time) {
		if (race.stage === 'menu') return menuView(time);
		if (race.stage === 'results') return resultsView();
		return chaseView(dt);
	}

	function update(dt, time) {
		const { fov, glide = 0, lean = 0, shaking = 0 } = chooseView(dt, time);
		const amount = snap || !glide ? 1 : easing(glide, dt);
		eye.lerp(wantedEye, amount);
		look.lerp(wantedLook, amount);
		camera.position.copy(eye);
		camera.lookAt(look);
		tip(lean, shaking, time);
		zoom(fov, dt);
		shake = snap ? 0 : shake * Math.exp(-5 * dt);
		snap = false;
	}

	function tip(lean, shaking, time) {
		// Two waves of different speeds never quite repeat, so the shake looks random.
		const wobble = (fast, slow) => (Math.sin(time * fast) + Math.sin(time * slow + fast)) * 0.5 * shaking;
		camera.rotateX(wobble(71, 43) * 0.03);
		camera.rotateY(wobble(59, 37) * 0.025);
		camera.rotateZ(lean + wobble(53, 31) * 0.03);
	}

	function zoom(fov, dt) {
		// Narrow windows need a wider view to fit the car in.
		const wanted = camera.aspect < 1 ? Math.min(95, fov / Math.sqrt(camera.aspect)) : fov;
		camera.fov = snap ? wanted : lerp(camera.fov, wanted, easing(4, dt));
		camera.updateProjectionMatrix();
	}

	return { update };
}
