"use client";

import { useEffect, useRef, useState } from "react";
import { AudioWaveform, Rotate3D } from "lucide-react";
import type { mountDisplay } from "./display";
import styles from "../LabSection.module.css";

export function Exhibit({ kind, preview = false }: { kind: "medal" | "scope"; preview?: boolean }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const display = useRef<ReturnType<typeof mountDisplay> | null>(null);
    const [mode, setMode] = useState<number | null>(null);
    const scope = kind === "scope";

    useEffect(() => {
        const node = canvas.current!;
        let mounted = true;
        const fallback = () => {
            display.current?.dispose();
            display.current = null;
            setMode(null);
        };
        const load = async () => {
            try {
                const { createModel, mountDisplay } = await import("./display");
                if (!mounted) return;
                const model = await createModel(kind);
                if (!mounted) return;
                display.current = mountDisplay(node, model);
                setMode(0);
            } catch {
                // A vector version remains visible while WebGL is unavailable.
                if (mounted) fallback();
            }
        };
        const lost = (event: Event) => {
            event.preventDefault();
            fallback();
        };
        node.addEventListener("webglcontextlost", lost);
        node.addEventListener("webglcontextrestored", load);
        void load();
        return () => {
            mounted = false;
            node.removeEventListener("webglcontextlost", lost);
            node.removeEventListener("webglcontextrestored", load);
            display.current?.dispose();
            display.current = null;
        };
    }, [kind]);

    if (preview) return <canvas ref={canvas} data-ready={mode !== null} aria-hidden="true" />;

    const action = scope ? "Change waveform" : "Flip medal";
    const object = scope ? "Digital oscilloscope" : "Physical Lab medallion";
    const states = scope ? ["Sine wave", "Square wave", "Modulated wave"] : ["Front", "Reverse"];
    return (
        <button
            type="button"
            className={styles.exhibit}
            data-kind={kind}
            disabled={mode === null}
            aria-label={mode === null ? object : action}
            title={mode === null ? undefined : action}
            onClick={() => { if (display.current) setMode(display.current.cycle()); }}
            onPointerMove={e => {
                if (e.pointerType !== "mouse") return;
                const r = e.currentTarget.getBoundingClientRect();
                display.current?.move((e.clientX - r.left) * 2 / r.width - 1, (e.clientY - r.top) * 2 / r.height - 1);
            }}
            onPointerLeave={() => display.current?.reset()}
        >
            <canvas ref={canvas} aria-hidden />
            <span role="status" className="sr-only">{mode !== null && states[mode]}</span>
            {mode !== null && (
                <span className={styles.control} aria-hidden>
                    {scope ? <AudioWaveform size={18} /> : <Rotate3D size={19} />}
                </span>
            )}
        </button>
    );
}
