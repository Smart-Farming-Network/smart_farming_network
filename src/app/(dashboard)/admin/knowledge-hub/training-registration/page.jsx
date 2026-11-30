'use client';

import { useEffect, useState } from "react";
import PageHeader from "@/components/ui/AdminPageHeader";
import Link from "next/link";

export default function TrainingRegistrationList() {
    const [registrations, setRegistrations] = useState([]);
    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const res = await fetch("/api/admin/knowledge-hub/training-registration", { signal: controller.signal });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || "Unable to load registrations.");
                setRegistrations(data);
            } catch (error) {
                if (!controller.signal.aborted) setError(error.message);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }
        load();
        return () => controller.abort();
    }, []);

    return (
        <div className="container py-4">
            <PageHeader
                title="Training Registrations"
                backLink="/admin"
                backText="Back to Dashboard"
            />

            <div className="text-end mb-3">
                <Link href="/admin/analytics#registrations" className="btn btn-outline-success btn-sm">
                    View registration analytics
                </Link>
            </div>

            {loading ? (
                <p className="text-muted">Loading registrations...</p>
            ) : error ? (
                <p role="alert" className="text-danger">{error}</p>
            ) : registrations.length === 0 ? (
                <p className="text-muted">No registrations found.</p>
            ) : (
                <div className="table-responsive">
                    <table className="table table-striped table-bordered align-middle">
                        <thead className="table-success">
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {registrations.map((registration) => (
                                <tr key={registration.id}>
                                    <td>{registration.fullName}</td>
                                    <td>{registration.email}</td>
                                    <td>
                                        <Link className="btn btn-success" href={`/admin/knowledge-hub/training-registration/${registration.id}`}>View</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
