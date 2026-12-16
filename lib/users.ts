import PocketBase from "pocketbase";

/** User id and username pairs. Throws when PocketBase cannot be reached. */
export async function getUserNames(): Promise<[string, string][]> {
    const pb = new PocketBase("http://127.0.0.1:8090");
    const users = await pb.collection("users").getFullList({ fields: "id,username", requestKey: null });
    return users.map(u => [u.id, u.username || "Unknown"]);
}

export async function getUserMap(): Promise<Map<string, string>> {
    try {
        return new Map(await getUserNames());
    } catch {
        return new Map<string, string>();
    }
}
