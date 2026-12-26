// Keyboard controls.

const KEYS = {
	ArrowUp: 'gas', KeyW: 'gas',
	ArrowDown: 'brake', KeyS: 'brake',
	ArrowLeft: 'left', KeyA: 'left',
	ArrowRight: 'right', KeyD: 'right',
	Space: 'drift',
};

// onDrive runs when a driving key is pressed; actions are the one-press keys.
function createKeyboard({ getStage, onDrive, actions }) {
	const held = new Set();
	const release = () => held.clear();
	const oneShot = { Escape: actions.menu, KeyX: actions.nitro, KeyR: actions.reset };

	window.addEventListener('keydown', (event) => {
		const shortcut = event.metaKey || event.ctrlKey || event.altKey; // such as Cmd+F to search
		if (event.code === 'KeyM' && !event.repeat) actions.sound();
		if (event.code === 'KeyF' && !event.repeat && !shortcut) actions.fullScreen();
		// Escape leaves full screen first; press it again for the menu.
		if (event.code === 'Escape' && actions.leaveFullScreen()) return;
		const stage = getStage();
		if (stage === 'menu') return;
		if (stage === 'results') {
			// A key still held from the race must not press a button.
			if (event.repeat) event.preventDefault();
			else if (event.code === 'Escape') actions.menu();
			return;
		}
		if (KEYS[event.code]) {
			onDrive();
			held.add(event.code);
			event.preventDefault();
		}
		if (!event.repeat) oneShot[event.code]?.();
	});
	window.addEventListener('keyup', (event) => held.delete(event.code));

	function read() {
		const pressed = new Set([...held].map((code) => KEYS[code]));
		return {
			gas: pressed.has('gas'),
			brake: pressed.has('brake'),
			steer: (pressed.has('left') ? 1 : 0) - (pressed.has('right') ? 1 : 0),
			drift: pressed.has('drift'),
		};
	}

	return { read, release };
}
