"use client";

import { useEffect, useRef } from "react";
import { RevealHeading } from "@/components/RevealHeading";

/** Elliptical sections of a twisting tube projected along a travelling wave. */
export function Masthead() {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext("2d");
        if (!el || !ctx) return;
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        let frame = 0, time = 0, last = 0, h = 0, w = 0, target = 0, tilt = 0;
        let onscreen = true;

        const render = () => {
            ctx.clearRect(0, 0, w, h);
            const n = Math.max(1, Math.floor(w / 3.35));
            ctx.lineWidth = w < 500 ? .76 : .95;
            ctx.globalCompositeOperation = "lighter";
            let min = h, max = 0;
            const sections = [];
            for (let i = 0; i <= n; ++i) {
                const u = i / n;
                const phase = u * 8.8 + time;
                const angle = u * 6.3 - .5 + .22 * Math.sin(time * .72) + tilt;
                const depth = Math.cos(phase * .7);
                const base = h * (.27 + .065 * Math.sin(u * 10 + .5));
                const x = w * u;
                const y = h * (.50 + .133 * Math.sin(phase + .75) - .055 * Math.cos(u * 13 + time * .65));
                const rx = base * (1.28 + depth * .24);
                const ry = base * (.2 + .54 * Math.abs(Math.sin(angle * 1.5 + .4)));
                const extent = Math.hypot(Math.sin(angle) * rx, Math.cos(angle) * ry);
                min = Math.min(min, y - extent);
                max = Math.max(max, y + extent);
                sections.push({ x, y, rx, ry, angle, phase });
            }
            // Fit the projected extrema, even when a lobe turns towards the viewer.
            const scale = h * .84 / Math.max(1, max - min);
            ctx.save();
            ctx.translate(0, h * .08 - min * scale);
            ctx.scale(1, scale);
            for (const { x, y, rx, ry, angle, phase } of sections) {
                const dx = Math.sin(angle) * ry;
                const dy = Math.cos(angle) * ry;
                const ink = ctx.createLinearGradient(x + dx, y - dy, x - dx, y + dy);
                ink.addColorStop(0, "#dce4ff");
                ink.addColorStop(.14, "#8a9dda");
                ink.addColorStop(.32, "#3e4c76");
                ink.addColorStop(.57, "#171e33");
                ink.addColorStop(.86, "#485478");
                ink.addColorStop(1, "#b9caff");
                ctx.globalAlpha = .45 + .15 * Math.cos(phase + 1.7);
                ctx.strokeStyle = ink;
                ctx.beginPath();
                ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        };
        const tick = (now: number) => {
            if (now - last >= 1000 / 30) {
                time += Math.min(now - last, 50) * .00018;
                last = now;
                tilt += (target - tilt) * .08;
                render();
            }
            frame = requestAnimationFrame(tick);
        };
        const refresh = () => {
            cancelAnimationFrame(frame);
            if (!onscreen || document.hidden) return;
            if (motion.matches) tilt = 0;
            render();
            if (!motion.matches) frame = requestAnimationFrame(tick);
        };
        const resize = new ResizeObserver(() => {
            const dpr = Math.min(2, devicePixelRatio);
            w = el.clientWidth;
            h = el.clientHeight;
            el.width = Math.round(w * dpr);
            el.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            refresh();
        });
        const visibility = new IntersectionObserver(([entry]) => {
            onscreen = entry.isIntersecting;
            refresh();
        });
        const move = (e: PointerEvent) => {
            if (e.pointerType === "mouse") target = (e.offsetY / h - .5) * .56;
        };
        const reset = () => { target = 0; };
        resize.observe(el);
        visibility.observe(el);
        motion.addEventListener("change", refresh);
        document.addEventListener("visibilitychange", refresh);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", reset);
        return () => {
            cancelAnimationFrame(frame);
            resize.disconnect();
            visibility.disconnect();
            motion.removeEventListener("change", refresh);
            document.removeEventListener("visibilitychange", refresh);
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", reset);
        };
    }, []);

    return (
        <header className="notes-mast">
            <RevealHeading lead="Unlocking the" end="Unknown" />
            <canvas ref={canvas} aria-hidden="true" />
        </header>
    );
}
