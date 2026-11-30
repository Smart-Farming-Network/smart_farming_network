import { readPagination } from "@/libs/pagination";
import { prisma } from "@/libs/prisma";
import { NextResponse } from "next/server";

export async function GET(req){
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
