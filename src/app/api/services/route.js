import { readPagination } from "@/libs/pagination";
import { requireApiRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import { readCatalogFields, writeWithImage, catalogError } from "@/libs/catalogWrite";

export async function GET(req) {
    const { page, limit, skip, error } = readPagination(req);
    if (error) return error;

    const [services, total] = await Promise.all([
        prisma.service.findMany({
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip,
            take: limit,
        }),
        prisma.service.count(),
    ]);

    return Response.json({
        data: services,
        meta: {
            total,
            page,
            lastPage: Math.ceil(total / limit),
        },
    });
}

export async function POST(request) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const input = await readCatalogFields(request, "service");
    if (input.error) return input.error;
    const { fields, image } = input;

    try {
        const record = await writeWithImage(image, null, (media) => prisma.service.create({
            data: { ...fields, ...media },
        }));
        return Response.json({ success: true, data: record }, { status: 201 });
    } catch (error) {
        return catalogError(error, "Service");
    }
}
