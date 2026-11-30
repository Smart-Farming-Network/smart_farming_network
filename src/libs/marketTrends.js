import { prisma } from "@/libs/prisma";

export async function getMarketTrends() {
    const products = await prisma.product.findMany({
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: 5,
        select: {
            id: true,
            name: true,
            price: true,
            priceHistory: { select: { previousPrice: true }, orderBy: { recordedAt: "desc" }, take: 1 },
        },
    });
    return products.map(({ id, name, price, priceHistory }) => {
        const previousPrice = priceHistory[0]?.previousPrice ?? price;
        const change = price - previousPrice;
        const changePercentage = previousPrice > 0 ? Number(((change / previousPrice) * 100).toFixed(2)) : 0;
        const trend = change > 0 ? "RISING" : change < 0 ? "FALLING" : "STABLE";
        return { id, name, price, previousPrice, change, changePercentage, trend };
    });
}
