import { prisma } from "@/libs/prisma";

export async function getUserExtraPermissions(userId) {
    const records = await prisma.userPermission.findMany({
        where: { userId },
        select: {
            permission: {
                select: { key: true },
            },
        },
    })

    return records.map(r => r.permission.key)
}
