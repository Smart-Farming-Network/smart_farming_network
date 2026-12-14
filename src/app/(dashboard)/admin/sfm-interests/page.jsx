import Link from "next/link";
import { requireRole } from "@/libs/authGuard";
import { prisma } from "@/libs/prisma";
import PageHeader from "@/components/ui/AdminPageHeader";
import { interestCategories } from "@/app/(public)/smart-farmers-movement/content";

const PAGE_SIZE = 50;
const dateLabel = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

function listHref(category, page = 1) {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    return "/admin/sfm-interests" + (query ? "?" + query : "");
}

export default async function SfmInterestsPage({ searchParams }) {
    await requireRole(["ADMIN"]);
    const params = await searchParams;
    const category = interestCategories[params.category] ? params.category : "";
    const page = Math.max(1, Number.parseInt(params.page, 10) || 1);
    const where = category ? { category } : {};

    const [submissions, total, counts] = await Promise.all([
        prisma.sFMInterest.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            select: {
                id: true, category: true, fullName: true, organisation: true, email: true,
                phone: true, country: true, location: true, adminNotified: true, createdAt: true,
            },
        }),
        prisma.sFMInterest.count({ where }),
        prisma.sFMInterest.groupBy({ by: ["category"], _count: { _all: true } }),
    ]);
    const countFor = Object.fromEntries(counts.map((row) => [row.category, row._count._all]));
    const allCount = counts.reduce((sum, row) => sum + row._count._all, 0);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="container py-4">
            <PageHeader title="SFM Submissions" backLink="/admin" backText="Back to Dashboard" />
            <p className="text-muted">Expressions of interest sent from the Smart Farmers Movement page.</p>

            <nav aria-label="Filter by category" className="d-flex flex-wrap gap-2 mb-3">
                {[["", "All", allCount], ...Object.entries(interestCategories).map(([value, label]) => [value, label, countFor[value] || 0])]
                    .map(([value, label, count]) => (
                        <Link
                            key={value || "all"} href={listHref(value)}
                            className={`btn btn-sm ${category === value ? "btn-success" : "btn-outline-success"}`}
                            aria-current={category === value ? "page" : undefined}
                        >
                            {label} <span className="badge bg-light text-success ms-1">{count}</span>
                        </Link>
                    ))}
            </nav>

            {submissions.length === 0 ? (
                <p className="text-muted">No submissions yet.</p>
            ) : (
                <div className="table-responsive">
                    <table className="table table-striped table-bordered align-middle">
                        <thead className="table-success">
                            <tr>
                                <th scope="col">Submitted</th>
                                <th scope="col">Name</th>
                                <th scope="col">Category</th>
                                <th scope="col">Contact</th>
                                <th scope="col">Location</th>
                                <th scope="col">Admin emailed</th>
                                <th scope="col"><span className="visually-hidden">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {submissions.map((item) => (
                                <tr key={item.id}>
                                    <td className="text-nowrap small">
                                        <time dateTime={item.createdAt.toISOString()}>{dateLabel.format(item.createdAt)}</time>
                                    </td>
                                    <td>
                                        {item.fullName}
                                        {item.organisation && <div className="small text-muted">{item.organisation}</div>}
                                    </td>
                                    <td>{interestCategories[item.category] || item.category}</td>
                                    <td className="small">
                                        <a href={`mailto:${item.email}`}>{item.email}</a>
                                        <div>{item.phone}</div>
                                    </td>
                                    <td className="small">{item.location}, {item.country}</td>
                                    <td>{item.adminNotified ? "Yes" : <span className="badge bg-warning text-dark">No</span>}</td>
                                    <td>
                                        <Link className="btn btn-success btn-sm" href={`/admin/sfm-interests/${item.id}`}>
                                            View<span className="visually-hidden"> {item.fullName}</span>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {pages > 1 && (
                <nav aria-label="Submission pages" className="d-flex justify-content-between align-items-center">
                    {page > 1 ? <Link href={listHref(category, page - 1)} className="btn btn-outline-success btn-sm">Previous</Link> : <span />}
                    <span className="small text-muted">Page {page} of {pages}</span>
                    {page < pages ? <Link href={listHref(category, page + 1)} className="btn btn-outline-success btn-sm">Next</Link> : <span />}
                </nav>
            )}
        </div>
    );
}
