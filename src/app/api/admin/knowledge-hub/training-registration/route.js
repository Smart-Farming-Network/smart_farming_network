import { requireApiRole } from "@/libs/authGuard";
import {NextResponse} from "next/server";
import {prisma} from "@/libs/prisma";

export async function GET(request) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    try {
        const registrations = await prisma.trainingRegistration.findMany({
            orderBy: {
                createdAt: "desc",
            },
        });
        return NextResponse.json(registrations);
    } catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "Failed to fetch registrations." },
            { status: 500 }
        );
    }
};
