"use client";

import { pb } from "@/lib/pocketbase";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArchiveMore } from "@/components/PostArchive";
import styles from "@/components/PostArchive.module.css";
import { Trash2, Plus, ArrowUpRight, X, Loader2, Search } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

interface Article {
    title: string;
    link: string;
    pubDate: string;
    isoDate: string;
    snippet: string;
    source: string;
    feedUrl?: string;
    imageUrl?: string | null;
    isHot?: boolean;
}

export default function NewsPage() {
    const { user } = useAuth();
    const [feeds, setFeeds] = useState<string[]>([]);
    const [articles, setArticles] = useState<Article[]>([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [query, setQuery] = useState("");

    // Feed Management
    const [newFeedUrl, setNewFeedUrl] = useState("");
    const [addingFeed, setAddingFeed] = useState(false);

    const [visibleCount, setVisibleCount] = useState(10);

    const fetchFeedsAndArticles = async (showLoadingState = true) => {
        if (showLoadingState) setLoading(true);
        setFailed(false);
        try {
            // Fetch feeds list
            const feedsRes = await fetch("/api/news/feeds");
            if (feedsRes.ok) {
                const feedsList = await feedsRes.json();
                setFeeds(feedsList);
            }

            // Fetch unified articles list
            const articlesRes = await fetch("/api/news/articles");
            if (!articlesRes.ok) throw new Error("Could not load the news feed.");
            const articlesList = await articlesRes.json();
            setArticles(articlesList);
        } catch (error) {
            setFailed(true);
            console.error("Failed to load feed data", error);
        } finally {
            if (showLoadingState) setLoading(false);
        }
    };

    useEffect(() => {
        fetchFeedsAndArticles();
    }, []);

    const handleAddFeed = async () => {
        if (!newFeedUrl.trim()) return;
        setAddingFeed(true);
        try {
            const res = await fetch("/api/news/feeds", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${pb.authStore.token}`,
                },
                body: JSON.stringify({ url: newFeedUrl }),
            });
            if (res.ok) {
                setNewFeedUrl("");
                // Refresh both the feed list and articles
                await fetchFeedsAndArticles(true);
            } else {
                alert("Could not add this feed. Check the URL and make sure the feed is not already listed.");
            }
        } catch {
            alert("Could not add this feed.");
        } finally {
            setAddingFeed(false);
        }
    };

    const handleRemoveFeed = async (url: string) => {
        if (!confirm(`Remove ${url} from the news feed?`)) return;
        try {
            const res = await fetch("/api/news/feeds", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${pb.authStore.token}`,
                },
                body: JSON.stringify({ url }),
            });
            if (res.ok) {
                // Refresh both the feed list and articles
                await fetchFeedsAndArticles(true);
            } else {
                alert("Could not remove this feed.");
            }
        } catch {
            alert("Could not remove this feed.");
        }
    };

    const trackClick = async (article: Article) => {
        try {
            // Fire and forget
            fetch("/api/news/click", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    link: article.link,
                    title: article.title,
                    snippet: article.snippet || ""
                }),
            });
        } catch (e) {
            console.error("Tracking error", e);
        }
    };

    const filteredArticles = query.trim()
        ? articles.filter((article) => {
            const q = query.trim().toLowerCase();
            return (
                article.title.toLowerCase().includes(q) ||
                article.snippet.toLowerCase().includes(q) ||
                article.source.toLowerCase().includes(q)
            );
        })
        : articles;

    useEffect(() => {
        setVisibleCount(10);
    }, [query]);

    const showSidebar = user && (user.permission_group || 0) >= 3;

    return (
        <main className={styles.archive}>
            <header className={styles.header}>
                <h1>News feed</h1>
                <div className={styles.tools} hidden={!loading && !articles.length}>
                    <div className={styles.search} role="search">
                        <Search size={18} strokeWidth={1.7} aria-hidden />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search news"
                            aria-label="Search news by title, summary, or source"
                        />
                        {query && (
                            <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                                <X size={16} aria-hidden />
                            </button>
                        )}
                    </div>
                </div>
            </header>
            <div className={`grid grid-cols-1 ${showSidebar ? 'lg:grid-cols-[minmax(0,1fr)_320px]' : ''} gap-12 items-start`}>
                <div>
                    {loading ? (
                        <div className={styles.status} role="status">
                            <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden />
                            Loading articles…
                        </div>
                    ) : failed ? (
                        <div className={styles.status} role="alert">
                            Could not load the news feed.
                            <button type="button" onClick={() => fetchFeedsAndArticles()}>Try again</button>
                        </div>
                    ) : !articles.length ? (
                        <p className={styles.status} role="status">
                            No news yet. <Link href="/blog">Browse lab posts</Link>
                        </p>
                    ) : filteredArticles.length === 0 ? (
                        <p className={styles.status} role="status">
                            No articles found.
                            <button type="button" onClick={() => setQuery("")}>Clear search</button>
                        </p>
                    ) : (
                        <div>
                            {filteredArticles.slice(0, visibleCount).map((article, idx) => {
                                const pubDateFormatted = article.isoDate || article.pubDate
                                    ? new Date(article.isoDate || article.pubDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                                    : "";

                                return (
                                    <Link
                                        key={`${article.link}-${idx}`}
                                        href={article.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => trackClick(article)}
                                        className={styles.entry}
                                    >
                                        <div className={styles.meta}>
                                            {pubDateFormatted && <time>{pubDateFormatted}</time>}
                                            <b>{article.source}</b>
                                            {article.isHot && <span className={styles.pinned}>Popular</span>}
                                        </div>
                                        <div className={styles.body}>
                                            <h2>{article.title}</h2>
                                            <p className="line-clamp-2">{article.snippet}</p>
                                        </div>
                                        {article.imageUrl && (
                                            <div className={styles.thumbnail}>
                                                <Image src={article.imageUrl} alt="" unoptimized width={360} height={218}
                                                    onError={(event) => { if (event.currentTarget.parentElement) event.currentTarget.parentElement.hidden = true; }}
                                                />
                                            </div>
                                        )}
                                        <ArrowUpRight className={styles.arrow} strokeWidth={1.55} aria-hidden />
                                    </Link>
                                );
                            })}

                            {visibleCount < filteredArticles.length && (
                                <ArchiveMore onMore={() => setVisibleCount((n) => n + 10)} />
                            )}
                        </div>
                    )}
                </div>

                {/* Right Column: Feed Manager (Only shown for permission >= 3) */}
                {showSidebar ? (
                    <aside className="lg:sticky lg:top-32 lg:mt-8 w-full">
                        <div className="bg-gray-50 dark:bg-gray-900/50 p-6 border border-gray-200 dark:border-gray-800 rounded-lg">
                            <h2 className="text-base tracking-tight mb-4 font-semibold">Manage RSS feeds</h2>
                            <div className="flex gap-2 mb-6">
                                <input
                                    type="url"
                                    value={newFeedUrl}
                                    onChange={(e) => setNewFeedUrl(e.target.value)}
                                    placeholder="https://example.com/rss"
                                    aria-label="RSS feed URL"
                                    className="min-w-0 flex-1 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:border-(--accent) rounded"
                                />
                                <button
                                    aria-label="Add feed"
                                    onClick={handleAddFeed}
                                    disabled={addingFeed || !newFeedUrl}
                                    className="bg-foreground text-background px-3 py-2 rounded hover:opacity-90 disabled:opacity-50 flex items-center justify-center"
                                >
                                    {addingFeed ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                </button>
                            </div>

                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                                {feeds.length === 0 ? (
                                    <p className="text-sm text-gray-400">No feeds yet.</p>
                                ) : (
                                    feeds.map((url) => (
                                        <div key={url} className="flex justify-between items-center group py-1 border-b border-gray-100 dark:border-gray-800 last:border-b-0">
                                            <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[200px]" title={url}>
                                                {url}
                                            </span>
                                            <button
                                                aria-label={`Remove ${url}`}
                                                onClick={() => handleRemoveFeed(url)}
                                                className="text-gray-300 hover:text-red-500 transition-colors md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </aside>
                ) : null}
            </div>
        </main>
    );
}
