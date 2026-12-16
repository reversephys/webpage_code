import { HomeView, type LogRow } from "@/components/home/HomeView";
import { getActivity } from "@/lib/discussion";
import { getMembersSafe, getViewer, getVisiblePosts, isPinned, visibleTo } from "@/lib/members";
import { getAllPosts as getAllNotices } from "@/lib/notice";
import { dotDate } from "@/lib/sdcard/util";
import { getUserMap } from "@/lib/users";
import { displayTags } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home() {
    const viewer = await getViewer();
    const visible = getVisiblePosts(viewer);
    const [posts, notices, members, userMap, activity] = await Promise.all([
        visible, getAllNotices(), getMembersSafe(), getUserMap(),
        visible.then(items => getActivity(items.map(p => p.slug))),
    ]);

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
            avatar: member?.avatar ?? null,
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
