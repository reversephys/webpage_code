import Link from "next/link";
import { KnowledgeRing } from "@/components/KnowledgeRing";
import { getServerUserFromCookie } from "@/lib/auth-server";
import { getKnowledgeGraph } from "@/lib/knowledge";
import type { KnowledgeNote } from "@/lib/knowledge-map";
import styles from "@/components/PostArchive.module.css";
import "./knowledge.css";

export const metadata = { title: "Topic map — Physical Lab" };

/** Posts listed under a subject before "more": the newest come first. */
const INDEX_LIMIT = 8;

function PostList({ notes, className = "" }: { notes: KnowledgeNote[]; className?: string }) {
    return (
        <ul className={`space-y-5 ${className}`}>
            {notes.map((note) => (
                <li key={note.slug}>
                    <Link href={note.url} className="block group">
                        <span className="block mb-1 text-xs tabular-nums text-gray-400">
                            {note.date}
                        </span>
                        <h3 className="text-xl font-semibold tracking-tight leading-snug break-keep group-hover:underline decoration-1 underline-offset-4">
                            {note.title}
                        </h3>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

/**
 * The knowledge map: every blog post on one ring, grouped by subject, with
 * the links between posts, and one list per subject below. How posts are
 * grouped is set in lib/knowledge-map.ts.
 */
export default async function KnowledgePage() {
    const user = await getServerUserFromCookie();
    const permGroup = user?.permission_group !== undefined ? Number(user.permission_group) : -1;
    const graph = await getKnowledgeGraph(permGroup >= 3);

    const areaName = new Map(graph.areas.map((area) => [area.id, area.name]));
    const groups = graph.subjects
        .map((subject) => ({ subject, notes: graph.notes.filter((note) => note.subject === subject.id) }))
        .filter((group) => group.notes.length > 0);

    return (
        <main className={`kb ${styles.archive}`}>
            <header className={styles.header}>
                <h1>Topic map</h1>
            </header>
            <div className="mx-auto mt-8 max-w-6xl">

                {graph.notes.length === 0 ? (
                    <p className={styles.status}>No posts yet.</p>
                ) : (
                    <>
                        <KnowledgeRing graph={graph} />

                        {/* Works without JavaScript too: every post is listed here. */}
                        <section aria-label="Posts by topic" className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-14 mt-16">
                            {groups.map(({ subject, notes }) => (
                                <div key={subject.id}>
                                    <div className="gap-2 flex-wrap border-b border-gray-200 dark:border-gray-800 pb-4 mb-6 flex items-center justify-between">
                                        <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-(--accent)" />
                                            {subject.name}
                                        </h2>
                                        <span className="text-sm text-gray-400">
                                            {areaName.get(subject.area)}
                                        </span>
                                    </div>
                                    <PostList notes={notes.slice(0, INDEX_LIMIT)} />
                                    {notes.length > INDEX_LIMIT && (
                                        <details className="group mt-5">
                                            <summary className="cursor-pointer list-none text-sm text-gray-400 hover:text-foreground transition-colors [&::-webkit-details-marker]:hidden">
                                                <span className="group-open:hidden">Show {notes.length - INDEX_LIMIT} more</span>
                                                <span className="hidden group-open:inline">Show less</span>
                                            </summary>
                                            <PostList notes={notes.slice(INDEX_LIMIT)} className="mt-5" />
                                        </details>
                                    )}
                                </div>
                            ))}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}
