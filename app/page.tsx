import { HomeView, type LogRow } from "@/components/home/HomeView";
import { getCachedActivity, getCachedMembers, getCachedNotices, getCachedPosts, getCachedUserMap } from "@/lib/data-cache";
import { getViewer, isPinned, visibleTo } from "@/lib/members";
import { dotDate } from "@/lib/sdcard/util";
import { displayTags } from "@/lib/utils";

// Rendered per request for the signed-in viewer; the shared data comes from lib/data-cache.
export const dynamic = "force-dynamic";

export default async function Home() {
    const [viewer, allPosts, notices, members, userMap] = await Promise.all([
        getViewer(), getCachedPosts(), getCachedNotices(), getCachedMembers(), getCachedUserMap(),
    ]);
    const posts = visibleTo(allPosts, viewer);
    const activity = await getCachedActivity(posts.map(p => p.slug));

    const byId = new Map(members.map(m => [m.id, m]));
    const rows: LogRow[] = posts.map((post) => {
        const member = byId.get(post.userId);
        const discussion = activity?.get(post.slug);
        return {
            slug: post.slug,
            title: post.title,
            date: dotDate(post.rawDate),
            tags: displayTags(post.tag, viewer.isMember),
            author: member?.name || userMap.get(post.userId) || "Physical Lab",
            // Shown at 24px: PocketBase's 100x100 thumbnail instead of the full upload.
            avatar: member?.avatar ? `${member.avatar}?thumb=100x100` : null,
            member: Boolean(member),
            comments: discussion?.count ?? 0,
            lastComment: discussion?.last ?? "",
        };
    });
    const news = visibleTo(notices, viewer)
        .sort((a, b) => Number(isPinned(b)) - Number(isPinned(a)))
        .slice(0, 3)
        .map(n => ({ slug: n.slug, title: n.title, date: dotDate(n.rawDate), pinned: isPinned(n) }));

    return <HomeView posts={rows} news={news} canWrite={viewer.isMember} />;
}
