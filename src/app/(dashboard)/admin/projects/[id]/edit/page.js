"use client";

import ProjectForm from "@/components/projects/ProjectForm";
import AdminResourceEditor from "@/components/dashboard/AdminResourceEditor";
import { useParams } from "next/navigation";

export default function EditProjectPage() {
    const { id } = useParams();
    return (
        <AdminResourceEditor
            key={id}
            id={id}
            Form={ProjectForm}
            endpoint="/api/admin/projects"
            backPath="/admin/projects"
            resource="project"
        />
    );
}
