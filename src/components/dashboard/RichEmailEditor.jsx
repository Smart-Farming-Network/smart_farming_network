"use client";

import { useRef, useState } from "react";
import { EMAIL_FORMATS, PARTICIPANT_NAME_FIELD, emailLink } from "@/libs/bulkEmailContent";
import { escapeHtml } from "@/libs/emailLayout";

const tools = [
    ["bold", "Bold", "B", "fw-bold"],
    ["italic", "Italic", "I", "fst-italic"],
    ["underline", "Underline", "U", "text-decoration-underline"],
    ["formatBlock", "Heading", "Heading", "", "h2"],
    ["formatBlock", "Paragraph", "Paragraph", "", "p"],
    ["insertUnorderedList", "Bulleted list", "Bullets"],
    ["insertOrderedList", "Numbered list", "Numbered list"],
];

export function readEmailEditor(editor) {
    function serialize(node) {
        if (node.nodeType === Node.TEXT_NODE) return [node.textContent];
        if (node.nodeType !== Node.ELEMENT_NODE) return [];

        const tag = node.tagName.toLowerCase();
        if (["script", "style"].includes(tag)) return [];
        const children = Array.from(node.childNodes).flatMap(serialize);
        if (!EMAIL_FORMATS.has(tag)) return children;
        if (tag === "a") return [{ tag, href: node.getAttribute("href"), children }];
        return [{ tag, children }];
    }
    return Array.from(editor.childNodes).flatMap(serialize);
}

export default function RichEmailEditor({ editorRef, onChange }) {
    const selection = useRef(null);
    const [showLink, setShowLink] = useState(false);
    const [url, setUrl] = useState("");
    const [linkError, setLinkError] = useState("");

    function remember() {
        const selected = document.getSelection();
        if (!selected?.rangeCount) return;
        const range = selected.getRangeAt(0);
        if (editorRef.current.contains(range.commonAncestorContainer)) selection.current = range.cloneRange();
    }

    function apply(command, value) {
        const editor = editorRef.current;
        editor.focus();
        const selected = document.getSelection();
        if (selection.current && editor.contains(selection.current.commonAncestorContainer)) {
            selected.removeAllRanges();
            selected.addRange(selection.current);
        }
        document.execCommand(command, false, value);
        remember();
        onChange();
    }

    function insertLink() {
        const href = emailLink(url.trim());
        if (!href) {
            setLinkError("Enter a link starting with https:// or http://.");
            return;
        }
        if (selection.current && !selection.current.collapsed) {
            apply("createLink", href);
        } else {
            const escaped = escapeHtml(href);
            apply("insertHTML", `<a href="${escaped}">${escaped}</a>`);
        }
        setShowLink(false);
        setUrl("");
        setLinkError("");
    }

    return (
        <div>
            <div className="fw-semibold mb-2" id="bulk-email-message-label">Message</div>
            <div className="d-flex flex-wrap gap-1 border rounded-top bg-light p-2" role="group" aria-label="Message formatting">
                {tools.map(([command, label, text, className, value]) => (
                    <button
                        key={label}
                        type="button"
                        className={`btn btn-sm btn-outline-secondary ${className || ""}`}
                        aria-label={label}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => apply(command, value)}
                    >
                        {text}
                    </button>
                ))}
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => apply("insertText", PARTICIPANT_NAME_FIELD)}
                >
                    Insert participant name
                </button>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    aria-expanded={showLink}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => { remember(); setShowLink(!showLink); }}
                >
                    Add link
                </button>
            </div>
            {showLink && (
                <div className="border px-2 py-2">
                    <label htmlFor="bulk-email-link" className="small fw-semibold">Link address</label>
                    <div className="d-flex gap-2 flex-wrap">
                        <input
                            id="bulk-email-link"
                            className="form-control form-control-sm w-auto flex-grow-1 mb-0"
                            type="text"
                            inputMode="url"
                            value={url}
                            placeholder="https://"
                            autoComplete="off"
                            onChange={(event) => { setUrl(event.target.value); setLinkError(""); }}
                            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); insertLink(); } }}
                        />
                        <button type="button" className="btn btn-sm btn-success" onClick={insertLink}>Insert link</button>
                    </div>
                    {linkError && <p className="text-danger small mt-1 mb-0" role="alert">{linkError}</p>}
                </div>
            )}
            <div
                ref={editorRef}
                className="border rounded-bottom px-3 py-2 bg-white"
                style={{ minHeight: 230, overflowWrap: "anywhere" }}
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-labelledby="bulk-email-message-label"
                aria-multiline="true"
                onInput={() => { remember(); onChange(); }}
                onMouseUp={remember}
                onKeyUp={remember}
                onBlur={remember}
                onDrop={(event) => event.preventDefault()}
                onPaste={(event) => {
                    event.preventDefault();
                    document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
                }}
            />
        </div>
    );
}
