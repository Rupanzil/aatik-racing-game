// Water splashing and dust flying up behind the wheels.

const SPRAY_LIMIT = 1500; // the most specks in the air at once

// amount is specks per second at full speed. grow is how much bigger a speck gets.
const SPRAY_KINDS = {
	drops: { amount: 330, size: [0.05, 0.2], grow: 1.2, up: 5, out: 4, life: 0.75, gravity: 13, alpha: 0.95 },
	mist: { amount: 60, size: [0.6, 1.2], grow: 2.6, up: 1.8, out: 2.4, life: 0.7, gravity: 3, alpha: 0.3 },
	gravel: { amount: 55, size: [0.7, 1.4], grow: 2.4, up: 1.1, out: 0.9, life: 1, gravity: -0.4, alpha: 0.4 },
	grass: { amount: 34, size: [0.5, 1], grow: 2.2, up: 1.2, out: 0.8, life: 0.8, gravity: 0.5, alpha: 0.35 },
};

// What each surface throws up
const SURFACE_SPRAY = { road: [], gravel: [SPRAY_KINDS.gravel], grass: [SPRAY_KINDS.grass], water: [SPRAY_KINDS.drops, SPRAY_KINDS.mist] };

function createSpray({ THREE }, { scene, renderer }, race, events) {
	const specks = Array.from({ length: SPRAY_LIMIT }, () => ({ age: 1, life: 0 }));
	const cloud = createSpeckCloud(THREE, renderer);
	const color = new THREE.Color();
	let next = 0;
	scene.add(cloud.points);

	events.on('splash', ({ car, force }) => {
		for (let i = 0; i < Math.min(160, force * 4); i++) throwSpeck(car, i % 6 ? SPRAY_KINDS.drops : SPRAY_KINDS.mist, 1.5);
	});
	events.on('reset', () => specks.forEach((speck) => { speck.life = 0; }));

	function throwSpeck(car, kind, strength = 1) {
		const speck = specks[next];
		next = (next + 1) % SPRAY_LIMIT;
		const side = Math.random() < 0.5 ? 1 : -1;
		const sin = Math.sin(car.heading);
		const cos = Math.cos(car.heading);
		// From the back wheels, or the front ones for some of the water
		const wet = kind === SPRAY_KINDS.drops || kind === SPRAY_KINDS.mist;
		const along = wet && Math.random() < 0.5 ? 1.3 : -1.6;
		const across = side * (0.7 + Math.random() * 0.4);
		const out = side * kind.out * (0.4 + Math.random()) * strength;
		Object.assign(speck, {
			kind,
			x: car.x + sin * along + cos * across,
			y: car.ground + 0.25,
			z: car.z + cos * along - sin * across,
			vx: car.vx * 0.35 + cos * out,
			vy: kind.up * (0.35 + Math.random()) * strength,
			vz: car.vz * 0.35 - sin * out,
			size: lerp(...kind.size, Math.random()),
			life: kind.life * (0.6 + Math.random() * 0.6),
			age: 0,
		});
		color.set(wet ? '#eef9ff' : race.track.map.look.dust);
		speck.color = [color.r, color.g, color.b];
	}

	function emit(dt) {
		for (const car of race.cars) {
			const speed = Math.hypot(car.vx, car.vz);
			if (car.flying || speed < 3) continue;
			for (const kind of SURFACE_SPRAY[car.surface]) {
				let count = kind.amount * Math.min(1, speed / 25) * dt + Math.random();
				for (; count >= 1; count--) throwSpeck(car, kind);
			}
		}
	}

	function update(dt) {
		if (race.stage !== 'menu') emit(dt);
		specks.forEach((speck, i) => {
			speck.age += dt;
			if (speck.age >= speck.life) {
				cloud.hide(i);
				return;
			}
			speck.vy -= speck.kind.gravity * dt;
			speck.x += speck.vx * dt;
			speck.y += speck.vy * dt;
			speck.z += speck.vz * dt;
			const share = speck.age / speck.life;
			cloud.show(i, speck, speck.size * lerp(1, speck.kind.grow, share), speck.kind.alpha * (1 - share));
		});
		cloud.send();
	}

	return { update };
}

// Soft round dots, each with its own place, size, colour and see-through amount.
function createSpeckCloud(THREE, renderer) {
	const geometry = new THREE.BufferGeometry();
	const attribute = (name, size) => {
		const made = new THREE.BufferAttribute(new Float32Array(SPRAY_LIMIT * size), size);
		made.setUsage(THREE.DynamicDrawUsage);
		geometry.setAttribute(name, made);
		return made;
	};
	const position = attribute('position', 3);
	const size = attribute('size', 1);
	const tint = attribute('tint', 4);
	const screen = new THREE.Vector2();
	const material = new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		uniforms: { height: { value: 1 } },
		vertexShader: `
			attribute float size;
			attribute vec4 tint;
			uniform float height;
			varying vec4 color;
			void main() {
				vec4 seen = modelViewMatrix * vec4(position, 1.0);
				color = tint;
				color.a *= smoothstep(1.5, 6.0, -seen.z); // never blocks the view
				gl_Position = projectionMatrix * seen;
				gl_PointSize = size * height * 0.5 * projectionMatrix[1][1] / max(0.5, -seen.z);
			}`,
		fragmentShader: `
			varying vec4 color;
			void main() {
				float edge = length(gl_PointCoord - 0.5) * 2.0;
				if (edge > 1.0) discard;
				gl_FragColor = vec4(color.rgb, color.a * (1.0 - edge * edge));
				#include <colorspace_fragment>
			}`,
	});
	const points = new THREE.Points(geometry, material);
	points.frustumCulled = false;

	return {
		points,
		show(i, speck, wide, alpha) {
			position.setXYZ(i, speck.x, speck.y, speck.z);
			size.setX(i, wide);
			tint.setXYZW(i, ...speck.color, alpha);
		},
		hide: (i) => size.setX(i, 0),
		send() {
			material.uniforms.height.value = renderer.getDrawingBufferSize(screen).y;
			for (const changed of [position, size, tint]) changed.needsUpdate = true;
		},
	};
}
