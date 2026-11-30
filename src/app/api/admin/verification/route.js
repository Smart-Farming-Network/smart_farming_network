import { prisma } from "@/libs/prisma";
import { requireApiRole } from "@/libs/authGuard";
import { userSummary } from "@/libs/userAccount";

export async function GET() {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const pendingUsers = await prisma.user.findMany({
        where: { verificationStatus: "PENDING", profileStage: 4 },
        select: userSummary,
    });
    return Response.json(pendingUsers);
}

export async function PATCH(request) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { userId, action } = await request.json().catch(() => null) ?? {};
    if (typeof userId !== "string" || !["APPROVE", "REJECT"].includes(action)) {
        return Response.json({ error: "Invalid verification request" }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { requestedRole: true } });
    if (!user) return Response.json({ error: "User not found" }, { status: 404 });
    const approved = action === "APPROVE";
    try {
        const updated = await prisma.user.update({
            where: { id: userId, verificationStatus: "PENDING", profileStage: 4 },
            data: {
                verificationStatus: approved ? "APPROVED" : "REJECTED",
                ...(approved && user.requestedRole ? { role: user.requestedRole } : {}),
            },
            select: userSummary,
        });
        return Response.json(updated);
    } catch (error) {
        if (error.code === "P2025") return Response.json({ error: "This profile is not awaiting verification." }, { status: 409 });
        throw error;
    }
}
