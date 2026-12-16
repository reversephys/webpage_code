"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Loader2, Pin, Plus, Search, X } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { BlogSubscription } from "@/components/BlogSubscription";
import type { BlogPost } from "@/lib/blog";
import type { NoticePost } from "@/lib/notice";
import { dotDate } from "@/lib/sdcard/util";
import { displayTags } from "@/lib/utils";
import styles from "./PostArchive.module.css";

const sections = {
    blog: {
        title: "All posts",
        placeholder: "Search posts",
        searchLabel: "Search posts by title, author, tag, or summary",
        writePermission: 3,
    },
    notice: {
        title: "Notices",
        placeholder: "Search notices",
        searchLabel: "Search notices by title, tag, or summary",
        writePermission: 4,
    },
};

const PAGE_SIZE = 10;
type Section = keyof typeof sections;
type Post = NoticePost & Pick<BlogPost, "authorName">;

function pinned(post: Post) {
    return post.tag.split(",").some((tag) => tag.trim().toLowerCase() === "pinned");
}

// Reveal the next local batch before the button enters view. Keep a manual fallback.
export function ArchiveMore({ onMore }: { onMore: () => void }) {
    const button = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!button.current || !("IntersectionObserver" in window)) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) onMore();
        }, { rootMargin: "0px 0px 300px 0px" });
        observer.observe(button.current);
        return () => observer.disconnect();
    }, [onMore]);

    return (
        <button className={styles.more} ref={button} type="button" onClick={onMore}>
            <Plus size={16} aria-hidden="true" /> Load more
        </button>
    );
}

export function PostArchive({ section }: { section: Section }) {
    const { user, loading } = useAuth();
    // Remount when the viewer changes so previous results never stay on screen.
    return (
        <Archive
            key={`${section}-${user?.id}-${user?.permission_group}`}
            section={section}
            permission={Number(user?.permission_group ?? 0)}
            waiting={loading}
        />
    );
}

function Archive({ section, permission, waiting }: { section: Section; permission: number; waiting: boolean }) {
    const { title, placeholder, searchLabel, writePermission } = sections[section];
    const items = section === "blog" ? "posts" : "notices";
    const [posts, setPosts] = useState<Post[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [query, setQuery] = useState("");
    const [visible, setVisible] = useState(PAGE_SIZE);
    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (waiting || failed) return;
        const controller = new AbortController();
        const { signal } = controller;
        async function load() {
            try {
                const res = await fetch(`/api/${section}/posts`, { signal });
                if (!res.ok) throw new Error("Could not load posts");
                const data: Post[] = await res.json();
                // Stable sort retains the API's chronological order within each group.
                data.sort((a, b) => Number(pinned(b)) - Number(pinned(a)));
                if (!signal.aborted) setPosts(data);
            } catch {
                if (!signal.aborted) setFailed(true);
            }
        }
        load();
        return () => controller.abort();
    }, [section, waiting, failed]);

    const term = query.trim().toLowerCase();
    const matches = term
        ? posts?.filter((post) =>
              [post.title, post.authorName, post.tag, post.excerpt, section === "blog" ? post.content : ""].some((field) => field?.toLowerCase().includes(term))
          )
        : posts;

    function search(value: string) {
        setQuery(value);
        setVisible(PAGE_SIZE);
    }

    return (
        <main className={styles.archive}>
            <header className={styles.header}>
                <div className={styles.heading}>
                    <h1>{title}</h1>
                    {permission >= writePermission && (
                        <Link className={styles.write} href={`/${section}/write`}>
                            <Plus size={16} aria-hidden="true" /> Write
                        </Link>
                    )}
                </div>
                <div className={styles.tools}>
                    <div className={styles.search} role="search">
                        <Search size={18} strokeWidth={1.7} aria-hidden="true" />
                        <input
                            type="search"
                            ref={input}
                            value={query}
                            onChange={(e) => search(e.target.value)}
                            placeholder={placeholder}
                            aria-label={searchLabel}
                        />
                        {query && (
                            <button type="button" aria-label="Clear search" onClick={() => {
                                search("");
                                input.current?.focus();
                            }}>
                                <X size={16} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    {section === "blog" && <BlogSubscription />}
                </div>
            </header>
            <span className="sr-only" role="status">
                {term && matches?.length ? `${matches.length} ${matches.length === 1 ? "result" : "results"}` : ""}
            </span>

            {failed ? (
                <div className={styles.status} role="alert">
                    Could not load {items}.
                    <button type="button" onClick={() => setFailed(false)}>Try again</button>
                </div>
            ) : !matches ? (
                <p className={styles.status} role="status">
                    <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />
                    Loading {items}…
                </p>
            ) : matches.length === 0 ? (
                <p className={styles.status} role="status">
                    {term ? "No results found." : `No ${items} yet.`}
                </p>
            ) : (
                <ol>
                    {matches.slice(0, visible).map((post) => {
                        const tags = displayTags(post.tag, permission >= 3);
                        return (
                            <li key={post.slug}>
                                <Link className={styles.entry} href={`/${section}/${post.slug}`} prefetch={false} aria-label={post.title}>
                                    <div className={styles.meta}>
                                        {pinned(post) && (
                                            <span className={styles.pinned}>
                                                <Pin size={13} aria-hidden="true" /> Pinned
                                            </span>
                                        )}
                                        {post.authorName && post.authorName !== "Unknown" && <b>{post.authorName}</b>}
                                        <time dateTime={dotDate(post.rawDate).replaceAll(".", "-")}>
                                            {dotDate(post.rawDate)}
                                        </time>
                                    </div>
                                    <div className={styles.body}>
                                        <h2>{post.title}</h2>
                                        {post.excerpt && (
                                            <p className="line-clamp-2">
                                                {post.excerpt}
                                            </p>
                                        )}
                                        {tags.length > 0 && (
                                            <div className={styles.tags}>
                                                {tags.map((tag) => <span key={tag}>{tag}</span>)}
                                            </div>
                                        )}
                                    </div>
                                    {section === "blog" && post.thumbnail && (
                                        <div className={styles.thumbnail}>
                                            <Image src={post.thumbnail} alt="" width={400} height={260} />
                                        </div>
                                    )}
                                    <ArrowRight className={styles.arrow} strokeWidth={1.5} aria-hidden="true" />
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            )}
            {matches && visible < matches.length && (
                <ArchiveMore onMore={() => setVisible((n) => n + PAGE_SIZE)} />
            )}
        </main>
    );
}
