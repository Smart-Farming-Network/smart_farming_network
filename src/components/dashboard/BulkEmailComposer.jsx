"use client";

import { useMemo, useRef, useState } from "react";
import {
    MAX_EMAIL_RECIPIENTS, MAX_EMAIL_SUBJECT, MAX_RECIPIENT_INPUT, PARTICIPANT_NAME_FIELD,
    parseEmailRecipients, personalizeEmail, renderEmailContent,
} from "@/libs/bulkEmailContent";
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
    const csvInput = useRef(null);
    const inFlight = useRef(false);
    const [subject, setSubject] = useState("");
    const [recipients, setRecipients] = useState("");
    const [csv, setCsv] = useState(null);
    const [importing, setImporting] = useState(false);
    const [review, setReview] = useState(null);
    const [previewIndex, setPreviewIndex] = useState(0);
    const [campaign, setCampaign] = useState(initialCampaign);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const parsed = useMemo(() => csv?.list ?? parseEmailRecipients(recipients), [csv, recipients]);
    const previewEmail = review && personalizeEmail(review, review.recipients[previewIndex]);

    function changeMessage() {
        setReview(null);
        setError("");
    }

    async function importCsv(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        changeMessage();
        setCsv(null);
        setRecipients("");
        setImporting(true);
        try {
            const { MAX_RECIPIENT_CSV_BYTES, parseEmailCsv } = await import("@/libs/bulkEmailCsv");
            if (file.size > MAX_RECIPIENT_CSV_BYTES) throw new Error("Choose a CSV file smaller than 5 MB.");
            const list = parseEmailCsv(await file.text());
            if (!list.recipients.length && !list.invalid.length) throw new Error("The CSV has no recipient records.");
            setCsv({ filename: file.name, list });
        } catch (error) {
            setError(error.message);
            csvInput.current.value = "";
        } finally {
            setImporting(false);
        }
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
            const content = renderEmailContent(document, subject);
            setReview({
                id: window.crypto.randomUUID(),
                subject: subject.trim(),
                document,
                recipients: parsed.recipients,
                ...content,
            });
            setPreviewIndex(0);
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
            let issue;
            while (current.counts.pending > 0 && current.counts.sending === 0) {
                current = await campaignRequest(path, {});
                setCampaign(current);
                if (current.deliveryIssue?.paused) {
                    setError(current.deliveryIssue.message);
                    return;
                }
                issue ??= current.deliveryIssue;
            }
            if (issue) setError(issue.message);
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
                        <fieldset className="card-body d-grid gap-3" disabled={busy || importing}>
                            <div>
                                <label htmlFor="bulk-email-subject" className="form-label fw-semibold">Subject</label>
                                <input id="bulk-email-subject" className="form-control mb-0" value={subject} autoComplete="off"
                                    onChange={(event) => { setSubject(event.target.value); changeMessage(); }} maxLength={MAX_EMAIL_SUBJECT} required />
                            </div>
                            <div>
                                {csv ? (
                                    <div className="border rounded p-2 mb-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                        <span style={{ overflowWrap: "anywhere" }}>{csv.filename}</span>
                                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => {
                                            csvInput.current.value = "";
                                            setCsv(null);
                                            changeMessage();
                                        }}>Use pasted addresses</button>
                                    </div>
                                ) : (
                                    <>
                                        <label htmlFor="bulk-email-recipients" className="form-label fw-semibold">Recipients</label>
                                        <textarea id="bulk-email-recipients" className="form-control mb-1" rows={5} value={recipients} maxLength={MAX_RECIPIENT_INPUT}
                                            onChange={(event) => { setRecipients(event.target.value); changeMessage(); }} aria-describedby="bulk-email-address-help" />
                                        <p id="bulk-email-address-help" className="small text-muted mb-2">Paste email addresses separated by line breaks, commas, or semicolons. Each recipient receives a separate email.</p>
                                    </>
                                )}
                                <label htmlFor="bulk-email-csv" className="form-label fw-semibold">{csv ? "Replace recipient CSV" : "Import recipient CSV"}</label>
                                <input ref={csvInput} type="file" id="bulk-email-csv" accept=".csv,text/csv" className="form-control mb-1"
                                    onChange={importCsv} aria-describedby="bulk-email-csv-help" />
                                <p id="bulk-email-csv-help" className="small text-muted mb-1">Use a CSV with an email column and an optional fullName column. Write <code>Dear {PARTICIPANT_NAME_FIELD},</code> or use Insert participant name in the editor. Missing names display as Participant.</p>
                                {importing && <p className="small mb-0" role="status">Reading the recipient CSV…</p>}
                                {(csv || recipients.trim()) && (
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
                                <label htmlFor="bulk-email-preview-recipient" className="form-label fw-semibold">Preview for recipient</label>
                                <select id="bulk-email-preview-recipient" className="form-select mb-3" value={previewIndex} onChange={(event) => setPreviewIndex(Number(event.target.value))}>
                                    {review.recipients.map(({ email, name }, index) => (
                                        <option key={email} value={index}>{name ? `${name} (${email})` : email}</option>
                                    ))}
                                </select>
                                <p className="mb-2">{previewEmail.subject}</p>
                                <iframe title="Formatted email preview" sandbox=""
                                    srcDoc={emailLayout({ title: escapeHtml(previewEmail.subject), content: previewEmail.html })}
                                    className="w-100 border rounded mb-3" style={{ minHeight: 350 }} />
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
