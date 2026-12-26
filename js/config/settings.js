// Change these numbers to tune how the game feels.
// Distances are in metres, times in seconds and speeds in metres per second.

const DRIVING = {
	topSpeed: 46, // about 165 km/h
	grassSpeed: 17,
	reverseSpeed: 10,
	acceleration: 22,
	braking: 38,
	turnRate: 2.0,
	hillPull: 14, // how strongly slopes slow the car going up and speed it up going down
};

// How each surface feels. grip and speed are compared with normal road; drag
// slows the car down all the time it is on it.
const SURFACES = {
	road: { grip: 1, speed: 1, drag: 0 },
	gravel: { grip: 0.6, speed: 0.93, drag: 0 },
	water: { grip: 0.75, speed: 1, drag: 0.7 },
};

const NITRO = {
	boost: 1.4, // top speed is multiplied by this while nitrous is on
	seconds: 3.5, // how long a full tank lasts
	refill: 9, // seconds to fill an empty tank
	minimum: 0.15, // share of a tank needed to switch it on
};

const JUMPING = {
	gravity: 22,
	rampWidth: 5,
	rollSpeed: 14, // slower than this is just a hop, with no barrel roll
};

// twist is how much higher the left edge ends up than the middle; reward is
// the share of a nitrous tank earned by a good jump
const RAMP_KINDS = {
	jump: { length: 9, height: 1.4, twist: 0, reward: 0.25, color: '#ff9d1c' },
	roll: { length: 10, height: 1.9, twist: 0.5, reward: 0.5, color: '#b14dff' },
};

// How the camera behind the car moves. Set any of the extras to 0 to turn it off.
const CAMERA = {
	distance: 7.6, // metres behind the car
	weight: 0.045, // how far it falls back when speeding up and closes in when braking
	look: 2.4, // metres it looks into a bend
	lean: 0.045, // how much it tips over in a bend
	swing: 0.55, // how far it swings round to show the side of a sliding car
	shake: 1, // crashes, hard landings and the rumble at top speed
	drop: 0.9, // metres it drops during a jump, so the jump looks higher
	pullBack: 2.6, // extra metres of distance during a barrel roll
	hills: 0.7, // how much it tips up and down with the road
};

const COUNTDOWN = 3;
const TICK = 1 / 120; // the driving is worked out in steps of this many seconds
const SHOW_OFF = 3.6; // metres the chosen car rolls forward on the start screen
