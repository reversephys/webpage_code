import type { Metadata } from "next";
import { LabView } from "@/components/about/LabView";
import { getCachedMembers, getCachedPosts } from "@/lib/data-cache";
import { pickFan, toCards, visibleTo } from "@/lib/members";

export const metadata: Metadata = {
    title: "About — Physical Lab",
    description: "Defining the Frontiers of the Physical Layer",
};

// Every visitor sees the same public card faces (post counts and the first public topic),
// so the page is built once and refreshed at most every minute, or as soon as posts or
// members change through this app (see lib/data-cache.ts).
export const revalidate = 60;

export default async function AboutPage() {
    const visitor = { isMember: false };
    const [members, posts] = await Promise.all([getCachedMembers(), getCachedPosts().catch(() => [])]);
    const fan = pickFan(toCards(members, visibleTo(posts, visitor), visitor)).map((card) => ({
        ...card,
        field: card.field.slice(0, 1),
    }));

    return <LabView fan={fan} />;
}
