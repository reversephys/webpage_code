"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
    ArrowRight, Bookmark, ChevronDown, ChevronRight, Megaphone,
    MessageCircle, PenLine, Search, SlidersHorizontal, X,
} from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { Masthead } from "./Masthead";
import "./home.css";

export interface LogRow {
    slug: string;
    title: string;
    date: string;
    tags: string[];
    author: string;
    member: boolean;
    avatar: string | null;
    comments: number;
    lastComment: string;
}

interface News {
    slug: string;
    title: string;
    date: string;
    pinned: boolean;
}

interface Props {
    posts: LogRow[];
    news: News[];
    canWrite: boolean;
}

const PAGE = 10;
const choices = { latest: "Latest", replies: "Active", saved: "Saved" };
type Tab = keyof typeof choices;

function popularTopics(posts: LogRow[]) {
    const uses = new Map<string, { name: string; articles: Set<string> }>();
    for (const post of posts) {
        for (const name of post.tags) {
            const key = name.toLowerCase();
            if (key === "public" || key === "internal") continue;
            const item = uses.get(key) ?? { name, articles: new Set<string>() };
            item.articles.add(post.slug);
            uses.set(key, item);
        }
    }
    const topics = new Map<string, string>();
    for (const { name, articles } of [...uses.values()].sort((a, b) => b.articles.size - a.articles.size)) {
        const key = [...articles].join(",");
        if (!topics.has(key) && articles.size < posts.length) topics.set(key, name);
    }
    return [...topics.values()].slice(0, 9);
}

function Author({ post }: { post: LogRow }) {
    const portrait = (
        <>
            {post.avatar && <Image src={post.avatar} width={24} height={24} alt="" unoptimized />}
            <span>{post.author}</span>
        </>
    );
    return post.member
        ? <Link href={`/member/${encodeURIComponent(post.author)}`} className="note-writer" prefetch={false}>{portrait}</Link>
        : <span className="note-writer">{portrait}</span>;
}

function getSaved(key: string): string[] {
    try {
        const data: unknown = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(data)) return data.filter(item => typeof item === "string");
    } catch { /* Keep reading even when storage is disabled. */ }
    return [];
}

export function HomeView({ posts, news, canWrite }: Props) {
    const { user } = useAuth();
    const storageKey = "physical-lab:saved:" + (user?.id ?? "guest");
    const [saved, setSaved] = useState<string[]>([]);
    const [tab, setTab] = useState<Tab>("latest");
    const [tag, setTag] = useState("");
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(PAGE);
    const [filters, setFilters] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const searchButton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const sync = () => setSaved(getSaved(storageKey));
        const id = requestAnimationFrame(sync);
        window.addEventListener("storage", sync);
        return () => {
            cancelAnimationFrame(id);
            window.removeEventListener("storage", sync);
        };
    }, [storageKey]);

    const save = (slug: string) => {
        const next = saved.includes(slug) ? saved.filter(item => item !== slug) : [...saved, slug];
        setSaved(next);
        try { localStorage.setItem(storageKey, JSON.stringify(next)); }
        catch { /* Private browsing can restrict persistent storage. */ }
    };
    const closeSearch = () => {
        setQuery("");
        setSearchOpen(false);
        searchButton.current?.focus();
    };
    const filterBy = (value: string) => {
        setTag(tag.toLowerCase() === value.toLowerCase() ? "" : value);
        setLimit(PAGE);
        setFilters(false);
        document.getElementById("logs")?.scrollIntoView({ block: "start" });
    };
    const showAll = () => {
        setTab("latest");
        setTag("");
        setLimit(PAGE);
        setFilters(false);
        closeSearch();
    };
    const topics = popularTopics(posts);
    const term = query.trim().toLowerCase().replace(/^#/, "");
    const matching = posts.filter(p =>
        (tab !== "saved" || saved.includes(p.slug))
        && (tab !== "replies" || p.comments)
        && (!tag || p.tags.some(t => t.toLowerCase() === tag.toLowerCase()))
        && (!term || [p.title, p.author, ...p.tags].some(t => t.toLowerCase().includes(term)))
    );
    if (tab === "replies") matching.sort((a, b) => b.lastComment.localeCompare(a.lastComment));

    const topicList = (
        <div className="note-topics">
            {topics.map(t => (
                <button key={t} type="button" onClick={() => filterBy(t)} aria-pressed={tag.toLowerCase() === t.toLowerCase()}>
                    {t}
                </button>
            ))}
        </div>
    );

    return (
        <main className="notes">
            <Masthead />
            {news[0] && (
                <Link className="notes-alert" href={`/notice/${news[0].slug}`}>
                    <Megaphone size={16} aria-label="Notice" />
                    <span>{news[0].title}</span><ChevronRight size={15} aria-hidden />
                </Link>
            )}

            <div className="notes-grid">
                <section id="logs" aria-label="Posts">
                    <div className="notes-controls" data-search={searchOpen}>
                        <div className="note-tabs" role="group" aria-label="Post filters">
                            {(Object.keys(choices) as Tab[]).map(t => t === "replies" && !posts.some(p => p.comments) ? null : (
                                <button type="button" key={t} aria-pressed={tab === t}
                                    title={t === "replies" ? "Posts with the most recent comments" : undefined}
                                    onClick={() => { setTab(t); setLimit(PAGE); }}>
                                    {choices[t]}
                                </button>
                            ))}
                        </div>
                        <div className="notes-find">
                            <Search size={17} aria-hidden />
                            <input ref={input} placeholder="Search posts" aria-label="Search by title, author, or tag"
                                value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE); }}
                                onKeyDown={e => { if (e.key === "Escape") closeSearch(); }} />
                            {(query || searchOpen) && <button type="button" onClick={closeSearch} aria-label="Clear search"><X size={16} /></button>}
                        </div>
                        <button ref={searchButton} type="button" className="notes-open" aria-label="Open search"
                            onClick={() => { setSearchOpen(true); requestAnimationFrame(() => input.current?.focus()); }}>
                            <Search size={19} />
                        </button>
                        {topics.length > 0 && (
                            <button type="button" className="notes-open" aria-expanded={filters}
                                aria-label="Filter by topic" onClick={() => setFilters(!filters)}>
                                <SlidersHorizontal size={18} />
                            </button>
                        )}
                        {canWrite && <Link className="notes-write" href="/blog/write" aria-label="Write"><PenLine size={16} /><span>Write</span></Link>}
                    </div>
                    {filters && <div className="notes-mobile-filters">{topicList}</div>}
                    {tag && <button className="notes-active" type="button" onClick={() => filterBy("")} aria-label={"Remove filter for " + tag}>#{tag}<X size={14} /></button>}
                    <p className="sr-only" role="status">{choices[tab]}, {matching.length} {matching.length === 1 ? "post" : "posts"}</p>
                    <ul className="notes-list">
                        {matching.slice(0, limit).map(p => {
                            const href = `/blog/${p.slug}`;
                            const marked = saved.includes(p.slug);
                            return (
                                <li key={p.slug}>
                                    <h2><Link className="note-title" href={href} prefetch={false}>{p.title}</Link></h2>
                                    <div className="note-meta">
                                        <Author post={p} />
                                        <time dateTime={p.date.replaceAll(".", "-")}>{p.date}</time>
                                        <div className="note-tags">
                                            {p.tags.slice(0, 2).map(t => (
                                                <button key={t} onClick={() => filterBy(t)} type="button" aria-pressed={tag.toLowerCase() === t.toLowerCase()}>#{t}</button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="note-actions">
                                        <Link href={href + "#comments"} prefetch={false} aria-label={`${p.comments ? p.comments + " " : ""}${p.comments === 1 ? "Comment" : "Comments"} on ${p.title}`} title="View comments">
                                            <MessageCircle size={18} aria-hidden />
                                            {p.comments > 0 && <span>{p.comments}</span>}
                                        </Link>
                                        <button type="button" onClick={() => save(p.slug)} aria-pressed={marked}
                                            aria-label={"Save " + p.title} title={marked ? "Remove from saved posts" : "Save in this browser"}>
                                            <Bookmark size={18} fill={marked ? "currentColor" : "none"} />
                                        </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    {!matching.length && (
                        <div className="notes-empty">
                            <p>{!posts.length ? "No posts yet." : term || tag ? "No posts match your search or filters." : "You haven’t saved any posts yet."}</p>
                            {!!posts.length && <button onClick={showAll} type="button">View latest posts</button>}
                        </div>
                    )}
                    {limit < matching.length && (
                        <button className="notes-more" type="button" onClick={() => setLimit(limit + PAGE)}>
                            Show more <ChevronDown size={16} aria-hidden />
                        </button>
                    )}
                </section>
                <aside className="notes-rail">
                    {!!news.length && (
                        <section id="notice">
                            <h2>
                                <Link href="/notice">Notices<ArrowRight size={17} aria-hidden /></Link>
                            </h2>
                            {news.map(item => (
                                <Link key={item.slug} className="note-notice" href={`/notice/${item.slug}`}>
                                    <span>{item.title}</span>
                                    <time dateTime={item.date.replaceAll(".", "-")}>{item.date}</time>
                                </Link>
                            ))}
                        </section>
                    )}
                    {!!topics.length && (
                        <section>
                            <div className="notes-topics-head">
                                <h2>Popular topics</h2>
                                <Link className="note-map" href="/knowledge">Topic map <ArrowRight size={15} aria-hidden /></Link>
                            </div>
                            {topicList}
                        </section>
                    )}
                </aside>
            </div>
        </main>
    );
}
