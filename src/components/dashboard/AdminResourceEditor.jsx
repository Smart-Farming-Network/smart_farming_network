"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminResourceEditor({ Form, id, endpoint, backPath, resource }) {
    const [record, setRecord] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const router = useRouter();
    const url = id ? `${endpoint}/${encodeURIComponent(id)}` : endpoint;

    useEffect(() => {
        if (!id) return;
        const controller = new AbortController();
        async function load() {
            try {
                const response = await fetch(url, { signal: controller.signal });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || `Unable to load this ${resource}.`);
                setRecord(data);
            } catch (error) {
                if (!controller.signal.aborted) setLoadError(error.message);
            }
        }
        load();
        return () => controller.abort();
    }, [attempt, id, resource, url]);

    async function save(data) {
        const response = await fetch(url, {
            method: id ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            throw new Error(result.error || result.message || `Unable to save this ${resource}.`);
        }
        router.push(backPath);
    }

    if (loadError) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger" role="alert">{loadError}</div>
                <button type="button" className="btn btn-outline-danger me-2" onClick={() => {
                    setLoadError("");
                    setAttempt((value) => value + 1);
                }}>Try Again</button>
                <Link className="btn btn-secondary" href={backPath}>Back to List</Link>
            </div>
        );
    }
    if (id && !record) {
        return <p className="text-center text-muted py-5" role="status">Loading {resource}…</p>;
    }
    return <Form initialData={record} onSubmit={save} />;
}
