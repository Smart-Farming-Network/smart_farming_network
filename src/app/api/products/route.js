import { readPagination } from "@/libs/pagination";
import { requireApiPermission } from "@/libs/authGuard";
import { PERMISSIONS } from "@/auth/permissions/permission-keys";
import { prisma } from "@/libs/prisma";
import { readCatalogFields, writeWithImage, catalogError } from "@/libs/catalogWrite";

export async function GET(req) {
    const { page, limit, skip, error, query } = readPagination(req);
    if (error) return error;
    const category = query.get("category")?.trim();
    const where = category ? { category } : {};

    const [products, total] = await Promise.all([
        prisma.product.findMany({
            where,
            orderBy: [
                { updatedAt: "desc" },
                { createdAt: "desc" },
                { id: "desc" },
            ],
            skip,
            take: limit,
        }),
        prisma.product.count({ where }),
    ]);

    return Response.json({
        data: products,
        meta: {
            total,
            page,
            lastPage: Math.ceil(total / limit),
        },
    });
}

export async function POST(request) {
    const { response } = await requireApiPermission(PERMISSIONS.PRODUCT_CREATE);
    if (response) return response;
    const input = await readCatalogFields(request, "product");
    if (input.error) return input.error;
    const { fields, image } = input;

    try {
        const record = await writeWithImage(image, null, (media) => prisma.product.create({
            data: { ...fields, ...media, priceHistory: { create: { price: fields.price } } },
        }));
        return Response.json(record, { status: 201 });
    } catch (error) {
        return catalogError(error, "Product");
    }
}
