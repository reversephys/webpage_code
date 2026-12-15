import PocketBase from "pocketbase";
import { getServerUserFromCookie } from "@/lib/auth-server";
import { getAllPosts, type BlogPost } from "@/lib/blog";
import { designFor, type CardMember } from "@/lib/sdcard/design";
import { displayTags } from "@/lib/utils";

export interface Member {
    id: string;
    name: string;
    avatar: string | null;
    introduction: string;
    permission_group: number;
}

/** Users from this permission group up are lab members. */
const MEMBER_GROUP = 3;
/** Users from this permission group up are staff (the same line the Staff board uses). */
const STAFF_GROUP = 4;

/** Lab members, researchers first, then staff; newest first within a group. */
export async function getMembers(): Promise<Member[]> {
    const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || "http://127.0.0.1:8090");
    const records = await pb.collection("users").getFullList({
        filter: `permission_group >= ${MEMBER_GROUP}`,
        sort: "permission_group,-created",
        requestKey: null,
    });
    return records.map((r) => ({
        id: r.id,
        name: r.username,
        avatar: r.avatar ? `/api/files/_pb_users_auth_/${r.id}/${r.avatar}` : null,
        introduction: r.introduction || "",
        permission_group: Number(r.permission_group),
    }));
}

/** Same as `getMembers`, but an unreachable PocketBase gives an empty list instead of an error page. */
export async function getMembersSafe(): Promise<Member[]> {
    try {
        return await getMembers();
    } catch (error) {
        console.error("Failed to fetch members:", error);
        return [];
    }
}

export interface Viewer {
    /** Lab members read everything; everyone else only posts tagged `public`. */
    isMember: boolean;
}

export async function getViewer(): Promise<Viewer> {
    const user = await getServerUserFromCookie();
    const group = user?.permission_group !== undefined ? Number(user.permission_group) : -1;
    return { isMember: group >= MEMBER_GROUP };
}

const hasTag = (tags: string, tag: string): boolean =>
    tags.split(",").some((t) => t.trim().toLowerCase() === tag);

/** Keeps what the viewer may read. Works for blog posts and notices alike. */
export function visibleTo<T extends { tag: string }>(items: T[], viewer: Viewer): T[] {
    return viewer.isMember ? items : items.filter((p) => hasTag(p.tag, "public"));
}

export const isPinned = (item: { tag: string }): boolean => hasTag(item.tag, "pinned");

/** Blog posts the viewer may read, newest first. */
export async function getVisiblePosts(viewer: Viewer): Promise<BlogPost[]> {
    return visibleTo(await getAllPosts(), viewer);
}

function fieldOf(posts: BlogPost[], viewer: Viewer): string[] {
    const field: string[] = [];
    for (const p of posts) {
        for (const t of displayTags(p.tag, viewer.isMember)) {
            if (t.toLowerCase() === "public") continue;
            if (!field.some((x) => x.toLowerCase() === t.toLowerCase())) field.push(t);
        }
    }
    return field.slice(0, 3);
}

/** One SD card per member, in list order. `posts` must already be filtered for the viewer. */
export function toCards(members: Member[], posts: BlogPost[], viewer: Viewer): CardMember[] {
    return members.map((m, i) => {
        const own = posts.filter((p) => p.userId === m.id);
        return {
            id: m.id,
            name: m.name,
            no: i + 1,
            total: members.length,
            role: m.permission_group >= STAFF_GROUP ? "Staff" : "Researcher",
            logs: own.length,
            field: fieldOf(own, viewer),
            member: true,
            ...designFor(m.name),
        };
    });
}

/** Choose the centre first, then alternate sides to keep it in the foreground. */
export function pickFan(cards: readonly CardMember[], size = 7): CardMember[] {
    if (!cards.length || size < 1) return [];

    // The split label has a large lab mark and a light nameplate. Prefer it
    // on the blue stock, then fall back to another light, legible design.
    const pool = [...cards].reverse();
    const centre = pool.find((c) => c.tpl === "G" && c.pk === "glacier")
        ?? pool.find((c) => c.pk === "silver" || c.pk === "mint" || c.pk === "glacier")
        ?? pool[0];
    const fan = [centre];

    // The directory lists staff last, so reverse order favours staff when
    // several members fit. Relax variety only when the roster is small.
    function addWhere(eligible: (c: CardMember) => boolean) {
        for (const card of pool) {
            if (fan.length >= size) return;
            if (fan.some((c) => c.id === card.id) || !eligible(card)) continue;
            if (fan.length % 2) fan.unshift(card);
            else fan.push(card);
        }
    }

    addWhere((card) => !fan.some((c) => c.pk === card.pk || c.tpl === card.tpl));
    addWhere((card) => !fan.some((c) => c.pk === card.pk));
    addWhere(() => true);
    return fan;
}
