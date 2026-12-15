"use client";

import { useState } from "react";
import { Award, ChevronDown, ChevronsDownUp, ChevronsUpDown, FileCheck2 } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { RevealSection } from "@/components/RevealSection";
import { formatMonth, type LabRecord } from "@/lib/showcase";
import styles from "../LabSection.module.css";

const yearOf = ({ date }: LabRecord) => date?.match(/^\d{4}/)?.[0] || "Other";

export function Timeline({ records }: { records: LabRecord[] }) {
    const years = [...new Set(records.map(yearOf))];
    const [year, setYear] = useState("All");
    const [open, setOpen] = useState<Set<number>>(new Set([0]));
    const showing = (r: LabRecord) => year === "All" || yearOf(r) === year;
    const expanded = records.every((r, i) => !showing(r) || open.has(i));
    function toggle(indices: number[], expand: boolean) {
        const next = new Set(open);
        indices.forEach(i => { if (expand) next.add(i); else next.delete(i); });
        setOpen(next);
    }
    return (
        <>
            <div className={styles.tools}>
                <div className={styles.tabs} role="group" aria-label="Year">
                    {["All", ...years].map(label => (
                        <button type="button" key={label} aria-pressed={year === label} onClick={() => setYear(label)}>
                            {label}{label === "All" && <span>{records.length}</span>}
                        </button>
                    ))}
                </div>
                <button className={styles.expand} type="button" aria-label={expanded ? "Collapse all" : "Expand all"}
                    onClick={() => toggle(records.flatMap((record, i) => showing(record) ? [i] : []), !expanded)}>
                    <span>{expanded ? "Collapse all" : "Expand all"}</span>
                    {expanded ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
                </button>
            </div>
            {years.filter(y => year === "All" || year === y).map(y => (
                <RevealSection key={`${year}-${y}`} className={styles.year}>
                    <h2 data-enter="rise">{y}</h2>
                    <ol>
                        {records.map((entry, i) => {
                            if (yearOf(entry) !== y) return null;
                            const active = open.has(i);
                            return (
                                <li key={i} className={styles.event} data-enter="rise">
                                    <div className={styles.badge} aria-hidden>
                                        {entry.award ? <Award size={21} /> : <FileCheck2 size={19} />}
                                    </div>
                                    <h3>
                                        <button type="button" onClick={() => toggle([i], !active)}
                                            aria-expanded={active} aria-controls={`event-${i}`}>
                                            <span>
                                                {entry.date && <span className={styles.date}>{formatMonth(entry.date, true)}</span>}
                                                {entry.title}
                                                {entry.award && <span className={styles.prize}>{entry.award}</span>}
                                            </span>
                                            <ChevronDown size={20} aria-hidden />
                                        </button>
                                    </h3>
                                    <div className={styles.eventPanel} inert={!active} id={`event-${i}`}>
                                        <div className={styles.eventText}>
                                            {entry.team && <p><strong>Team</strong> {entry.team}</p>}
                                            <div className={styles.prose}><MarkdownRenderer content={entry.body} /></div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </RevealSection>
            ))}
        </>
    );
}
