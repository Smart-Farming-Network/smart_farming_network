"use client";

import ProjectForm from "@/components/projects/ProjectForm";
import AdminResourceEditor from "@/components/dashboard/AdminResourceEditor";

export default function CreateProjectPage() {
    return (
        <AdminResourceEditor
            Form={ProjectForm}
            endpoint="/api/admin/projects"
            backPath="/admin/projects"
            resource="project"
        />
    );
}
