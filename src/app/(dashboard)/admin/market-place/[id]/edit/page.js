"use client";

import ProductForm from "@/components/products/ProductForm";
import AdminResourceEditor from "@/components/dashboard/AdminResourceEditor";
import { useParams } from "next/navigation";

export default function EditProductPage() {
    const { id } = useParams();
    return (
        <AdminResourceEditor
            key={id}
            id={id}
            Form={ProductForm}
            endpoint="/api/products"
            backPath="/admin/market-place"
            resource="product"
        />
    );
}
