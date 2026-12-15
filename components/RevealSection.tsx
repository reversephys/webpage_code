"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import styles from "./SectionMotion.module.css";

/** Reveal each marked block once, leaving deep links and restored scroll positions readable. */
export function RevealSection({ className, ...props }: ComponentPropsWithoutRef<"section">) {
    const section = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!section.current || !("IntersectionObserver" in window) ||
            matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const targets = new Map<Element, HTMLElement>();
        for (const node of section.current.querySelectorAll<HTMLElement>("[data-enter]")) {
            // A row can leave its heading visible while its paragraph waits below the fold.
            const trigger = node.querySelector("[data-enter-trigger]") ?? node;
            if (trigger.getBoundingClientRect().top >= window.innerHeight) targets.set(trigger, node);
        }
        if (!targets.size) return;

        const observer = new IntersectionObserver(entries => {
            let delay = 0;
            for (const { target, isIntersecting } of entries) {
                if (!isIntersecting) continue;
                observer.unobserve(target);
                const node = targets.get(target)!;
                node.style.setProperty("--delay", `${delay}ms`);
                node.dataset.reveal = "visible";
                delay = Math.min(delay + 65, 195);
            }
        });
        for (const [trigger, node] of targets) {
            node.dataset.reveal = "pending";
            observer.observe(trigger);
        }
        return () => {
            observer.disconnect();
            for (const node of targets.values()) {
                delete node.dataset.reveal;
                node.style.removeProperty("--delay");
            }
        };
    }, []);

    return <section {...props} ref={section} className={`${styles.flow} ${className ?? ""}`} />;
}
