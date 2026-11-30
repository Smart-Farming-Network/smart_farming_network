import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { ROLE_PERMISSIONS } from "@/auth/permissions/role-map";
import { redirect } from "next/navigation";
import { prisma } from "@/libs/prisma";
import { getRolePermissions } from "@/auth/permissions/resolver";
import { userSummary } from "@/libs/userAccount";

export async function requireApiRole(allowedRoles) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return { response: Response.json({ error: "Sign in required" }, { status: 401 }) };
    }
    if (!allowedRoles.includes(session.user.role)) {
        return { response: Response.json({ error: "Forbidden" }, { status: 403 }) };
    }
    return { user: session.user };
}

export async function requireApiPermission(permission) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return { response: Response.json({ error: "Sign in required" }, { status: 401 }) };
    }
    const rolePermissions = getRolePermissions(session.user.role);
    if (rolePermissions !== "*" && !rolePermissions.has(permission) && !session.user.permissions?.includes(permission)) {
        return { response: Response.json({ error: "Forbidden" }, { status: 403 }) };
    }
    return { user: session.user };
}

/**
 * Role-based access guard
 * @param {string[]} allowedRoles - Roles allowed to access the page
 */
export async function requireRole(allowedRoles = []) {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login?error=AUTH_REQUIRED");
    }

    if (!allowedRoles.includes(session.user.role)) {
        redirect("/403?error=FORBIDDEN");
    }

    return session;
}

/**
 * Permission-based access guard
 * @param {string[]} requiredPermissions - Permissions required to access the page
 */
export async function requirePermission(requiredPermissions = []) {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login?error=AUTH_REQUIRED");
    }

    const userRole = session.user.role;
    const userExtraPermissions = session.user.permissions || [];

    const rolePerms = ROLE_PERMISSIONS[userRole] === "*" ? ["*"] : ROLE_PERMISSIONS[userRole] || [];
    const effectivePerms = new Set([...rolePerms, ...userExtraPermissions]);

    const allowed = effectivePerms.has("*") || requiredPermissions.some(p => effectivePerms.has(p));
    if (!allowed) {
        redirect("/403?error=FORBIDDEN");
    }

    return session;
}


export async function requireAuth() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login?error=AUTH_REQUIRED");
    }

    return session;
}


export async function getCurrentUser() {
    const session = await getServerSession(authOptions);

    if (!session) return null;

    return prisma.user.findUnique({
        where: { id: session.user.id },
        select: userSummary,
    });
}

