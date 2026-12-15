import * as THREE from "three";
import { brushedSteel, graphiteFinish, turnedSilver } from "./finishes";

const pi = Math.PI;

// Radius is the corner in plan view. A separate, much smaller rollover
// rounds the front and back edges without squaring off a thin cover.
function casing(width: number, height: number, depth: number, radius: number, edge: number) {
    const u = width / 2 - radius, v = height / 2 - radius, r = radius - edge;
    const shape = new THREE.Shape();
    shape.absarc(u, v, r, 0, pi / 2, false);
    shape.absarc(-u, v, r, pi / 2, pi, false);
    shape.absarc(-u, -v, r, pi, 1.5 * pi, false);
    shape.absarc(u, -v, r, 1.5 * pi, 2 * pi, false);
    shape.closePath();
    const half = depth / 2 - edge;
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 2 * half, bevelSize: edge, bevelThickness: edge, bevelSegments: 6, curveSegments: 12,
    });
    geo.translate(0, 0, -half);
    const { position, normal, uv } = geo.attributes;
    const n = new THREE.Vector3();
    // Smooth normals across the extrusion seams for continuous strip highlights.
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        const dx = x - THREE.MathUtils.clamp(x, -u, u);
        const dy = y - THREE.MathUtils.clamp(y, -v, v);
        const d = Math.hypot(dx, dy);
        const factor = Math.max(0, 1 - r / d);
        n.set(dx * factor, dy * factor, z - THREE.MathUtils.clamp(z, -half, half)).normalize();
        normal.setXYZ(i, n.x, n.y, n.z);
        // Wrap the grain onto the sidewalls and keep image faces planar.
        if (Math.abs(n.z) > .1) uv.setXY(i, .5 + x / width, .5 + y / height);
        else uv.setXY(i, .5 + (Math.abs(n.x) > .5 ? y : x) / width, .5 + z / depth);
    }
    return geo;
}

// The opening cuts all the way through the plug so its inner wall and
// polished bevel move in parallax with the case as it tilts.
function cylinderPlug() {
    const profile = new THREE.Shape();
    profile.absarc(0, 0, 34, 0, 2 * pi, false);
    const slot = new THREE.Path();
    slot.moveTo(-6, 26);
    for (const [x, y] of [[6,26],[6,13],[2,8],[2,3],[8,-3],[8,-11],[4,-15],
        [4,-26],[-7,-26],[-7,-12],[-4,-9],[-4,-6],[-10,0],[-10,12],[-6,16]]) {
        slot.lineTo(x, y);
    }
    slot.closePath();
    profile.holes.push(slot);
    const geo = new THREE.ExtrudeGeometry(profile, {
        depth: 8, bevelSize: 1, bevelThickness: 1.2, bevelSegments: 3, curveSegments: 64,
    });
    const { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
        uv.setXY(i, .5 + position.getX(i) / 70, .5 + position.getY(i) / 70);
    }
    return geo;
}

export function createLock() {
    const unit = new THREE.Group();
    unit.scale.setScalar(.005);
    const bodyY = -76;
    const metal = (color: number, roughness: number, metalness = .92) =>
        new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const titanium = metal(0xffffff, .36, .79);
    titanium.map = brushedSteel();
    const chrome = metal(0xe6ebf6, .165, .98);
    const nickel = metal(0xc7d0e0, .235);
    const gunmetal = metal(0x404a60, .29, .84);
    const gasket = metal(0x10131d, .5, .33);
    const graphite = metal(0x141b29, .27, .65);
    const black = new THREE.MeshBasicMaterial({ color: 0x050913 });
    const surround = new THREE.MeshBasicMaterial({ color: 0x98b4ee, toneMapped: false });
    const panel = new THREE.MeshStandardMaterial({
        map: graphiteFinish(), roughness: .4, metalness: .77, envMapIntensity: .8,
    });
    const face = new THREE.MeshStandardMaterial({
        map: turnedSilver(), metalness: .64, roughness: .34, envMapIntensity: 1.05,
    });

    function mesh(g: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number) {
        const part = new THREE.Mesh(g, mat);
        part.position.set(x, y, z);
        unit.add(part);
        return part;
    }
    function plate(mat: THREE.Material, w: number, h: number, depth: number, radius: number, edge: number, z: number) {
        mesh(casing(w, h, depth, radius, edge), mat, 0, bodyY, z);
    }
    function disc(mat: THREE.Material, radius: number, depth: number, x: number, y: number, z: number, segments = 96) {
        const g = new THREE.CylinderGeometry(radius, radius, depth, segments);
        const part = mesh(g, mat, x, y, z);
        part.rotation.x = pi / 2;
        return part;
    }
    function ring(mat: THREE.Material, radius: number, thickness: number, z: number, x = 0, y = bodyY) {
        return mesh(new THREE.TorusGeometry(radius, thickness, 14, 128), mat, x, y, z);
    }
    // Satin front and rear shells compress a narrow perimeter seal.
    plate(titanium, 290, 216, 29, 33, 8, -38);
    plate(gasket, 287, 213, 7, 32, 1.2, -21);
    plate(titanium, 290, 216, 64, 33, 5, 13);
    plate(chrome, 287, 213, 7, 31, 2.9, 44);
    plate(graphite, 281, 207, 5, 29, 2, 47);
    plate(nickel, 275, 201, 4, 27, 1.7, 48.5);
    plate(panel, 268, 194, 10, 24, 3.7, 52.5);

    // Seamless swept shackle. Short straight legs seat inside stepped collars.
    const spine = new THREE.CurvePath<THREE.Vector3>();
    const point = (x: number, y: number) => new THREE.Vector3(x, y, -1);
    const bend = 83 * .55228475;
    spine.add(new THREE.LineCurve3(point(-83, 27), point(-83, 97)));
    spine.add(new THREE.CubicBezierCurve3(point(-83, 97), point(-83, 97 + bend), point(-bend, 180), point(0, 180)));
    spine.add(new THREE.CubicBezierCurve3(point(0, 180), point(bend, 180), point(83, 97 + bend), point(83, 97)));
    spine.add(new THREE.LineCurve3(point(83, 97), point(83, 27)));
    mesh(new THREE.TubeGeometry(spine, 128, 21, 64, false), chrome, 0, 0, 0);
    for (const sign of [-1, 1]) {
        const x = 83 * sign;
        mesh(new THREE.CylinderGeometry(28, 31, 3, 80), gasket, x, 33, -1);
        mesh(new THREE.CylinderGeometry(26, 28, 5, 80), nickel, x, 37, -1);
        mesh(new THREE.CylinderGeometry(24, 25, 3, 80), graphite, x, 40, -1);
        ring(gunmetal, 22.8, 1.65, -1, x, 41).rotation.x = pi / 2;
        // Countersunk fasteners with hex sockets.
        for (const y of [bodyY - 76, bodyY + 76]) {
            const cx = sign * 113;
            disc(black, 7.6, 1, cx, y, 57.5, 40);
            disc(nickel, 6.2, 1.7, cx, y, 58.4, 40);
            ring(chrome, 5.8, .6, 59.2, cx, y);
            disc(black, 3.2, .32, cx, y, 59.3, 6).rotation.y = y * .03;
        }
    }

    // A separate bezel and sleeve leave the fine clearance line around the plug.
    disc(graphite, 60, 6, 0, bodyY, 59);
    ring(gunmetal, 59, 1.35, 61);
    ring(surround, 56.6, 1, 62.3);
    disc(nickel, 54, 4, 0, bodyY, 62);
    ring(chrome, 52, 2.3, 64);
    disc(face, 50, 2.6, 0, bodyY, 65, 128);
    ring(nickel, 48.6, .75, 66.5);
    disc(black, 37.8, .5, 0, bodyY, 66.4, 128);
    ring(chrome, 38.4, 1.15, 66);
    mesh(cylinderPlug(), [face, gunmetal], 0, bodyY, 59);

    // One continuous motion per typing burst, independent of the characters entered.
    let phase = 0;
    return {
        unit,
        select: null,
        pose(activity: number, dt: number) {
            phase = activity ? phase + dt * 7 : 0;
            const sway = Math.sin(phase) * activity;
            unit.rotation.set(
                .235 - .055 * activity + .027 * sway,
                -.49 + .19 * activity + .065 * sway,
                .256 - .10 * activity + .032 * sway,
                "ZXY",
            );
            surround.color.setRGB(.26 + activity * .24, .4 + activity * .22, .76 + activity * .24);
        },
    };
}
