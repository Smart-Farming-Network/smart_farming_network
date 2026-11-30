"use client";

import { useState } from "react";
import Input from "../ui/Input";
import Button from "../ui/Button";
import PageHeader from "../ui/AdminPageHeader";
import { readImage } from "@/libs/readImage";

export default function ProductForm({ initialData, onSubmit }) {
    const [form, setForm] = useState({
        name: initialData?.name || "",
        price: initialData?.price ?? "",
        category: initialData?.category || "",
        image: initialData?.image || null,
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {

            let image = form.image;
            if (form.image instanceof File) {
                image = await readImage(form.image);
            }

            await onSubmit({
                ...form,
                price: Number(form.price),
                image,
            });
        } catch (error) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="container" style={{ maxWidth: "700px", margin: "0 auto" }}>
            {/* Page Header */}
            <PageHeader
                title={initialData ? "Edit Product" : "Product Management"}
                backLink="/admin/market-place"
                backText="Back to Products"
            />

            {/* Form */}
            <form onSubmit={submit} className="d-flex flex-column gap-3">
                {error && <p role="alert" className="alert alert-danger">{error}</p>}
                <Input
                    label="Name"
                    required
                    value={form.name}
                    placeholder="Enter Product Name"
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                />

                <Input
                    label="Price"
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    placeholder="Enter Product Price (NGN)"
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                />

                <Input
                    label="Category"
                    required
                    value={form.category}
                    placeholder="Enter Product Category"
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                />

                <div className="mb-3">
                    <label className="form-label small fw-bold">Image</label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setForm({ ...form, image: e.target.files[0] })}
                        className="form-control"
                    />
                </div>

                <Button disabled={submitting}>{initialData ? "Update Product" : "Save Product"}</Button>
            </form>
        </div>
    );
}
