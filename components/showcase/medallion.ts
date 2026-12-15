import * as THREE from "three";
import { LOGO_PATHS } from "@/lib/sdcard/design";
import { rng } from "@/lib/sdcard/util";

const tau = 2 * Math.PI;
const faceZ = .076;
const logoScale = .019;

// Silver field with recessed lettering, a chapter ring and translucent blue enamel.
function struckFace(reverse: boolean) {
    const canvas = document.createElement("canvas");
    const radius = 640;
    canvas.width = canvas.height = radius * 2;
    const ctx = canvas.getContext("2d")!;
    ctx.translate(radius, radius);
    ctx.scale(radius, radius);
    const circle = (r: number) => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, tau);
    };

    const silver = ctx.createConicGradient(-.4, 0, 0);
    for (let i = 0; i <= 2; i++) {
        silver.addColorStop(.5 * i, "#8893ae");
        if (i === 2) break;
        silver.addColorStop(.5 * i + .12, "#e7ecfa");
        silver.addColorStop(.5 * i + .25, "#bcc7dd");
        silver.addColorStop(.5 * i + .34, "#fcfdff");
    }
    ctx.fillStyle = silver;
    ctx.fillRect(-1, -1, 2, 2);
    const random = rng(47);
    ctx.lineWidth = .0015;
    for (let i = 0; i < 150; i++) {
        ctx.strokeStyle = random() > .5 ? "#ffffff33" : "#18265225";
        circle(.712 + i * .0016);
        ctx.stroke();
    }

    // Leave space for the name above and three small glints below.
    for (let i = 0; i < 120; i++) {
        const angle = tau * i / 120;
        const fromTop = Math.min(angle, tau - angle);
        if (fromTop < 1.13 || fromTop > Math.PI - .46) continue;
        ctx.save();
        ctx.rotate(angle);
        const major = i % 5 === 0;
        ctx.lineWidth = major ? .016 : .007;
        ctx.strokeStyle = major ? "#2e395a" : "#576689";
        ctx.beginPath();
        ctx.moveTo(0, -.886);
        ctx.lineTo(0, major ? -.77 : -.823);
        ctx.stroke();
        ctx.restore();
    }

    const name = "PHYSICAL LAB";
    ctx.textAlign = "center";
    ctx.font = "bold 94px Arial, sans-serif";
    for (let i = 0; i < name.length; i++) {
        ctx.save();
        ctx.rotate((i - (name.length - 1) / 2) * .17);
        ctx.scale(1 / radius, 1 / radius);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(name[i], 0, -493);
        ctx.fillStyle = "#1a2545";
        ctx.fillText(name[i], 0, -497);
        ctx.restore();
    }
    for (const n of [-1, 0, 1]) {
        ctx.save();
        ctx.rotate(n * .222);
        ctx.translate(0, .832);
        const scale = n === 0 ? .088 : .054;
        ctx.scale(scale, scale);
        ctx.fillStyle = "#1c2b56";
        ctx.fill(new Path2D("M0 -1 Q.14 -.14 1 0 Q.14 .14 0 1 Q-.14 .14 -1 0 Q-.14 -.14 0 -1"));
        ctx.restore();
    }
    ctx.lineWidth = .006;
    ctx.strokeStyle = "#4a5679";
    for (const r of [.735, .925]) {
        circle(r);
        ctx.stroke();
    }
    const blue = ctx.createRadialGradient(-.16, -.24, 0, -.05, -.06, .78);
    blue.addColorStop(0, "#859cff");
    blue.addColorStop(.42, "#445fd8");
    blue.addColorStop(.84, "#243d99");
    blue.addColorStop(1, "#07113b");
    circle(.708);
    ctx.fillStyle = blue;
    ctx.fill();
    ctx.clip();

    // Engine-turned rosettes beneath the enamel.
    ctx.lineWidth = .0035;
    ctx.strokeStyle = "#c1dcff50";
    for (let i = 0; i < 108; i++) {
        ctx.rotate(tau / 108);
        ctx.beginPath();
        ctx.ellipse(0, -.386, .116, .325, .23, 0, tau);
        ctx.stroke();
    }
    if (!reverse) {
        ctx.scale(logoScale, logoScale);
        ctx.translate(-24, -24);
        ctx.fillStyle = "#0c173c";
        ctx.shadowColor = "#050c2c";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 18;
        for (const d of LOGO_PATHS) ctx.fill(new Path2D(d));
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
        map, metalness: .43, roughness: .43, emissive: 0xffffff,
        emissiveMap: map, emissiveIntensity: .14,
    });
}

// Sample the two SVG letters at even intervals. The P has an interior contour.
function monogram() {
    const contours = LOGO_PATHS.map(d => d.split(/(?=M)/).map(segment => {
        const curve = document.createElementNS("http://www.w3.org/2000/svg", "path");
        curve.setAttribute("d", segment);
        const length = curve.getTotalLength();
        const samples = Math.ceil(length * 1.6);
        return Array.from({ length: samples }, (_, i) => {
            const p = curve.getPointAtLength(i * length / samples);
            return new THREE.Vector2((p.x - 24) * logoScale, (24 - p.y) * logoScale);
        });
    }));
    const letters = contours.map(([outside, ...holes]) => {
        const shape = new THREE.Shape(outside);
        shape.holes = holes.map(hole => new THREE.Path(hole));
        return shape;
    });
    const stamp = new THREE.ExtrudeGeometry(letters, {
        depth: .033, bevelSize: .009, bevelThickness: .012, bevelSegments: 3,
    });
    return stamp.translate(0, 0, faceZ + .012);
}

// The reverse is struck with a faceted four-point star and two laurel branches.
function wreath() {
    const vertices: number[] = [];
    const facet = (ring: number[][], peak: number[]) => {
        for (let i = 0; i < ring.length; i++) {
            vertices.push(...peak, ...ring[i], ...ring[(i + 1) % ring.length]);
        }
    };
    facet(Array.from({ length: 8 }, (_, i) => {
        const angle = tau * i / 8;
        const r = i % 2 ? .126 : .39;
        return [Math.cos(angle) * r * .84, Math.sin(angle) * r + .06, faceZ + .007];
    }), [0, .06, faceZ + .073]);

    for (const side of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
            const angle = .025 + .22 * i;
            for (const lean of [-1, 1]) {
                const tip = angle + lean * .44;
                const leaf = (u: number, v: number, h = 0) => [
                    side * (.517 * Math.sin(angle) + u * Math.cos(tip) - v * Math.sin(tip)),
                    -.517 * Math.cos(angle) + u * Math.sin(tip) + v * Math.cos(tip),
                    faceZ + .003 + h,
                ];
                const outline = [leaf(0, 0), leaf(.074, -.037), leaf(.133, -.028),
                    leaf(.18, 0), leaf(.133, .028), leaf(.074, .037)];
                facet(side === 1 ? outline : outline.reverse(), leaf(.088, 0, .033));
            }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    return geometry;
}

function milledEdge() {
    // Four samples per reed give each groove a flat crest and two sloping shoulders.
    const reeds = 148;
    const band = new THREE.CylinderGeometry(1, 1, .104, reeds * 4, 1, true);
    const p = band.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const radius = i % (reeds * 4 + 1) % 4 < 2 ? 1 : .979;
        p.setXYZ(i, p.getX(i) * radius, p.getY(i), p.getZ(i) * radius);
    }
    const facets = band.toNonIndexed();
    facets.computeVertexNormals();
    return facets.rotateX(Math.PI / 2);
}

export function createMedallion(): THREE.Group {
    const medal = new THREE.Group();
    const mirror = new THREE.MeshStandardMaterial({ color: 0xe1e9ff, metalness: .94, roughness: .19 });
    const satin = new THREE.MeshStandardMaterial({ color: 0xf3f6ff, metalness: .56, roughness: .36 });
    medal.add(new THREE.Mesh(milledEdge(), mirror));

    // Turned collars bridge the reeded edge, flat silver field and enamel inset.
    const collar = (...profile: [number, number][]) => new THREE.LatheGeometry(
        profile.map(([r, z]) => new THREE.Vector2(r, z)), 160,
    ).rotateX(Math.PI / 2);
    const rim = collar([.975, .052], [1, .052], [1, .073], [.997, .078], [.976, .099],
        [.97, .101], [.954, .101], [.947, .097], [.936, .074]);
    const bezel = collar([.727, .075], [.713, .093], [.7, .093], [.686, .075]);
    const field = new THREE.CircleGeometry(.962, 160).translate(0, 0, faceZ);
    const { position, uv } = field.attributes;
    for (let i = 0; i < position.count; i++) {
        uv.setXY(i, .5 + position.getX(i) / 2, .5 + position.getY(i) / 2);
    }
    for (const reverse of [false, true]) {
        const side = new THREE.Group();
        side.rotation.y = reverse ? Math.PI : 0;
        side.add(
            new THREE.Mesh(rim, mirror),
            new THREE.Mesh(bezel, mirror),
            new THREE.Mesh(field, struckFace(reverse)),
            reverse ? new THREE.Mesh(wreath(), satin) : new THREE.Mesh(monogram(), [satin, mirror]),
        );
        medal.add(side);
    }
    return medal;
}
