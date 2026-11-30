"use client";

import AdminResourceList from "@/components/dashboard/AdminResourceList";

const formatPrice = (price) => price.toLocaleString("en-NG");
const columns = [["UUID", "id"], ["Name", "name"], ["Price (₦)", "price", formatPrice], ["Category", "category"]];

export default function ProductList() {
    return (
        <AdminResourceList
            title="Marketplace Products"
            resource="product"
            endpoint="/api/products"
            basePath="/admin/market-place"
            labelField="name"
            columns={columns}
        />
    );
}
