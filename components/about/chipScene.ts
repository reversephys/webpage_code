import * as THREE from "three";
import { createPackage } from "./chipModel";
import { studio, disposeMeshes } from "@/lib/studio";

export function mountChip(canvas: HTMLCanvasElement, ready: () => void) {
    // This scene renders on demand. Retain its last frame when the compositor
    // repaints the page after the animation stops.
    const renderer = new THREE.WebGLRenderer({
        canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power",
    });
    renderer.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-41, 41, 38, -38, 1, 300);
    camera.position.z = 135;
    const environment = studio(renderer);
    scene.environment = environment.texture;
    const assembly = new THREE.Group();
    const { base, die, lid } = createPackage(environment.texture);
    assembly.add(base, die, lid);
    const key = new THREE.DirectionalLight(0xf4f7ff, 1.85);
    key.position.set(-5, 7, 4);
    const fill = new THREE.DirectionalLight(0xc4cdff, .88);
    fill.position.set(5, 2, -5);
    scene.add(assembly, key, fill, new THREE.AmbientLight(0xe3ecff, .32));

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const target = { x: 0, y: 0, spread: 1 };
    // Ease the layers the last few millimetres apart on first paint.
    const state = { ...target, spread: .72 };
    let frame = 0, last = 0, painted = false, visible = true;

    function render(now: number) {
        frame = 0;
        if (!visible || document.hidden) return;
        const dt = Math.min(40, now - last) / 1000;
        last = now;
        let moving = false;
        for (const axis of ["x", "y", "spread"] as const) {
            const delta = target[axis] - state[axis];
            if (motion.matches || Math.abs(delta) < .0005) state[axis] = target[axis];
            else {
                state[axis] += delta * (1 - Math.exp(-dt * (axis === "spread" ? 6.2 : 10)));
                moving = true;
            }
        }
        const { x, y, spread } = state;
        // The die settles onto the substrate, then the lid comes down over it.
        base.position.z = -1 - 20.6 * Math.pow(spread, .85);
        die.position.z = base.position.z + .12 + 20.8 * spread;
        lid.position.z = die.position.z + 1.78 + 19.3 * Math.pow(spread, .8);
        assembly.rotation.set(-.92 - .222 * spread + .062 * y, 0, .57 + x * .24);
        assembly.scale.setScalar(1 + (1 - spread) * .08);
        key.position.x = -5 + x * 3;
        renderer.render(scene, camera);
        if (!painted) {
            painted = true;
            ready();
        }
        if (moving) draw();
    }

    function draw() {
        if (!frame && visible) frame = requestAnimationFrame(render);
    }
    function size() {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!width || !height) return;
        const halfHeight = 41 * height / width;
        camera.top = halfHeight;
        camera.bottom = -halfHeight;
        camera.updateProjectionMatrix();
        // Oversample thin traces on standard displays without using a full-screen buffer.
        const ratio = Math.min(2.25, Math.max(1.65, devicePixelRatio));
        const w = Math.round(width * ratio), h = Math.round(height * ratio);
        if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
        draw();
    }
    const observer = new ResizeObserver(size);
    observer.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) draw();
    });
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", draw);
    const reset = () => {
        target.x = target.y = 0;
        draw();
    };
    motion.addEventListener("change", reset);
    size();

    return {
        rotate(x: number, y: number) {
            if (motion.matches) return;
            target.x = x;
            target.y = y;
            draw();
        },
        setAssembled(value: boolean) {
            target.spread = value ? 0 : 1;
            draw();
        },
        dispose() {
            cancelAnimationFrame(frame);
            observer.disconnect();
            visibility.disconnect();
            document.removeEventListener("visibilitychange", draw);
            motion.removeEventListener("change", reset);
            disposeMeshes(scene);
            environment.dispose();
            renderer.dispose();
        },
    };
}
