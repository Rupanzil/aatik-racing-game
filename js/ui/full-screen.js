// Full screen: the buttons, and leaving with Escape.
//
// Older iPads only know the "webkit" names. iPhones cannot do it at all, so
// there the buttons stay hidden.

function createFullScreen() {
	const page = document.documentElement;
	const buttons = document.querySelectorAll('.full-screen-button');
	const possible = Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
	const isOn = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
	let changedAt = -Infinity;

	const enter = () => (page.requestFullscreen
		? page.requestFullscreen({ navigationUI: 'hide' })
		: page.webkitRequestFullscreen());
	const leave = () => (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());

	async function toggle() {
		if (!possible) return;
		try {
			await (isOn() ? leave() : enter());
		} catch (error) {
			console.info('Full screen was refused:', error.message);
		}
	}

	// Escape leaves full screen first. Returns whether this press was used for that.
	// Some browsers have already left by the time the game hears about the key.
	function escape() {
		if (isOn()) {
			toggle();
			return true;
		}
		return performance.now() - changedAt < 400;
	}

	function showState() {
		for (const button of buttons) {
			button.hidden = !possible;
			button.textContent = isOn() ? 'Exit full screen' : 'Full screen';
		}
	}

	for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
		document.addEventListener(type, () => {
			changedAt = performance.now();
			showState();
		});
	}
	for (const button of buttons) button.addEventListener('click', toggle);
	for (const hint of document.querySelectorAll('.full-screen-hint')) hint.hidden = !possible;
	showState();

	return { toggle, escape };
}
