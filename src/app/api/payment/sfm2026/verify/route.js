import { prisma } from "@/libs/prisma";
import { confirmEventRegistration, paystackRequest, paymentError } from "@/libs/paystack";

export async function GET(request) {
    const reference = new URL(request.url).searchParams.get("reference");
    if (!reference) return paymentError("Payment reference is required.", 400);
    try {
        const registration = await prisma.sFMRegistration.findUnique({ where: { reference } });
        if (!registration) return paymentError("Registration not found.", 404);
        if (registration.paymentStatus !== "PAID") {
            const transaction = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
            if (!(await confirmEventRegistration(registration, transaction))) {
                return paymentError("Payment has not been confirmed.", 400);
            }
        }
        return Response.json({ success: true, message: "Payment verified successfully" });
    } catch (error) {
        console.error("Event payment verification failed:", error);
        return paymentError("Unable to verify payment. Please try again.", 502);
    }
}
