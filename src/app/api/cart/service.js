import { cookies } from "next/headers";
import { prisma } from "@/libs/prisma";

const CART_COOKIE = "guest_cart";
const cookieOptions = {
    path: "/", maxAge: 7 * 24 * 60 * 60, httpOnly: true, sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
};
const validQuantity = (value) => Number.isSafeInteger(value) && value > 0 && value <= 2147483647;

function readGuestItems(cookieStore) {
    try {
        const items = JSON.parse(cookieStore.get(CART_COOKIE)?.value ?? "[]");
        if (!Array.isArray(items)) return [];
        const byProduct = new Map();
        for (const item of items) {
            if (typeof item?.productId === "string" && validQuantity(item.quantity)) {
                byProduct.set(item.productId, { productId: item.productId, quantity: item.quantity });
            }
        }
        return [...byProduct.values()];
    } catch {
        return [];
    }
}

function writeGuestItems(cookieStore, items) {
    const payload = JSON.stringify(items.map(({ productId, quantity }) => ({ productId, quantity })));
    if (encodeURIComponent(payload).length > 3650) return false;
    cookieStore.set(CART_COOKIE, payload, cookieOptions);
    return true;
}

export async function getCart(session) {
    if (session?.user?.id) {
        const cart = await prisma.cart.findUnique({
            where: { userId: session.user.id },
            include: { items: { include: { product: true } } },
        });
        return { items: cart?.items.map(({ productId, quantity, product }) => ({ productId, quantity, product })) ?? [] };
    }

    const items = readGuestItems(await cookies());
    if (!items.length) return { items };
    const products = await prisma.product.findMany({
        where: { id: { in: items.map(({ productId }) => productId) } },
    });
    const byId = new Map(products.map((product) => [product.id, product]));
    return {
        items: items.filter(({ productId }) => byId.has(productId))
            .map((item) => ({ ...item, product: byId.get(item.productId) })),
    };
}

export async function changeCart(session, productId, action, delta) {
    const userId = session?.user?.id;

    if (action === "add") {
        const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
        if (!product) return { error: "Product not found", status: 404 };
    }

    if (userId) {
        if (action === "add") {
            const cart = await prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
            await prisma.cartItem.upsert({
                where: { cartId_productId: { cartId: cart.id, productId } },
                create: { cartId: cart.id, productId, quantity: 1 },
                update: { quantity: { increment: 1 } },
            });
        } else {
            const where = { productId, cart: { userId } };
            if (action === "remove") {
                await prisma.cartItem.deleteMany({ where });
            } else {
                const changed = await prisma.$transaction(async (tx) => {
                    const updated = await tx.cartItem.updateMany({
                        where: { ...where, quantity: { gt: -delta, lte: Math.min(2147483647, 2147483647 - delta) } },
                        data: { quantity: { increment: delta } },
                    });
                    if (updated.count) return true;
                    if (delta > 0) return false;
                    const removed = await tx.cartItem.deleteMany({ where: { ...where, quantity: { lte: -delta } } });
                    return Boolean(removed.count);
                });
                if (!changed) return { error: "Item or quantity unavailable", status: 404 };
            }
        }
        return getCart(session);
    }

    const store = await cookies();
    const items = (await getCart(session)).items;
    const index = items.findIndex((item) => item.productId === productId);
    if (action === "remove") {
        if (index !== -1) items.splice(index, 1);
    } else if (index === -1) {
        if (action !== "add") return { error: "Item not found", status: 404 };
        items.push({ productId, quantity: 1 });
    } else {
        const quantity = items[index].quantity + (action === "add" ? 1 : delta);
        if (quantity <= 0) items.splice(index, 1);
        else if (validQuantity(quantity)) items[index].quantity = quantity;
        else return { error: "Invalid quantity", status: 400 };
    }

    if (!writeGuestItems(store, items)) return { error: "Your cart has too many items.", status: 400 };
    return getCart(session);
}

const CHECKOUT_COOKIE = "guest_checkout";

export async function rememberGuestCheckout(reference) {
    (await cookies()).set(CHECKOUT_COOKIE, reference, cookieOptions);
}

export async function clearGuestOrderItems(reference, purchased) {
    const store = await cookies();
    if (store.get(CHECKOUT_COOKIE)?.value !== reference) return;

    const quantities = new Map(purchased.map(({ productId, quantity }) => [productId, quantity]));
    const remaining = readGuestItems(store).map((item) => ({
        ...item, quantity: item.quantity - (quantities.get(item.productId) ?? 0),
    })).filter(({ quantity }) => quantity > 0);
    writeGuestItems(store, remaining);
    store.delete(CHECKOUT_COOKIE);
}
