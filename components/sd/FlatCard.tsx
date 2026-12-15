"use client";

import { useEffect, useRef } from "react";
import type { BodyColor, CardMember } from "@/lib/sdcard/design";
import { useSdStatus } from "@/components/sd/hooks";

const BODY: Record<BodyColor, string> = { k: "#141416", g: "#2b2c30", w: "#d8dce4" };

/**
 * Flat picture of a card, shown inside a card anchor when WebGL is unavailable,
 * or on the selected thumbnail while its 3D card is on stage. `k` is the label resolution in pixels per millimetre.
 */
export function FlatCard({ member, k, always = false }: { member: CardMember; k: number; always?: boolean }) {
    const ref = useRef<HTMLSpanElement>(null);
    const status = useSdStatus();
    const visible = status === "failed" || always;

    useEffect(() => {
        const el = ref.current;
        if (!visible || !el) return;
        let off = false;
        import("@/lib/sdcard/labels")
            .then(async ({ loadLabelFonts, paintLabel }) => {
                await loadLabelFonts();
                if (!off) el.replaceChildren(paintLabel(member, k));
            })
            .catch(() => undefined);
        return () => {
            off = true;
            el.replaceChildren();
        };
    }, [visible, member, k]);

    if (!visible) {
        return status === "ready" ? null : <span className="flat sd-placeholder" aria-hidden="true" />;
    }
    return <span ref={ref} className="flat" style={{ background: BODY[member.body] }} />;
}
