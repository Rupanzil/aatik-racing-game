// Lets the game rules announce what happened ("land", "crash") without knowing
// who is listening. Sounds, camera and messages each listen for what they need.

function createEvents() {
	const listeners = {};
	return {
		on(name, listener) {
			(listeners[name] ||= []).push(listener);
		},
		emit(name, details = {}) {
			for (const listener of listeners[name] || []) listener(details);
		},
	};
}
