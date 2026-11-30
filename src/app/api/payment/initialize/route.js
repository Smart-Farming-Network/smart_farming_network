import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { prisma } from "@/libs/prisma";
import { normalizeEmail } from "@/libs/userAccount";
import { getCart, rememberGuestCheckout } from "@/app/api/cart/service";
import { toKobo, paystackRequest, paymentError } from "@/libs/paystack";

export async function POST(request) {
    const session = await getServerSession(authOptions);
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(session?.user?.email || body?.email);
    if (!email) return paymentError("Enter a valid email address.", 400);

    const { items } = await getCart(session);
    if (!items.length) return paymentError("Cart is empty.", 400);

    const amount = items.reduce((total, item) => total + toKobo(item.product.price) * item.quantity, 0);
    if (!Number.isSafeInteger(amount) || amount <= 0) return paymentError("Invalid order amount.", 400);

    const reference = randomUUID();
    try {
        const callbackUrl = new URL("/checkout/verify", process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || request.url);
        callbackUrl.searchParams.set("reference", reference);
        await prisma.order.create({
            data: {
                userId: session?.user?.id ?? null,
                email,
                reference,
                totalAmount: amount / 100,
                items: {
                    create: items.map(({ productId, quantity, product }) => ({ productId, quantity, unitPrice: product.price })),
                },
            },
        });
        const data = await paystackRequest("/transaction/initialize", {
            method: "POST",
            body: JSON.stringify({ email, amount, reference, currency: "NGN", callback_url: callbackUrl.href }),
        });
        if (data.reference !== reference || typeof data.authorization_url !== "string") {
            throw new Error("Unexpected payment initialization response");
        }
        if (!session?.user?.id) await rememberGuestCheckout(reference);
        return Response.json({ success: true, message: "Payment initialized", data });
    } catch (error) {
        console.error("Payment initialization failed:", error);
        return paymentError("Unable to initialize payment. Please try again.", 502);
    }
}
