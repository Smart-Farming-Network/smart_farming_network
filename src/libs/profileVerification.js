import { prisma } from "@/libs/prisma";

const text = (value) => typeof value === "string" ? value.trim() : "";
const hasText = (value) => Boolean(text(value));
const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);

function getProfileStage(profile, requestedRole) {
    if (![profile.firstName, profile.lastName, profile.phone].every(hasText)) return 0;
    if (requestedRole === "FARMER" && ![profile.roleSpecific?.farmName, profile.roleSpecific?.farmLocation].every(hasText)) return 1;
    if (requestedRole === "INVESTOR") {
        const amount = Number(profile.roleSpecific?.investmentAmount);
        if (!hasText(profile.roleSpecific?.companyName) || !Number.isFinite(amount) || amount <= 0) return 1;
    }
    if (["FARMER", "INVESTOR"].includes(requestedRole) && !profile.documents?.some((document) => hasText(document?.name))) return 2;
    return 3;
}

export async function updateProfile(userId, input, submit) {
    const fields = {};
    for (const key of ["firstName", "lastName", "phone"]) {
        if (key in input) {
            if (typeof input[key] !== "string") return Response.json({ error: "Invalid personal information" }, { status: 400 });
            fields[key] = text(input[key]);
        }
    }
    if ("roleSpecific" in input) {
        if (!isObject(input.roleSpecific)) return Response.json({ error: "Invalid role information" }, { status: 400 });
        fields.roleSpecific = input.roleSpecific;
    }
    if ("documents" in input) {
        if (!Array.isArray(input.documents) || input.documents.some((document) => !hasText(document?.name))) {
            return Response.json({ error: "Invalid document information" }, { status: 400 });
        }
        fields.documents = input.documents.map(({ name, size, type }) => ({ name, size, type }));
    }

    try {
        return await prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: userId },
                select: { profile: true, requestedRole: true, verificationStatus: true, profileStage: true },
            });
            if (!user) return Response.json({ error: "User not found" }, { status: 404 });
            if (user.verificationStatus === "APPROVED" || (user.verificationStatus === "PENDING" && user.profileStage === 4)) {
                return Response.json({ error: "This profile is already under review or verified." }, { status: 409 });
            }

            const stage = getProfileStage({ ...user.profile, ...fields }, user.requestedRole);
            if (submit && stage !== 3) return Response.json({ error: "Complete the required profile fields before submitting." }, { status: 400 });
            const profileStage = submit ? 4 : stage;
            const profileCompletionPct = [0, 40, 80, 100, 100][profileStage];
            const updated = await tx.user.updateMany({
                where: { id: userId, profileStage: user.profileStage, verificationStatus: user.verificationStatus },
                data: { profileStage, profileCompletionPct, ...(submit ? { verificationStatus: "PENDING" } : {}) },
            });
            if (!updated.count) return Response.json({ error: "This profile changed. Refresh and try again." }, { status: 409 });
            await tx.profile.upsert({ where: { userId }, create: { userId, ...fields }, update: fields });
            return Response.json({ success: true, profileStage, profileCompletionPct });
        });
    } catch (error) {
        console.error("Profile update failed:", error);
        return Response.json({ error: "Unable to save your profile." }, { status: 500 });
    }
}
