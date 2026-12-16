import { revalidateTag, unstable_cache } from "next/cache";
import { getAllPosts as readPosts, type BlogPost } from "@/lib/blog";
import { fetchActivity, type Activity } from "@/lib/discussion";
import { getMembers, type Member } from "@/lib/members";
import { getAllPosts as readNotices, type NoticePost } from "@/lib/notice";
import { getUserNames } from "@/lib/users";

/*
 * Data every visitor sees the same way, kept between requests.
 *
 * Pages that depend on the viewer (home, members) still render per request, but they no
 * longer re-read every post folder and query PocketBase several times on each one. Routes
 * that change this data call `expireCache`, so the next request (usually the author's own)
 * reads it fresh. Changes made elsewhere, such as in the PocketBase admin or by the nightly
 * Contents pull, show up within MAX_AGE seconds. Failed reads are never cached: they fall
 * back to an uncached read, as before.
 */

export const CacheTag = {
    posts: "blog-posts",
    notices: "notices",
    users: "users",
    comments: "comments",
} as const;
type CacheTagName = (typeof CacheTag)[keyof typeof CacheTag];

const MAX_AGE = 60;

const posts = unstable_cache(() => readPosts({ strictTags: true }), ["blog-posts"], { revalidate: MAX_AGE, tags: [CacheTag.posts] });
const notices = unstable_cache(() => readNotices({ strictTags: true }), ["notices"], { revalidate: MAX_AGE, tags: [CacheTag.notices] });
const members = unstable_cache(getMembers, ["members"], { revalidate: MAX_AGE, tags: [CacheTag.users] });
const userNames = unstable_cache(getUserNames, ["user-names"], { revalidate: MAX_AGE, tags: [CacheTag.users] });
const activity = unstable_cache(fetchActivity, ["comment-activity"], { revalidate: MAX_AGE, tags: [CacheTag.comments] });

export async function getCachedPosts(): Promise<BlogPost[]> {
    try {
        return await posts();
    } catch {
        return readPosts();
    }
}

export async function getCachedNotices(): Promise<NoticePost[]> {
    try {
        return await notices();
    } catch {
        return readNotices();
    }
}

/** Lab members; an unreachable PocketBase gives an empty list instead of an error page. */
export async function getCachedMembers(): Promise<Member[]> {
    try {
        return await members();
    } catch (error) {
        console.error("Failed to fetch members:", error);
        return [];
    }
}

export async function getCachedUserMap(): Promise<Map<string, string>> {
    try {
        return new Map(await userNames());
    } catch {
        return new Map<string, string>();
    }
}

/** Comment activity per article, or null when comments cannot be read (the feed still renders). */
export async function getCachedActivity(slugs: string[]): Promise<Map<string, Activity> | null> {
    try {
        return new Map(await activity(slugs));
    } catch {
        return null;
    }
}

/** Expire cached data right after this app changes it, so the next request reads it fresh. */
export function expireCache(...tags: CacheTagName[]) {
    for (const tag of tags) revalidateTag(tag, { expire: 0 });
}
