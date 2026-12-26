// Touch controls: two joysticks and two buttons.

function createTouch({ actions }) {
	const steerStick = createStick(document.getElementById('steer-zone'));
	const pedalStick = createStick(document.getElementById('pedal-zone'));
	const driftButton = document.getElementById('touch-drift');
	let drifting = false;

	document.getElementById('touch-nitro').addEventListener('pointerdown', actions.nitro);
	document.getElementById('touch-exit').addEventListener('click', actions.menu);
	document.getElementById('touch-reset').addEventListener('click', actions.reset);
	driftButton.addEventListener('pointerdown', (event) => {
		driftButton.setPointerCapture(event.pointerId);
		drifting = true;
	});
	onLetGo(driftButton, () => { drifting = false; });
	stopBrowserGestures();

	function read() {
		// Small wobbles near the middle of the stick are ignored.
		const push = Math.max(0, Math.abs(steerStick.x) - 0.1) / 0.75;
		return {
			gas: pedalStick.y > 0.2,
			brake: pedalStick.y < -0.3,
			steer: -Math.sign(steerStick.x) * push,
			drift: drifting,
		};
	}

	function release() {
		steerStick.release();
		pedalStick.release();
		drifting = false;
	}

	return { read, release };
}

function onLetGo(element, listener) {
	for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(type, listener);
}

// Stops the browser zooming, selecting text or showing its own menu mid-race.
function stopBrowserGestures() {
	for (const part of document.querySelectorAll('.stick-zone, .touch-button')) {
		part.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
	}
	document.addEventListener('gesturestart', (event) => event.preventDefault());
	document.getElementById('hud').addEventListener('contextmenu', (event) => event.preventDefault());
}

// A joystick that jumps to wherever the thumb lands inside its zone.
// x and y go from -1 to 1, with y up.
function createStick(zone) {
	const base = zone.querySelector('.stick');
	const knob = zone.querySelector('.knob');
	const stick = { x: 0, y: 0, release };
	let finger = null;
	let middle = { x: 0, y: 0 };

	function release() {
		finger = null;
		stick.x = stick.y = 0;
		base.style.transform = knob.style.transform = '';
		base.classList.remove('held');
	}

	function move(event) {
		const reach = base.offsetWidth * 0.36;
		let dx = event.clientX - middle.x;
		let dy = event.clientY - middle.y;
		const far = Math.hypot(dx, dy);
		if (far > reach) {
			dx *= reach / far;
			dy *= reach / far;
		}
		knob.style.transform = `translate(${dx}px, ${dy}px)`;
		stick.x = dx / reach;
		stick.y = -dy / reach;
	}

	zone.addEventListener('pointerdown', (event) => {
		if (finger !== null) return;
		finger = event.pointerId;
		zone.setPointerCapture(finger);
		const home = base.getBoundingClientRect();
		const size = home.width / 2;
		// Keep the whole joystick on the screen.
		middle = {
			x: clamp(event.clientX, size, window.innerWidth - size),
			y: clamp(event.clientY, size, window.innerHeight - size),
		};
		base.style.transform = `translate(${middle.x - home.left - size}px, ${middle.y - home.top - size}px)`;
		base.classList.add('held');
		move(event);
	});
	zone.addEventListener('pointermove', (event) => {
		if (event.pointerId === finger) move(event);
	});
	onLetGo(zone, (event) => {
		if (event.pointerId === finger) release();
	});
	return stick;
}
