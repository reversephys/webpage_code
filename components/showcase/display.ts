import * as THREE from "three";
import { disposeMeshes, studio } from "@/lib/studio";

export async function createModel(kind: "scope" | "medal") {
    if (kind === "scope") return (await import("./oscilloscope")).createScope();
    return { unit: (await import("./medallion")).createMedallion(), select: null, initialTurn: -.34 };
}

interface DisplayModel {
    unit: THREE.Group;
    select: ((mode: number) => void) | null;
    initialTurn?: number;
    pose?: (activity: number, dt: number) => void;
}

export function mountDisplay(canvas: HTMLCanvasElement, model: DisplayModel) {
    const { unit, select } = model;
    const renderer = new THREE.WebGLRenderer({
        canvas, antialias: true, alpha: true, powerPreference: "low-power", preserveDrawingBuffer: true,
    });
    renderer.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene();
    const room = studio(renderer);
    scene.environment = room.texture;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
    camera.position.z = 12;
    const main = new THREE.DirectionalLight(0xf5f8ff, 2.1);
    main.position.set(-4, 6, 6);
    const rim = new THREE.DirectionalLight(0xb0c4ff, 1.45);
    rim.position.set(4, 1, -2);
    scene.add(unit, main, rim, new THREE.AmbientLight(0xe1e7ff, .34));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const target = { x: 0, y: 0, turn: 0 };
    const current = { ...target, turn: model.initialTurn ?? 0 };
    let frame = 0, last = 0, mode = 0;
    let visible = true;
    function draw() {
        if (visible && !frame && !document.hidden) frame = requestAnimationFrame(render);
    }
    function render(now: number) {
        frame = 0;
        if (!visible || document.hidden) return;
        const dt = Math.min(44, now - last) / 1000;
        last = now;
        let moving = false;
        for (const axis of ["x", "y", "turn"] as const) {
            const diff = target[axis] - current[axis];
            if (motion.matches || Math.abs(diff) < .0006) current[axis] = target[axis];
            else {
                const speed = axis === "turn" && !model.pose ? 6.4 : 9;
                current[axis] += diff * (1 - Math.exp(-dt * speed));
                moving = true;
            }
        }
        const { x, y, turn } = current;
        if (model.pose) model.pose(turn, dt);
        else if (select) unit.rotation.set(.25 + .12 * y, -.39 + .205 * x, -.044);
        else unit.rotation.set(-.17 + .23 * y, -.49 + x * .42 + turn, .15, "ZXY");
        main.position.x = -4 + 3 * x;
        renderer.render(scene, camera);
        if (moving || (model.pose && target.turn !== 0)) draw();
    }
    function size() {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h) return;
        const ratio = Math.min(2.25, Math.max(1.6, window.devicePixelRatio));
        const a = Math.round(w * ratio), b = Math.round(h * ratio);
        if (canvas.width !== a || canvas.height !== b) renderer.setSize(a, b, false);
        const half = select ? Math.max(1.76, 2.56 * h / w) : 1.25;
        camera.top = half;
        camera.bottom = -half;
        camera.right = half * w / h;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
        draw();
    }
    const resize = new ResizeObserver(size);
    const visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) draw();
    });
    resize.observe(canvas);
    visibility.observe(canvas);
    function reset() {
        target.x = target.y = 0;
        if (model.pose) target.turn = 0;
        draw();
    }
    motion.addEventListener("change", reset);
    document.addEventListener("visibilitychange", draw);
    size();
    cancelAnimationFrame(frame);
    render(performance.now());
    return {
        move(x: number, y: number) {
            if (motion.matches) return;
            target.x = x;
            target.y = y;
            draw();
        },
        reset,
        setActive(active: boolean) {
            target.turn = active && !motion.matches ? 1 : 0;
            draw();
        },
        cycle() {
            if (select) {
                mode = (mode + 1) % 3;
                select(mode);
            } else target.turn = target.turn ? 0 : Math.PI;
            draw();
            return select ? mode : Number(Boolean(target.turn));
        },
        dispose() {
            cancelAnimationFrame(frame);
            resize.disconnect();
            visibility.disconnect();
            document.removeEventListener("visibilitychange", draw);
            motion.removeEventListener("change", reset);
            disposeMeshes(scene);
            room.dispose();
            renderer.dispose();
        },
    };
}
