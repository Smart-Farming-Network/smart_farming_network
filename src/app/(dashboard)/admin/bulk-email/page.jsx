import { notFound } from "next/navigation";
import { requireRole } from "@/libs/authGuard";
import { getEmailCampaign, getRecentCampaigns, isBulkEmailConfigured } from "@/libs/bulkEmail";
import { CAMPAIGN_ID } from "@/libs/bulkEmailContent";
import BulkEmailComposer from "@/components/dashboard/BulkEmailComposer";
import PageHeader from "@/components/ui/AdminPageHeader";

const dateLabel = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" });

export default async function BulkEmailPage({ searchParams }) {
    const session = await requireRole(["ADMIN"]);
    const { campaign: id } = await searchParams;
    if (id && (typeof id !== "string" || !CAMPAIGN_ID.test(id))) notFound();
    const ownerId = session.user.id;

    let recent;
    let campaign;
    try {
        [recent, campaign] = await Promise.all([getRecentCampaigns(ownerId), id ? getEmailCampaign(id, ownerId, true) : null]);
    } catch (error) {
        if (error.code !== "P2021") throw error;
        return (
            <div className="container py-4">
                <PageHeader title="Bulk Email" backLink="/admin" backText="Back to Dashboard" />
                <p className="alert alert-warning" role="status">Apply the bulk email database migration to enable this feature.</p>
            </div>
        );
    }
    if (id && !campaign) notFound();

    return (
        <div className="container py-4" style={{ maxWidth: 1000 }}>
            <PageHeader title="Bulk Email" backLink="/admin" backText="Back to Dashboard" />
            <BulkEmailComposer initialCampaign={campaign} smtpConfigured={isBulkEmailConfigured()} />
            {recent.length > 0 && (
                <section className="card shadow-sm" aria-labelledby="recent-email-campaigns">
                    <div className="card-body">
                        <h2 id="recent-email-campaigns" className="fs-5 fw-bold">Recent campaigns</h2>
                        <form method="get" action="/admin/bulk-email">
                            <ul className="list-group list-group-flush">
                                {recent.map((item) => (
                                    <li key={item.id} className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2">
                                        <button className="btn btn-link text-success p-0 text-start" type="submit" name="campaign" value={item.id}>
                                            {item.subject}
                                        </button>
                                        <time className="text-muted small text-nowrap" dateTime={item.createdAt.toISOString()}>{dateLabel.format(item.createdAt)}</time>
                                    </li>
                                ))}
                            </ul>
                        </form>
                    </div>
                </section>
            )}
        </div>
    );
}
