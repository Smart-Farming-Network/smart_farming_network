"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/ui/AdminPageHeader";
import Button from "@/components/ui/Button";

export default function AdminResourceList({
    title, description, resource, endpoint, basePath, labelField, columns, editSuffix = "/edit",
}) {
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [revision, setRevision] = useState(0);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const current = result?.page === page && result?.revision === revision ? result : null;
    const rows = current?.data ?? [];
    const lastPage = current?.lastPage ?? 1;

    useEffect(() => {
        const controller = new AbortController();

        async function loadPage() {
            try {
                const res = await fetch(`${endpoint}?page=${page}`, { signal: controller.signal });
                const body = await res.json();
                if (!res.ok) throw new Error(body.error || `Unable to load ${resource}s.`);
                const lastPage = Math.max(1, body.meta.lastPage ?? body.meta.totalPages);
                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }
                setResult({ page, revision, data: body.data, lastPage });
            } catch (error) {
                if (!controller.signal.aborted) setResult({ page, revision, error: error.message });
            }
        }

        loadPage();
        return () => controller.abort();
    }, [endpoint, page, resource, revision]);

    async function remove(row) {
        if (!window.confirm(`Are you sure you want to delete "${row[labelField]}"?`)) return;
        setDeleteError("");
        setDeleting(true);
        try {
            const res = await fetch(`${endpoint}/${row.id}`, { method: "DELETE" });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.error || `Unable to delete the ${resource}.`);
            }
            setRevision((value) => value + 1);
        } catch (error) {
            setDeleteError(error.message);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="container py-4">
            <PageHeader title={title} description={description} backLink="/admin" backText="Back to Dashboard" />
            <div className="mt-4 mb-3 text-end">
                <Link href={`${basePath}/create`} className="btn btn-success fw-bold">
                    + Add New {resource[0].toUpperCase() + resource.slice(1)}
                </Link>
            </div>
            {deleteError && <p role="alert" className="text-danger">{deleteError}</p>}
            {!current && <p className="text-muted" role="status">Loading {resource}s...</p>}
            {current?.error && (
                <div role="alert" className="alert alert-danger d-flex justify-content-between align-items-center">
                    {current.error}
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setRevision((value) => value + 1)}>
                        Retry
                    </button>
                </div>
            )}
            {current && !current.error && rows.length === 0 && <p className="text-muted">No {resource}s found.</p>}
            {rows.length > 0 && (
                <div className="table-responsive">
                    <table className="table table-striped table-bordered align-middle">
                        <thead className="table-success">
                            <tr>
                                {columns.map(([label]) => <th key={label} scope="col">{label}</th>)}
                                <th scope="col" className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.id}>
                                    {columns.map(([label, field, format]) => (
                                        <td key={label}>{(format ? format(row[field]) : row[field]) ?? "-"}</td>
                                    ))}
                                    <td className="text-center d-md-flex justify-content-center gap-2">
                                        <Link href={`${basePath}/${row.id}${editSuffix}`} className="btn btn-sm btn-outline-success me-2 mb-1">
                                            Edit
                                        </Link>
                                        <Button type="button" disabled={deleting} onClick={() => remove(row)} className="btn-sm btn-outline-danger mb-1">
                                            Delete
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {lastPage > 1 && (
                <nav className="d-flex align-items-center justify-content-between" aria-label={`${title} pages`}>
                    <button type="button" className="btn btn-outline-success btn-sm" disabled={page === 1 || deleting} onClick={() => setPage(page - 1)}>Previous</button>
                    <span>Page {page} of {lastPage}</span>
                    <button type="button" className="btn btn-outline-success btn-sm" disabled={page === lastPage || deleting} onClick={() => setPage(page + 1)}>Next</button>
                </nav>
            )}
        </div>
    );
}
