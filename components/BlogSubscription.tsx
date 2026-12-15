"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Rss } from "lucide-react";

export function BlogSubscription() {
    const link = useRef<HTMLAnchorElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const [copied, setCopied] = useState(false);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    async function copyFeed() {
        if (!link.current) return;
        const url = link.current.href;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 2000);
        } catch {
            window.prompt("Copy this URL into your RSS reader", url);
        }
    }

    return (
        <div className="inline-flex shrink-0 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-sans">
            <a ref={link} href="/rss.xml" type="application/rss+xml"
                aria-label="Open RSS feed for public posts" title="Open RSS feed for public posts"
                className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 motion-safe:transition-colors">
                <Rss size={16} aria-hidden /> RSS
            </a>
            <button type="button" onClick={copyFeed} aria-label="Copy RSS feed URL"
                title={copied ? "Copied" : "Copy RSS feed URL"}
                className="grid w-10 cursor-pointer place-items-center border-l border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 motion-safe:transition-colors">
                {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            </button>
            <span role="status" className="sr-only">{copied && "RSS feed URL copied"}</span>
        </div>
    );
}
