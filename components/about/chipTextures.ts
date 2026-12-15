// Draw at a fixed scale so mipmaps preserve the major regions at oblique angles.
const SIZE = 1024;
type Surface = CanvasRenderingContext2D;
type Finish = string | CanvasGradient;

function surface(): Surface {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) throw new Error("Canvas 2D is unavailable");
    return c;
}

function band(c: Surface, x: number, y: number, w: number, h: number, ...colors: string[]) {
    const grad = c.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
    return grad;
}

function box(c: Surface, x: number, y: number, w: number, h: number, fill: Finish) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
}

function frame(c: Surface, x: number, y: number, w: number, h: number, stroke: Finish, width = 1) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.strokeRect(x, y, w, h);
}

function tracks(c: Surface, x: number, y: number, w: number, h: number, pitch: number, color: string, vertical = false) {
    c.fillStyle = color;
    for (let i = 1; i < (vertical ? w : h); i += pitch) {
        if (vertical) c.fillRect(x + i, y, 1, h);
        else c.fillRect(x, y + i, w, 1);
    }
}

// Each memory macro has a grid of bit cells with bright sense amplifiers
// along one edge. Reversing alternate banks leaves paired decoder rails.
const SRAM = ["#0b142c", "#20355f", "#81b3eb"];
const L1 = ["#131b54", "#435bc9", "#b4c2ff"];
const IO = ["#0f2e44", "#247c9b", "#92dfed"];

function bank(c: Surface, x: number, y: number, w: number, h: number, cols: number, rows: number, inks: string[]) {
    box(c, x, y, w, h, inks[0]);
    const dx = Math.floor((w - 2) / cols);
    const dy = Math.floor((h - 2) / rows);
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            const u = x + 2 + dx * i;
            const v = y + 2 + dy * j;
            box(c, u, v, dx - 2, dy - 2, inks[1]);
            tracks(c, u, v, dx - 2, dy - 2, 3, inks[0], !!(i % 2));
            box(c, u, j % 2 ? v + dy - 4 : v, dx - 2, 2, inks[2]);
            box(c, i % 2 ? u : u + dx - 3, v, 1, dy - 2, inks[2]);
        }
    }
}

// Irregular standard-cell rows interrupt the regular cache arrays.
function logic(c: Surface, x: number, y: number, w: number, h: number, metal: string) {
    box(c, x, y, w, h, metal);
    for (let row = 0; row < h - 2; row += 4) {
        for (let col = (row * 5) % 17; col < w; col += 21) {
            const n = Math.min(w - col, 5 + (col * 3 + row) % 13);
            box(c, x + col, y + row, n, 2, "#101936a8");
        }
    }
    tracks(c, x, y, w, h, 8, "#cbdcff66", true);
    frame(c, x, y, w, h, "#a5bbf4");
}

function core(c: Surface, mirrored: boolean, flip: boolean) {
    c.save();
    c.translate(mirrored ? 332 : 0, flip ? 232 : 0);
    c.scale(mirrored ? -1 : 1, flip ? -1 : 1);
    box(c, 0, 0, 332, 232, "#223469");
    frame(c, 0, 0, 332, 232, "#8a9ce2", 2);
    bank(c, 5, 5, 116, 127, 3, 4, L1);
    bank(c, 5, 140, 116, 87, 2, 2, SRAM);
    tracks(c, 124, 4, 10, 224, 3, "#9eb8ec", true);

    // Staggered logic blocks and two wide register files.
    logic(c, 136, 5, 118, 42, "#96a5da");
    logic(c, 136, 51, 44, 87, "#758ee7");
    logic(c, 185, 51, 69, 53, "#5669ad");
    logic(c, 185, 108, 69, 30, "#95a5d3");
    bank(c, 261, 5, 66, 91, 2, 3, SRAM);
    bank(c, 261, 100, 66, 38, 3, 1, IO);
    tracks(c, 136, 140, 191, 13, 3, "#c1caff");
    bank(c, 136, 156, 78, 71, 2, 2, IO);
    logic(c, 220, 156, 47, 71, "#5968aa");
    bank(c, 272, 156, 55, 71, 1, 3, L1);
    c.restore();
}

export function paintDie(): HTMLCanvasElement {
    const c = surface();
    const edge = band(c, 0, 0, SIZE, 600, "#91a8c7", "#354675", "#ccd9ff", "#557ca3", "#c8d9f4");
    box(c, 0, 0, SIZE, SIZE, "#0c1629");
    for (const inset of [4, 10, 32, 36]) {
        frame(c, inset, inset, SIZE - 2 * inset, SIZE - 2 * inset, edge, inset === 4 ? 5 : 2);
    }
    for (let side = 0; side < 4; side++) {
        for (let i = 0; i < 64; i++) {
            const x = 32 + i * 15;
            box(c, x, 15, 11, 12, i % 8 ? "#6f8bb1" : "#bbddfb");
            box(c, x + 2, 17, 7, 8, "#2b4269");
        }
        c.translate(SIZE, 0);
        c.rotate(Math.PI / 2);
    }

    // The I/O and memory controllers sit on opposite ends of the die.
    for (const y of [42, 894]) {
        for (let i = 0; i < 4; i++) {
            const x = 42 + i * 236;
            const wide = i === 0 || i === 3;
            bank(c, x, y, 144, 88, 6, 2, wide ? SRAM : L1);
            logic(c, x + 150, y, 78, 40, wide ? "#7b92bc" : "#535c97");
            bank(c, x + 150, y + 45, 78, 43, 3, 1, wide ? L1 : IO);
        }
    }

    // Six processor cores flank a continuous central cache and bus.
    for (let row = 0; row < 3; row++) {
        const y = 152 + row * 244;
        for (const left of [true, false]) {
            c.save();
            c.translate(left ? 42 : 650, y);
            core(c, !left, row === 1);
            c.restore();
            const x = left ? 394 : 526;
            bank(c, x, y, 104, 106, 2, 3, SRAM);
            bank(c, x, y + 126, 104, 106, 2, 3, SRAM);
            tracks(c, x, y + 109, 104, 14, 3, "#596e9e");
        }
    }
    for (const x of [377, 501, 635]) {
        tracks(c, x, 148, x === 501 ? 22 : 13, 728, 3, "#819de4", true);
        for (let y = 160; y < 871; y += 40) box(c, x, y, 4, 16, "#b7dafa");
    }
    for (const y of [135, 390, 634, 878]) {
        tracks(c, 42, y, 940, y === 135 || y === 878 ? 12 : 6, 3, "#788eb8");
    }

    // Broad interference colours from the passivation layer, without a baked light spot.
    box(c, 0, 0, SIZE, SIZE, band(c, 12, 0, SIZE, 550,
        "#030d2460", "#2135a72a", "#96b0ff32", "#4235e32b", "#0a102d42", "#4ad9fb26", "#17235b36"));
    return c.canvas;
}

function via(c: Surface, x: number, y: number, radius: number) {
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fillStyle = "#090f1c";
    c.fill();
    c.lineWidth = radius * 0.63;
    c.strokeStyle = "#899bb9";
    c.stroke();
}

// One half of an edge. Five parallel traces share each escape channel.
function fanout(c: Surface) {
    for (let lane = 0; lane < 20; lane++) {
        const group = Math.floor(lane / 5);
        const x = 12 + lane * 9 + group * 6;
        const bend = 225 + lane * 3 + group * 2;
        const run = 10 + lane * 7 + group * 6;
        const end = 62 + (lane % 4) * 11;
        c.beginPath();
        c.moveTo(x, 302);
        c.lineTo(x, bend);
        c.lineTo(x + run, bend - run);
        c.lineTo(x + run, end);
        c.strokeStyle = "#0a1321";
        c.lineWidth = 6;
        c.stroke();
        c.strokeStyle = ["#88a0be", "#455e87", "#6781ac", "#7994b6"][group];
        c.lineWidth = lane % 5 === 0 ? 3.5 : 2;
        c.stroke();
        via(c, x + run, end, 4.5);
    }

    // Smaller power lands between the outermost signal tracks.
    for (let group = 0; group < 3; group++) {
        for (let i = 0; i < 4; i++) {
            const u = 64 + group * 92 + i * 16;
            box(c, u, 39, 10, 8, "#94a4bc");
            box(c, u, 47, 10, 2, "#334062");
        }
    }
    for (let i = 0; i < 4; i++) {
        via(c, 386 + i * 15, 54, 3);
        via(c, 386 + i * 15, 69, 3);
    }
}

export function paintSubstrate(): HTMLCanvasElement {
    const c = surface();
    box(c, 0, 0, SIZE, SIZE, band(c, 0, 12, 987, 800, "#141b28", "#263449", "#172333", "#263344", "#101a29"));
    frame(c, 6, 6, 1012, 1012, "#516580", 3);
    frame(c, 13, 13, 998, 998, "#0a1421", 4);
    for (let side = 0; side < 4; side++) {
        c.save();
        c.translate(512, 0);
        fanout(c);
        c.scale(-1, 1);
        fanout(c);
        c.restore();

        // Solder mask openings and registration marks.
        for (const x of [110, 694]) {
            box(c, x, 26, 220, 2, "#8090aa");
            box(c, x, 25, 2, 10, "#acb6c9");
            box(c, x + 218, 25, 2, 10, "#acb6c9");
        }
        box(c, 509, 24, 6, 24, "#a9bedc");
        box(c, 500, 33, 24, 6, "#a9bedc");
        if (side !== 0) {
            via(c, 49, 49, 11);
            frame(c, 28, 28, 42, 42, "#a4b6cc", 2);
        }
        c.translate(SIZE, 0);
        c.rotate(Math.PI / 2);
    }

    // Pin-one index.
    c.beginPath();
    c.moveTo(29, 29);
    c.lineTo(83, 29);
    c.lineTo(29, 83);
    c.closePath();
    c.fillStyle = "#ccdcf2";
    c.fill();

    const contacts = band(c, 306, 320, 416, 360, "#6b81a0", "#d7e6f7", "#7694b9", "#b2c0d4");
    box(c, 292, 292, 440, 440, "#111b2c");
    frame(c, 292, 292, 440, 440, "#8297b3", 3);
    frame(c, 302, 302, 420, 420, "#455b77", 2);
    for (let row = 0; row < 24; row++) {
        for (let col = 0; col < 24; col++) {
            if (row >= 8 && row < 16 && col >= 8 && col < 16) continue;
            const x = 313 + col * 17 + (col >= 12 ? 7 : 0);
            const y = 313 + row * 17 + (row >= 12 ? 7 : 0);
            c.beginPath();
            c.arc(x, y, 5.6, 0, Math.PI * 2);
            c.fillStyle = contacts;
            c.fill();
        }
    }
    frame(c, 449, 449, 126, 126, "#4b607d", 2);
    for (const x of [464, 521]) {
        for (const y of [464, 521]) {
            box(c, x, y, 39, 39, contacts);
            frame(c, x + 3, y + 3, 33, 33, "#758da8");
        }
    }
    return c.canvas;
}
