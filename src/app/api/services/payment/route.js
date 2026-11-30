import { randomInt } from "node:crypto";
import { prisma } from "@/libs/prisma";
import { normalizeEmail } from "@/libs/userAccount";

const fail = (message, status) => Response.json({ success: false, message }, { status });
const text = (value) => typeof value === "string" ? value.trim() : "";

function makeReference() {
    const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    return `GSFN-SVC-${date}-${randomInt(1000, 10000)}`;
}

export async function POST(request) {
    const body = await request.json().catch(() => null);
    const slug = text(body?.serviceSlug);
    const customerName = text(body?.customerName);
    const customerEmail = normalizeEmail(body?.customerEmail);
    const customerPhone = text(body?.customerPhone);
    if (!slug || !customerName || !customerEmail || !customerPhone) {
        return fail("Select a service and enter your name, email, and phone number.", 400);
    }
    const whatsappNumber = process.env.SERVICE_PAYMENT_WHATSAPP?.replace(/\D/g, "");
    const paymentDetails = {
        bank: process.env.SERVICE_PAYMENT_BANK,
        accountName: process.env.SERVICE_PAYMENT_ACCOUNT_NAME,
        accountNumber: process.env.SERVICE_PAYMENT_ACCOUNT_NUMBER,
    };
    if (!whatsappNumber || Object.values(paymentDetails).some((value) => !value?.trim())) {
        return fail("Bank transfer is temporarily unavailable.", 503);
    }

    try {
        const service = await prisma.service.findUnique({ where: { slug } });
        if (!service) return fail("Service not found.", 404);
        if (!Number.isFinite(service.price) || service.price <= 0) return fail("Contact us to get a price for this service.", 400);
        const data = {
            service: service.title, serviceSlug: service.slug,
            customerName, customerEmail, customerPhone, amount: service.price, whatsappNumber,
        };
        let payment;
        for (let attempt = 0; attempt < 5 && !payment; attempt += 1) {
            try {
                payment = await prisma.servicePayment.create({ data: { ...data, reference: makeReference() } });
            } catch (error) {
                if (error.code !== "P2002") throw error;
            }
        }
        if (!payment) return fail("Unable to create a unique payment reference. Please try again.", 503);
        const amount = Number(payment.amount);
        const message = [
            "Hello Goodlife Smart Farming Network,", "", "I have made payment for a service.", "",
            `Reference: ${payment.reference}`, `Payment UUID: ${payment.id}`,
            `Service: ${payment.service}`,
            `Amount: ${amount.toLocaleString("en-NG", { style: "currency", currency: "NGN" })}`,
            `Customer Name: ${customerName}`, `Email: ${customerEmail}`, `Phone: ${customerPhone}`, "",
            "I am attaching my payment receipt for verification.",
        ].join("\n");
        return Response.json({
            success: true, message: "Payment registration created successfully.",
            data: {
                id: payment.id, reference: payment.reference, service: payment.service,
                amount, currency: payment.currency, status: payment.status, paymentDetails,
                whatsappUrl: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
            },
        });
    } catch (error) {
        console.error("Service payment creation failed:", error);
        return fail("Unable to create payment record.", 500);
    }
}
