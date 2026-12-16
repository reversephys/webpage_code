"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { FlatCard } from "@/components/sd/FlatCard";
import { useSdStatus } from "@/components/sd/hooks";
import { profileHref, type CardMember } from "@/lib/sdcard/design";
import { sd, wake, type Fan } from "@/lib/sdcard/store";
import { clamp } from "@/lib/sdcard/util";
import styles from "./MemberFan.module.css";

// The same curve as the original scrolling deck.
function spread(t: number) {
    return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

// HTML links, flat labels and the 3D renderer share the same geometry.
function arrange(fan: Fan, links: HTMLAnchorElement[], box: DOMRect, e: number) {
    const { width, height } = box;
    const count = Math.min(width < 510 ? 5 : 7, fan.cards.length);
    const start = Math.floor((fan.cards.length - count) / 2);
    const mid = (count - 1) / 2;
    const step = Math.min(height * .64, (width - height * .79) / Math.max(1, count - 1));
    const spacing = 5 + (step - 5) * e;
    fan.cards.forEach((item, index) => {
        const el = links[index];
        const offset = index - start - mid;
        const distance = Math.abs(offset);
        el.hidden = distance > mid;
        if (el.hidden) {
            item.height = 0;
            return;
        }
        const order = distance * 2 - (offset < 0 ? 1 : 0);
        item.x = offset * spacing;
        item.y = distance ** 2 * height * .017 * e;
        item.height = height * (1 - .05 * distance * e);
        item.z = -height * (order * .105 * (1 - e) + distance * .22 * e);
        item.roll = offset * .082 * e + (.08 - offset * .06) * (1 - e);
        item.yaw = -offset * .155 * e - .25 * (1 - e);
        el.style.height = item.height + "px";
        el.style.zIndex = String(10 - order);
        el.style.transform = `translate(-50%, -50%) translate(${item.x}px, ${item.y}px) rotate(${item.roll}rad)`;
    });
}

export function MemberFan({ members }: { members: CardMember[] }) {
    const deck = useRef<HTMLDivElement>(null);
    const status = useSdStatus();
    const currentFan = useRef<Fan | null>(null);

    useEffect(() => {
        const anchor = deck.current;
        if (!anchor) return;
        const links = Array.from(anchor.querySelectorAll("a"));
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        const fan: Fan = {
            anchor,
            active: null,
            cards: members.map(member => ({ member, x: 0, y: 0, z: 0, height: 0, roll: 0, yaw: 0 })),
        };
        currentFan.current = fan;
        let progress = 0, frame = 0, last = 0;
        let near = false;

        const update = (now: number) => {
            frame = 0;
            const box = anchor.getBoundingClientRect();
            const centre = box.top + box.height / 2;
            const target = anchor.querySelector(":focus-visible")
                ? 1
                : clamp((innerHeight * 1.01 - centre) / (innerHeight * .46));
            const dt = Math.min(now - last, 48);
            last = now;
            progress += (target - progress) * (1 - Math.exp(-dt * .014));
            if (Math.abs(target - progress) < .001) progress = target;
            if (motion.matches) progress = 1;
            arrange(fan, links, box, spread(progress));
            if (progress !== target && !motion.matches) frame = requestAnimationFrame(update);
        };

        function refresh() {
            if (near && !frame) frame = requestAnimationFrame(update);
        }
        const resize = new ResizeObserver(refresh);
        resize.observe(anchor);
        // Font and content changes above the deck can shift it without resizing it.
        const main = anchor.closest("main");
        if (main) resize.observe(main);
        const visibility = new IntersectionObserver(([entry]) => {
            near = entry.isIntersecting;
            if (near) {
                sd.fan = fan;
                refresh();
                wake();
            } else {
                if (sd.fan === fan) sd.fan = null;
                fan.active = null;
                cancelAnimationFrame(frame);
                frame = 0;
                progress = entry.boundingClientRect.top > 0 ? 0 : 1;
            }
        }, { rootMargin: "220px 0px" });
        visibility.observe(anchor);
        window.addEventListener("scroll", refresh, { passive: true });
        window.addEventListener("resize", refresh);
        motion.addEventListener("change", refresh);
        anchor.addEventListener("focusin", refresh);
        anchor.addEventListener("focusout", refresh);
        return () => {
            if (sd.fan === fan) sd.fan = null;
            currentFan.current = null;
            resize.disconnect();
            visibility.disconnect();
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", refresh);
            window.removeEventListener("resize", refresh);
            motion.removeEventListener("change", refresh);
            anchor.removeEventListener("focusin", refresh);
            anchor.removeEventListener("focusout", refresh);
        };
    }, [members]);

    function highlight(id: string | null) {
        if (currentFan.current) currentFan.current.active = id;
    }

    return (
        <section id="members" aria-labelledby="members-heading" className={styles.section}>
            <h2 id="members-heading">Members</h2>
            <div ref={deck} className={styles.deck} data-status={status}>
                {members.map((person) => (
                    <Link
                        key={person.id}
                        className={styles.card}
                        href={profileHref(person)}
                        prefetch={false}
                        aria-label={person.name + " profile"}
                        title={person.name}
                        onPointerMove={event => { if (event.pointerType === "mouse") highlight(person.id); }}
                        onPointerLeave={() => highlight(null)}
                        onFocus={() => highlight(person.id)}
                        onBlur={() => highlight(null)}
                    >
                        {status === "failed" && <FlatCard member={person} k={16} />}
                        {(status === "idle" || status === "loading") && <span>{person.name}</span>}
                    </Link>
                ))}
            </div>
            <Link className={styles.all} href="/member">
                Meet the Members <ArrowRight size={17} aria-hidden />
            </Link>
        </section>
    );
}
