import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { prisma } from "@/libs/prisma";
import bcrypt from "bcryptjs";

export async function POST(req) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json().catch(() => null) ?? {};
    if (typeof currentPassword !== "string" || !currentPassword || typeof newPassword !== "string" || !newPassword || Buffer.byteLength(newPassword) > 72) {
        return Response.json({ error: "Enter a current password and a new password up to 72 bytes." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, password: true },
    });

    const valid = user && await bcrypt.compare(currentPassword, user.password);
    if (!valid) {
        return Response.json(
            { error: "Current password is incorrect" },
            { status: 400 }
        );
    }

    const hashed = await bcrypt.hash(newPassword, 12);

    const changed = await prisma.user.updateMany({
        where: { id: user.id, password: user.password },
        data: { password: hashed },
    });
    if (!changed.count) return Response.json({ error: "Your password changed. Please try again." }, { status: 409 });

    return Response.json({ ok: true });
}
