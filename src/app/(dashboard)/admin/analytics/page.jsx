import Link from "next/link";
import { requireRole } from "@/libs/authGuard";
import { ANALYTICS_PERIODS, getAnalyticsReport } from "@/libs/analytics";
import { APK_DOWNLOAD_SOURCES } from "@/libs/farmverseApk";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";

const formatNumber = new Intl.NumberFormat("en-NG");
const formatCount = (count) => count === null ? "—" : formatNumber.format(count);
const formatDate = new Intl.DateTimeFormat("en-NG", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export default async function AnalyticsPage({ searchParams }) {
    await requireRole(["ADMIN"]);
    const { days: selected } = await searchParams;
    const days = typeof selected === "string" && ANALYTICS_PERIODS.includes(Number(selected)) ? Number(selected) : 30;

    const { totals, daily, homepage, downloads, topPages, registrationPages, trafficStatus } = await getAnalyticsReport(days);
    const metrics = [
        { label: "Page views", value: totals.views, icon: "fa-eye" },
        { label: "Unique visitors", value: totals.visitors, icon: "fa-users" },
        { label: "Registrations", value: totals.registrations, icon: "fa-clipboard-check" },
        { label: "APK download requests", value: totals.downloads, icon: "fa-download" },
    ];

    return (
        <section className="container-fluid px-0">
            <header className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                <div>
                    <h1 className="fs-3 fw-bold mb-1">Analytics</h1>
                    <p className="text-muted small mb-0">
                        {formatDate.format(new Date(daily[0].day))} to {formatDate.format(new Date(daily.at(-1).day))} (UTC)
                    </p>
                </div>
                <form method="get" action="/admin/analytics" className="btn-group btn-group-sm" aria-label="Reporting period">
                    {ANALYTICS_PERIODS.map((period) => (
                        <button
                            key={period}
                            type="submit"
                            name="days"
                            value={period}
                            aria-pressed={days === period}
                            className={`btn ${days === period ? "btn-success" : "btn-outline-success"}`}
                        >
                            {period} days
                        </button>
                    ))}
                </form>
            </header>

            {trafficStatus !== "ready" && (
                <p className="alert alert-warning" role="status">
                    {trafficStatus === "unconfigured"
                        ? "Configure Redis to start collecting visits and APK requests. Registration reports are available."
                        : "Traffic and APK metrics are temporarily unavailable."}
                </p>
            )}

            <div className="row g-3 mb-4">
                {metrics.map(({ label, value, icon }) => (
                    <div className="col-6 col-lg-3" key={label}>
                        <div className="card h-100 shadow-sm">
                            <div className="card-body d-flex justify-content-between align-items-start gap-3">
                                <div>
                                    <h2 className="fs-6 text-muted mb-1">{label}</h2>
                                    <p className="fs-3 fw-bold mb-0">{formatCount(value)}</p>
                                </div>
                                <i className={`fa ${icon} text-success mt-1`} aria-hidden="true" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="row g-3 mb-4">
                <section className="col-12 col-lg-5" aria-labelledby="homepage-analytics">
                    <div className="card h-100 shadow-sm">
                        <div className="card-body">
                            <h2 className="fs-5 fw-semibold mb-3" id="homepage-analytics">Homepage</h2>
                            <dl className="d-flex flex-wrap gap-4 mb-0">
                                <div><dt className="small text-muted">Page views</dt><dd className="fs-4 fw-bold mb-0">{formatCount(homepage.views)}</dd></div>
                                <div><dt className="small text-muted">Unique visitors</dt><dd className="fs-4 fw-bold mb-0">{formatCount(homepage.visitors)}</dd></div>
                                <div><dt className="small text-muted">APK button requests</dt><dd className="fs-4 fw-bold mb-0">{formatCount(downloads?.sources.home ?? null)}</dd></div>
                            </dl>
                        </div>
                    </div>
                </section>
                <section className="col-12 col-lg-7" aria-labelledby="apk-analytics">
                    <div className="card h-100 shadow-sm">
                        <div className="card-body">
                            <h2 className="fs-5 fw-semibold mb-3" id="apk-analytics">Farmverse APK</h2>
                            <dl className="d-flex flex-wrap gap-4 mb-2">
                                <div><dt className="small text-muted">All-time requests</dt><dd className="fs-4 fw-bold mb-0">{formatCount(downloads?.allTime ?? null)}</dd></div>
                                <div><dt className="small text-muted">Requests in this period</dt><dd className="fs-4 fw-bold mb-0">{formatCount(totals.downloads)}</dd></div>
                            </dl>
                            {downloads && (
                                <dl className="d-flex flex-wrap gap-3 mb-2 small text-muted">
                                    {Object.entries(APK_DOWNLOAD_SOURCES).map(([source, label]) => (
                                        <div key={source}><dt>{label}</dt><dd className="mb-0">{formatCount(downloads.sources[source])}</dd></div>
                                    ))}
                                </dl>
                            )}
                            <p className="small text-muted mb-0">Google Drive handles the file transfer. This report counts requests sent to the download link.</p>
                        </div>
                    </div>
                </section>
            </div>

            <div className="card shadow-sm mb-4">
                <div className="card-body">
                    <h2 className="fs-5 fw-semibold mb-3">Daily activity</h2>
                    <AnalyticsChart daily={daily} />
                    <details className="mt-3 small">
                        <summary className="text-success">View daily data</summary>
                        <div className="table-responsive mt-2">
                            <table className="table table-sm mb-0">
                                <thead><tr><th scope="col">Date (UTC)</th><th scope="col" className="text-end">Page views</th><th scope="col" className="text-end">Registrations</th><th scope="col" className="text-end">APK requests</th></tr></thead>
                                <tbody>
                                    {[...daily].reverse().map(({ day, views, registrations, downloads }) => (
                                        <tr key={day}>
                                            <th scope="row">{formatDate.format(new Date(day))}</th>
                                            <td className="text-end">{formatCount(views)}</td>
                                            <td className="text-end">{formatCount(registrations)}</td>
                                            <td className="text-end">{formatCount(downloads)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </details>
                </div>
            </div>

            <div className="card shadow-sm mb-4" id="registrations">
                <div className="card-body">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                        <h2 className="fs-5 fw-semibold mb-0">Registration activity</h2>
                        <Link href="/admin/knowledge-hub/training-registration" className="text-success small">
                            Manage training registrations
                        </Link>
                    </div>
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead><tr><th scope="col">Registration</th><th scope="col" className="text-end">Page views</th><th scope="col" className="text-end">Unique visitors</th><th scope="col" className="text-end">Completed</th></tr></thead>
                            <tbody>
                                {registrationPages.map(({ key, label, views, visitors, completed }) => (
                                    <tr key={key}>
                                        <th scope="row">{label}</th>
                                        <td className="text-end">{formatCount(views)}</td>
                                        <td className="text-end">{formatCount(visitors)}</td>
                                        <td className="text-end fw-semibold">{formatNumber.format(completed)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="small text-muted mb-0 mt-3">Completions include existing records in this period. New accounts include accounts created by admins.</p>
                </div>
            </div>

            <div className="card shadow-sm">
                <div className="card-body">
                    <h2 className="fs-5 fw-semibold mb-3">Most viewed pages</h2>
                    {topPages.length ? (
                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead><tr><th scope="col">Page</th><th scope="col" className="text-end">Page views</th><th scope="col" className="text-end">Unique visitors</th></tr></thead>
                                <tbody>
                                    {topPages.map(({ path, label, views, visitors }) => (
                                        <tr key={path}>
                                            <th scope="row">{label}</th>
                                            <td className="text-end">{formatNumber.format(views)}</td>
                                            <td className="text-end">{formatNumber.format(visitors)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="text-muted mb-0">{trafficStatus === "ready" ? "No page views were recorded in this period." : "Traffic data is unavailable."}</p>}
                    <p className="small text-muted mb-0 mt-3">Unique visitors are estimated per browser. Reports refresh about every minute.</p>
                </div>
            </div>
        </section>
    );
}
