import { createHash } from "node:crypto";
import { getBlogRss } from "@/lib/blog-rss";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    const feed = await getBlogRss();
    const etag = `"${createHash("sha256").update(feed).digest("hex")}"`;
    const headers = {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, no-cache",
        ETag: etag,
    };
    const matches = request.headers.get("if-none-match")?.split(",")
        .some(tag => tag.trim().replace(/^W\//, "") === etag || tag.trim() === "*");
    return matches ? new Response(null, { status: 304, headers }) : new Response(feed, { headers });
}
