"use client";

import AdminResourceList from "@/components/dashboard/AdminResourceList";

const formatPrice = (price) => price.toLocaleString("en-NG");
const formatCategories = (categories) => Array.isArray(categories) ? categories.join(", ") : categories;
const columns = [["UUID", "id"], ["Title", "title"], ["Price (₦)", "price", formatPrice], ["Categories", "categories", formatCategories]];

export default function ServiceList() {
    return (
        <AdminResourceList
            title="Services"
            resource="service"
            endpoint="/api/services"
            basePath="/admin/services"
            labelField="title"
            columns={columns}
        />
    );
}
