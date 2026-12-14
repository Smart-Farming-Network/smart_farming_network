import { notFound } from "next/navigation";
import { requireRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import PageHeader from "@/components/ui/AdminPageHeader";
import { interestCategories } from "@/app/(public)/smart-farmers-movement/content";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dateLabel = new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" });

export default async function SfmInterestDetailPage({ params }) {
    await requireRole(["ADMIN"]);
    const { id } = await params;
    if (!UUID.test(id)) notFound();
    const item = await prisma.sFMInterest.findUnique({ where: { id } });
    if (!item) notFound();

    const isPartner = item.category === "investor" || item.category === "partner";
    const profileHref = /^https?:\/\//i.test(item.profileLink || "") ? item.profileLink : null;
    const rows = [
        ["Category", interestCategories[item.category] || item.category],
        ["Submitted", <time key="t" dateTime={item.createdAt.toISOString()}>{dateLabel.format(item.createdAt)}</time>],
        ["Admin emailed", item.adminNotified ? "Yes" : "No: the notification email failed"],
        ["Full name", item.fullName],
        ["Organisation / company", item.organisation],
        ["Email", <a key="e" href={`mailto:${item.email}`}>{item.email}</a>],
        ["Phone / WhatsApp", item.phone],
        ["Country", item.country],
        ["State / city", item.location],
        ["Occupation / background", item.occupation],
        ["Volunteer areas", item.volunteerAreas.join(", ")],
        ["Region to represent", item.representRegion],
        ["Network they can mobilise", item.network],
        ["Nature of interest", item.partnerInterests.join(", ")],
        ["Why they want to join", item.motivation],
        [isPartner ? "Proposed contribution / collaboration" : "Skills, resources or networks", item.contribution],
        ["Website / social profile", profileHref
            ? <a key="p" href={profileHref} target="_blank" rel="noopener noreferrer nofollow">{item.profileLink}</a>
            : item.profileLink],
    ].filter(([, value]) => value);

    return (
        <div className="container py-4" style={{ maxWidth: 900 }}>
            <PageHeader title={item.fullName} backLink="/admin/sfm-interests" backText="← All SFM submissions" />
            <div className="card shadow-sm">
                <dl className="card-body row mb-0">
                    {rows.map(([label, value]) => (
                        <div key={label} className="col-12 row py-2 border-bottom mx-0 px-0">
                            <dt className="col-sm-4 text-muted fw-normal">{label}</dt>
                            <dd className="col-sm-8 mb-0" style={{ whiteSpace: "pre-wrap" }}>{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    );
}
