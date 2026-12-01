import { escapeHtml } from "./emailLayout.js";

export const MAX_EMAIL_RECIPIENTS = 1000;
export const MAX_EMAIL_SUBJECT = 200;
export const MAX_EMAIL_CONTENT = 32_000;
export const MAX_RECIPIENT_INPUT = MAX_EMAIL_RECIPIENTS * 255;
export const CAMPAIGN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const PARTICIPANT_NAME_FIELD = "{{participant_name}}";

const MAX_RECIPIENT_NAME = 200;
const mergeFields = /{{\s*([a-z _-]+?)\s*}}/gi;
const htmlWithMergeFields = new RegExp(`<[^>]+>|${mergeFields.source}`, "gi");
const mailbox = /^[a-z0-9.!#$%&'*+/=?^_{}|~-]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const blocks = new Set(["div", "p", "h2", "h3", "blockquote", "ul", "ol", "li"]);
export const EMAIL_FORMATS = new Set([...blocks, "br", "b", "strong", "i", "em", "u", "s", "strike", "a"]);

export function parseEmailRecipients(input) {
    return parseRecipientRows(input.split(/[\s,;]+/).filter(Boolean).map((email) => ({ email })));
}

export function parseRecipientRows(rows) {
    const recipients = new Map();
    const invalid = new Set();
    let duplicates = 0;

    for (const [index, row] of rows.entries()) {
        const rawEmail = typeof row?.email === "string" ? row.email.trim() : "";
        const email = rawEmail.toLowerCase();
        const rawName = row?.name ?? "";
        const name = typeof rawName === "string" ? rawName.replace(/[\u0000-\u0020\u007f\s]+/g, " ").trim() : "";
        if (email.length > 254 || !mailbox.test(email) || typeof rawName !== "string" || name.length > MAX_RECIPIENT_NAME) {
            const label = typeof row?.label === "string" ? row.label : rawEmail;
            invalid.add(label || `Recipient ${index + 1}`);
            continue;
        }
        const existing = recipients.get(email);
        if (existing) {
            duplicates++;
            if (!existing.name && name) existing.name = name;
        } else {
            recipients.set(email, { email, name: name || null });
        }
    }

    return { recipients: [...recipients.values()], invalid: [...invalid], duplicates };
}

export function personalizeEmail({ subject, html, text }, recipient) {
    function replace(match, field, escape = (value) => value) {
        if (!field) return match;
        const key = field.toLowerCase().replace(/[ _-]/g, "");
        if (["participantname", "perticipantname", "fullname", "name"].includes(key)) return escape(recipient.name || "Participant");
        if (key === "email") return escape(recipient.email);
        return match;
    }

    return {
        subject: subject.replace(mergeFields, (match, field) => replace(match, field)),
        text: text.replace(mergeFields, (match, field) => replace(match, field)),
        html: html.replace(htmlWithMergeFields, (match, field) => replace(match, field, escapeHtml)),
    };
}

export function emailLink(value) {
    if (typeof value !== "string" || value.length > 2048) return null;
    try {
        const url = new URL(value);
        return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
    } catch {
        return null;
    }
}

export function renderEmailContent(document, subject = "") {
    let renderedNodes = 0;
    let size = 0;
    const invalidContent = () => new Error("Use a shorter message with the formatting tools provided.");

    function render(nodes, depth) {
        if (!Array.isArray(nodes) || depth > 20 || nodes.length > 2000) throw invalidContent();
        let html = "";
        let text = "";

        for (const node of nodes) {
            if (++renderedNodes > 2000) throw invalidContent();
            if (typeof node === "string") {
                size += node.length;
                if (size > MAX_EMAIL_CONTENT) throw invalidContent();
                html += escapeHtml(node);
                text += node;
                continue;
            }
            const tag = node?.tag;
            if (!EMAIL_FORMATS.has(tag)) throw invalidContent();
            if (tag === "br") {
                html += "<br>";
                text += "\n";
                continue;
            }

            const inner = render(node.children, depth + 1);
            if (tag === "a") {
                const href = emailLink(node.href);
                if (!href) throw new Error("Links must start with http:// or https://.");
                size += href.length;
                if (size > MAX_EMAIL_CONTENT) throw invalidContent();
                html += `<a href="${escapeHtml(href)}">${inner.html}</a>`;
                text += `${inner.text} (${href})`;
            } else {
                html += `<${tag}>${inner.html}</${tag}>`;
                text += tag === "li" ? `- ${inner.text.trim()}\n` : inner.text + (blocks.has(tag) ? "\n\n" : "");
            }
        }
        return { html, text };
    }

    const { html, text } = render(document, 0);
    const body = text.trim().replace(/\n{3,}/g, "\n\n");
    if (!body) throw new Error("Enter a message before sending.");
    const malformedField = /{{\s*}\s*[a-z][a-z _-]*}}/i;
    if (malformedField.test(subject) || malformedField.test(body)) {
        throw new Error(`Use ${PARTICIPANT_NAME_FIELD} for the name. Remove the extra brace after {{.`);
    }
    return { html, text: body };
}
