// The four cars: name, colour, shape and sound. All sizes are in metres.
// Cars face +z, with y up and the ground at 0. js/cars/car-builder.js turns
// these numbers into 3D models.

// pitch is how high the engine sounds.
const CAR_SPECS = [
	{
		name: 'Comet', color: '#d3202a', pitch: 1.15, number: 7, stripes: '#f4efe2', // low supercar
		width: 1.96, front: 2.2, rear: -2.15, sill: 0.2,
		top: [[-2.15, 0.86], [-1.7, 0.95], [-1.1, 0.96], [-0.2, 0.86], [0.7, 0.88], [1.4, 0.85], [1.85, 0.72], [2.2, 0.52]],
		cabin: { rear: -1.6, roofRear: -0.5, roofFront: 0.1, front: 1.2, height: 1.2, windows: [[-0.62, 0.72]], roofWidth: 0.6 },
		axles: [1.34, -1.3], wheel: 0.335, rim: '#c8cdd6', door: [-0.62, 0.62],
		headlight: { x: [0.5], y: 0.475, width: 0.36, height: 0.06 },
		taillight: { y: 0.74, width: 0.5, height: 0.06 },
		grille: { y: 0.33, width: 1.1, height: 0.12 },
		pipes: [[-0.16, 0.42], [0.16, 0.42]], pipeSize: 0.065, wing: 'race',
	},
	{
		name: 'Pixie', color: '#f2a90c', pitch: 1.3, number: 3, stripes: '#1b1e26', // small hot hatch
		width: 1.8, front: 1.92, rear: -1.86, sill: 0.24,
		top: [[-1.86, 0.88], [-1.6, 0.95], [0.6, 0.96], [1.2, 0.93], [1.65, 0.85], [1.92, 0.7]],
		cabin: { rear: -1.84, roofRear: -1.32, roofFront: 0.1, front: 0.98, height: 1.47, windows: [[-1.28, -0.5], [-0.4, 0.62]], roofWidth: 0.7 },
		axles: [1.22, -1.2], wheel: 0.325, rim: '#f1f1ee', door: [-0.45, 0.68],
		headlight: { x: [0.52], y: 0.6, width: 0.21, height: 0.21 },
		taillight: { y: 0.72, width: 0.2, height: 0.2 },
		grille: { y: 0.4, width: 0.96, height: 0.13 },
		pipes: [[-0.1, 0.33], [0.1, 0.33]], pipeSize: 0.06, wing: 'roof',
	},
	{
		name: 'Bruiser', color: '#1b4fc0', pitch: 0.8, number: 24, stripes: '#f4efe2', // muscle car
		width: 2.0, front: 2.36, rear: -2.34, sill: 0.24,
		top: [[-2.34, 0.9], [-2.1, 0.97], [-1.3, 0.99], [-0.4, 0.93], [0.6, 0.95], [1.6, 0.92], [2.15, 0.85], [2.36, 0.74]],
		cabin: { rear: -1.95, roofRear: -0.8, roofFront: -0.05, front: 0.78, height: 1.33, windows: [[-0.98, 0.42]], roofWidth: 0.64 },
		axles: [1.5, -1.42], wheel: 0.355, rim: '#5b616c', door: [-0.72, 0.52],
		headlight: { x: [0.4, 0.6], y: 0.62, width: 0.16, height: 0.16 },
		taillight: { y: 0.74, width: 0.52, height: 0.11 },
		grille: { y: 0.62, width: 1.4, height: 0.21 },
		pipes: [[-0.66, 0.33], [-0.5, 0.33], [0.5, 0.33], [0.66, 0.33]], pipeSize: 0.058, wing: 'lip', scoop: true,
	},
	{
		name: 'Hauler', color: '#1f7d56', pitch: 0.7, number: 11, // pickup truck
		width: 2.06, front: 2.42, rear: -2.5, sill: 0.42,
		top: [[-2.5, 1.08], [-2.3, 1.12], [-0.6, 1.12], [0.9, 1.14], [1.8, 1.1], [2.2, 1.04], [2.42, 0.92]],
		cabin: { rear: -0.72, roofRear: -0.58, roofFront: 0.42, front: 1.12, height: 1.76, windows: [[-0.5, 0.0], [0.09, 0.84]], roofWidth: 0.74 },
		axles: [1.5, -1.5], wheel: 0.42, rim: '#8d939e', door: [0.04, 0.96],
		headlight: { x: [0.62], y: 0.78, width: 0.2, height: 0.24 },
		taillight: { y: 0.86, width: 0.12, height: 0.28 },
		grille: { y: 0.78, width: 0.96, height: 0.28 },
		pipes: [[-0.62, 0.46], [0.62, 0.46]], pipeSize: 0.075, bed: true,
	},
];
