import { requireApiRole } from "@/libs/authGuard";
import { Role } from '@/generated/prisma'

import { prisma } from "@/libs/prisma";

export async function PATCH(req, { params }) {
    const { user, response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const { id } = await params
    const { role } = await req.json().catch(() => null) ?? {};

    if (!Object.values(Role).includes(role)) {
        return Response.json(
            { error: 'Invalid role' },
            { status: 400 }
        )
    }

    if (id === user.id && role !== "ADMIN") {
        return Response.json({ error: "You cannot remove your own administrator role." }, { status: 409 });
    }
    const result = await prisma.user.updateMany({ where: { id }, data: { role } });
    if (!result.count) return Response.json({ error: "User not found" }, { status: 404 });

    return Response.json({ success: true })
}
