// All the game's sounds, made in code with the Web Audio API (no audio files).
//
// Browsers stay silent until the player touches or presses something, so nothing
// is created until unlock() runs from a tap, click or key press.

function createSounds() {
	const Context = window.AudioContext || window.webkitAudioContext;
	let ctx = null;
	let master;
	let noise;
	let engine;
	let rival;
	let layers;
	let echo;
	let lastCrash = 0;
	let muted = false;
	try {
		muted = localStorage.getItem('muted') === 'yes';
	} catch {
		// Private browsing can block storage; sound simply starts on.
	}

	function unlock() {
		if (!Context) return;
		if (!ctx) build();
		if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
	}

	function build() {
		ctx = new Context();
		master = ctx.createGain();
		master.gain.value = muted ? 0 : 0.8;
		// Evens out the volume when many sounds play together.
		const limiter = ctx.createDynamicsCompressor();
		limiter.threshold.value = -14;
		limiter.ratio.value = 8;
		master.connect(limiter).connect(ctx.destination);
		echo = makeEcho(limiter);

		noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

		engine = makeEngine();
		rival = makeEngine();
		layers = {
			skid: makeLayer('bandpass', 1500, 5),
			grass: makeLayer('lowpass', 260, 1),
			wind: makeLayer('bandpass', 600, 0.6),
			nitro: makeLayer('bandpass', 1100, 0.7),
			roar: makeLayer('lowpass', 180, 2),
			gravel: makeLayer('bandpass', 700, 0.8),
			water: makeLayer('bandpass', 1000, 0.5),
		};
	}

	// ---------- Sounds that play all the time and change with the driving ----------

	function makeEngine() {
		const gain = ctx.createGain();
		gain.gain.value = 0;
		const filter = ctx.createBiquadFilter();
		filter.type = 'lowpass';
		filter.Q.value = 1.5;
		// Bending the wave adds the rasp of a real engine.
		const rasp = ctx.createWaveShaper();
		rasp.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6));
		const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
		const waves = [['sawtooth', 1, 0.5], ['square', 0.5, 0.4], ['sawtooth', 1.507, 0.18]].map(([type, ratio, level]) => {
			const wave = ctx.createOscillator();
			const volume = ctx.createGain();
			wave.type = type;
			wave.frequency.value = 40 * ratio;
			volume.gain.value = level;
			wave.connect(volume).connect(rasp);
			wave.start();
			return { wave, ratio };
		});
		rasp.connect(filter).connect(gain);
		if (pan) gain.connect(pan).connect(master);
		else gain.connect(master);
		return { waves, filter, gain, pan };
	}

	function makeLayer(type, frequency, q) {
		const source = ctx.createBufferSource();
		source.buffer = noise;
		source.loop = true;
		const filter = ctx.createBiquadFilter();
		filter.type = type;
		filter.frequency.value = frequency;
		filter.Q.value = q;
		const gain = ctx.createGain();
		gain.gain.value = 0;
		source.connect(filter).connect(gain).connect(master);
		source.start(0, Math.random() * 2);
		return { filter, gain };
	}

	// Sound bouncing off tunnel walls: a copy that comes back late, again and again.
	function makeEcho(output) {
		const send = ctx.createGain();
		const delay = ctx.createDelay(0.5);
		const again = ctx.createGain();
		send.gain.value = 0;
		delay.delayTime.value = 0.085;
		again.gain.value = 0.5;
		master.connect(send).connect(delay).connect(output);
		delay.connect(again).connect(delay);
		return send;
	}

	const ease = (param, value, time = 0.06) => param.setTargetAtTime(value, ctx.currentTime, time);

	// The engine climbs through each gear, then drops back as the next one starts.
	const GEARS = [11, 19, 28, 38, 66];
	function revs(speed) {
		const top = GEARS.find((limit) => speed < limit) || GEARS[GEARS.length - 1];
		return Math.min(1, 0.24 + 0.76 * (speed / top));
	}

	function runEngine(voice, { speed, gas, pitch, volume, extra = 0, pan = 0 }) {
		const rpm = revs(speed) + extra;
		for (const { wave, ratio } of voice.waves) ease(wave.frequency, (34 + 100 * rpm) * pitch * ratio, 0.05);
		ease(voice.filter.frequency, 260 + rpm * 1300 + (gas ? 900 : 0));
		ease(voice.gain.gain, volume * (gas ? 1 : 0.62));
		if (voice.pan) ease(voice.pan.pan, pan);
	}

	// Called once per frame. car describes the player's car; other the nearest rival.
	function update({ driving, car, other }) {
		if (!ctx) return;
		if (!driving) {
			for (const voice of [engine, rival]) ease(voice.gain.gain, 0, 0.1);
			for (const layer of Object.values(layers)) ease(layer.gain.gain, 0, 0.08);
			ease(echo.gain, 0);
			return;
		}
		const pace = Math.min(1.4, car.speed / 46);
		// With the wheels off the ground, or waiting at the start, the engine revs freely.
		const extra = car.gas && (car.flying || car.speed < 1) ? (car.flying ? 0.25 : 0.4) : 0;
		runEngine(engine, { ...car, extra, volume: 0.2 });
		const near = Math.max(0, 1 - other.distance / 45);
		runEngine(rival, { ...other, gas: true, volume: 0.13 * near * near });

		ease(layers.skid.gain.gain, car.flying ? 0 : 0.34 * car.skid);
		ease(layers.skid.filter.frequency, 1250 + 500 * car.skid);
		ease(layers.grass.gain.gain, car.grass && !car.flying ? 0.9 * Math.min(1, car.speed / 14) : 0);
		const rolling = car.flying ? 0 : Math.min(1, car.speed / 20);
		ease(layers.gravel.gain.gain, car.gravel ? 0.55 * rolling : 0);
		ease(layers.water.gain.gain, car.water ? 0.7 * rolling : 0, 0.1);
		ease(echo.gain, 0.5 * car.echo, 0.1);
		ease(layers.wind.gain.gain, 0.09 * pace * pace + (car.flying ? 0.12 : 0), 0.12);
		ease(layers.wind.filter.frequency, 400 + 700 * pace, 0.12);
		ease(layers.nitro.gain.gain, car.nitro ? 0.3 : 0, 0.07);
		ease(layers.roar.gain.gain, car.nitro ? 0.75 : 0, 0.07);
	}

	// ---------- One-off sounds ----------

	function fade(gain, start, time, level) {
		const peak = start + Math.min(0.012, time / 4);
		gain.gain.setValueAtTime(0, start);
		gain.gain.linearRampToValueAtTime(level, peak);
		gain.gain.setTargetAtTime(0, peak, time * 0.32); // rings on, then dies away
	}

	function tone(from, to, time, level, { type = 'sine', delay = 0 } = {}) {
		if (!ctx) return;
		const start = ctx.currentTime + delay;
		const wave = ctx.createOscillator();
		const gain = ctx.createGain();
		wave.type = type;
		wave.frequency.setValueAtTime(from, start);
		wave.frequency.exponentialRampToValueAtTime(to, start + time);
		fade(gain, start, time, level);
		wave.connect(gain).connect(master);
		wave.start(start);
		wave.stop(start + time * 2);
	}

	function hiss(type, from, to, time, level, { q = 1, delay = 0 } = {}) {
		if (!ctx) return;
		const start = ctx.currentTime + delay;
		const source = ctx.createBufferSource();
		const filter = ctx.createBiquadFilter();
		const gain = ctx.createGain();
		source.buffer = noise;
		source.loop = true;
		filter.type = type;
		filter.Q.value = q;
		filter.frequency.setValueAtTime(from, start);
		filter.frequency.exponentialRampToValueAtTime(to, start + time);
		fade(gain, start, time, level);
		source.connect(filter).connect(gain).connect(master);
		source.start(start, Math.random());
		source.stop(start + time * 2);
	}

	const note = (pitch, delay, time = 0.22, level = 0.34) => {
		tone(pitch, pitch, time, level, { type: 'triangle', delay });
		tone(pitch * 2, pitch * 2, time * 0.7, level * 0.3, { delay });
	};

	return {
		unlock,
		update,
		get muted() { return muted; },
		toggle() {
			muted = !muted;
			try {
				localStorage.setItem('muted', muted ? 'yes' : 'no');
			} catch {
				// Not remembered next time, but it still works now.
			}
			if (ctx) ease(master.gain, muted ? 0 : 0.8, 0.02);
		},
		// Quiet while the page is in the background.
		pause(hidden) {
			if (!ctx) return;
			if (hidden) ctx.suspend().catch(() => {});
			else ctx.resume().catch(() => {});
		},

		click: () => tone(620, 880, 0.07, 0.14, { type: 'triangle' }),
		count: () => tone(440, 440, 0.3, 0.3, { type: 'square' }),
		go: () => tone(880, 880, 0.6, 0.32, { type: 'square' }),
		lap() {
			note(659, 0);
			note(988, 0.12, 0.35);
		},
		finalLap() {
			for (const delay of [0, 0.14, 0.28]) note(880, delay, 0.12);
			note(1175, 0.42, 0.45);
		},
		finish(place) {
			// A bright rising tune for 1st, shorter and lower after that.
			const tunes = [[523, 659, 784, 1047, 784, 1047], [523, 659, 784, 880], [440, 523, 659], [392, 349, 330]];
			tunes[place - 1].forEach((pitch, i, all) => note(pitch, i * 0.15, i === all.length - 1 ? 0.8 : 0.2, 0.4));
			// The crowd
			hiss('bandpass', 900, 1500, place === 1 ? 3.2 : 1.8, place === 1 ? 0.7 : 0.4, { q: 0.6 });
		},
		nitro() {
			hiss('bandpass', 300, 3200, 0.5, 0.6, { q: 0.8 });
			tone(70, 160, 0.4, 0.45);
		},
		empty: () => hiss('highpass', 2500, 4000, 0.12, 0.12),
		jump: () => hiss('bandpass', 350, 1400, 0.6, 0.9, { q: 0.8 }),
		// A whoosh that swings round once with the car.
		roll(time) {
			hiss('bandpass', 300, 2200, time * 0.55, 1, { q: 1.4 });
			hiss('bandpass', 2200, 350, time * 0.6, 0.9, { q: 1.4, delay: time * 0.45 });
			tone(220, 660, time * 0.5, 0.16, { type: 'triangle' });
			tone(660, 260, time * 0.5, 0.16, { type: 'triangle', delay: time * 0.5 });
		},
		land(force) {
			const level = Math.min(1, 0.35 + force / 14);
			tone(110, 38, 0.28, 0.9 * level);
			hiss('lowpass', 900, 150, 0.2, 0.6 * level);
		},
		reward() {
			note(784, 0.05, 0.12, 0.3);
			note(1175, 0.14, 0.25, 0.3);
		},
		splash(force) {
			const level = Math.min(1, 0.3 + force / 40);
			hiss('bandpass', 500, 2600, 0.35, level, { q: 0.5 });
			hiss('bandpass', 2600, 700, 0.9, 0.7 * level, { q: 0.4, delay: 0.12 });
			tone(120, 50, 0.25, 0.4 * level);
		},
		crash(force) {
			if (!ctx || ctx.currentTime - lastCrash < 0.16) return;
			lastCrash = ctx.currentTime;
			const level = Math.min(1, 0.2 + force / 18);
			tone(150, 45, 0.22, 0.8 * level);
			hiss('lowpass', 3500, 300, 0.3, 0.8 * level);
			// A short metal ring
			for (const pitch of [523, 811, 1307]) tone(pitch, pitch * 0.96, 0.16, 0.08 * level, { type: 'square' });
		},
	};
}
