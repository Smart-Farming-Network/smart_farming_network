import { requireApiRole } from "@/libs/authGuard";
import { bulkEmailError, getEmailCampaign, isBulkEmailConfigured, rejectBulkEmailWrite, sendEmailBatch } from "@/libs/bulkEmail";
import { CAMPAIGN_ID } from "@/libs/bulkEmailContent";

export const maxDuration = 60;

const notFound = () => Response.json({ error: "Campaign not found." }, { status: 404 });

export async function GET(_request, { params }) {
    const { user, response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    if (!CAMPAIGN_ID.test(id)) return notFound();

    try {
        const campaign = await getEmailCampaign(id, user.id, true);
        return campaign ? Response.json(campaign) : notFound();
    } catch (error) {
        return bulkEmailError(error);
    }
}

export async function POST(request, { params }) {
    const rejected = rejectBulkEmailWrite(request);
    if (rejected) return rejected;
    const { user, response } = await requireApiRole(["ADMIN"]);
    if (response) return response;
    const { id } = await params;
    if (!CAMPAIGN_ID.test(id)) return notFound();
    if (!isBulkEmailConfigured()) {
        return Response.json({ error: "Configure the existing Zoho SMTP settings before sending." }, { status: 503 });
    }

    try {
        const campaign = await sendEmailBatch(id, user.id);
        return campaign ? Response.json(campaign) : notFound();
    } catch (error) {
        return bulkEmailError(error);
    }
}
