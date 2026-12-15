"use client";

import { Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { GridSlot } from "@/components/member/CardSlots";
import type { CardMember } from "@/lib/sdcard/design";
import { bumpEpoch } from "@/lib/sdcard/store";

const FILTERS = [
    { role: "", label: "All" },
    { role: "Staff", label: "Staff" },
    { role: "Researcher", label: "Researchers" },
];

export function MembersView({ cards }: { cards: CardMember[] }) {
    const [role, setRole] = useState("");
    const [query, setQuery] = useState("");
    const field = useRef<HTMLInputElement>(null);
    const needle = query.trim().toLowerCase();
    const members = cards.filter((c) =>
        (!role || role === c.role) &&
        (!needle || [c.name, ...c.field].some((value) => value.toLowerCase().includes(needle))),
    );

    function search(value: string) {
        setQuery(value);
        bumpEpoch();
    }

    return (
        <main id="vMembers" className="sd">
            <section className="mx">
                <div className="mx-head">
                    <h1 className="mx-title">Members</h1>
                    <div className="mx-tools">
                        <div className="seg" role="group" aria-label="Filter by role">
                            {FILTERS.map((f) => (
                                <button
                                    key={f.role}
                                    className={role === f.role ? "on" : undefined}
                                    aria-pressed={role === f.role}
                                    disabled={!!f.role && !cards.some((c) => c.role === f.role)}
                                    onClick={() => { setRole(f.role); bumpEpoch(); }}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                        <div className="mx-search">
                            <Search size={16} aria-hidden />
                            <input
                                ref={field}
                                value={query}
                                onChange={(e) => search(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Escape") search(""); }}
                                aria-label="Search members by name or research area"
                                placeholder="Name or research area"
                            />
                            {query && <button type="button" aria-label="Clear search" onClick={() => { search(""); field.current?.focus(); }}><X size={16} /></button>}
                        </div>
                    </div>
                </div>
                {members.length ? (
                    <div className="mgrid">
                        {members.map((c, i) => (
                            <GridSlot key={c.id} card={c} order={i} />
                        ))}
                    </div>
                ) : (
                    <p role="status" className="empty">
                        {cards.length ? "No members match your search." : "Couldn’t load the member list. Please try again later."}
                    </p>
                )}
            </section>
        </main>
    );
}
