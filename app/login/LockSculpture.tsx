"use client";

import { useEffect, useRef, useState } from "react";
import type { mountDisplay } from "@/components/showcase/display";
import styles from "./Login.module.css";

export function LockSculpture({ typing }: { typing: boolean }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const display = useRef<ReturnType<typeof mountDisplay> | null>(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const node = canvas.current!;
        const desktop = matchMedia("(min-width: 781px)");
        let generation = 0;
        const dispose = () => {
            generation++;
            display.current?.dispose();
            display.current = null;
        };
        const sync = async () => {
            dispose();
            setReady(false);
            // The small inline illustration doesn't need to initialize WebGL.
            if (!desktop.matches) return;
            const current = generation;
            try {
                const [{ createLock }, { mountDisplay }] = await Promise.all([
                    import("./padlock"), import("@/components/showcase/display"),
                ]);
                if (current !== generation) return;
                display.current = mountDisplay(node, createLock());
                setReady(true);
            } catch {
                // The vector version can still react to typing without WebGL.
                if (current === generation) dispose();
            }
        };
        const lost = (event: Event) => {
            event.preventDefault();
            dispose();
            setReady(false);
        };
        node.addEventListener("webglcontextlost", lost);
        node.addEventListener("webglcontextrestored", sync);
        desktop.addEventListener("change", sync);
        void sync();
        return () => {
            dispose();
            node.removeEventListener("webglcontextlost", lost);
            node.removeEventListener("webglcontextrestored", sync);
            desktop.removeEventListener("change", sync);
        };
    }, []);

    useEffect(() => {
        if (ready) display.current?.setActive(typing);
    }, [ready, typing]);

    return (
        <div aria-hidden="true" className={styles.sculpture} data-ready={ready} data-typing={typing}>
            <canvas ref={canvas} />
        </div>
    );
}
