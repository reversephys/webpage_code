"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Check, Link2 } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

interface CommentExpand {
    user_id?: {
        id?: string;
        name?: string;
        username?: string;
        avatar?: string;
    };
}

interface Comment {
    id: string;
    post_uuid: string;
    user_id: string;
    content: string;
    created: string;
    updated?: string;
    expand?: CommentExpand;
}

async function getAuthToken(): Promise<string> {
    try {
        const res = await fetch("/api/auth/token");
        if (res.ok) {
            const data = await res.json();
            return data.token || "";
        }
    } catch { /* ignore */ }
    return "";
}

export function CommentsList({ postUuid }: { postUuid: string }) {
    const { user, loading: authLoading } = useAuth();
    const path = usePathname();
    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState(false);
    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.origin + path);
            setCopied(true);
            setCopyError(false);
        } catch {
            setCopyError(true);
        }
    };
    useEffect(() => {
        if (!copied) return;
        const id = window.setTimeout(() => setCopied(false), 2000);
        return () => window.clearTimeout(id);
    }, [copied]);
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [newComment, setNewComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState("");
    const [busyId, setBusyId] = useState<string | null>(null);

    const fetchComments = async () => {
        try {
            const res = await fetch(`/api/comments/${encodeURIComponent(postUuid)}`);
            if (res.ok) {
                const data = await res.json();
                setComments(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Failed to fetch comments", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [postUuid]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setSubmitting(true);
        setError("");

        try {
            // Get token from server-side cookie via API
            const token = await getAuthToken();

            if (!token) {
                setError("Please log in again.");
                setSubmitting(false);
                return;
            }

            const res = await fetch("/api/comments", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify({
                    post_uuid: postUuid,
                    content: newComment
                }),
            });

            if (res.ok) {
                setNewComment("");
                fetchComments();
            } else {
                setError("Could not post your comment. Please try again.");
            }
        } catch {
            setError("Check your connection and try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdate = async (commentId: string) => {
        if (!editContent.trim()) return;

        setBusyId(commentId);
        setError("");

        try {
            const token = await getAuthToken();
            if (!token) {
                setError("Please log in again.");
                return;
            }

            const res = await fetch("/api/comments", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify({ comment_id: commentId, content: editContent }),
            });

            if (res.ok) {
                setEditingId(null);
                setEditContent("");
                fetchComments();
            } else {
                setError("Could not update your comment. Please try again.");
            }
        } catch {
            setError("Check your connection and try again.");
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (commentId: string) => {
        if (!confirm("Delete this comment?")) return;

        setBusyId(commentId);
        setError("");

        try {
            const token = await getAuthToken();
            if (!token) {
                setError("Please log in again.");
                return;
            }

            const res = await fetch("/api/comments", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify({ comment_id: commentId }),
            });

            if (res.ok) {
                fetchComments();
            } else {
                setError("Could not delete the comment. Please try again.");
            }
        } catch {
            setError("Check your connection and try again.");
        } finally {
            setBusyId(null);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString("en-US", {
            month: "short", day: "numeric", year: "numeric",
            hour: "2-digit", minute: "2-digit"
        });
    };

    const getInitial = (comment: Comment) => {
        const name = comment.expand?.user_id?.username || "U";
        return name[0].toUpperCase();
    };

    return (
        <div className="mt-12 pt-7 border-t border-[var(--line)] font-sans">
            <div className="flex items-center justify-between gap-3 mb-5">
                <h3 className="text-xl font-semibold tracking-tight">Comments</h3>
                <button type="button" onClick={copyLink} className="flex items-center gap-2 text-sm text-gray-400 hover:text-foreground cursor-pointer py-2">
                    {copied ? <Check size={16} /> : <Link2 size={16} />}
                    <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
                </button>
            </div>
            {copyError && <p role="status" className="text-sm text-gray-400 mb-4">Copy the link from your address bar.</p>}
            {loading ? (
                <p className="text-gray-400 text-sm" role="status">Loading comments…</p>
            ) : (
                <div className="space-y-4">
                    {comments.map((comment) => {
                        const avatarFile = comment.expand?.user_id?.avatar;
                        const userId = comment.expand?.user_id?.id || comment.user_id;
                        const avatarUrl = avatarFile
                            ? `/api/user-avatar/${userId}/${avatarFile}`
                            : null;

                        const isAuthor = !!user && user.id === userId;
                        const canDelete = isAuthor || (!!user && Number(user.permission_group) === 99);
                        const isEditing = editingId === comment.id;
                        const busy = busyId === comment.id;
                        const edited = !!comment.updated && comment.updated !== comment.created;

                        return (
                            <div key={comment.id} className="bg-gray-900 p-5 rounded-2xl">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                                    <div className="flex min-w-0 items-start gap-3">
                                        <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                            {avatarUrl ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-gray-500 font-bold text-xs uppercase">
                                                    {getInitial(comment)}
                                                </span>
                                            )}
                                        </div>
                                        <div className="min-w-0 wrap-anywhere">
                                            <p className="text-sm font-bold">
                                                {comment.expand?.user_id?.username || "Unknown user"}
                                            </p>
                                            <p className="text-xs text-gray-400">
                                                {formatDate(comment.created)}{edited && " (edited)"}
                                            </p>
                                        </div>
                                    </div>

                                    {canDelete && !isEditing && (
                                        <div className="ml-auto flex gap-3 shrink-0">
                                            {isAuthor && (
                                                <button
                                                    onClick={() => {
                                                        setEditingId(comment.id);
                                                        setEditContent(comment.content);
                                                        setError("");
                                                    }}
                                                    className="cursor-pointer text-xs font-sans text-gray-400 hover:text-foreground transition-colors"
                                                >
                                                    Edit
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDelete(comment.id)}
                                                disabled={busy}
                                                className="cursor-pointer text-xs font-sans text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                                            >
                                                {busy ? "..." : "Delete"}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {isEditing ? (
                                    <div>
                                        <textarea
                                            aria-label="Edit comment"
                                            value={editContent}
                                            onChange={(e) => setEditContent(e.target.value)}
                                            className="w-full px-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-sm font-sans focus:outline-none focus:border-gray-400 dark:focus:border-gray-500 transition-colors min-h-[80px] resize-y"
                                        />
                                        <div className="flex justify-end gap-2 mt-2">
                                            <button
                                                onClick={() => { setEditingId(null); setEditContent(""); }}
                                                className="px-4 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md cursor-pointer font-semibold text-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={() => handleUpdate(comment.id)}
                                                disabled={busy || !editContent.trim()}
                                                className="px-4 py-1.5 bg-foreground text-background rounded-md cursor-pointer font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                                            >
                                                {busy ? "Saving…" : "Save"}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-[15px] text-gray-200 whitespace-pre-wrap leading-relaxed wrap-anywhere">
                                        {comment.content}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {error && <p role="alert" className="text-rose-300 text-sm mt-3">{error}</p>}
            {authLoading ? null : user ? (
                <form onSubmit={handleSubmit} className="mt-5">
                    <textarea
                        aria-label="Write a comment"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Ask a question or share your thoughts."
                        className="w-full px-4 py-3 rounded-xl bg-gray-900 border border-gray-700 text-base focus:border-[var(--accent)] min-h-[110px] resize-y"
                    />
                    <div className="flex justify-end mt-3">
                        <button
                            type="submit"
                            disabled={submitting || !newComment.trim()}
                            className="px-5 py-2.5 rounded-full bg-foreground text-background font-semibold text-sm cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-default"
                        >
                            {submitting ? "Posting…" : "Post comment"}
                        </button>
                    </div>
                </form>
            ) : (
                <Link href={{ pathname: "/login", query: { thread: path } }}
                    className="flex items-center justify-between gap-3 mt-4 px-5 py-4 text-[15px] font-medium bg-gray-900 border border-gray-800 text-gray-200 rounded-xl hover:border-gray-500 transition-colors">
                    Log in to comment <ArrowRight size={18} aria-hidden />
                </Link>
            )}
        </div>
    );
}
