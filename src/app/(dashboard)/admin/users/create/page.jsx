"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/AdminPageHeader";
import Button from "@/components/ui/Button";

export default function CreateUserPage() {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function submit(event) {
        event.preventDefault();
        const body = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError("");
        try {
            const res = await fetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.error || "Unable to create user.");
            router.push(`/admin/users/${result.user.id}`);
        } catch (error) {
            setError(error.message);
            setBusy(false);
        }
    }

    return (
        <div className="container py-4" style={{ maxWidth: 700 }}>
            <PageHeader title="Add New User" backLink="/admin/users" backText="Back to Users" />
            {error && <p role="alert" className="alert alert-danger">{error}</p>}
            <form className="d-flex flex-column gap-3" onSubmit={submit}>
                <label>First name<input className="form-control" name="firstName" required /></label>
                <label>Last name<input className="form-control" name="lastName" required /></label>
                <label>Email<input className="form-control" name="email" type="email" autoComplete="off" required /></label>
                <label>Phone<input className="form-control" name="phone" type="tel" /></label>
                <label>Password<input className="form-control" name="password" type="password" autoComplete="new-password" required /></label>
                <label>Role<select className="form-select" name="intent">
                    <option value="USER">User</option>
                    <option value="FARMER">Farmer</option>
                    <option value="INVESTOR">Investor</option>
                    <option value="ADMIN">Administrator</option>
                </select></label>
                <Button disabled={busy}>{busy ? "Creating User…" : "Create User"}</Button>
            </form>
        </div>
    );
}
