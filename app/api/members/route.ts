import { NextResponse } from "next/server";
import { getMembers } from "@/lib/members";

export async function GET() {
    try {
        const members = await getMembers();
        return NextResponse.json({ success: true, members });
    } catch (error) {
        console.error("Failed to fetch members:", error);
        return NextResponse.json({ error: "Failed to load members" }, { status: 500 });
    }
}
