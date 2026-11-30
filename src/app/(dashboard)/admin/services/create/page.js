"use client";

import ServiceForm from "@/components/service/ServiceForm";
import AdminResourceEditor from "@/components/dashboard/AdminResourceEditor";

export default function CreateServicePage() {
    return (
        <AdminResourceEditor
            Form={ServiceForm}
            endpoint="/api/services"
            backPath="/admin/services"
            resource="service"
        />
    );
}
