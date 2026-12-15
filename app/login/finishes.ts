import * as THREE from "three";
import { rng } from "@/lib/sdcard/util";

const tau = Math.PI * 2;

function surface(width: number, height: number, scale: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d", { alpha: false })!;
    ctx.scale(scale, scale);
    ctx.translate(width / 2, height / 2);
    return ctx;
}

function finish(ctx: CanvasRenderingContext2D) {
    const map = new THREE.CanvasTexture(ctx.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
}

// Fine, broken strokes along the mill direction. The casing uses the same
// finish on the top, along the sides and around the radiused corners.
export function brushedSteel() {
    const ctx = surface(256, 256, 3);
    const random = rng(73);
    const silver = ctx.createLinearGradient(0, -128, 0, 128);
    silver.addColorStop(0, "#8e96a6");
    silver.addColorStop(.41, "#d1d5de");
    silver.addColorStop(.98, "#939aa4");
    ctx.fillStyle = silver;
    ctx.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 6800; i++) {
        ctx.fillStyle = random() < .5 ? "#14182315" : "#ffffff38";
        ctx.fillRect(random() * 296 - 168, random() * 256 - 128, 5 + random() * 60, .18 + random() * .46);
    }
    return finish(ctx);
}

// Concentric tool marks catch a different portion of the light on each side.
export function turnedSilver() {
    const ctx = surface(120, 120, 6);
    const random = rng(87);
    const grain = ctx.createConicGradient(-.2, 0, 0);
    for (let i = 0; i < 2; i++) {
        const offset = i / 2;
        grain.addColorStop(offset, "#98a0b1");
        grain.addColorStop(offset + .09, "#d4dbea");
        grain.addColorStop(offset + .145, "#ffffff");
        grain.addColorStop(offset + .2, "#cdd4e0");
        grain.addColorStop(offset + .29, "#a9b1c2");
        grain.addColorStop(offset + .39, "#eff2fc");
    }
    grain.addColorStop(1, "#98a0b1");
    ctx.fillStyle = grain;
    ctx.fillRect(-60, -60, 120, 120);
    ctx.lineWidth = .2;
    for (let r = .25; r < 60; r += .29) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, tau);
        ctx.strokeStyle = random() < .5 ? "#ffffff65" : "#1e274833";
        ctx.stroke();
    }
    return finish(ctx);
}

export function graphiteFinish() {
    const ctx = surface(268, 194, 4);
    const random = rng(62);
    const paint = ctx.createLinearGradient(-130, -75, 110, 110);
    paint.addColorStop(0, "#646a74");
    paint.addColorStop(.19, "#4b505a");
    paint.addColorStop(.46, "#282c33");
    paint.addColorStop(.69, "#181c24");
    paint.addColorStop(1, "#3c414c");
    ctx.fillStyle = paint;
    ctx.fillRect(-134, -97, 268, 194);
    for (let i = 0; i < 5400; i++) {
        ctx.fillStyle = random() > .52 ? "#00000021" : "#cfdbf00c";
        ctx.fillRect(random() * 360 - 205, random() * 194 - 97, 8 + random() * 65, .16 + random() * .3);
    }
    // Contact shadows around the cylinder and the four machined recesses.
    function shadow(x: number, y: number, r: number, extent: number) {
        const occlusion = ctx.createRadialGradient(x, y, r - 1, x, y + extent * .24, r + extent);
        occlusion.addColorStop(0, "#03060ae6");
        occlusion.addColorStop(.35, "#080b116b");
        occlusion.addColorStop(1, "#070a1000");
        ctx.fillStyle = occlusion;
        ctx.fillRect(x - r - extent, y - r - extent, 2 * (r + extent), 2 * r + 3 * extent);
    }
    shadow(0, 0, 57, 17);
    for (const x of [-113, 113]) for (const y of [-76, 76]) shadow(x, y, 7, 4);
    return finish(ctx);
}
