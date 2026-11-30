import { readPagination } from "@/libs/pagination";
import { requireApiRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import { readCatalogFields, writeWithImage, catalogError } from "@/libs/catalogWrite";
import { NextResponse } from "next/server";

export async function GET(req){
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const { page, limit, skip, error } = readPagination(req);
    if (error) return error;
    
    const [projects, total] = await Promise.all([
        prisma.project.findMany({
            orderBy: [
                { updatedAt: "desc" },
                { createdAt: "desc" },
                { id: "desc" },
            ],
            skip,
            take: limit,
        }),
        prisma.project.count(),
    ]);
    
    return NextResponse.json({ 
        data: projects,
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
    const input = await readCatalogFields(request, "project");
    if (input.error) return input.error;
    const { fields, image } = input;

    try {
        const record = await writeWithImage(image, null, (media) => prisma.project.create({
            data: { ...fields, ...media },
        }));
        return Response.json(record, { status: 200 });
    } catch (error) {
        return catalogError(error, "Project");
    }
}
