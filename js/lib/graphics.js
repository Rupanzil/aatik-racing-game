// Shortcuts for making 3D things, shared by everything that draws.

function createGraphics(THREE) {
	const lambert = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });

	function canvasTexture(width, height, draw) {
		const image = document.createElement('canvas');
		image.width = width;
		image.height = height;
		draw(image.getContext('2d'), width, height);
		const texture = new THREE.CanvasTexture(image);
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.anisotropy = 8;
		return texture;
	}

	function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		parent.add(mesh);
		return mesh;
	}

	// Many copies of one shape, drawn in one go.
	// colorAt(i) picks the colour of each copy.
	function addCopies(parent, shape, matrices, colorAt) {
		const mesh = new THREE.InstancedMesh(shape, lambert('#ffffff'), matrices.length);
		const color = new THREE.Color();
		matrices.forEach((matrix, i) => {
			mesh.setMatrixAt(i, matrix);
			mesh.setColorAt(i, color.set(colorAt(i)));
		});
		parent.add(mesh);
		return mesh;
	}

	// Frees everything inside a group from the graphics card.
	function dispose(group) {
		group.traverse((thing) => {
			thing.geometry?.dispose();
			for (const material of [thing.material || []].flat()) {
				material.map?.dispose();
				material.normalMap?.dispose();
				material.dispose();
			}
			if (thing.isInstancedMesh) thing.dispose();
		});
	}

	return { THREE, lambert, canvasTexture, addMesh, addCopies, dispose };
}
