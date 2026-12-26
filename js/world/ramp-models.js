// Draws the ramps from js/game/ramps.js.

function addRampModels(kit, track) {
	for (const ramp of track.ramps) addRampModel(kit, track, ramp);
}

function addRampModel(kit, track, ramp) {
	const group = new kit.THREE.Group();
	group.position.set(ramp.x, 0, ramp.z);
	group.rotation.y = Math.atan2(ramp.tx, ramp.tz);
	kit.group.add(group);
	addRampBlock(kit, group, ramp);
	addRampTop(kit, group, ramp);
	addRampArrows(kit, group, ramp);
	layOnRoad(group, track, ramp);
}

// Bends a flat model so it follows the road underneath.
function layOnRoad(group, track, ramp) {
	group.updateMatrixWorld();
	for (const mesh of group.children) {
		const corners = mesh.geometry.attributes.position;
		for (let i = 0; i < corners.count; i++) {
			const across = corners.getX(i);
			const along = corners.getZ(i) + mesh.position.z;
			const x = ramp.x + ramp.tz * across + ramp.tx * along;
			const z = ramp.z - ramp.tx * across + ramp.tz * along;
			const sample = ramp.sample - Math.round((ramp.length - along) / track.step);
			corners.setY(i, corners.getY(i) + track.heightAt(sample, x, z));
		}
		mesh.geometry.computeVertexNormals();
		mesh.geometry.computeBoundingSphere();
	}
}

// How much higher the surface is at one side, because the ramp leans over.
const rampLift = (ramp, x, along) => x * Math.tan(rampLean(ramp, along));

function addRampBlock({ THREE, lambert, addMesh }, group, ramp) {
	const { rampWidth } = JUMPING;
	const { length } = ramp;
	const outline = new THREE.Shape();
	outline.moveTo(0, 0);
	for (let i = 1; i <= 12; i++) outline.lineTo((i / 12) * length, rampHeight(ramp, (i / 12) * length));
	outline.lineTo(length, 0);
	const block = new THREE.ExtrudeGeometry(outline, { depth: rampWidth, bevelEnabled: false });
	block.translate(0, 0, -rampWidth / 2).rotateY(-Math.PI / 2);
	const corners = block.attributes.position;
	for (let i = 0; i < corners.count; i++) {
		if (corners.getY(i) > 0.01) corners.setY(i, corners.getY(i) + rampLift(ramp, corners.getX(i), corners.getZ(i)));
	}
	block.computeVertexNormals();
	addMesh(group, block, [lambert(ramp.twist ? '#5b1f9e' : '#d8382e'), lambert('#2b3042')], 0, 0.02, 0);
}

function addRampTop(kit, group, ramp) {
	const { THREE, addMesh } = kit;
	const { length } = ramp;
	const top = new THREE.PlaneGeometry(JUMPING.rampWidth, length, 8, 16);
	const position = top.attributes.position;
	for (let i = 0; i < position.count; i++) {
		const along = position.getY(i) + length / 2;
		const x = -position.getX(i);
		position.setXYZ(i, x, rampHeight(ramp, along) + rampLift(ramp, x, along) + 0.05, along);
	}
	top.computeVertexNormals();
	addMesh(group, top, new THREE.MeshLambertMaterial({ map: rampSurface(kit, ramp) }));
}

// Arrows painted on the road leading up to it
function addRampArrows({ THREE, lambert, addMesh }, group, ramp) {
	const arrow = new THREE.Shape([[0, 1], [1.5, -0.2], [1.5, -1], [0, 0.2], [-1.5, -1], [-1.5, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
	for (const z of [-4, -7.5, -11]) {
		const mark = addMesh(group, new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(Math.PI), lambert(ramp.twist ? ramp.color : '#ffc72e'), 0, 0.07, z);
		mark.castShadow = false;
	}
}

const rampSurface = ({ canvasTexture }, ramp) => canvasTexture(256, 512, (ctx, w, h) => {
	ctx.fillStyle = ramp.color;
	ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = '#1c2436';
	ctx.fillRect(0, 0, 14, h);
	ctx.fillRect(w - 14, 0, 14, h);
	if (ramp.twist) {
		// A big curling arrow: this one spins you.
		ctx.strokeStyle = '#fff6e3';
		ctx.lineWidth = 26;
		ctx.beginPath();
		ctx.ellipse(w / 2, h * 0.5, w * 0.27, h * 0.2, 0, Math.PI * 0.75, Math.PI * 2.3);
		ctx.stroke();
		ctx.fillStyle = '#fff6e3';
		ctx.beginPath();
		for (const [px, py] of [[0.52, 0.66], [0.8, 0.57], [0.73, 0.76]]) ctx.lineTo(w * px, h * py);
		ctx.fill();
		return;
	}
	for (let y = 40; y < h; y += 118) {
		ctx.beginPath();
		for (const [px, py] of [[0.5, 0], [0.85, 60], [0.85, 100], [0.5, 40], [0.15, 100], [0.15, 60]]) ctx.lineTo(w * px, y + py);
		ctx.fill();
	}
});
