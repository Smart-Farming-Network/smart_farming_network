import { requireApiRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import { readCatalogFields, writeWithImage, catalogError, cleanImage } from "@/libs/catalogWrite";

export async function GET(_request, { params }) {
    const { id } = await params;
    const record = await prisma.service.findUnique({ where: { id } });
    if (!record) return Response.json({ error: "Service not found" }, { status: 404 });
    return Response.json(record);
}

export async function PUT(request, { params }) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    const input = await readCatalogFields(request, "service", true);
    if (input.error) return input.error;
    const current = await prisma.service.findUnique({ where: { id } });
    if (!current) return Response.json({ error: "Service not found" }, { status: 404 });

    const { fields, image } = input;
    delete fields.slug;
    try {
        const record = await writeWithImage(image, current, (media) => prisma.service.update({
            where: { id, updatedAt: current.updatedAt },
            data: { ...fields, ...media },
        }));
        return Response.json({ success: true, data: record });
    } catch (error) {
        return catalogError(error, "Service", true);
    }
}

export async function DELETE(_request, { params }) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    try {
        const record = await prisma.service.delete({ where: { id } });
        await cleanImage(record.imageId);
        return Response.json({ success: true });
    } catch (error) {
        return catalogError(error, "Service");
    }
}
