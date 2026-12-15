import { getPostBySlug } from "@/lib/notice";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getServerUserFromCookie } from "@/lib/auth-server";
import Link from "next/link";
import { ArticleLayout } from "@/components/ArticleLayout";
import NoticePostActions from "@/components/NoticePostActions";
import { displayTags } from "@/lib/utils";

interface NoticePostPageProps {
    params: Promise<{ slug: string }>;
}

const readNotice = cache(getPostBySlug);

export async function generateMetadata({ params }: NoticePostPageProps) {
    const post = await readNotice((await params).slug);
    const title = post?.tag.split(",").some(tag => tag.trim() === "public") ? post.title : "Notices";
    return { title: `${title} — Physical Lab` };
}

export default async function NoticePostPage({ params }: NoticePostPageProps) {
    const { slug } = await params;
    const post = await readNotice(slug);

    if (!post) {
        notFound();
    }

    const tags = post.tag.split(",").map(t => t.trim()).filter(Boolean);
    const isPublic = tags.includes("public");

    const user = await getServerUserFromCookie();
    const permGroup = user?.permission_group !== undefined ? Number(user.permission_group) : -1;
    const hasAccess = permGroup >= 3;
    const shownTags = displayTags(tags, hasAccess);

    if (!isPublic && !hasAccess) {
        return (
            <main className="min-h-screen bg-background pt-32 pb-20 px-6 font-serif flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-6">You don’t have permission to read this notice.</h1>
                    <Link href="/notice" className="underline underline-offset-4">Back to notices</Link>
                </div>
            </main>
        );
    }

    return (
        <ArticleLayout
            section="notice"
            post={post}
            tags={shownTags}
            actions={<NoticePostActions slug={post.slug} />}
        />
    );
}
