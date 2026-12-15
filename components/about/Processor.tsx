"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import type { mountChip } from "./chipScene";
import styles from "./LabView.module.css";

export function Processor() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const chip = useRef<ReturnType<typeof mountChip> | null>(null);
    const [ready, setReady] = useState(false);
    const [assembled, setAssembled] = useState(false);

    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        let disposed = false;
        const poster = () => {
            setReady(false);
            setAssembled(false);
            chip.current?.dispose();
            chip.current = null;
        };
        const load = async () => {
            try {
                const { mountChip } = await import("./chipScene");
                if (!disposed) chip.current = mountChip(el, () => setReady(true));
            } catch {
                // Keep the vector illustration on devices without WebGL.
                if (!disposed) poster();
            }
        };
        const lost = (event: Event) => {
            event.preventDefault();
            poster();
        };
        el.addEventListener("webglcontextlost", lost);
        el.addEventListener("webglcontextrestored", load);
        void load();
        return () => {
            disposed = true;
            el.removeEventListener("webglcontextlost", lost);
            el.removeEventListener("webglcontextrestored", load);
            chip.current?.dispose();
            chip.current = null;
        };
    }, []);

    const label = assembled ? "Show processor layers" : "Assemble processor";
    return (
        <button
            type="button"
            className={styles.scene}
            aria-label={ready ? label : "Exploded view of the Physical Lab processor"}
            title={ready ? label : undefined}
            disabled={!ready}
            data-assembled={assembled}
            onClick={() => {
                chip.current?.setAssembled(!assembled);
                setAssembled(!assembled);
            }}
            onPointerMove={event => {
                if (event.pointerType === "touch") return;
                const r = event.currentTarget.getBoundingClientRect();
                chip.current?.rotate((event.clientX - r.left) * 2 / r.width - 1, (event.clientY - r.top) * 2 / r.height - 1);
            }}
            onPointerLeave={() => chip.current?.rotate(0, 0)}
        >
            <canvas ref={canvas} aria-hidden />
            {ready && (
                <span className={styles.toggle} aria-hidden>
                    {assembled ? <ChevronsUpDown size={18} /> : <ChevronsDownUp size={18} />}
                </span>
            )}
        </button>
    );
}
