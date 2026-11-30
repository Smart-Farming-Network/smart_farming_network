import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { updateProfile } from "@/libs/profileVerification";

export async function POST() {
    const session = await getServerSession(authOptions);
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
    return updateProfile(session.user.id, {}, true);
}
