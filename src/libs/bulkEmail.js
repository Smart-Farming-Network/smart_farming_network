import { prisma } from "@/libs/prisma";
import { sendMail } from "@/libs/mail";
import { emailLayout, escapeHtml } from "@/libs/emailLayout";
import { personalizeEmail } from "@/libs/bulkEmailContent";

const BATCH_SIZE = 5;
const CLAIM_TIMEOUT = 120_000;
const expiresBefore = () => new Date(Date.now() - CLAIM_TIMEOUT);

const campaignFields = { id: true, subject: true, createdAt: true };
const smtpCommands = new Set(["CONN", "EHLO", "HELO", "STARTTLS", "AUTH", "MAIL FROM", "RCPT TO", "DATA", "API"]);

function summarizeSmtpReply(response) {
    if (typeof response !== "string") return "";
    return response.replace(/^\d{3}(?:[- ]+|$)/gm, "")
        .replace(/https?:\/\/[^\s<>]+/gi, "[link]")
        .replace(/[^\s<>@]+@[^\s<>@]+/g, "[email address]")
        .replace(/\s+/g, " ")
        .replace(/[\p{Cc}\p{Cf}]/gu, "")
        .trim().slice(0, 320);
}

function classifyDeliveryError(error) {
    const smtpCode = Number.isInteger(error.responseCode) && error.responseCode >= 400 && error.responseCode < 600
        ? error.responseCode : null;
    const command = typeof error.command === "string" && error.command.startsWith("AUTH ") ? "AUTH" : error.command;
    const stage = smtpCommands.has(command) ? command : null;
    const code = typeof error.code === "string" && /^E[A-Z0-9_]{1,30}$/.test(error.code) ? error.code : null;
    const rejected = smtpCode !== null;
    const reply = rejected ? summarizeSmtpReply(error.response) : "";
    const enhancedCode = reply.match(/^[45]\.\d{1,3}\.\d{1,3}\b/)?.[0] ?? null;
    const sendingBlocked = smtpCode === 550 && stage === "DATA" && enhancedCode === "5.4.6"
        && /unusual sending activity detected/i.test(reply);
    const senderRejected = code === "EAUTH" || (rejected && stage === "MAIL FROM");
    const temporary = rejected && smtpCode < 500;
    const paused = sendingBlocked || senderRejected || temporary;
    return { smtpCode, enhancedCode, stage, code, paused, sendingBlocked, reply, status: paused ? "PENDING" : rejected ? "FAILED" : "UNCONFIRMED" };
}

function deliveryIssue(failures) {
    const failure = failures.find((item) => item?.sendingBlocked) || failures.find((item) => item?.paused) || failures.find(Boolean);
    if (!failure) return null;
    const { smtpCode, enhancedCode, stage, code, reply, sendingBlocked } = failure;
    const batchRejected = stage === "DATA" && failure.status === "FAILED"
        && failures.every((item) => item?.stage === stage && item.smtpCode === smtpCode && item.status === "FAILED");
    const paused = failure.paused || batchRejected;
    console.warn("Bulk email SMTP failure", { smtpCode, enhancedCode, stage, code, paused, affected: failures.filter(Boolean).length });

    let reason = "The mail server rejected some messages. Review the delivery issues.";
    if (sendingBlocked) {
        reason = "Zoho blocked outgoing mail for unusual sending activity. Unblock the sender in Zoho Mail before resuming. Rejected recipients are still pending.";
    } else if (batchRejected) {
        reason = "The mail server rejected every message in this batch. Review the SMTP reply before resuming.";
    } else if (failure.paused) {
        reason = "The mail server rejected a send attempt. Delivery is paused and those recipients are still pending.";
    } else if (failure.status === "UNCONFIRMED") {
        reason = "The mail server did not confirm some messages. Review the delivery issues.";
    }
    const details = [smtpCode ? `SMTP ${smtpCode}` : code, stage].filter(Boolean).join(" at ");
    const message = [reason, details && `(${details})`, sendingBlocked ? enhancedCode : reply].filter(Boolean).join(" ");
    return { paused, message };
}

export async function getRecentCampaigns(ownerId) {
    return prisma.bulkEmailCampaign.findMany({
        where: { ownerId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: campaignFields, take: 12,
    });
}

export async function getEmailCampaign(id, ownerId, includeProblems = false) {
    const campaign = await prisma.bulkEmailCampaign.findFirst({
        where: { id, ownerId }, select: campaignFields,
    });
    if (!campaign) return null;

    const cutoff = expiresBefore();
    const rows = await prisma.$queryRaw`
        SELECT CASE WHEN "status" = 'SENDING' AND "startedAt" <= ${cutoff}
                    THEN 'UNCONFIRMED' ELSE "status"::text END AS "status",
               count(*)::int AS "count"
        FROM "BulkEmailRecipient"
        WHERE "campaignId" = ${id}::uuid
        GROUP BY 1
    `;
    const counts = { pending: 0, sending: 0, sent: 0, failed: 0, unconfirmed: 0, total: 0 };
    for (const { status, count } of rows) {
        counts[status.toLowerCase()] = count;
        counts.total += count;
    }

    const problems = includeProblems && (counts.failed || counts.unconfirmed)
        ? (await prisma.bulkEmailRecipient.findMany({
            where: { campaignId: id, OR: [
                { status: { in: ["FAILED", "UNCONFIRMED"] } },
                { status: "SENDING", startedAt: { lte: cutoff } },
            ] },
            orderBy: { email: "asc" }, select: { email: true, status: true },
        })).map(({ status, email }) => ({ email, status: status === "FAILED" ? "Failed" : "Unconfirmed" }))
        : [];

    return { ...campaign, createdAt: campaign.createdAt.toISOString(), counts, problems };
}

export async function createEmailCampaign({ id, ownerId, subject, html, text, recipients }) {
    try {
        await prisma.bulkEmailCampaign.create({
            data: {
                id, ownerId, subject, html, text,
                recipients: { createMany: { data: recipients } },
            },
            select: { id: true },
        });
    } catch (error) {
        if (error.code !== "P2002") throw error;
    }
    return getEmailCampaign(id, ownerId, true);
}

export function isBulkEmailConfigured() {
    return Boolean(process.env.ZOHO_SMTP_HOST && process.env.ZOHO_SMTP_USER && process.env.ZOHO_SMTP_PASS);
}

export async function sendEmailBatch(id, ownerId) {
    const batch = await prisma.$transaction(async (tx) => {
        const [campaign] = await tx.$queryRaw`
            SELECT "subject", "html", "text"
            FROM "BulkEmailCampaign"
            WHERE "id" = ${id}::uuid AND "ownerId" = ${ownerId}
            FOR UPDATE
        `;
        if (!campaign) return null;

        const now = new Date();
        await tx.bulkEmailRecipient.updateMany({
            where: { campaignId: id, status: "SENDING", startedAt: { lte: expiresBefore() } },
            data: { status: "UNCONFIRMED" },
        });
        const recipients = await tx.$queryRaw`
            WITH pending AS (
                SELECT "email"
                FROM "BulkEmailRecipient"
                WHERE "campaignId" = ${id}::uuid AND "status" = 'PENDING'
                  AND NOT EXISTS (
                      SELECT 1 FROM "BulkEmailRecipient"
                      WHERE "campaignId" = ${id}::uuid AND "status" = 'SENDING'
                  )
                ORDER BY "email"
                LIMIT ${BATCH_SIZE}
            )
            UPDATE "BulkEmailRecipient" AS recipient
            SET "status" = 'SENDING', "startedAt" = ${now}
            FROM pending
            WHERE recipient."campaignId" = ${id}::uuid AND recipient."email" = pending."email"
            RETURNING recipient."email", recipient."name"
        `;
        return { campaign, recipients };
    });
    if (!batch) return null;

    const failures = await Promise.all(batch.recipients.map(async (recipient) => {
        const { email } = recipient;
        let status;
        let failure;
        try {
            const { subject, html: content, text } = personalizeEmail(batch.campaign, recipient);
            const html = emailLayout({ title: escapeHtml(subject), content });
            const result = await sendMail({ to: { address: email, name: "" }, subject, html, text });
            status = result.accepted?.length ? "SENT" : "FAILED";
        } catch (error) {
            failure = classifyDeliveryError(error);
            status = failure.status;
        }
        await prisma.bulkEmailRecipient.updateMany({
            where: { campaignId: id, email, status: "SENDING" }, data: { status },
        });
        return failure;
    }));
    const issue = deliveryIssue(failures);
    const campaign = await getEmailCampaign(id, ownerId, issue?.paused);
    return campaign && (issue ? { ...campaign, deliveryIssue: issue } : campaign);
}

export function rejectBulkEmailWrite(request) {
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") {
        return Response.json({ error: "Send email from the admin panel." }, { status: 403 });
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
        return Response.json({ error: "Expected a JSON request." }, { status: 415 });
    }
    if (Number(request.headers.get("content-length")) > 2_000_000) {
        return Response.json({ error: "The message or recipient list is too large." }, { status: 413 });
    }
    return null;
}

export function bulkEmailError(error) {
    if (["P2021", "P2022"].includes(error.code) || (error.code === "P2010" && ["42P01", "42703"].includes(error.meta?.code))) {
        return Response.json({ error: "Apply the pending bulk email database migrations before sending." }, { status: 503 });
    }
    console.error("Bulk email operation failed:", error.code || error.name);
    return Response.json({ error: "The email operation could not be completed. Check the campaign before trying again." }, { status: 500 });
}
