import { prisma } from "@/libs/prisma";
import { sendMail } from "@/libs/mail";
import { emailLayout, escapeHtml } from "@/libs/emailLayout";

export const toKobo = (amount) => Math.round(Number(amount) * 100);

export function paymentError(message, status) {
    return Response.json({ success: false, message }, { status });
}

export async function paystackRequest(path, options = {}) {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new Error("PAYSTACK_SECRET_KEY is not configured");
    const res = await fetch(`https://api.paystack.co${path}`, {
        ...options,
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    });
    const body = await res.json();
    if (!res.ok || body.status !== true || !body.data) {
        throw new Error(`Paystack request failed (${res.status})`);
    }
    return body.data;
}

function matchesPayment(record, amount, transaction) {
    return transaction.status === "success"
        && transaction.reference === record.reference
        && transaction.currency === "NGN"
        && transaction.amount === toKobo(amount)
        && transaction.customer?.email?.trim().toLowerCase() === record.email.trim().toLowerCase();
}

export async function confirmOrder(order, transaction) {
    if (order.status === "PAID") return true;
    if (!matchesPayment(order, order.totalAmount, transaction)) return false;

    await prisma.$transaction(async (tx) => {
        const updated = await tx.order.updateMany({
            where: { id: order.id, status: { not: "PAID" } },
            data: { status: "PAID" },
        });
        if (!updated.count || !order.userId) return;
        for (const { productId, quantity } of order.items) {
            const where = { productId, cart: { userId: order.userId } };
            const decremented = await tx.cartItem.updateMany({
                where: { ...where, quantity: { gt: quantity } },
                data: { quantity: { decrement: quantity } },
            });
            if (!decremented.count) {
                await tx.cartItem.deleteMany({ where: { ...where, quantity: { lte: quantity } } });
            }
        }
    });
    return true;
}

export async function confirmEventRegistration(registration, transaction) {
    if (registration.paymentStatus === "PAID") return true;
    if (!matchesPayment(registration, registration.amount, transaction)) return false;

    const updated = await prisma.sFMRegistration.updateMany({
        where: { id: registration.id, paymentStatus: { not: "PAID" } },
        data: {
            paymentStatus: "PAID",
            paidAt: new Date(),
            transactionId: String(transaction.id),
            gatewayResponse: transaction.gateway_response,
            paymentChannel: transaction.channel,
            metadata: transaction,
        },
    });
    if (updated.count) {
        const subject = "Smart Farmers Movement payment confirmed";
        try {
            await sendMail({
                to: registration.email,
                subject,
                html: emailLayout({
                    title: subject,
                    content: `<p>Dear ${escapeHtml(registration.fullName)},</p><p>We received your payment for Smart Farmers Movement.</p><p>Payment reference: <strong>${escapeHtml(registration.reference)}</strong></p>`,
                }),
            });
        } catch (error) {
            console.error("Event payment confirmation email failed:", error.message);
        }
    }
    return true;
}
