import { requireApiPermission } from "@/libs/authGuard";
import { PERMISSIONS } from "@/auth/permissions/permission-keys";
import { prisma } from "@/libs/prisma";
import { readCatalogFields, writeWithImage, catalogError, cleanImage } from "@/libs/catalogWrite";

export async function GET(_request, { params }) {
    const { id } = await params;
    const record = await prisma.product.findUnique({ where: { id } });
    if (!record) return Response.json({ error: "Product not found" }, { status: 404 });
    return Response.json(record);
}

export async function PUT(request, { params }) {
    const { response } = await requireApiPermission(PERMISSIONS.PRODUCT_UPDATE);
    if (response) return response;
    const { id } = await params;
    const input = await readCatalogFields(request, "product", true);
    if (input.error) return input.error;
    const current = await prisma.product.findUnique({ where: { id } });
    if (!current) return Response.json({ error: "Product not found" }, { status: 404 });

    const { fields, image } = input;
    const priceHistory = fields.price === current.price
        ? undefined
        : { create: { price: fields.price, previousPrice: current.price } };
    try {
        const record = await writeWithImage(image, current, (media) => prisma.product.update({
            where: { id, updatedAt: current.updatedAt },
            data: { ...fields, ...media, priceHistory },
        }));
        return Response.json(record);
    } catch (error) {
        return catalogError(error, "Product", true);
    }
}

export async function DELETE(_request, { params }) {
    const { response } = await requireApiPermission(PERMISSIONS.PRODUCT_DELETE);
    if (response) return response;
    const { id } = await params;
    try {
        const record = await prisma.$transaction(async (tx) => {
            await tx.cartItem.deleteMany({ where: { productId: id } });
            return tx.product.delete({ where: { id } });
        });
        await cleanImage(record.imageId);
        return Response.json({ success: true });
    } catch (error) {
        return catalogError(error, "Product");
    }
}
