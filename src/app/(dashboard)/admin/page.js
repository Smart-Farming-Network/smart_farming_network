import Link from "next/link";
import { requireRole } from "@/libs/authGuard";
import { getAdminOverview } from "@/libs/adminOverview";

const number = new Intl.NumberFormat("en-NG");
const date = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

const metrics = [
    ["users", "Total users", "fa-users", "/admin/users"],
    ["admins", "Administrator accounts", "fa-user-shield", "/admin/users"],
    ["investors", "Investor accounts", "fa-briefcase", "/admin/users"],
    ["farmers", "Farmer accounts", "fa-leaf", "/admin/users"],
    ["pending", "Pending verification", "fa-user-check", "/admin/users"],
    ["projects", "Projects", "fa-list", "/admin/projects"],
    ["training", "Training registrations", "fa-graduation-cap", "/admin/knowledge-hub/training-registration"],
    ["paidOrders", "Paid marketplace orders", "fa-shopping-cart"],
];

const actions = [
    ["Add a user", "/admin/users/create"],
    ["Review user accounts", "/admin/users"],
    ["Record market prices", "/admin/market-prices"],
    ["Send bulk email", "/admin/bulk-email"],
    ["Open Weather Intelligence", "/services/weather-intelligence"],
];

export default async function AdminDashboardPage() {
    await requireRole(["ADMIN"]);
    const { counts, activity } = await getAdminOverview();

    return (
        <section className="container-fluid px-0">
            <h1 className="fs-3 fw-bold mb-4">Admin Dashboard</h1>
            <div className="row g-3 mb-4">
                {metrics.map(([key, label, icon, href]) => (
                    <div className="col-6 col-md-4 col-xl-3" key={key}>
                        <article className="card h-100 shadow-sm">
                            <div className="card-body">
                                <i className={`fa ${icon} text-success mb-2`} aria-hidden="true" />
                                <h2 className="fs-6 mb-1">{href ? <Link className="text-dark" href={href}>{label}</Link> : label}</h2>
                                <p className="fs-4 fw-bold mb-0">{number.format(counts[key])}</p>
                            </div>
                        </article>
                    </div>
                ))}
            </div>
            <div className="row g-4">
                <div className="col-xl-7">
                    <article className="card h-100 shadow-sm">
                        <div className="card-header"><h2 className="fs-6 fw-bold mb-0">Recent activity</h2></div>
                        {activity.length ? (
                            <ul className="list-group list-group-flush">
                                {activity.map((item) => (
                                    <li key={item.key} className="list-group-item d-flex align-items-start flex-wrap justify-content-between gap-2">
                                        <div style={{ overflowWrap: "anywhere" }}>
                                            <div className="small text-muted">{item.event}</div>
                                            <Link href={item.href} className="fw-semibold text-success">{item.label}</Link>
                                        </div>
                                        <time className="small text-muted" dateTime={item.createdAt}>{date.format(new Date(item.createdAt))}</time>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="card-body text-muted mb-0">No recent account, training, or project activity.</p>}
                    </article>
                </div>
                <div className="col-xl-5 d-grid gap-3 align-content-start">
                    <article className="card shadow-sm">
                        <div className="card-body">
                            <h2 className="fs-6 fw-bold">Platform analytics</h2>
                            <p className="text-muted">Website traffic, APK download requests, and registration activity.</p>
                            <Link className="btn btn-outline-success btn-sm" href="/admin/analytics">View analytics</Link>
                        </div>
                    </article>
                    <article className="card shadow-sm">
                        <div className="card-body">
                            <h2 className="fs-6 fw-bold">Quick actions</h2>
                            <ul className="list-unstyled mb-0 d-grid gap-2">
                                {actions.map(([label, href]) => <li key={href}><Link className="text-success" href={href}>{label}</Link></li>)}
                            </ul>
                        </div>
                    </article>
                </div>
            </div>
        </section>
    );
}
