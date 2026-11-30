"use client";

import ServiceForm from "@/components/service/ServiceForm";
import AdminResourceEditor from "@/components/dashboard/AdminResourceEditor";
import { useParams } from "next/navigation";

export default function EditServicePage() {
    const { id } = useParams();
    return (
        <AdminResourceEditor
            key={id}
            id={id}
            Form={ServiceForm}
            endpoint="/api/services"
            backPath="/admin/services"
            resource="service"
        />
    );
}
