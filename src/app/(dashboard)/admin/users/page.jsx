"use client";

import AdminResourceList from "@/components/dashboard/AdminResourceList";

const statusColors = { PENDING: "bg-warning", APPROVED: "bg-success", REJECTED: "bg-danger" };
const formatStatus = (status) => <span className={`badge ${statusColors[status]}`}>{status}</span>;
const formatCompletion = (percent) => `${percent ?? 0}%`;
const columns = [["ID", "id"], ["Email", "email"], ["Role", "role"], ["Requested Role", "requestedRole"], ["Verification Status", "verificationStatus", formatStatus], ["Completion %", "profileCompletionPct", formatCompletion]];

export default function UserList() {
    return (
        <AdminResourceList
            title="System Users"
            resource="user"
            endpoint="/api/admin/users"
            basePath="/admin/users"
            labelField="email"
            editSuffix=""
            columns={columns}
        />
    );
}
