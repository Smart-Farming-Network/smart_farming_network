"use client";

import AdminResourceList from "@/components/dashboard/AdminResourceList";

const columns = [["UUID", "id"], ["Title", "title"], ["Category", "category"]];

export default function ProjectList() {
    return (
        <AdminResourceList
            title="Projects"
            description="Manage your projects here."
            resource="project"
            endpoint="/api/admin/projects"
            basePath="/admin/projects"
            labelField="title"
            columns={columns}
        />
    );
}
