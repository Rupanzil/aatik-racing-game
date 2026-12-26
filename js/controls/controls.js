// Joins the keyboard and touch controls into one set for the race.

// actions: menu, nitro, reset, sound, fullScreen and leaveFullScreen (which says
// whether it was needed). onSwitch runs when the player changes between keys
// and touch.
function createControls({ getStage, actions, onSwitch }) {
	const keyboard = createKeyboard({ getStage, actions, onDrive: () => use('keys') });
	const touch = createTouch({ actions });

	function release() {
		keyboard.release();
		touch.release();
	}

	// Tablets and phones start with touch controls. After that the game follows
	// whatever the player uses: touching the screen or pressing a driving key.
	function use(kind) {
		if (document.body.dataset.controls === kind) return;
		document.body.dataset.controls = kind;
		release();
		onSwitch();
	}

	window.addEventListener('blur', release);
	window.addEventListener('pointerdown', (event) => {
		if (event.pointerType !== 'mouse') use('touch');
	}, true);
	use(window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');

	function read() {
		const keys = keyboard.read();
		const thumbs = touch.read();
		const brake = keys.brake || thumbs.brake;
		return {
			// The drift button keeps the car going, so one thumb can do both.
			gas: keys.gas || thumbs.gas || (thumbs.drift && !brake),
			brake,
			steer: clamp(keys.steer + thumbs.steer, -1, 1),
			drift: keys.drift || thumbs.drift,
		};
	}

	return { read, release };
}
