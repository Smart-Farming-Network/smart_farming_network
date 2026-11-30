"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function AccountProfile({ account, farmer = false }) {
    const [profile, setProfile] = useState(account);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [status, setStatus] = useState("");
    const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
    const badgeColor = { APPROVED: "success", PENDING: "warning", REJECTED: "danger" }[account.verificationStatus];

    async function save(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setSaving(true);
        setError("");
        try {
            const response = await fetch("/api/user/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...fields, action: "account-details" }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to update profile.");
            setProfile((previous) => ({ ...previous, ...result.profile }));
            setEditing(false);
            setStatus("Profile updated.");
        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="dashboard-container py-4">
            <div className="profile-header card p-4 mb-4 shadow-sm rounded-4 text-center bg-light-green">
                <div className="d-flex flex-column align-items-center">
                    <Image className="rounded-circle border border-3 border-success mb-2" src="/assets/img/profile.png" alt="" width={90} height={90} />
                    <h4 className="fw-bold text-success mb-0">{name || profile.email}</h4>
                    {farmer && <p className="text-muted small mb-0">{profile.farmLocation}</p>}
                </div>
            </div>
            <div className="card p-4 mb-4 shadow-sm rounded-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold mb-0 text-success">{farmer ? "Farmer Verification" : "Profile Verification"}</h6>
                    <span className={`badge bg-${badgeColor} rounded-pill`}>{account.verificationStatus}</span>
                </div>
                <div className="d-flex justify-content-between small mb-1">
                    <span>Profile Completeness</span><span>{profile.completion}%</span>
                </div>
                <progress className="w-100" max={100} value={profile.completion} aria-label="Profile completion" />
            </div>
            <div className="card p-4 shadow-sm rounded-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold text-success mb-0">Edit Profile</h6>
                    <button type="button" className="btn btn-outline-success btn-sm" disabled={saving} onClick={() => {
                        setEditing(!editing);
                        setStatus("");
                        setError("");
                    }}>{editing ? "Cancel" : "Edit"}</button>
                </div>
                {error && <p role="alert" className="text-danger">{error}</p>}
                {status && <p role="status" className="text-success">{status}</p>}
                {editing ? (
                    <form onSubmit={save}>
                        <label className="form-label d-block mb-3">First Name
                            <input className="form-control" name="firstName" defaultValue={profile.firstName} required />
                        </label>
                        <label className="form-label d-block mb-3">Last Name
                            <input className="form-control" name="lastName" defaultValue={profile.lastName} required />
                        </label>
                        <label className="form-label d-block mb-3">Phone
                            <input className="form-control" name="phone" type="tel" defaultValue={profile.phone} required />
                        </label>
                        <button className="btn btn-success w-100 fw-bold" disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
                    </form>
                ) : (
                    <div>
                        <p className="mb-1"><strong>Name:</strong> {name || "–"}</p>
                        <p className="mb-1"><strong>Email:</strong> {profile.email}</p>
                        <p className="mb-1"><strong>Phone:</strong> {profile.phone || "–"}</p>
                        {farmer && <p className="mb-1"><strong>Location:</strong> {profile.farmLocation || "–"}</p>}
                    </div>
                )}
                <Link className="mt-3 align-self-start" href="/dashboard/profile/change-password">Change Password</Link>
            </div>
        </div>
    );
}
