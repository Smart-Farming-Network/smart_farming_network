import { unstable_cache } from "next/cache";
import { prisma } from "@/libs/prisma";

const latest = { take: 5, orderBy: [{ createdAt: "desc" }, { id: "desc" }] };

export const getAdminOverview = unstable_cache(async () => {
    const [roles, pending, projects, training, paidOrders, latestUsers, latestTraining, latestProjects] = await Promise.all([
        prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
        prisma.user.count({ where: { verificationStatus: "PENDING", profileStage: 4 } }),
        prisma.project.count(),
        prisma.trainingRegistration.count(),
        prisma.order.count({ where: { status: "PAID" } }),
        prisma.user.findMany({ ...latest, select: { id: true, email: true, createdAt: true } }),
        prisma.trainingRegistration.findMany({ ...latest, select: { id: true, fullName: true, createdAt: true } }),
        prisma.project.findMany({ ...latest, select: { id: true, title: true, createdAt: true } }),
    ]);

    const activity = [
        ...latestUsers.map((item) => ({
            key: `user-${item.id}`, event: "Account created", label: item.email,
            href: `/admin/users/${item.id}`, createdAt: item.createdAt,
        })),
        ...latestTraining.map((item) => ({
            key: `training-${item.id}`, event: "Training registration", label: item.fullName,
            href: `/admin/knowledge-hub/training-registration/${item.id}`, createdAt: item.createdAt,
        })),
        ...latestProjects.map((item) => ({
            key: `project-${item.id}`, event: "Project added", label: item.title,
            href: `/admin/projects/${item.id}/edit`, createdAt: item.createdAt,
        })),
    ].sort((a, b) => b.createdAt - a.createdAt || a.key.localeCompare(b.key))
        .slice(0, 8)
        .map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }));

    return {
        counts: {
            users: roles.reduce((total, group) => total + group._count._all, 0),
            admins: roles.find(({ role }) => role === "ADMIN")?._count._all ?? 0,
            farmers: roles.find(({ role }) => role === "FARMER")?._count._all ?? 0,
            investors: roles.find(({ role }) => role === "INVESTOR")?._count._all ?? 0,
            pending, projects, training, paidOrders,
        },
        activity,
    };
}, ["admin-overview-v1"], { revalidate: 60 });
