import { prisma } from "@/libs/prisma";
import { requireRole } from "@/libs/authGuard";
import { userSummary } from "@/libs/userAccount";
import UserDetailClient from "./UserDetailClient";

export default async function AdminUserPage({ params }) {
    await requireRole(["ADMIN"]);
    const { id } = await params;

    const user = await prisma.user.findUnique({
        where: { id },
        select: { ...userSummary, permissions: { select: { permission: { select: { key: true } } } } },
    });

    if (!user) return <div>User not found</div>;

    return <UserDetailClient user={user} />;
}
