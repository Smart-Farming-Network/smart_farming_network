import { prisma } from "@/libs/prisma";

const fail = (message, status) => Response.json({ success: false, message }, { status });

export async function PATCH(request) {
    const { paymentId } = await request.json().catch(() => null) ?? {};
    if (typeof paymentId !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(paymentId)) {
        return fail("A valid payment ID is required.", 400);
    }

    try {
        await prisma.servicePayment.updateMany({
            where: { id: paymentId, status: "PENDING" },
            data: { status: "RECEIPT_SUBMITTED", receiptSent: true, receiptSentAt: new Date() },
        });
        const payment = await prisma.servicePayment.findUnique({
            where: { id: paymentId },
            select: { id: true, reference: true, status: true },
        });
        if (!payment) return fail("Payment record not found.", 404);
        if (payment.status !== "RECEIPT_SUBMITTED") return fail("This payment is no longer awaiting a receipt.", 409);
        return Response.json({ success: true, message: "Receipt submission recorded.", data: payment });
    } catch (error) {
        console.error("Receipt submission failed:", error);
        return fail("Unable to update payment status.", 500);
    }
}
