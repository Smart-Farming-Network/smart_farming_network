import { unstable_cache } from "next/cache";
import { Prisma } from "@/generated/prisma";
import { prisma } from "@/libs/prisma";
import { MARKET_WINDOW_DAYS, MARKET_DAY_MS, measureMarketTrend } from "@/libs/marketTrendMetrics";

export const MARKET_TRENDS_TAG = "market-price-observations";
export const MARKET_PAGE_SIZE = 20;
export const MARKET_PREVIEW_SIZE = 5;

const cachedMarketTrends = unstable_cache(async (page, limit) => {
    const [series, total] = await Promise.all([
        prisma.marketPrice.findMany({
            orderBy: [{ recordedAt: "desc" }, { id: "asc" }],
            skip: (page - 1) * limit,
            take: limit,
            select: { id: true, commodity: true, location: true, marketName: true, unit: true, price: true, source: true, recordedAt: true },
        }),
        prisma.marketPrice.count(),
    ]);
    const meta = { page, limit, total, lastPage: Math.max(1, Math.ceil(total / limit)), windowDays: MARKET_WINDOW_DAYS };
    if (!series.length) return { data: [], meta };

    const now = new Date();
    const utcToday = Math.floor(now.getTime() / MARKET_DAY_MS);
    const windowStart = new Date((utcToday - MARKET_WINDOW_DAYS + 1) * MARKET_DAY_MS);
    const history = await prisma.$queryRaw`
        SELECT DISTINCT ON ("marketPriceId", "recordedAt"::date)
            "marketPriceId", "price", "source", "recordedAt"
        FROM "MarketPriceHistory"
        WHERE "marketPriceId" IN (${Prisma.join(series.map(({ id }) => id))})
          AND "recordedAt" >= ${windowStart} AND "recordedAt" <= ${now} AND "price" > 0
        ORDER BY "marketPriceId", "recordedAt"::date, "recordedAt" DESC, "id" DESC
    `;
    const observations = new Map(series.map(({ id }) => [id, []]));
    for (const quote of history) observations.get(quote.marketPriceId).push(quote);

    const data = series.flatMap((quote) => {
        const metrics = measureMarketTrend([quote, ...observations.get(quote.id)], now);
        if (!metrics) return [];
        const { id, commodity, location, marketName, unit } = quote;
        return [{ id, name: commodity, commodity, location, marketName, unit, ...metrics }];
    });
    return { data, meta };
}, ["market-trends-by-observation-v1"], { tags: [MARKET_TRENDS_TAG], revalidate: 300 });

export function getMarketTrends(page = 1, limit = MARKET_PAGE_SIZE) {
    return cachedMarketTrends(page, limit);
}
