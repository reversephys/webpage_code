"use client";

import { useEffect, useRef } from "react";
import { bumpEpoch, sd, setStatus } from "@/lib/sdcard/store";
import { useSdStatus } from "@/components/sd/hooks";

/**
 * The one WebGL canvas all 3D SD cards are drawn on. It covers the viewport, sits
 * above the page and ignores the pointer. The engine (and three.js) is only
 * downloaded once a page asks for cards via `wake()`.
 */
export function CardCanvas() {
    const ref = useRef<HTMLCanvasElement>(null);
    const status = useSdStatus();

    useEffect(() => {
        if (status !== "ready") return;
        const onMove = (e: PointerEvent) => {
            if (!sd.fan && !sd.stage && !sd.slots.size && !sd.minis.size) return;
            sd.ptr.x = (e.clientX / innerWidth) * 2 - 1;
            sd.ptr.y = (e.clientY / innerHeight) * 2 - 1;
        };
        let timer = 0;
        const onResize = () => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                bumpEpoch();
                sd.engine?.resize();
                sd.engine?.kick();
            }, 80);
        };
        addEventListener("pointermove", onMove, { passive: true });
        addEventListener("resize", onResize);
        return () => {
            removeEventListener("pointermove", onMove);
            removeEventListener("resize", onResize);
            window.clearTimeout(timer);
        };
    }, [status]);

    useEffect(() => {
        if (status !== "loading") return;
        let cancelled = false;
        (async () => {
            try {
                const [{ createEngine }, { loadLabelFonts }] = await Promise.all([
                    import("@/lib/sdcard/engine"),
                    import("@/lib/sdcard/labels"),
                ]);
                await loadLabelFonts();
                if (cancelled || !ref.current) return;
                sd.engine = createEngine(ref.current);
                setStatus("ready");
            } catch (error) {
                // No WebGL (or the chunk failed to load): pages show flat label images instead.
                console.warn("3D cards are unavailable:", error);
                if (!cancelled) setStatus("failed");
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [status]);

    return <canvas id="gl" ref={ref} aria-hidden="true" />;
}
