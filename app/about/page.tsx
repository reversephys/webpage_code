import type { Metadata } from "next";
import { LabView } from "@/components/about/LabView";
import { getMembersSafe, getVisiblePosts, pickFan, toCards } from "@/lib/members";

export const metadata: Metadata = {
    title: "About — Physical Lab",
    description: "Defining the Frontiers of the Physical Layer",
};

// The public card faces use current post counts and the first public topic.
export const dynamic = "force-dynamic";

export default async function AboutPage() {
    const visitor = { isMember: false };
    const [members, posts] = await Promise.all([
        getMembersSafe(),
        getVisiblePosts(visitor).catch(() => []),
    ]);
    const fan = pickFan(toCards(members, posts, visitor)).map((card) => ({
        ...card,
        field: card.field.slice(0, 1),
    }));

    return <LabView fan={fan} />;
}
