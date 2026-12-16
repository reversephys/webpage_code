"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";

export function SiteFooter() {
    const pathname = usePathname();
    if (pathname === "/member" || pathname.startsWith("/member/")) return null;

    return (
        <footer className="site-footer" id="foot">
            <span>© {new Date().getFullYear()} Physical Lab</span>
            <nav aria-label="Footer">
                <Link href="/notice">Notices</Link>
                <Link href="/blog">Posts</Link>
                <Link href="/member">Members</Link>
                <Link href="/about">About</Link>
            </nav>
            <button type="button" onClick={() => window.scrollTo({ top: 0 })}>
                Back to top <ArrowUp size={16} aria-hidden />
            </button>
        </footer>
    );
}
