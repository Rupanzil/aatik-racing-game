// The "Sound on" button, button clicks, and when the browser may make noise.

function createSoundButton(sounds) {
	const button = document.getElementById('sound');
	const showState = () => { button.textContent = sounds.muted ? 'Sound off' : 'Sound on'; };

	function toggle() {
		sounds.toggle();
		showState();
	}

	// Browsers only allow sound after the player does something.
	for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(type, sounds.unlock, true);
	document.addEventListener('visibilitychange', () => sounds.pause(document.hidden));
	button.addEventListener('click', toggle);
	document.addEventListener('change', sounds.click);
	document.addEventListener('click', (event) => {
		if (event.target.closest('button')) sounds.click();
	});
	showState();

	return { toggle };
}
