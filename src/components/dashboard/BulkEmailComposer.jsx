"use client";

import { useMemo, useRef, useState } from "react";
import { MAX_EMAIL_RECIPIENTS, MAX_EMAIL_SUBJECT, MAX_RECIPIENT_INPUT, parseEmailRecipients, renderEmailContent } from "@/libs/bulkEmailContent";
import { emailLayout, escapeHtml } from "@/libs/emailLayout";
import RichEmailEditor, { readEmailEditor } from "./RichEmailEditor";

const endpoint = "/api/admin/bulk-email";
const statuses = [
    ["sent", "Sent"], ["pending", "Pending"], ["sending", "Sending"],
    ["failed", "Failed"], ["unconfirmed", "Unconfirmed"],
];

async function campaignRequest(path, body) {
    const response = await fetch(path, body === undefined ? { cache: "no-store" } : {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Unable to complete the email operation.");
    return result;
}

export default function BulkEmailComposer({ initialCampaign, smtpConfigured }) {
    const editor = useRef(null);
    const inFlight = useRef(false);
    const [subject, setSubject] = useState("");
    const [recipients, setRecipients] = useState("");
    const [review, setReview] = useState(null);
    const [campaign, setCampaign] = useState(initialCampaign);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const parsed = useMemo(() => parseEmailRecipients(recipients), [recipients]);

    function changeMessage() {
        setReview(null);
        setError("");
    }

    function preview(event) {
        event.preventDefault();
        setError("");
        setReview(null);
        if (!subject.trim()) return setError("Enter an email subject.");
        if (parsed.invalid.length) return setError(`Correct ${parsed.invalid.length} invalid recipient address(es) before continuing.`);
        if (!parsed.recipients.length || parsed.recipients.length > MAX_EMAIL_RECIPIENTS) {
            return setError(`Enter between 1 and ${MAX_EMAIL_RECIPIENTS} recipient addresses.`);
        }
        try {
            const document = readEmailEditor(editor.current);
            const content = renderEmailContent(document);
            setReview({
                id: window.crypto.randomUUID(),
                subject: subject.trim(),
                document,
                recipients,
                html: emailLayout({ title: escapeHtml(subject.trim()), content: content.html }),
            });
        } catch (error) {
            setError(error.message);
        }
    }

    async function deliver(resume = false) {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        setError("");
        try {
            let current = resume
                ? await campaignRequest(`${endpoint}/${campaign.id}`)
                : await campaignRequest(endpoint, {
                    id: review.id, subject: review.subject, recipients: review.recipients, document: review.document,
                });
            setCampaign(current);
            const path = `${endpoint}/${current.id}`;
            while (current.counts.pending > 0 && current.counts.sending === 0) {
                current = await campaignRequest(path, {});
                setCampaign(current);
            }
            if (current.counts.failed || current.counts.unconfirmed) setCampaign(await campaignRequest(path));
        } catch (error) {
            setError(error.message || "Delivery paused. Check the campaign status before resuming.");
        } finally {
            setBusy(false);
            inFlight.current = false;
        }
    }

    async function refresh() {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        setError("");
        try {
            setCampaign(await campaignRequest(`${endpoint}/${campaign.id}`));
        } catch (error) {
            setError(error.message);
        } finally {
            setBusy(false);
            inFlight.current = false;
        }
    }

    return (
        <>
            {!smtpConfigured && <p className="alert alert-warning" role="status">Configure the existing Zoho SMTP settings to send email.</p>}
            {error && <p className="alert alert-danger" role="alert">{error}</p>}
            {campaign ? (
                <section className="card shadow-sm mb-4" aria-labelledby="bulk-email-result">
                    <div className="card-body">
                        <h2 id="bulk-email-result" className="fs-5 fw-bold">{campaign.subject}</h2>
                        <dl className="d-flex flex-wrap gap-4 my-3" aria-live="polite">
                            {statuses.map(([key, label]) => (
                                <div key={key}>
                                    <dt className="text-muted">{label}</dt>
                                    <dd className="fs-4 fw-bold mb-0">{campaign.counts[key]}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="small text-muted">
                            {busy
                                ? "Keep this tab open while sending. You can reopen the campaign to resume pending recipients."
                                : campaign.counts.sending
                                    ? "A batch is in progress. Refresh the status in a moment."
                                    : !campaign.counts.pending
                                        ? "Sending is complete. Sent messages were accepted by the mail server."
                                        : "Resume sending to deliver the remaining pending messages."}
                        </p>
                        {busy && <progress className="w-100 mb-3" value={campaign.counts.sent + campaign.counts.failed + campaign.counts.unconfirmed} max={campaign.counts.total} aria-label="Email delivery progress" />}
                        {campaign.problems.length > 0 && (
                            <details className="mb-3">
                                <summary>Review delivery issues</summary>
                                <ul className="mt-2">
                                    {campaign.problems.map(({ email, status }) => <li key={email}>{email} ({status})</li>)}
                                </ul>
                            </details>
                        )}
                        <div className="d-flex gap-2 flex-wrap align-items-start">
                            {campaign.counts.pending > 0 && (
                                <button className="btn btn-success" type="button" disabled={busy || !smtpConfigured} onClick={() => deliver(true)}>Resume sending</button>
                            )}
                            <button className="btn btn-outline-secondary" type="button" disabled={busy} onClick={refresh}>Refresh status</button>
                            <form method="get" action="/admin/bulk-email">
                                <button type="submit" className="btn btn-outline-success" disabled={busy}>Compose another email</button>
                            </form>
                        </div>
                    </div>
                </section>
            ) : (
                <>
                    <form className="card shadow-sm mb-4" onSubmit={preview}>
                        <fieldset className="card-body d-grid gap-3" disabled={busy}>
                            <div>
                                <label htmlFor="bulk-email-subject" className="form-label fw-semibold">Subject</label>
                                <input id="bulk-email-subject" className="form-control mb-0" value={subject} autoComplete="off"
                                    onChange={(event) => { setSubject(event.target.value); changeMessage(); }} maxLength={MAX_EMAIL_SUBJECT} required />
                            </div>
                            <div>
                                <label htmlFor="bulk-email-recipients" className="form-label fw-semibold">Recipients</label>
                                <textarea id="bulk-email-recipients" className="form-control mb-1" rows={5} value={recipients} maxLength={MAX_RECIPIENT_INPUT}
                                    onChange={(event) => { setRecipients(event.target.value); changeMessage(); }} aria-describedby="bulk-email-address-help" required />
                                <p id="bulk-email-address-help" className="small text-muted mb-1">Paste email addresses separated by line breaks, commas, or semicolons. Each recipient receives a separate email.</p>
                                {recipients.trim() && (
                                    <p className="small mb-0" aria-live="polite">
                                        {parsed.recipients.length} unique {parsed.recipients.length === 1 ? "recipient" : "recipients"}
                                        {parsed.duplicates > 0 && `, ${parsed.duplicates} duplicate(s) removed`}
                                        {parsed.invalid.length > 0 && <span className="text-danger">, {parsed.invalid.length} invalid</span>}
                                    </p>
                                )}
                                {parsed.invalid.length > 0 && <p className="small text-danger mb-0">Check {parsed.invalid.slice(0, 5).join(", ")}</p>}
                            </div>
                            <RichEmailEditor editorRef={editor} onChange={changeMessage} />
                            <div><button type="submit" className="btn btn-success">Review email</button></div>
                        </fieldset>
                    </form>
                    {review && (
                        <section className="card shadow-sm mb-4" aria-labelledby="bulk-email-preview">
                            <div className="card-body">
                                <h2 id="bulk-email-preview" className="fs-5 fw-bold">Email preview</h2>
                                <p className="mb-2">{review.subject}</p>
                                <iframe title="Formatted email preview" sandbox="" srcDoc={review.html} className="w-100 border rounded mb-3" style={{ minHeight: 350 }} />
                                <button className="btn btn-success" type="button" disabled={busy || !smtpConfigured} onClick={() => deliver()}>
                                    {busy ? "Preparing email…" : `Send to ${parsed.recipients.length} ${parsed.recipients.length === 1 ? "recipient" : "recipients"}`}
                                </button>
                            </div>
                        </section>
                    )}
                </>
            )}
        </>
    );
}
