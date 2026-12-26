// What every map shares: the renderer, lights and sky, in the map's colours.

function createStage(graphics, canvas) {
	const { THREE, canvasTexture } = graphics;
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
	renderer.shadowMap.enabled = true;

	const scene = new THREE.Scene();
	scene.fog = new THREE.Fog('#ffffff', 140, 560);
	const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1200);

	const daylight = new THREE.HemisphereLight();
	const sun = new THREE.DirectionalLight();
	const sunOffset = new THREE.Vector3(-45, 60, -35);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	sun.shadow.camera.left = sun.shadow.camera.bottom = -60;
	sun.shadow.camera.right = sun.shadow.camera.top = 60;
	sun.shadow.camera.far = 200;
	sun.shadow.normalBias = 0.05;

	const sky = new THREE.Mesh(
		new THREE.SphereGeometry(900, 24, 16),
		new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
	);
	// In a tunnel, light comes from the nearest lamp.
	const lamp = new THREE.PointLight('#ffe2a8', 0, 22, 1.2);
	scene.add(daylight, sun, sun.target, sky, lamp);

	let brightness = 1;
	let indoors = 0; // 1 when the player is deep in a tunnel

	const mirror = createMirror(THREE, renderer, sunOffset);

	// Changes the sky and light to a map's colours.
	function dress(look) {
		paintSky(look.sky);
		scene.fog.color.set(look.sky[2]);
		daylight.color.set(look.light[0]);
		daylight.groundColor.set(look.light[1]);
		brightness = look.light[2];
		sun.color.set(look.sun[0]);
		sun.intensity = look.sun[1];
	}

	function paintSky([high, middle, low]) {
		sky.material.map?.dispose();
		sky.material.map = canvasTexture(4, 512, (ctx, w, h) => {
			const fade = ctx.createLinearGradient(0, 0, 0, h / 2);
			fade.addColorStop(0, high);
			fade.addColorStop(0.65, middle);
			fade.addColorStop(0.97, low);
			ctx.fillStyle = fade;
			ctx.fillRect(0, 0, w, h);
		});
		sky.material.needsUpdate = true;
	}

	// The sky stays around the camera, and the sun's shadows around the player.
	function follow(player, track, dt) {
		sky.position.copy(camera.position);
		sun.target.position.set(player.x, player.ground, player.z);
		sun.position.copy(sun.target.position).add(sunOffset);
		followIndoors(player, track, dt);
	}

	function followIndoors(player, track, dt) {
		const { cover } = track.samples[player.sample];
		indoors += ((cover === 1 ? 1 : 0) - indoors) * easing(7, dt);
		daylight.intensity = brightness * (1 - 0.5 * indoors);
		const every = lampEvery(track);
		const { x, y, z } = track.at(Math.round(player.sample / every) * every);
		lamp.position.set(x, y + 5, z);
		lamp.intensity = 38 * indoors;
	}

	function resize() {
		// Tablet screens have far more dots than they need for a moving picture.
		const sharpest = document.body.dataset.controls === 'touch' ? 1.5 : 2;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, sharpest));
		renderer.setSize(window.innerWidth, window.innerHeight, false);
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
	}

	return {
		renderer, scene, camera, dress, follow, resize,
		reflectionOf: (look) => mirror(look, sky.material.map),
		render: () => renderer.render(scene, camera),
	};
}

// Shiny car paint and glass reflect a small copy of the surroundings. Returns a
// function that makes that copy for a map and gives back its texture.
function createMirror(THREE, renderer, sunOffset) {
	const generator = new THREE.PMREMGenerator(renderer);
	const scene = new THREE.Scene();
	const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
	const ground = new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
	ground.position.y = -1;
	const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial());
	sun.position.copy(sunOffset).setLength(40);
	sun.material.color.setRGB(14, 12, 9);
	scene.add(sky, ground, sun);
	let reflection = null;

	return (look, skyPicture) => {
		sky.material.map = skyPicture;
		sky.material.needsUpdate = true;
		ground.material.color.set(look.road).lerp(new THREE.Color(look.ground), 0.35);
		reflection?.dispose();
		reflection = generator.fromScene(scene, 0.01);
		return reflection.texture;
	};
}
