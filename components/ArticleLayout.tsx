import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { CommentsList } from "@/components/CommentsList";
import { stripLeadingTitle } from "@/lib/markdown";
import { dotDate } from "@/lib/sdcard/util";
import styles from "./ArticleLayout.module.css";

interface ArticleProps {
    section: "blog" | "notice";
    post: { title: string; slug: string; rawDate: string; content?: string };
    tags: string[];
    author?: string;
    actions: ReactNode;
}

export function ArticleLayout({ section, post, tags, author, actions }: ArticleProps) {
    return (
        <main className={styles.page}>
            <article className={styles.article}>
                <div className={styles.bar}>
                    <Link className={styles.back} href={`/${section}`}>
                        <ArrowLeft size={17} aria-hidden />
                        {section === "blog" ? "All posts" : "Notices"}
                    </Link>
                    {actions}
                </div>
                <header>
                    <h1 className={styles.heading}>{post.title}</h1>
                    <div className={styles.meta}>
                        <span className={styles.byline}>
                            {author && <b>{author}</b>}
                            <time dateTime={dotDate(post.rawDate).replaceAll(".", "-")}>{dotDate(post.rawDate)}</time>
                        </span>
                        <a className={styles.reply} href="#comments">
                            <MessageCircle size={16} aria-hidden /> Comments
                        </a>
                    </div>
                    {tags.length > 0 && (
                        <div className={styles.tags}>
                            {tags.map((tag) => <span key={tag}>#{tag}</span>)}
                        </div>
                    )}
                </header>
                <div className={styles.body}>
                    <MarkdownRenderer content={stripLeadingTitle(post.content || "", post.title)} />
                    <section id="comments" className={styles.comments} aria-label="Comments">
                        <CommentsList postUuid={post.slug} />
                    </section>
                </div>
            </article>
        </main>
    );
}
