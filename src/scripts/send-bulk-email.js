
// scripts/send-bulk-email.js

import "dotenv/config";

import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { parse } from "csv-parse/sync";

import { mailer } from "../libs/mail.js";
import { emailLayout } from "../libs/emailLayout.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ========================================
// CONFIGURATION
// ========================================

const DATA_DIR = path.join(__dirname, "email-data");

const RECIPIENTS_FILE = path.join(DATA_DIR, "recipients.csv");
const MESSAGE_FILE = path.join(DATA_DIR, "message.txt");
const SUBJECT_FILE = path.join(DATA_DIR, "subject.txt");

const APP_NAME =
    process.env.APP_NAME || "Goodlife Smart Farming Network";

const SMTP_USER = process.env.ZOHO_SMTP_USER;

const DEFAULT_SUBJECT = "Notification from Goodlife Smart Farming Network";

// ========================================
// HELPERS
// ========================================

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function personalizeMessage(message, recipient) {
    return message.replace(
        /{{\s*(fullname|email)\s*}}/gi,
        (match, key) => {
            const value = recipient[key.toLowerCase()] || "";
            return escapeHtml(value);
        }
    );
}

function textToHtml(message) {
    return message
        .trim()
        .split(/\r?\n\s*\r?\n/)
        .map((paragraph) => {
            const content = escapeHtml(paragraph)
                .replace(/\r?\n/g, "<br>");

            return `<p>${content}</p>`;
        })
        .join("\n");
}

// ========================================
// FILE READERS
// ========================================

async function readRecipients() {
    const fileContent = await fs.readFile(
        RECIPIENTS_FILE,
        "utf8"
    );

    const records = parse(fileContent, {
        columns: (headers) =>
            headers.map((header) => header.trim().toLowerCase()),
        skip_empty_lines: true,
        trim: true,
        bom: true,
    });

    const uniqueRecipients = new Map();

    for (const record of records) {
        const fullname = record.fullname?.trim();
        const email = record.email?.trim().toLowerCase();

        if (!email) continue;

        // Basic email validation.
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            console.warn(`Skipping invalid email: ${email}`);
            continue;
        }

        uniqueRecipients.set(email, {
            fullname: fullname || "Participant",
            email,
        });
    }

    return [...uniqueRecipients.values()];
}

async function readEmailContent() {
    let message = await fs.readFile(
        MESSAGE_FILE,
        "utf8"
    );

    // Support an optional Subject: line inside message.txt.
    let inlineSubject = null;

    const subjectMatch = message.match(
        /^Subject:\s*(.+)\r?\n(?:\r?\n)?/i
    );

    if (subjectMatch) {
        inlineSubject = subjectMatch[1].trim();
        message = message.slice(subjectMatch[0].length);
    }

    // An external subject.txt takes priority over inline Subject.
    let subject = inlineSubject || DEFAULT_SUBJECT;

    try {
        const externalSubject = await fs.readFile(
            SUBJECT_FILE,
            "utf8"
        );

        if (externalSubject.trim()) {
            subject = externalSubject.trim();
        }
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    if (!message.trim()) {
        throw new Error("message.txt cannot be empty.");
    }

    return {
        subject,
        message: message.trim(),
    };
}

// ========================================
// EMAIL GENERATOR
// ========================================

function generateEmail(recipient, message, subject) {
    const personalizedSubject = personalizeMessage(
        subject,
        recipient
    );

    const personalizedMessage = personalizeMessage(
        message,
        recipient
    );

    const emailHtml = emailLayout({
        title: personalizedSubject,
        content: textToHtml(personalizedMessage),
    });

    return {
        subject: personalizedSubject,
        html: emailHtml,
    };
}

// ========================================
// BULK EMAIL SENDER
// ========================================

async function sendBulkEmails() {
    if (!SMTP_USER) {
        throw new Error("ZOHO_SMTP_USER is not configured.");
    }

    console.log("\n=================================");
    console.log("GSFN BULK EMAIL SENDER");
    console.log("=================================\n");

    // Load recipients and message content.
    const [recipients, emailContent] = await Promise.all([
        readRecipients(),
        readEmailContent(),
    ]);

    if (!recipients.length) {
        console.log("No valid email addresses found.");
        return;
    }

    console.log(`Recipients: ${recipients.length}`);
    console.log(`Subject: ${emailContent.subject}`);
    console.log("\nStarting bulk email...\n");

    const successful = [];
    const failed = [];

    // Send emails individually to preserve personalization
    // and prevent recipients from seeing one another.
    for (const recipient of recipients) {
        try {
            const { subject, html } = generateEmail(
                recipient,
                emailContent.message,
                emailContent.subject
            );

            await mailer.sendMail({
                from: `"${APP_NAME}" <${SMTP_USER}>`,
                to: recipient.email,
                subject,
                html,
            });

            successful.push(recipient.email);

            console.log(`✓ Sent: ${recipient.email}`);
        } catch (error) {
            failed.push({
                email: recipient.email,
                error: error.message,
            });

            console.error(`✗ Failed: ${recipient.email}`);
            console.error(`  ${error.message}`);
        }
    }

    // ========================================
    // FINAL REPORT
    // ========================================

    console.log("\n=================================");
    console.log("BULK EMAIL COMPLETED");
    console.log("=================================");

    console.log(`Total:  ${recipients.length}`);
    console.log(`Sent:   ${successful.length}`);
    console.log(`Failed: ${failed.length}`);

    if (failed.length) {
        console.log("\nFailed emails:");

        for (const item of failed) {
            console.log(`- ${item.email}: ${item.error}`);
        }
    }

    console.log("\n=================================\n");
}

// ========================================
// EXECUTION
// ========================================

sendBulkEmails().catch((error) => {
    console.error("\nBulk email process failed:");
    console.error(error);

    process.exit(1);
});
