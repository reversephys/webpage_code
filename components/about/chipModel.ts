import * as THREE from "three";
import { LOGO_PATHS } from "@/lib/sdcard/design";
import { rng } from "@/lib/sdcard/util";
import { paintDie, paintSubstrate } from "./chipTextures";

type Material = THREE.MeshStandardMaterial;
type Point = [number, number];

function texture(canvas: HTMLCanvasElement) {
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
}

// A satin finish with a very fine directional grain, laser-etched lab mark
// and a small, recessed pin-one indicator.
function brushedLid() {
    const n = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext("2d")!;
    const random = rng(5288);
    const data = ctx.createImageData(n, n);
    for (let y = 0; y < n; y++) {
        const grain = (random() - .5) * 13;
        let streak = 0;
        for (let x = 0; x < n; x++) {
            const i = (y * n + x) * 4;
            streak = streak * .96 + (random() - .5) * 4;
            const v = 211 + grain + streak + (random() - .5) * 16;
            data.data[i] = v;
            data.data[i + 1] = v + 4;
            data.data[i + 2] = v + 10;
            data.data[i + 3] = 255;
        }
    }
    ctx.putImageData(data, 0, 0);
    const stripe = ctx.createLinearGradient(0, .2 * n, n, n * .75);
    stripe.addColorStop(0, "#45506966");
    stripe.addColorStop(.27, "#f2f5ff33");
    stripe.addColorStop(.43, "#ffffff90");
    stripe.addColorStop(.63, "#c2cbe744");
    stripe.addColorStop(1, "#34406588");
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, n, n);
    const paths = LOGO_PATHS.map(path => new Path2D(path));
    function mark(offset: number, color: string) {
        ctx.save();
        ctx.translate(n / 2 - 228, n / 2 - 228 + offset);
        ctx.scale(9.5, 9.5);
        ctx.fillStyle = color;
        for (const p of paths) ctx.fill(p);
        ctx.restore();
    }
    mark(5, "#ffffff");
    mark(-4, "#101627");
    mark(0, "#475265");
    ctx.fillStyle = "#313b52";
    ctx.beginPath();
    ctx.arc(86, n - 86, 16, 0, Math.PI * 2);
    ctx.fill();
    return texture(canvas);
}

function finish(color: number, metalness: number, roughness: number, map?: THREE.Texture) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness, map: map ?? null });
}

// One quadrant, repeated around the origin. The heat spreader has milled
// reliefs along its rim, a raised centre and narrow, polished bevels.
function contour(side: number, cut: number, notched = false) {
    const r = side / 2;
    const edge: Point[] = [[-r + cut, -r]];
    if (notched) {
        for (const x of [-10, 10]) {
            edge.push([x - 2.72, -r], [x - 2.15, -r + .57], [x - 2.15, -r + 1.75],
                [x - 1.6, -r + 2.3], [x + 1.6, -r + 2.3], [x + 2.15, -r + 1.75],
                [x + 2.15, -r + .57], [x + 2.72, -r]);
        }
    }
    edge.push([r - cut, -r]);
    const outline = new THREE.Shape();
    for (let i = 0; i < 4; i++) {
        for (const point of edge) {
            let [x, y] = point;
            for (let j = 0; j < i; j++) [x, y] = [-y, x];
            if (i === 0 && point === edge[0]) outline.moveTo(x, y);
            else outline.lineTo(x, y);
        }
    }
    outline.closePath();
    return outline;
}

// Local coordinates follow the package. Its faces are XY planes and all
// components move along the same Z axis as the package opens and closes.
function slab(parent: THREE.Group, side: number, cut: number, z: number, height: number, bevel: number,
              top: Material, edge = top, notched = false) {
    const geometry = new THREE.ExtrudeGeometry(contour(side, cut, notched), {
        depth: height - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
        bevelOffset: -bevel, bevelSegments: 3,
    });
    if (top.map) {
        const { position, uv } = geometry.attributes;
        for (let i = 0; i < position.count; i++) {
            uv.setXY(i, position.getX(i) / side + .5, position.getY(i) / side + .5);
        }
    }
    const mesh = new THREE.Mesh(geometry, [top, edge]);
    mesh.position.z = z + bevel;
    parent.add(mesh);
    return mesh;
}

function repeat(parent: THREE.Group, shape: THREE.BufferGeometry, material: Material, points: THREE.Matrix4[]) {
    const items = new THREE.InstancedMesh(shape, material, points.length);
    points.forEach((matrix, i) => items.setMatrixAt(i, matrix));
    parent.add(items);
}

function underside(board: THREE.Group, silver: Material) {
    const balls: THREE.Matrix4[] = [];
    for (let i = -12; i <= 12; i++) {
        for (let j = -12; j <= 12; j++) {
            if (Math.abs(i) + Math.abs(j) > 23 || Math.max(Math.abs(i), Math.abs(j)) < 5) continue;
            balls.push(new THREE.Matrix4().makeTranslation(i * 1.84, j * 1.84, -2.06));
        }
    }
    repeat(board, new THREE.SphereGeometry(.74, 10, 7), silver, balls);
}

// Ceramic passives with two separate metal terminals. Each material is
// drawn as a single batch, including the mirrored rows on the other sides.
function passives(board: THREE.Group, metal: Material) {
    const ends: THREE.Matrix4[] = [], bodies: THREE.Matrix4[] = [];
    for (let edge = 0; edge < 4; edge++) {
        const a = edge * Math.PI / 2;
        const part = (x: number, y: number, z: number) =>
            new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
        for (const row of [0, 1]) {
            for (let j = -8; j <= 8; j++) {
                if (j === 0 || (row && Math.abs(j) > 3) || (!row && Math.abs(j) === 4)) continue;
                const x = 2.37 * j;
                const y = 21.94 - row * 1.38;
                bodies.push(part(x, y, .37));
                ends.push(part(x - .68, y, .37), part(x + .68, y, .37));
            }
        }
    }
    repeat(board, new THREE.BoxGeometry(1.14, .9, .63), finish(0x373e52, .3, .43), bodies);
    repeat(board, new THREE.BoxGeometry(.35, .96, .73), metal, ends);
}

export function createPackage(environment: THREE.Texture) {
    const base = new THREE.Group(), die = new THREE.Group(), lid = new THREE.Group();
    const nickel = finish(0xe0e6ef, .94, .205);
    const darkEdge = finish(0x424c64, .82, .29);
    const gasket = finish(0x111421, .25, .55);
    const laminate = finish(0x19263e, .51, .34);

    // Graphite laminate, buried foils, solder mask and components.
    slab(base, 47.8, 1.6, -1.94, .51, .13, laminate);
    slab(base, 47.9, 1.6, -1.43, .15, .04, nickel);
    slab(base, 48, 1.6, -1.28, .7, .06, darkEdge);
    slab(base, 48, 1.6, -.58, .1, .02, nickel);
    const board = finish(0xffffff, .15, .51, texture(paintSubstrate()));
    board.envMap = environment;
    board.envMapIntensity = .56;
    slab(base, 48, 1.6, -.48, .48, .12, board, laminate);
    underside(base, nickel);
    passives(base, nickel);

    // Thin interposer and backlit silicon. A small amount of emission keeps
    // the floorplan readable when the main softbox reflects away from it.
    const silicon = texture(paintDie());
    const surface = finish(0xffffff, .22, .25, silicon);
    surface.emissiveMap = silicon;
    surface.emissive.setHex(0x515d9a);
    surface.envMap = environment;
    surface.envMapIntensity = .32;
    slab(die, 25.7, .62, 0, .5, .1, darkEdge);
    slab(die, 25.8, .62, .5, .32, .07, nickel);
    slab(die, 25.3, .48, .82, .32, .09, gasket);
    slab(die, 24.9, .42, 1.14, .56, .11, surface, finish(0x869aea, .74, .16));

    // Machined top, stepped skirt, dark seam and chamfered shoulder.
    const satin = finish(0xd3d9e4, .72, .35);
    slab(lid, 39.7, 2.1, 0, .37, .1, gasket, darkEdge, true);
    slab(lid, 40, 2.1, .37, 1.07, .24, satin, nickel, true);
    slab(lid, 34.7, 2.2, 1.44, .18, .06, darkEdge);
    slab(lid, 34.2, 2.05, 1.62, 1.68, .52, satin, nickel);
    slab(lid, 33, 1.95, 3.3, .36, .16, finish(0xffffff, .65, .37, brushedLid()), nickel);
    return { base, die, lid };
}
