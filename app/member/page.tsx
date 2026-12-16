import type { Metadata } from "next";
import { MembersView } from "@/components/member/MembersView";
import { getCachedMembers, getCachedPosts } from "@/lib/data-cache";
import { getViewer, toCards, visibleTo } from "@/lib/members";

export const metadata: Metadata = {
    title: "Members — Physical Lab",
};

export const dynamic = "force-dynamic"; // post counts depend on the viewer; the shared data comes from lib/data-cache

export default async function MemberPage() {
    const [viewer, members, posts] = await Promise.all([getViewer(), getCachedMembers(), getCachedPosts()]);
    return <MembersView cards={toCards(members, visibleTo(posts, viewer), viewer)} />;
}
