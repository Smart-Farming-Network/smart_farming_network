"use client";

import ProductForm from "@/components/products/ProductForm";
import AdminResourceEditor from "@/components/dashboard/AdminResourceEditor";

export default function CreateProductPage() {
    return (
        <AdminResourceEditor
            Form={ProductForm}
            endpoint="/api/products"
            backPath="/admin/market-place"
            resource="product"
        />
    );
}
