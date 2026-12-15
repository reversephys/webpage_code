import type { Metadata } from "next";
import { MembersView } from "@/components/member/MembersView";
import { getMembersSafe, getViewer, getVisiblePosts, toCards } from "@/lib/members";

export const metadata: Metadata = {
    title: "Members — Physical Lab",
};

export const dynamic = "force-dynamic"; // the member list and post counts are read per request

export default async function MemberPage() {
    const viewer = await getViewer();
    const [members, posts] = await Promise.all([getMembersSafe(), getVisiblePosts(viewer)]);
    return <MembersView cards={toCards(members, posts, viewer)} />;
}
