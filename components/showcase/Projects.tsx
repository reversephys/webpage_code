"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid, List, Plus, X } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { formatMonth, type LabRecord } from "@/lib/showcase";
import { ProjectReel, coverFor } from "./ProjectReel";
import { Exhibit } from "./Exhibit";
import { ProjectArt } from "./ProjectArt";
import styles from "../LabSection.module.css";

function periodLabel(period: string) {
    return period.split(/\s+[-–—]\s+/).map(value => formatMonth(value)).join(" – ");
}

function stateOf({ period }: LabRecord) {
    if (!period) return null;
    if (/present|ongoing|current/i.test(period)) return "Ongoing";
    return /\d{4}[./-]\d{1,2}\s*$/.test(period) ? "Completed" : null;
}

function Period({ project }: { project: LabRecord }) {
    if (!project.period) return null;
    return (
        <span className={styles.period}>
            {stateOf(project) === "Ongoing" && <span className={styles.activeDot} />}
            {periodLabel(project.period)}
        </span>
    );
}

export function Projects({ records, preamble }: { records: LabRecord[]; preamble: string }) {
    const [filter, setFilter] = useState("All");
    const [layout, setLayout] = useState("List");
    const [selected, setSelected] = useState<LabRecord | null>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        if (selected) dialog.current?.showModal();
    }, [selected]);
    const visible = records.filter(record => filter === "All" || stateOf(record) === filter);

    const cards = records.map(record => ({
        record,
        status: stateOf(record),
        period: record.period ? periodLabel(record.period) : "",
    }));

    return (
        <main>
            <ProjectReel cards={cards} open={setSelected} modalOpen={!!selected} />
            <section id="archive" className={`${styles.section} ${styles.index}`} aria-label="Project archive">
                <div className={styles.indexHeader}>
                    <h2>Project index</h2>
                    <Link href="/achievements">Achievements <ArrowRight size={16} aria-hidden /></Link>
                </div>
                {preamble && <article className={styles.prose}><MarkdownRenderer content={preamble} /></article>}
                <div className={styles.tools}>
                    <div className={styles.tabs} role="group" aria-label="Project status">
                        {["All", "Ongoing", "Completed"].map(label => {
                            const count = label === "All" ? records.length : records.filter(r => stateOf(r) === label).length;
                            return count > 0 && (
                                <button type="button" key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
                                    {label} <span>{count}</span>
                                </button>
                            );
                        })}
                    </div>
                    <div className={styles.switch} role="group" aria-label="Project layout">
                        {["Grid", "List"].map(view => (
                            <button key={view} type="button" onClick={() => setLayout(view)}
                                aria-pressed={view === layout} aria-label={view + " view"} title={view + " view"}>
                                {view === "Grid" ? <LayoutGrid size={17} /> : <List size={19} />}
                            </button>
                        ))}
                    </div>
                </div>
                <ul className={layout === "Grid" ? styles.gallery : styles.list}>
                    {visible.map((project, index) => (
                        <li key={project.title + index} className={styles.project}>
                            <div className={styles.art}><ProjectArt title={project.title} /></div>
                            <div className={styles.caption}>
                                <Period project={project} />
                                <h2>
                                    <button type="button" aria-haspopup="dialog" onClick={() => setSelected(project)}>
                                        {project.title}
                                        <Plus className={styles.arrow} aria-hidden size={20} />
                                    </button>
                                </h2>
                                {project.role && <p>{project.role}</p>}
                            </div>
                        </li>
                    ))}
                </ul>
                <dialog ref={dialog} aria-labelledby="project-name" className={styles.dialog}
                    onClose={() => setSelected(null)}
                    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
                    {selected && (
                        <article>
                            <button type="button" className={styles.close} aria-label="Close project"
                                onClick={() => dialog.current?.close()}><X size={19} /></button>
                            {coverFor(selected.title) === "scope"
                                ? <div className={styles.instrument}><Exhibit kind="scope" /></div>
                                : <div className={styles.art}><ProjectArt title={selected.title} /></div>}
                            <div className={styles.details}>
                                <Period project={selected} />
                                <h2 id="project-name">{selected.title}</h2>
                                {selected.role && <p>{selected.role}</p>}
                                <div className={styles.prose}><MarkdownRenderer content={selected.body} /></div>
                            </div>
                        </article>
                    )}
                </dialog>
            </section>
        </main>
    );
}
