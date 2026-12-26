// Harder maps have tighter bends, faster rivals and more laps.
//   points      middle of the track, as [x, z] points joined into a smooth loop
//   road, wall  distance from the middle to the road edge and to the wall
//   grip        how well tyres hold the road (lower slides more)
//   ramps       where the jump ramps end, as a share of the lap; keep them on straights
//   rolls       the same, for barrel roll ramps
//   rivals      how fast the computer cars drive (1 = flat out)
const MAPS = [
	{
		name: 'Green Valley', level: 'Easy', laps: 2,
		road: 7.5, wall: 13, grip: 7, rivals: 0.76, rivalNitro: false,
		ramps: [0.108, 0.42], rolls: [0.578],
		points: [
			[-90, -85], [0, -88], [85, -82], [150, -45], [162, 25], [115, 82],
			[35, 88], [-40, 72], [-115, 85], [-168, 35], [-155, -45],
		],
		look: {
			sky: ['#2b77b5', '#7dbbd6', '#ffe2b8'], ground: '#86a84a', road: '#4a4c5c', wall: ['#fff6e3', '#3b6fb5'],
			light: ['#cfe6ff', '#8a8f55', 1.7], sun: ['#ffe0ad', 2.9],
			hills: ['#6f9a63', '#5f8a70'], plants: 'forest',
		},
	},
	{
		name: 'Desert Canyon', level: 'Medium', laps: 3,
		road: 7, wall: 13, grip: 6.5, rivals: 0.87, rivalNitro: false,
		ramps: [0.069, 0.286, 0.533], rolls: [0.846],
		points: [
			[-60, -90], [0, -90], [70, -88], [132, -68], [152, -12], [122, 38],
			[128, 92], [76, 122], [24, 92], [2, 42], [-42, 30], [-78, 66],
			[-126, 84], [-164, 44], [-156, -18], [-122, -72],
		],
		look: {
			sky: ['#2a86b8', '#9fcfd2', '#ffdca3'], ground: '#dba765', road: '#5b4c50', wall: ['#fff6e3', '#c2502e'],
			light: ['#ffe9cf', '#b07a4a', 1.6], sun: ['#ffd79a', 3.1],
			hills: ['#c4643c', '#b1553a'], plants: 'desert',
		},
	},
	{
		name: 'Snow Peak', level: 'Hard', laps: 4,
		road: 6, wall: 10.5, grip: 5, rivals: 0.95, rivalNitro: true,
		ramps: [0.057, 0.333, 0.581, 0.842], rolls: [0.222],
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
		},
	},
];
