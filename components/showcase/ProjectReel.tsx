"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { RevealHeading } from "@/components/RevealHeading";
import type { LabRecord } from "@/lib/showcase";
import { Exhibit } from "./Exhibit";
import { ProjectArt } from "./ProjectArt";
import { mountReel } from "./reelMotion";
import styles from "./ProjectReel.module.css";

const steps = [0, 11.8, 4.2, 16.3, 6.4, 1.5, 12.6];

export function coverFor(title: string) {
    const key = title.toLowerCase();
    if (key.includes("rf experiment")) return "scope";
    if (key.includes("badge")) return "badge";
    if (key.includes("gpu")) return "fan";
    if (key.includes("firmwire")) return "coil";
    if (key.includes("tesla")) return "pulse";
    if (key.includes("trezor")) return "lock";
    return "field";
}

type Card = { record: LabRecord; status: string | null; period: string };
type Props = {
    cards: Card[];
    modalOpen: boolean;
    open: (record: LabRecord) => void;
};

export function ProjectReel({ cards, modalOpen, open }: Props) {
    const track = useRef<HTMLUListElement>(null);
    const motion = useRef<ReturnType<typeof mountReel> | null>(null);
    const count = cards.length;
    const single = count === 1;
    // Short archives can still fill both edges. Only the first copy is tabbable.
    const size = single ? 1 : count * Math.ceil(7 / count);

    useEffect(() => {
        if (single || !track.current) return;
        motion.current = mountReel(track.current);
        return () => {
            motion.current?.dispose();
            motion.current = null;
        };
    }, [size, single]);
    useEffect(() => { motion.current?.setModal(modalOpen); }, [modalOpen, size]);

    return (
        <section className={styles.feature} aria-roledescription="carousel" aria-label="Projects">
            <header className={styles.intro}>
                <RevealHeading lead="Projects at" end="Physical Lab" glint />
                <div className={styles.line}>
                    <p>Hardware, firmware, and wireless research.</p>
                    {!single && (
                        <div className={styles.controls}>
                            <button type="button" aria-label="Previous project" onClick={() => motion.current?.advance(-1)}>
                                <ArrowLeft size={19} />
                            </button>
                            <button type="button" aria-label="Next project" onClick={() => motion.current?.advance(1)}>
                                <ArrowRight size={19} />
                            </button>
                        </div>
                    )}
                </div>
            </header>
            <ul className={styles.track} ref={track} data-single={single}>
                {Array.from({ length: size }, (_, i) => {
                    const { record, period, status } = cards[i % count];
                    const kind = coverFor(record.title);
                    const pos = i === size - 1 && !single ? -1 : i;
                    return (
                        <li key={i} className={styles.slot} aria-hidden={i >= count || undefined}
                            style={{ "--level": steps[i % steps.length] + "%", "--place": pos } as CSSProperties}>
                            <button type="button" className={styles.card} data-cover={kind}
                                aria-haspopup="dialog" aria-label={record.title} tabIndex={i < count ? 0 : -1}
                                onClick={() => open(record)}>
                                <span className={styles.picture} aria-hidden="true">
                                    {kind === "scope" && i < count && <Exhibit kind="scope" preview />}
                                    {["coil", "pulse", "field"].includes(kind) && <ProjectArt title={record.title} />}
                                </span>
                                <span className={styles.caption}>
                                    {status && <span className={styles.status}>{status}</span>}
                                    <strong>{record.title}</strong>
                                </span>
                                {period && <span className={styles.period}>{period}</span>}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
