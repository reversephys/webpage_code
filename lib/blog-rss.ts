import { getAllPosts, isPublicBlogPost, type BlogPost } from "./blog";
import { getUserMap } from "./users";
import { displayTags } from "./utils";

const SITE = "https://phylab.space";
const LIMIT = 20;

function xml(value: string) {
    // Drop characters XML 1.0 cannot represent, including stray UTF-16 surrogates.
    return value.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
        .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// The publisher stores server-local YYYYMMDDhhmmss. Older posts have only a date.
function published(raw: string) {
    const parts = /^(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})(\d{2}))?$/.exec(raw);
    if (!parts) return null;
    const [, year, month, day, hour = "00", minute = "00", second = "00"] = parts;
    const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}`);
    return date.getDate() === Number(day) ? date.toUTCString() : null;
}

function item(post: BlogPost, author?: string) {
    const link = `${SITE}/blog/${encodeURIComponent(post.slug)}`;
    const date = published(post.rawDate);
    const tags = displayTags(post.tag, false);
    return [
        "    <item>",
        `      <title>${xml(post.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        date && `      <pubDate>${date}</pubDate>`,
        author && `      <dc:creator>${xml(author)}</dc:creator>`,
        ...tags.map(tag => `      <category>${xml(tag)}</category>`),
        // Readers interpret descriptions as HTML. Preserve the excerpt as plain text.
        post.excerpt && `      <description><![CDATA[${xml(post.excerpt)}]]></description>`,
        "    </item>",
    ].filter(Boolean).join("\n");
}

export async function getBlogRss() {
    // Never personalize a syndicated response, even if the request has member cookies.
    const [posts, users] = await Promise.all([getAllPosts(), getUserMap()]);
    const items = posts.filter(isPublicBlogPost).slice(0, LIMIT)
        .map(post => item(post, users.get(post.userId)));
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Physical Lab — Posts</title>
    <link>${SITE}/blog</link>
    <description>Public research posts from the Physical Lab community.</description>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>\n`;
}
