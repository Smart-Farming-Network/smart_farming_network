import { prisma } from "@/libs/prisma";
import { clearGuestOrderItems } from "@/app/api/cart/service";
import { confirmOrder, paystackRequest, paymentError } from "@/libs/paystack";

export async function GET(request) {
    const reference = new URL(request.url).searchParams.get("reference");
    if (!reference) return paymentError("Payment reference is required.", 400);
    try {
        const order = await prisma.order.findUnique({
            where: { reference },
            include: { items: { select: { productId: true, quantity: true } } },
        });
        if (!order) return paymentError("Order not found.", 404);
        if (order.status !== "PAID") {
            const transaction = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
            if (!(await confirmOrder(order, transaction))) {
                return paymentError("Payment has not been confirmed.", 400);
            }
        }
        if (!order.userId) await clearGuestOrderItems(reference, order.items);
        return Response.json({ success: true });
    } catch (error) {
        console.error("Payment verification failed:", error);
        return paymentError("Unable to verify payment. Please try again.", 502);
    }
}
