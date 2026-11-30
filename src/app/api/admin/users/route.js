import { prisma } from "@/libs/prisma";
import { requireApiRole } from "@/libs/authGuard";
import { readPagination } from "@/libs/pagination";
import { createAccount, userSummary } from "@/libs/userAccount";
import { Role } from "@/generated/prisma";

export async function GET(request) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { page, limit, skip, query, error } = readPagination(request, { limitKey: "pageSize" });
    if (error) return error;
    const search = query.get("search")?.trim();
    const roles = search ? Object.values(Role).filter((role) => role.includes(search.toUpperCase())) : [];
    const where = search ? {
        OR: [
            { email: { contains: search, mode: "insensitive" } },
            { role: { in: roles } },
        ],
    } : {};
    const [users, total] = await Promise.all([
        prisma.user.findMany({ where, skip, take: limit, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: userSummary }),
        prisma.user.count({ where }),
    ]);
    return Response.json({ data: users, meta: { page, pageSize: limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function POST(request) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    return createAccount(request, { admin: true });
}
