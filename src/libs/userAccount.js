import { hash } from "bcryptjs";
import { prisma } from "@/libs/prisma";

export const userSummary = {
    id: true,
    email: true,
    role: true,
    requestedRole: true,
    verificationStatus: true,
    profileStage: true,
    profileCompletionPct: true,
    createdAt: true,
    updatedAt: true,
    profile: true,
};

export function normalizeEmail(value) {
    const email = typeof value === "string" ? value.trim().toLowerCase() : "";
    return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

export async function createAccount(request, { admin = false } = {}) {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const firstName = typeof body?.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body?.lastName === "string" ? body.lastName.trim() : "";
    const password = body?.password;
    if (!firstName || !lastName || !email || typeof password !== "string" || !password) {
        return Response.json({ error: "Enter a first name, last name, valid email, and password." }, { status: 400 });
    }
    if (Buffer.byteLength(password, "utf8") > 72) {
        return Response.json({ error: "The password must be at most 72 bytes." }, { status: 400 });
    }

    const intent = typeof body.intent === "string" ? body.intent.toUpperCase() : "USER";
    const roles = admin ? ["USER", "FARMER", "INVESTOR", "ADMIN"] : ["USER", "FARMER", "INVESTOR"];
    const requestedRole = roles.includes(intent) ? intent : "USER";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    try {
        const user = await prisma.user.create({
            data: {
                email,
                password: await hash(password, 12),
                role: admin ? requestedRole : "USER",
                requestedRole,
                verificationStatus: admin ? "APPROVED" : "PENDING",
                profile: { create: { firstName, lastName, phone } },
            },
            select: userSummary,
        });
        return Response.json({ success: true, message: "User created successfully", user }, { status: 201 });
    } catch (error) {
        if (error.code === "P2002") {
            return Response.json({ error: "Email already exists" }, { status: 400 });
        }
        console.error("Registration error:", error);
        return Response.json({ error: "Registration failed. Please try again later." }, { status: 500 });
    }
}
