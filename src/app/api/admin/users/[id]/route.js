import { requireApiRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";

export async function DELETE(_request, { params }) {
    const { user, response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const { id } = await params;
    if (id === user.id) {
        return Response.json({ error: "You cannot delete your own account." }, { status: 409 });
    }
    try {
        await prisma.$transaction([
            prisma.userPermission.deleteMany({ where: { userId: id } }),
            prisma.cart.deleteMany({ where: { userId: id } }),
            prisma.profile.deleteMany({ where: { userId: id } }),
            prisma.user.delete({ where: { id } }),
        ]);
        return Response.json({ message: "User deleted" });
    } catch (error) {
        if (error.code === "P2025") return Response.json({ error: "User not found" }, { status: 404 });
        console.error("User deletion failed:", error);
        return Response.json({ error: "Unable to delete this user." }, { status: 500 });
    }
}
