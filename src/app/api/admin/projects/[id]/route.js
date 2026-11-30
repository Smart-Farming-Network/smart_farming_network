import { requireApiRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import { readCatalogFields, writeWithImage, catalogError, cleanImage } from "@/libs/catalogWrite";

export async function GET(_request, { params }) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    const record = await prisma.project.findUnique({ where: { id } });
    if (!record) return Response.json({ error: "Project not found" }, { status: 404 });
    return Response.json(record);
}

export async function PUT(request, { params }) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    const input = await readCatalogFields(request, "project", true);
    if (input.error) return input.error;
    const current = await prisma.project.findUnique({ where: { id } });
    if (!current) return Response.json({ error: "Project not found" }, { status: 404 });

    const { fields, image } = input;
    try {
        const record = await writeWithImage(image, current, (media) => prisma.project.update({
            where: { id, updatedAt: current.updatedAt },
            data: { ...fields, ...media },
        }));
        return Response.json(record);
    } catch (error) {
        return catalogError(error, "Project", true);
    }
}

export async function DELETE(_request, { params }) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    try {
        const record = await prisma.project.delete({ where: { id } });
        await cleanImage(record.imageId);
        return Response.json(record);
    } catch (error) {
        return catalogError(error, "Project");
    }
}
