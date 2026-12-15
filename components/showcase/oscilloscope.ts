import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const tau = Math.PI * 2;
const metal = (color: number, metalness = .65, roughness = .36) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });

function coating(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return { texture, ink: canvas.getContext("2d")! };
}

// The phosphor and its dim, defocused halo are painted separately from the glass.
function traceDisplay() {
    const { texture, ink } = coating(1000, 560);
    const screen = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    function paint(mode: number) {
        const tint = ink.createRadialGradient(495, 290, 35, 500, 265, 570);
        tint.addColorStop(0, "#132747");
        tint.addColorStop(1, "#030815");
        ink.fillStyle = tint;
        ink.fillRect(0, 0, 1000, 560);
        ink.font = 'bold 24px monospace';
        ink.fillStyle = "#9dd9ff";
        ink.fillText("CH1   1.00 V", 22, 42);
        ink.fillStyle = "#c2b6ff";
        ink.fillText("CH2   2.00 V", 235, 42);
        ink.fillStyle = "#d5def2";
        ink.fillText("500 µs", 856, 42);
        ink.strokeStyle = "#6281ae8c";
        ink.lineWidth = 1.7;
        ink.beginPath();
        for (let x = 20; x <= 980; x += 60) {
            ink.moveTo(x, 68);
            ink.lineTo(x, 516);
        }
        for (let y = 68; y <= 516; y += 56) {
            ink.moveTo(20, y);
            ink.lineTo(980, y);
        }
        ink.stroke();
        ink.strokeStyle = "#99b4de";
        ink.beginPath();
        for (let x = 20; x <= 980; x += 12) {
            ink.moveTo(x, 287);
            ink.lineTo(x, 297);
        }
        for (let y = 68; y <= 516; y += 8) {
            ink.moveTo(496, y);
            ink.lineTo(504, y);
        }
        ink.stroke();
        ink.lineJoin = "round";
        for (const channel of [1, 0]) {
            const path = new Path2D();
            const color = channel ? "#ac98ff" : "#65dcff";
            for (let x = 20; x <= 980; x++) {
                const phase = (x - 20) * tau / 352 + channel * 1.15;
                const sin = Math.sin(phase);
                const wave = mode === 0 ? sin : mode === 1 ? Math.tanh(sin * 17) :
                    Math.sin(phase * 3) * (.6 + .4 * Math.cos(phase * .8));
                const y = 244 + channel * 111 - wave * (channel ? 74 : 118);
                path.lineTo(x, y);
            }
            ink.shadowColor = color;
            ink.shadowBlur = 21;
            ink.strokeStyle = color;
            ink.lineWidth = 8;
            ink.stroke(path);
            ink.shadowBlur = 8;
            ink.strokeStyle = "#eff7ff";
            ink.lineWidth = 2.8;
            ink.stroke(path);
            ink.shadowBlur = 0;
        }
        const reflection = ink.createLinearGradient(200, 0, 500, 530);
        reflection.addColorStop(0, "#a1c4ff20");
        reflection.addColorStop(.53, "#dce8ff08");
        reflection.addColorStop(.54, "#dce8ff00");
        ink.fillStyle = reflection;
        ink.fillRect(0, 0, 1000, 560);
        texture.needsUpdate = true;
    }
    paint(0);
    return { screen, paint };
}

// Panel coordinates are in centimetres at 1:10 scale. The front surface is z = 0.
function silkScreen() {
    const { texture, ink } = coating(1520, 800);
    ink.translate(760, 400);
    ink.scale(400, -400);
    function text(value: string, x: number, y: number, size = .05) {
        ink.save();
        ink.translate(x, y);
        ink.scale(.001, -.001);
        ink.font = `bold ${size * 1000}px Arial`;
        ink.fillStyle = "#152033";
        ink.textAlign = "center";
        ink.fillText(value, 0, 0);
        ink.restore();
    }
    text("DIGITAL OSCILLOSCOPE", -.601, .79, .053);
    text("TRIGGER", 1.399, .764, .055);
    text("TIME", .937, .017);
    text("SCALE", 1.483, .017);
    text("CH 1", .937, -.492);
    text("CH 2", 1.483, -.492);
    text("RUN", .91, .77, .045);
    ink.lineWidth = .004;
    ink.strokeStyle = "#25314a78";
    ink.beginPath();
    ink.moveTo(.623, .855);
    ink.lineTo(.623, -.855);
    ink.moveTo(.74, -.408);
    ink.lineTo(1.7, -.408);
    ink.stroke();
    for (const [x, y, radius] of [[1.4, .438, .26], [.937, -.196, .162], [1.483, -.196, .162]]) {
        ink.beginPath();
        for (let i = -14; i <= 14; i++) {
            const a = .194 * i;
            const tick = (r: number) => [x + Math.sin(a) * r, y + Math.cos(a) * r] as const;
            ink.moveTo(...tick(radius));
            ink.lineTo(...tick(radius + (i % 7 ? .022 : .048)));
        }
        ink.stroke();
    }
    return new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
}

export function createScope() {
    const unit = new THREE.Group();
    const body = new THREE.Group();
    unit.add(body);
    body.position.z = .54;
    const pale = metal(0xc8cfd9, .38, .4);
    const shell = metal(0x8993a2, .54, .44);
    const black = metal(0x161a24, .26, .44);
    const charcoal = metal(0x303845, .32);
    const inset = metal(0x070910, .06);
    const steel = metal(0xc5d0e4, .89, .19);
    const blue = metal(0x768fff, .44, .33);
    const ivory = metal(0xe3e7f2, .19);
    const lit = new THREE.MeshBasicMaterial({ color: 0x86e0ff, toneMapped: false });
    const { screen, paint } = traceDisplay();
    function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
        const part = new THREE.Mesh(geo, mat);
        part.position.set(x, y, z);
        body.add(part);
        return part;
    }
    function box(mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, radius: number) {
        return mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat, x, y, z);
    }
    const cylinder = (mat: THREE.Material, x: number, y: number, z: number, r: number, d: number, sides = 48) =>
        mesh(new THREE.CylinderGeometry(r, r, d, sides).rotateX(Math.PI / 2), mat, x, y, z);
    // Rolled enclosure, charcoal joint, removable faceplate and feet.
    box(black, 0, 0, -1.07, 3.775, 1.979, .16, .077);
    box(shell, 0, 0, -.627, 3.79, 1.99, .91, .125);
    box(black, 0, 0, -.144, 3.78, 1.968, .126, .061);
    box(pale, 0, 0, -.07, 3.8, 2, .14, .07);
    mesh(new THREE.PlaneGeometry(3.8, 2), silkScreen(), 0, 0, .001);
    for (const x of [-1.47, 1.47]) box(black, x, -1.02, -.535, .41, .115, .81, .045);
    const vents = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .52, .023), black, 24);
    for (let i = 0; i < 24; i++) {
        vents.setMatrixAt(i, new THREE.Matrix4().makeTranslation(1.891, i % 2 ? .325 : -.325, -.305 - Math.floor(i / 2) * .059));
    }
    body.add(vents);
    // Recessed glass, a machined inner bezel and a row of soft keys.
    box(charcoal, -.601, .033, .027, 2.345, 1.373, .082, .04);
    box(inset, -.601, .033, .069, 2.292, 1.315, .045, .022);
    mesh(new THREE.PlaneGeometry(2.18, 1.214), screen, -.601, .033, .093);
    cylinder(charcoal, -1.618, -.806, .013, .094, .056);
    mesh(new THREE.TorusGeometry(.047, .007, 8, 36), lit, -1.618, -.806, .044);
    for (let i = 0; i < 6; i++) {
        const x = -1.24 + i * .327;
        box(charcoal, x, -.8, .02, .257, .124, .044, .021);
        box(i === 5 ? blue : ivory, x, -.795, .047, .236, .106, .079, .027);
    }
    function dial(x: number, y: number, r: number, angle: number) {
        cylinder(black, x, y, .007, r * 1.09, .034);
        cylinder(steel, x, y, .033, r * 1.02, .031);
        const wheel = new THREE.CylinderGeometry(r, r, r * .88, 132, 1, true);
        const position = wheel.attributes.position;
        for (let i = 0; i < position.count; i++) {
            if (i % 133 % 3 === 0) position.setXYZ(i, .93 * position.getX(i), position.getY(i), .93 * position.getZ(i));
        }
        const grip = wheel.toNonIndexed().rotateX(Math.PI / 2);
        grip.computeVertexNormals();
        mesh(grip, charcoal, x, y, .045 + .44 * r);
        const z = .045 + r * .88;
        cylinder(black, x, y, z, r * .975, .019);
        cylinder(charcoal, x, y, z + .009, r * .886, .014);
        const needle = box(ivory, x, y, z + .019, .012, r * .38, .006, .002);
        needle.geometry.translate(0, r * .653, 0);
        needle.rotation.z = angle;
        return needle;
    }
    const needle = dial(1.4, .438, .213, .5);
    dial(.937, -.196, .131, -.45);
    dial(1.483, -.196, .131, 1.02);
    for (const y of [.596, .404, .212]) {
        box(black, .897, y, .018, .26, .149, .05, .024);
        box(y > .5 ? blue : charcoal, .897, y, .055, .227, .123, .079, .022);
        box(y > .5 ? lit : shell, .9, y, .096, .081, .015, .006, .002);
    }
    for (const x of [.937, 1.483]) {
        cylinder(black, x, -.708, .007, .173, .037);
        cylinder(steel, x, -.708, .045, .165, .06, 6);
        cylinder(black, x, -.708, .09, .12, .06);
        cylinder(steel, x, -.708, .149, .109, .168);
        cylinder(inset, x, -.708, .235, .092, .008);
        cylinder(ivory, x, -.708, .24, .066, .007);
        cylinder(black, x, -.708, .246, .027, .007);
        mesh(new THREE.TorusGeometry(.105, .009, 8, 48), steel, x, -.708, .235);
    }
    function select(mode: number) {
        needle.rotation.z = .5 - mode * 1.13;
        paint(mode);
    }
    return { unit, select };
}
