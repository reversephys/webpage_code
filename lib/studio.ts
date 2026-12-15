import * as THREE from "three";

export function studio(renderer: THREE.WebGLRenderer) {
    const room = new THREE.Scene();
    room.background = new THREE.Color(0x171c28);
    const panel = (x: number, y: number, z: number, w: number, h: number, intensity: number, color = 0xffffff) => {
        const light = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) }),
        );
        light.position.set(x, y, z);
        light.lookAt(0, 0, 0);
        room.add(light);
    };
    // Large diffusers for the satin face, narrow strips for the cut edges.
    panel(-4, 9, -6, 10, 9, 2.35);
    panel(6, 8, -4, 2.7, 12, 3.5, 0xe2eaff);
    panel(-9, 1, 3, 3, 11, 5.5, 0xd4e4ff);
    panel(9, -.8, 2, 2, 13, 6);
    panel(0, -6, 6, 14, 3, 2, 0xc7d3fa);
    panel(-1, 0, 10, 7, 7, .65);
    panel(-2, -3, -9, 12, 2, 3, 0xaabaff);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(room, .02);
    pmrem.dispose();
    disposeMeshes(room);
    return environment;
}

export function disposeMeshes(root: THREE.Object3D) {
    const materials = new Set<THREE.Material>();
    root.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        if (object instanceof THREE.InstancedMesh) object.dispose();
        object.geometry.dispose();
        for (const material of [object.material].flat()) materials.add(material);
    });
    materials.forEach(material => {
        if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
        material.dispose();
    });
}
