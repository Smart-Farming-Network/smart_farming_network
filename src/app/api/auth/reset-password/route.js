import { prisma } from "@/libs/prisma";
import bcrypt from "bcryptjs";
import { hashToken } from "@/libs/passwordReset";

export async function POST(req) {
    const { token, password } = await req.json().catch(() => null) ?? {};

    if (typeof token !== "string" || !token || typeof password !== "string" || !password || Buffer.byteLength(password) > 72) {
        return Response.json({ error: "Invalid request" }, { status: 400 });
    }

    const hashedToken = hashToken(token);

    const resetToken = await prisma.passwordResetToken.findFirst({
        where: {
            token: hashedToken,
            usedAt: null,
            expiresAt: { gt: new Date() },
        },
    });

    if (!resetToken) {
        return Response.json(
            { error: "Invalid or expired reset link" },
            { status: 400 }
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const changed = await prisma.$transaction(async (tx) => {
        const claimed = await tx.passwordResetToken.updateMany({
            where: { id: resetToken.id, usedAt: null, expiresAt: { gt: new Date() } },
            data: { usedAt: new Date() },
        });
        if (!claimed.count) return false;
        await tx.user.update({ where: { id: resetToken.userId }, data: { password: hashedPassword } });
        return true;
    });
    if (!changed) return Response.json({ error: "Invalid or expired reset link" }, { status: 400 });

    return Response.json({ ok: true });
}
