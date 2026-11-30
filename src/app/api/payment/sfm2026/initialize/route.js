import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { prisma } from "@/libs/prisma";
import { normalizeEmail } from "@/libs/userAccount";
import { paymentError } from "@/libs/paystack";

const tiers = new Map([
    ["Starter", { tier: "STARTER", amount: 15000 }],
    ["Professional", { tier: "PROFESSIONAL", amount: 30000 }],
    ["Advanced", { tier: "ADVANCED", amount: 100000 }],
]);

export async function POST(request) {
    const session = await getServerSession(authOptions);
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(session?.user?.email || body?.email);
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const role = typeof body?.role === "string" ? body.role.trim() : "";
    const ticket = tiers.get(body?.tier);
    if (!fullName || !email || !role) return paymentError("Enter your name, email, and category.", 400);
    if (!ticket) return paymentError("Invalid ticket tier selected.", 400);

    const reference = `SFM2026_${randomUUID()}`;
    try {
        const registration = await prisma.sFMRegistration.create({
            data: { fullName, email, role, reference, userId: session?.user?.id ?? null, ...ticket },
            select: { id: true, reference: true, email: true, amount: true },
        });
        return Response.json({ success: true, message: "Payment initialized successfully", data: registration });
    } catch (error) {
        console.error("Event payment initialization failed:", error);
        return paymentError("Failed to initialize payment.", 500);
    }
}
