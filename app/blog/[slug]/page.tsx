import { notFound } from "next/navigation";
import { cache } from "react";
import Link from "next/link";
import { ArticleLayout } from "@/components/ArticleLayout";
import { getPostBySlug } from "@/lib/blog";
import { getUserMap } from "@/lib/users";
import { getServerUserFromCookie } from "@/lib/auth-server";
import { PostActions } from "@/components/PostActions";
import { displayTags } from "@/lib/utils";

interface BlogPostPageProps {
    params: Promise<{ slug: string }>;
}

const readPost = cache(getPostBySlug);

export async function generateMetadata({ params }: BlogPostPageProps) {
    const post = await readPost((await params).slug);
    const title = post?.tag.split(",").some(tag => tag.trim() === "public") ? post.title : "Posts";
    return { title: `${title} — Physical Lab` };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
    const { slug } = await params;
    const post = await readPost(slug);
    const userMap = await getUserMap();
    const authorName = post?.userId ? userMap.get(post.userId) : undefined;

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
                    <h1 className="text-2xl font-bold mb-6">You don’t have permission to read this post.</h1>
                    <Link href="/blog" className="underline underline-offset-4">All posts</Link>
                </div>
            </main>
        );
    }

    return (
        <ArticleLayout
            section="blog"
            post={post}
            tags={shownTags}
            author={authorName}
            actions={<PostActions slug={post.slug} authorId={post.userId} />}
        />
    );
}
