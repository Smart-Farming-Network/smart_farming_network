import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { prisma } from "@/libs/prisma";
import { userSummary } from "@/libs/userAccount";
import { updateProfile } from "@/libs/profileVerification";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: userSummary });
    return user ? Response.json(user) : Response.json({ error: "User not found" }, { status: 404 });
}

export async function PATCH(request) {
    const session = await getServerSession(authOptions);
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const data = await request.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return Response.json({ error: "Invalid profile data" }, { status: 400 });
    }
    if (data.action === "account-details") {
        const fields = {};
        for (const key of ["firstName", "lastName", "phone"]) {
            const value = data[key];
            if (typeof value !== "string" || !value.trim() || value.length > 150) {
                return Response.json({ error: "Enter your first name, last name, and phone number." }, { status: 400 });
            }
            fields[key] = value.trim();
        }
        const userId = session.user.id;
        await prisma.profile.upsert({ where: { userId }, create: { userId, ...fields }, update: fields });
        return Response.json({ success: true, profile: fields });
    }
    return updateProfile(session.user.id, data, data.submit === true);
}
