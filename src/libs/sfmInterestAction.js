"use server";

import { sendMail } from "@/libs/mail";
import { prisma } from "@/libs/prisma";
import { emailLayout, escapeHtml } from "@/libs/emailLayout";
import { normalizeEmail } from "@/libs/userAccount";
import {
    interestCategories, movementEmail, partnerInterests, volunteerAreas,
} from "@/app/(public)/smart-farmers-movement/content";

const text = (form, name, max) => String(form.get(name) ?? "").trim().slice(0, max);
const picks = (form, name, allowed) => form.getAll(name).map(String).filter((value) => allowed.includes(value));

function rowsHtml(rows) {
    return `<table cellpadding="6" cellspacing="0" style="width:100%;border-collapse:collapse;">${rows.map(([label, value]) =>
        `<tr><td style="vertical-align:top;width:38%;color:#6c757d;border-bottom:1px solid #eee;">${escapeHtml(label)}</td>` +
        `<td style="vertical-align:top;border-bottom:1px solid #eee;white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`
    ).join("")}</table>`;
}

export async function submitSfmInterest(form) {
    // Spam trap: hidden from people, so only bots fill it. Logged so dropped submissions stay visible.
    if (text(form, "sfm_hp_x7", 200)) {
        console.warn("SFM interest submission dropped by spam trap");
        return { ok: true };
    }

    const category = text(form, "category", 20);
    const values = {
        fullName: text(form, "fullName", 150),
        organisation: text(form, "organisation", 200),
        email: normalizeEmail(form.get("email")),
        phone: text(form, "phone", 50),
        country: text(form, "country", 100),
        location: text(form, "location", 150),
        occupation: text(form, "occupation", 300),
        volunteerAreas: picks(form, "volunteerAreas", volunteerAreas),
        representRegion: text(form, "representRegion", 200),
        network: text(form, "network", 2000),
        partnerInterests: picks(form, "partnerInterests", partnerInterests),
        motivation: text(form, "motivation", 3000),
        contribution: text(form, "contribution", 3000),
        profileLink: text(form, "profileLink", 300),
    };

    const isPartner = category === "investor" || category === "partner";
    const missing =
        !interestCategories[category] ||
        !values.fullName || !values.email || !values.phone || !values.country || !values.location ||
        !values.occupation || !values.motivation ||
        (category !== "member" && !values.contribution) ||
        (category === "volunteer" && !values.volunteerAreas.length) ||
        (category === "ambassador" && !values.representRegion) ||
        (category === "partner" && !values.organisation) ||
        (isPartner && !values.partnerInterests.length) ||
        form.get("consent") !== "yes";
    if (missing) return { ok: false, message: "Please complete all required fields and accept the declaration." };

    const label = interestCategories[category];
    const rows = [
        ["Category", label],
        ["Full name", values.fullName],
        ["Organisation / company", values.organisation],
        ["Email", values.email],
        ["Phone / WhatsApp", values.phone],
        ["Country", values.country],
        ["State / city", values.location],
        ["Occupation / background", values.occupation],
        ["Volunteer areas", values.volunteerAreas.join(", ")],
        ["Region to represent", values.representRegion],
        ["Network they can mobilise", values.network],
        ["Nature of interest", values.partnerInterests.join(", ")],
        ["Why they want to join", values.motivation],
        [isPartner ? "Proposed contribution / collaboration" : "Skills, resources or networks", values.contribution],
        ["Website / social profile", values.profileLink],
    ].filter(([, value]) => value);

    let saved;
    try {
        saved = await prisma.sFMInterest.create({
            data: {
                ...values,
                category,
                organisation: values.organisation || null,
                representRegion: values.representRegion || null,
                network: values.network || null,
                contribution: values.contribution || null,
                profileLink: values.profileLink || null,
            },
            select: { id: true },
        });
    } catch (error) {
        console.error("SFM interest save failed:", error.code || error.name);
        return { ok: false, message: `We could not save your submission. Please try again or email ${movementEmail}.` };
    }

    // The submission is saved, so email failures are logged, not shown to the applicant.
    // Rows with adminNotified = false are ones the team was never emailed about.
    const adminSubject = `SFM expression of interest: ${label} – ${values.fullName}`;
    try {
        await sendMail({
            to: process.env.SFM_ADMIN_EMAIL || movementEmail,
            replyTo: values.email,
            subject: adminSubject,
            html: emailLayout({
                title: escapeHtml(adminSubject),
                content: `<p>A new expression of interest was submitted on the Smart Farmers Movement page.</p>${rowsHtml(rows)}`,
            }),
            text: rows.map(([labelText, value]) => `${labelText}: ${value}`).join("\n"),
        });
        await prisma.sFMInterest.update({ where: { id: saved.id }, data: { adminNotified: true } });
    } catch (error) {
        console.error("SFM interest admin notification failed:", error.code || error.name);
    }

    const ackSubject = "We received your interest in the Smart Farmers Movement";
    try {
        await sendMail({
            to: values.email,
            replyTo: movementEmail,
            subject: ackSubject,
            html: emailLayout({
                title: escapeHtml(ackSubject),
                content:
                    `<p>Dear ${escapeHtml(values.fullName)},</p>` +
                    `<p>Thank you for expressing interest in joining the Smart Farmers Movement as <strong>${escapeHtml(label)}</strong>. ` +
                    `The SFM coordination team will review your submission and get in touch with you.</p>` +
                    `<p>Here is a copy of what you sent us:</p>${rowsHtml(rows)}` +
                    `<p>Together, we can build a smarter, stronger and more prosperous agricultural future for Africa.</p>` +
                    `<p>Smart Farmers Movement<br/>GoodLife Smart Farming Network Ltd</p>`,
            }),
        });
    } catch (error) {
        console.error("SFM interest acknowledgement email failed:", error.code || error.name);
    }

    return { ok: true };
}
