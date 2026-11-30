import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { changeCart, getCart } from "./service";

export async function GET() {
    const session = await getServerSession(authOptions);
    return Response.json({ success: true, message: "Cart fetched successfully", data: await getCart(session) });
}

async function mutate(request, action, message) {
    const { productId, delta } = await request.json().catch(() => null) ?? {};
    if (typeof productId !== "string" || !productId.trim()) {
        return Response.json({ success: false, message: "Missing productId" }, { status: 400 });
    }
    if (action === "update" && (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 2147483647)) {
        return Response.json({ success: false, message: "Invalid quantity change" }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    const result = await changeCart(session, productId, action, delta);
    if (result.error) {
        return Response.json({ success: false, message: result.error }, { status: result.status });
    }
    return Response.json({ success: true, message, data: result });
}

export async function POST(request) {
    return mutate(request, "add", "Product added to cart");
}

export async function PATCH(request) {
    return mutate(request, "update", "Quantity updated");
}

export async function DELETE(request) {
    return mutate(request, "remove", "Item removed");
}
