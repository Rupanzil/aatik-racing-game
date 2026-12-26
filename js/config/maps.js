// Harder maps have tighter bends, faster rivals and more laps.
//   points      middle of the track, as [x, z] points joined into a smooth loop
//   road, wall  distance from the middle to the road edge and to the wall
//   grip        how well tyres hold the road (lower slides more)
//   ramps       where the jump ramps end, as a share of the lap; keep them on straights
//   rolls       the same, for barrel roll ramps
//   rivals      how fast the computer cars drive (1 = flat out)
//   heights     hills, as [share of the lap, metres high]; the road curves gently
//               between them. The river is at 0, so -0.25 is a splash through it.
//               Keep the start (0) and the ramps on flat parts.
//   tunnels     [from, to] shares of the lap; keep them away from tight bends
//   gravel      [from, to] shares of the lap with a loose gravel road
//   river       crosses the road at a share of the lap; from and to are [x, z, half
//               its width] points on each side, starting outside the track
//   look        colours; bumps is how high the hills beside the road are, in metres
const MAPS = [
	{
		name: 'Green Valley', level: 'Easy', laps: 2,
		road: 7.5, wall: 13, grip: 7, rivals: 0.76, rivalNitro: false,
		ramps: [0.108, 0.42], rolls: [0.578],
		heights: [
			[0, 8], [0.14, 8], [0.205, -0.25], [0.225, -0.25], [0.385, 20], [0.45, 20],
			[0.54, 10], [0.62, 10], [0.7, 16], [0.78, 9], [0.86, 14], [0.95, 8],
		],
		tunnels: [[0.3, 0.362]], gravel: [[0.635, 0.815]],
		river: { crosses: 0.215, from: [[150, -260, 12], [118, -170, 9]], to: [[88, -20, 10], [40, 0, 24], [0, 2, 26]] },
		points: [
			[-90, -85], [0, -88], [85, -82], [150, -45], [162, 25], [115, 82],
			[35, 88], [-40, 72], [-115, 85], [-168, 35], [-155, -45],
		],
		look: {
			sky: ['#2b77b5', '#7dbbd6', '#ffe2b8'], ground: '#86a84a', road: '#4a4c5c', wall: ['#fff6e3', '#3b6fb5'],
			light: ['#cfe6ff', '#8a8f55', 1.7], sun: ['#ffe0ad', 2.9],
			hills: ['#6f9a63', '#5f8a70'], plants: 'forest',
				cliff: '#8d8a70', bank: '#c9b27a', water: '#3f93b5', gravel: '#b39a78', dust: '#d8c4a0', bumps: 9,
		},
	},
	{
		name: 'Desert Canyon', level: 'Medium', laps: 3,
		road: 7, wall: 13, grip: 6.5, rivals: 0.87, rivalNitro: false,
		ramps: [0.069, 0.286, 0.533], rolls: [0.846],
		heights: [
			[0, 6], [0.1, 6], [0.2, 16], [0.31, 16], [0.432, -0.25], [0.452, -0.25], [0.505, 7],
			[0.565, 7], [0.66, 22], [0.72, 22], [0.81, 12], [0.89, 12], [0.96, 6],
		],
		tunnels: [[0.12, 0.175], [0.665, 0.7]], gravel: [[0.34, 0.415], [0.725, 0.82]],
		river: { crosses: 0.442, from: [[60, 270, 12], [82, 200, 9]], to: [[72, 68, 11], [68, 40, 19], [66, 15, 19]] },
		points: [
			[-60, -90], [0, -90], [70, -88], [132, -68], [152, -12], [122, 38],
			[128, 92], [76, 122], [24, 92], [2, 42], [-42, 30], [-78, 66],
			[-126, 84], [-164, 44], [-156, -18], [-122, -72],
		],
		look: {
			sky: ['#2a86b8', '#9fcfd2', '#ffdca3'], ground: '#dba765', road: '#5b4c50', wall: ['#fff6e3', '#c2502e'],
			light: ['#ffe9cf', '#b07a4a', 1.6], sun: ['#ffd79a', 3.1],
			hills: ['#c4643c', '#b1553a'], plants: 'desert',
				cliff: '#b05a38', bank: '#e8cf98', water: '#2f9c9a', gravel: '#c79a66', dust: '#e6c08c', bumps: 12,
		},
	},
	{
		name: 'Snow Peak', level: 'Hard', laps: 4,
		road: 6, wall: 10.5, grip: 5, rivals: 0.95, rivalNitro: true,
		ramps: [0.057, 0.333, 0.581, 0.842], rolls: [0.222],
		heights: [
			[0, 10], [0.09, 10], [0.175, 22], [0.26, 22], [0.305, 28], [0.365, 28], [0.46, 10], [0.5, 10],
			[0.55, 20], [0.615, 20], [0.69, 12], [0.76, 24], [0.815, 11], [0.87, 11],
			[0.917, -0.25], [0.933, -0.25], [0.985, 10],
		],
		tunnels: [[0.095, 0.145], [0.478, 0.512]], gravel: [[0.432, 0.472], [0.675, 0.725]],
		river: { crosses: 0.925, from: [[-290, -70, 12], [-215, -84, 9]], to: [[-108, -72, 12], [-78, -66, 17], [-50, -70, 17]] },
		points: [
			[-70, -125], [0, -125], [80, -125], [145, -118], [172, -90], [145, -62],
			[88, -64], [50, -56], [44, -28], [78, -14], [140, -16], [172, 14],
			[146, 46], [92, 44], [56, 72], [20, 108], [-18, 82], [-14, 28],
			[-44, -8], [-78, 24], [-82, 84], [-122, 112], [-162, 82], [-152, 24],
			[-122, -22], [-158, -62], [-136, -110],
		],
		look: {
			sky: ['#333a75', '#8a78ad', '#f6bfc0'], ground: '#dfe6f2', road: '#474c63', wall: ['#d8382e', '#33406b'],
			light: ['#c9d2ff', '#9a9fc4', 1.7], sun: ['#ffd0c2', 2.3],
			hills: ['#6d7aa6', '#5f6b98'], plants: 'snow',
				cliff: '#77809c', bank: '#b9c6dc', water: '#5b93bd', gravel: '#8b8a94', dust: '#eef3fb', bumps: 16,
		},
	},
];
