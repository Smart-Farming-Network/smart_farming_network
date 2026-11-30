import { prisma } from "@/libs/prisma";
import { sendMail } from "@/libs/mail";
import { normalizeEmail } from "@/libs/userAccount";
import { generateRawToken, hashToken } from "@/libs/passwordReset";
import { resetPasswordEmail } from "@/libs/emailTemplates/resetPassword";

export async function POST(request) {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    if (!email) return Response.json({ error: "Enter a valid email address." }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) return Response.json({ ok: true });

    const rawToken = generateRawToken();
    const resetLink = new URL("/reset-password", process.env.APP_URL || process.env.NEXTAUTH_URL || request.url);
    resetLink.searchParams.set("token", rawToken);
    await prisma.$transaction([
        prisma.passwordResetToken.updateMany({
            where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() },
        }),
        prisma.passwordResetToken.create({
            data: { userId: user.id, token: hashToken(rawToken), expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
        }),
    ]);

    try {
        await sendMail({ to: email, subject: "Reset your password", html: resetPasswordEmail({ resetLink: resetLink.href }) });
    } catch (error) {
        console.error("Password reset email failed:", error.code || error.name);
    }
    return Response.json({ ok: true });
}
