import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileView, type ProfilePost } from "@/components/member/ProfileView";
import { getCachedMembers, getCachedPosts } from "@/lib/data-cache";
import { getViewer, toCards, visibleTo } from "@/lib/members";
import { dotDate } from "@/lib/sdcard/util";
import { displayTags } from "@/lib/utils";

interface Props {
    params: Promise<{ name: string }>;
}

export const dynamic = "force-dynamic";

function handleOf(param: string): string {
    try {
        return decodeURIComponent(param);
    } catch {
        return param;
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { name } = await params;
    return { title: `${handleOf(name)} — Physical Lab` };
}

export default async function MemberProfilePage({ params }: Props) {
    const { name } = await params;
    const handle = handleOf(name);

    const [viewer, members, allPosts] = await Promise.all([getViewer(), getCachedMembers(), getCachedPosts()]);
    const posts = visibleTo(allPosts, viewer);
    const at = members.findIndex((m) => m.name === handle);
    if (at < 0) notFound();

    const cards = toCards(members, posts, viewer);
    const own: ProfilePost[] = posts
        .filter((p) => p.userId === members[at].id)
        .map((p) => ({
            slug: p.slug,
            title: p.title,
            date: dotDate(p.rawDate),
            tags: displayTags(p.tag, viewer.isMember),
        }));

    return (
        <ProfileView
            key={cards[at].id}
            member={cards[at]}
            intro={members[at].introduction}
            posts={own}
            cards={cards}
            publicOnly={!viewer.isMember}
        />
    );
}
