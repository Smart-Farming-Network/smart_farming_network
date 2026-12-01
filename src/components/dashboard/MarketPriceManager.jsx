"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMarketDate, formatMarketPlace, formatMarketPrice } from "@/libs/marketDisplay";

const identity = [
    ["commodity", "Commodity", "e.g. White maize", true],
    ["location", "Location", "e.g. Makurdi, Benue", true],
    ["marketName", "Market name (optional)", "e.g. Modern Market", false],
    ["unit", "Unit", "e.g. 100 kg bag", true],
];

export default function MarketPriceManager({ rows, today }) {
    const router = useRouter();
    const form = useRef(null);
    const [selected, setSelected] = useState(null);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState(null);

    function select(row) {
        setSelected(row);
        setStatus(null);
        form.current.scrollIntoView({ block: "start" });
    }

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        const element = event.currentTarget;
        const quote = Object.fromEntries(new FormData(element));
        setSaving(true);
        setStatus(null);
        try {
            const response = await fetch("/api/admin/market-prices", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...quote, seriesId: selected?.id }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || "Unable to save the observation.");
            setStatus({ ok: true, text: "Market observation saved." });
            element.reset();
            router.refresh();
        } catch (error) {
            setStatus({ ok: false, text: error.message || "Unable to save the observation." });
        } finally {
            setSaving(false);
        }
    }

    return (
        <>
            <section className="card shadow-sm mb-4" ref={form}>
                <div className="card-body">
                    <div className="d-flex align-items-start justify-content-between flex-wrap gap-2 mb-3">
                        <div>
                            <h2 className="fs-5 fw-semibold mb-1">{selected ? "Record an observation" : "Record a market price"}</h2>
                            {selected && <p className="text-muted mb-0">{selected.commodity} · {formatMarketPlace(selected)} · {selected.unit}</p>}
                        </div>
                        {selected && <button type="button" className="btn btn-outline-secondary btn-sm" disabled={saving} onClick={() => select(null)}>New series</button>}
                    </div>
                    {status && <p className={`alert ${status.ok ? "alert-success" : "alert-danger"}`} role={status.ok ? "status" : "alert"}>{status.text}</p>}
                    <form key={selected?.id ?? "new"} onSubmit={submit}>
                        <fieldset className="row g-3" disabled={saving}>
                            {!selected && identity.map(([key, label, placeholder, required]) => (
                                <div className="col-md-6" key={key}>
                                    <label className="form-label fw-semibold" htmlFor={`market-${key}`}>{label}</label>
                                    <input className="form-control mb-0" id={`market-${key}`} name={key} maxLength={100} placeholder={placeholder} required={required} />
                                </div>
                            ))}
                            <div className="col-sm-4">
                                <label className="form-label fw-semibold" htmlFor="market-price">Price (NGN)</label>
                                <input className="form-control mb-0" id="market-price" name="price" type="number" min="0.01" step="0.01" required />
                            </div>
                            <div className="col-sm-4">
                                <label className="form-label fw-semibold" htmlFor="market-date">Observation date</label>
                                <input className="form-control mb-0" id="market-date" name="date" type="date" defaultValue={today} max={today} required />
                            </div>
                            <div className="col-sm-4">
                                <label className="form-label fw-semibold" htmlFor="market-source">Source</label>
                                <input className="form-control mb-0" id="market-source" name="source" placeholder="Report, survey, or URL" maxLength={250} required />
                            </div>
                            <div className="col-12">
                                <p className="text-muted small mb-2">Use the date the price was observed. Saving another quote for the same series and date updates that day’s entry.</p>
                                <button type="submit" className="btn btn-success">{saving ? "Saving…" : "Save observation"}</button>
                            </div>
                        </fieldset>
                    </form>
                </div>
            </section>

            <h2 className="fs-5 fw-semibold">Market price series</h2>
            {rows.length ? (
                <div className="table-responsive">
                    <table className="table align-middle mb-0">
                        <thead><tr><th scope="col">Commodity</th><th scope="col">Market</th><th scope="col">Latest quote</th><th scope="col">Observation date</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.id}>
                                    <th scope="row">{row.commodity}</th>
                                    <td>{formatMarketPlace(row)}</td>
                                    <td>{formatMarketPrice(row.price)} per {row.unit}</td>
                                    <td>{formatMarketDate(row.recordedAt)}</td>
                                    <td className="text-end"><button className="btn btn-outline-success btn-sm text-nowrap" type="button" disabled={saving} onClick={() => select(row)}>Record observation</button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : <p className="text-muted">No market prices on this page.</p>}
        </>
    );
}
