import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/libs/prisma";
import { confirmOrder, confirmEventRegistration } from "@/libs/paystack";

export async function POST(request) {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) return Response.json({ message: "Payment service unavailable" }, { status: 503 });
    const signature = request.headers.get("x-paystack-signature") ?? "";
    if (!/^[a-f0-9]{128}$/i.test(signature)) {
        return Response.json({ message: "Invalid signature" }, { status: 401 });
    }

    const body = await request.text();
    const expected = createHmac("sha512", secret).update(body).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) {
        return Response.json({ message: "Invalid signature" }, { status: 401 });
    }

    let event;
    try {
        event = JSON.parse(body);
    } catch {
        return Response.json({ message: "Invalid webhook body" }, { status: 400 });
    }
    if (event?.event === "charge.success" && typeof event.data?.reference === "string") {
        const { reference } = event.data;
        if (reference.startsWith("SFM2026_")) {
            const registration = await prisma.sFMRegistration.findUnique({ where: { reference } });
            if (registration) await confirmEventRegistration(registration, event.data);
        } else {
            const order = await prisma.order.findUnique({
                where: { reference },
                include: { items: { select: { productId: true, quantity: true } } },
            });
            if (order) await confirmOrder(order, event.data);
        }
    }
    return Response.json({ received: true });
}
