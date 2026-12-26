// Small maths helpers used everywhere.

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (from, to, share) => (1 - share) * from + share * to;

// Goes gently from 0 to 1 as the value passes from low to high.
function smoothBetween(low, high, value) {
	const u = clamp((value - low) / (high - low), 0, 1);
	return u * u * (3 - 2 * u);
}

// The shortest turn from one direction to another, in radians.
const angleBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// The share of a gap to close this frame, so smoothing looks the same at any frame rate.
const easing = (rate, dt) => 1 - Math.exp(-rate * dt);

// Random numbers that come out the same every time, so a map always looks the same.
function createRandom(seed) {
	return () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
}
