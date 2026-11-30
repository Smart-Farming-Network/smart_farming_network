import { requireApiRole } from "@/libs/authGuard";
import {prisma} from "@/libs/prisma";
import {NextResponse} from "next/server"; 

export async function GET(request, {params}) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const {id} = await params;
    try {
        const registration = await prisma.trainingRegistration.findUnique({
            where: {id: id},
        });
        if (!registration) return NextResponse.json({ error: "Registration not found" }, { status: 404 });
        return NextResponse.json(registration);
    } catch (error) {
        return NextResponse.json({ error: "Registration not found" }, { status: 404 });
    }
}

export async function DELETE(request, {params}) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const {id} = await params;
    try {
        const registration = await prisma.trainingRegistration.delete({
            where: {id: id},
        });
        return NextResponse.json(registration);
    } catch (error) {
        return NextResponse.json({ error: "Registration not found" }, { status: 404 });
    }
};
