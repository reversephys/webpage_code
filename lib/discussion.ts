import PocketBase from "pocketbase";

export interface Activity {
    count: number;
    last: string;
}

/** Comment count and latest comment time per article. Throws when the comments cannot be read. */
export async function fetchActivity(slugs: string[]): Promise<[string, Activity][]> {
    const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || "http://127.0.0.1:8090");
    const result = new Map<string, Activity>();
    for (let i = 0; i < slugs.length; i += 40) {
        const filter = slugs.slice(i, i + 40).map(slug =>
            pb.filter("post_uuid = {:slug}", { slug })
        ).join(" || ");
        const items = await pb.collection("comments").getFullList<{ post_uuid: string; created: string }>({
            filter, fields: "post_uuid,created", signal: AbortSignal.timeout(1500),
        });
        for (const { post_uuid, created } of items) {
            const entry = result.get(post_uuid) ?? { count: 0, last: "" };
            entry.count++;
            if (created > entry.last) entry.last = created;
            result.set(post_uuid, entry);
        }
    }
    return [...result];
}

/** Only request activity for articles already visible to this viewer. */
export async function getActivity(slugs: string[]) {
    try {
        return new Map(await fetchActivity(slugs));
    } catch {
        // Deployments without a comments collection still get the full feed.
        return null;
    }
}
