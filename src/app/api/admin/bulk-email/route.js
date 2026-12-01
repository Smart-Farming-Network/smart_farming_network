import { requireApiRole } from "@/libs/authGuard";
import { bulkEmailError, createEmailCampaign, isBulkEmailConfigured, rejectBulkEmailWrite } from "@/libs/bulkEmail";
import {
    CAMPAIGN_ID, MAX_EMAIL_RECIPIENTS, MAX_EMAIL_SUBJECT, MAX_RECIPIENT_INPUT,
    parseEmailRecipients, parseRecipientRows, renderEmailContent,
} from "@/libs/bulkEmailContent";

export async function POST(request) {
    const rejected = rejectBulkEmailWrite(request);
    if (rejected) return rejected;
    const { user, response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const body = await request.json().catch(() => null);
    const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
    if (typeof body?.id !== "string" || !CAMPAIGN_ID.test(body.id)) {
        return Response.json({ error: "Invalid campaign reference." }, { status: 400 });
    }
    if (!subject || subject.length > MAX_EMAIL_SUBJECT || /[\r\n\0]/.test(subject)) {
        return Response.json({ error: `Enter a subject of up to ${MAX_EMAIL_SUBJECT} characters.` }, { status: 400 });
    }
    const list = body.recipients;
    const addressList = typeof list === "string" && list.length <= MAX_RECIPIENT_INPUT;
    const namedList = Array.isArray(list) && list.length <= MAX_EMAIL_RECIPIENTS;
    if (!addressList && !namedList) {
        return Response.json({ error: "The recipient list is too large or invalid." }, { status: 400 });
    }
    const { recipients, invalid } = addressList ? parseEmailRecipients(list) : parseRecipientRows(list);
    if (!recipients.length || invalid.length || recipients.length > MAX_EMAIL_RECIPIENTS) {
        return Response.json({ error: `Enter between 1 and ${MAX_EMAIL_RECIPIENTS} valid email addresses.` }, { status: 400 });
    }

    let content;
    try {
        content = renderEmailContent(body.document, subject);
    } catch (error) {
        return Response.json({ error: error.message }, { status: 400 });
    }
    if (!isBulkEmailConfigured()) {
        return Response.json({ error: "Configure the existing Zoho SMTP settings before sending." }, { status: 503 });
    }

    try {
        const campaign = await createEmailCampaign({ id: body.id, ownerId: user.id, subject, recipients, ...content });
        return campaign
            ? Response.json(campaign, { status: 201 })
            : Response.json({ error: "Campaign reference unavailable." }, { status: 409 });
    } catch (error) {
        return bulkEmailError(error);
    }
}
