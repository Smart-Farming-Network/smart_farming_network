"use server";

import { sendMail } from "@/libs/mail";
import { normalizeEmail } from "@/libs/userAccount";

export async function submitContact(updates, _previous, form) {
    const email = normalizeEmail(form.get("email"));
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    if (!email || (!updates && (!name || !message || name.length > 150 || phone.length > 50 || message.length > 5000))) {
        return { ok: false, message: "Please complete the required fields.", values: { email, name, phone, message } };
    }

    try {
        await sendMail({
            to: process.env.CONTACT_EMAIL || process.env.ZOHO_SMTP_USER,
            replyTo: email,
            subject: updates ? "Website updates request" : "Website contact message",
            text: updates
                ? `${email} asked to receive updates from Goodlife Smart Farming Network.`
                : `Name: ${name}\nEmail: ${email}\nPhone: ${phone || "—"}\n\n${message}`,
        });
        return { ok: true, message: updates ? "Your request for updates was sent." : "Your message was sent." };
    } catch (error) {
        console.error("Contact email failed:", error.code || error.name);
        return { ok: false, message: "We could not send your request. Please email admin@smartfarmingnetwork.com.", values: { email, name, phone, message } };
    }
}
