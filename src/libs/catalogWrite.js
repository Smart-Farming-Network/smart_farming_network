import { generateSlug } from "@/libs/slugify";
import { uploadImage, deleteImage } from "@/libs/cloudinary";

const text = (value) => typeof value === "string" ? value.trim() : "";
const invalid = (message) => ({ error: Response.json({ error: message }, { status: 400 }) });

export async function readCatalogFields(request, type, editing = false) {
    const body = await request.json().catch(() => null);
    const label = text(type === "product" ? body?.name : body?.title);
    const slug = generateSlug(label);
    if (!slug || label.length > 150) return invalid("Enter a valid name or title up to 150 characters.");
    const fields = { [type === "product" ? "name" : "title"]: label, slug };
    if (type !== "service") {
        fields.category = text(body?.category);
        if (!fields.category) return invalid("Enter a category.");
    }
    if (type === "project") {
        fields.content = text(body?.content);
        if (!fields.content) return invalid("Enter the project content.");
    } else {
        const price = body?.price;
        const amount = Number(price);
        if ((typeof price !== "number" && !text(price)) || !Number.isFinite(amount)
            || amount < (type === "service" ? 0 : 0.01) || amount > 9999999999.99) {
            return invalid("Enter a valid price.");
        }
        fields.price = Math.round(amount * 100) / 100;
    }
    if (type === "service") {
        const categories = body?.categories ?? [];
        if (!Array.isArray(categories) || categories.some((category) => typeof category !== "string")) {
            return invalid("Enter valid service categories.");
        }
        fields.categories = categories.map(text).filter(Boolean);
    }

    const image = text(body?.image);
    if (image.startsWith("data:")) {
        if (!/^data:image\/[\w.+-]+;base64,[\w+/=]+$/i.test(image) || image.length > 7 * 1024 * 1024) {
            return invalid("Select a valid image up to 5 MB.");
        }
        return { fields, image };
    }
    if ((!editing && image) || (!editing && type === "project")) return invalid("Select an image file.");
    return { fields };
}

export async function cleanImage(imageId) {
    if (!imageId) return;
    try {
        await deleteImage(imageId);
    } catch (error) {
        console.error("Catalog image cleanup failed:", error.message);
    }
}

export async function writeWithImage(image, current, write) {
    if (!image) return write({});
    const uploaded = await uploadImage(image);
    let record;
    try {
        record = await write({ image: uploaded.url, imageId: uploaded.publicId });
    } catch (error) {
        await cleanImage(uploaded.publicId);
        throw error;
    }
    await cleanImage(current?.imageId);
    return record;
}

export function catalogError(error, resource, editing = false) {
    if (error.code === "P2002") return Response.json({ error: `${resource} name is already in use.` }, { status: 409 });
    if (error.code === "P2003") return Response.json({ error: `This ${resource.toLowerCase()} is referenced by an existing order.` }, { status: 409 });
    if (error.code === "P2025") {
        return editing
            ? Response.json({ error: `This ${resource.toLowerCase()} changed. Reload it and try again.` }, { status: 409 })
            : Response.json({ error: `${resource} not found.` }, { status: 404 });
    }
    console.error(`${resource} write failed:`, error);
    return Response.json({ error: `Unable to save this ${resource.toLowerCase()}.` }, { status: 500 });
}
