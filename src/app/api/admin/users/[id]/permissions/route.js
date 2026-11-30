import { requireApiRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import { PERMISSIONS } from "@/auth/permissions/permission-keys";
import { getRolePermissions } from "@/auth/permissions/resolver";

export async function PATCH(request, { params }) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id: userId } = await params;
    const { permissions } = await request.json().catch(() => null) ?? {};
    const keys = Object.values(PERMISSIONS);
    if (!Array.isArray(permissions) || permissions.some((permission) => !keys.includes(permission))) {
        return Response.json({ error: "Invalid permissions" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user) return Response.json({ error: "User not found" }, { status: 404 });
    const rolePermissions = getRolePermissions(user.role);
    const fixed = rolePermissions === "*" ? keys : [...rolePermissions];
    const extra = [...new Set(permissions)].filter((permission) => !fixed.includes(permission));
    await prisma.$transaction(async (tx) => {
        const records = await Promise.all(extra.map((key) => tx.permission.upsert({
            where: { key }, create: { key }, update: {}, select: { id: true },
        })));
        await tx.userPermission.deleteMany({ where: { userId, permission: { key: { notIn: fixed } } } });
        if (records.length) {
            await tx.userPermission.createMany({
                data: records.map(({ id }) => ({ userId, permissionId: id })),
                skipDuplicates: true,
            });
        }
    });
    return Response.json({ success: true });
}
