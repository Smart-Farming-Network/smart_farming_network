import nodemailer from "nodemailer";

export const mailer = nodemailer.createTransport({
    host: process.env.ZOHO_SMTP_HOST,
    port: Number(process.env.ZOHO_SMTP_PORT || 465),
    secure: String(process.env.ZOHO_SMTP_PORT || 465) === '465',
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
        user: process.env.ZOHO_SMTP_USER,
        pass: process.env.ZOHO_SMTP_PASS,
    },
});

export async function sendMail({
    to,
    subject,
    html,
    text,
    replyTo,
}) {

    return mailer.sendMail({
        from: `"${process.env.APP_NAME || "Support"}" <${process.env.ZOHO_SMTP_USER}>`,
        to,
        subject,
        html,
        text,
        replyTo,
    });

}

export async function sendRegistrationEmail(options) {
    try {
        await sendMail(options);
    } catch (error) {
        console.error("Registration email failed:", error.code || error.name);
    }
}
