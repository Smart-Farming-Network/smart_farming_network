import { Prisma } from "@/generated/prisma";
import { prisma } from "@/libs/prisma";
import { MARKET_DAY_MS } from "@/libs/marketTrendMetrics";

const fields = { id: true, commodity: true, location: true, marketName: true, unit: true, price: true, source: true, recordedAt: true };
const text = (value) => typeof value === "string" ? value.trim() : "";
const marketIdentity = ["commodity", "location", "marketName", "unit"];
const dayStart = (date) => new Date(Math.floor(date.getTime() / MARKET_DAY_MS) * MARKET_DAY_MS);
const nextDay = (date) => new Date(date.getTime() + MARKET_DAY_MS);

export async function getMarketPriceRecords(page, limit) {
    const [rows, total] = await Promise.all([
        prisma.marketPrice.findMany({
            orderBy: [{ recordedAt: "desc" }, { id: "asc" }],
            skip: (page - 1) * limit,
            take: limit,
            select: fields,
        }),
        prisma.marketPrice.count(),
    ]);
    return {
        rows: rows.map(({ price, recordedAt, ...row }) => ({ ...row, price: price.toString(), recordedAt: recordedAt.toISOString() })),
        total,
    };
}

export function validateMarketQuote(body) {
    const price = typeof body?.price === "number" ? String(body.price) : text(body?.price);
    const date = text(body?.date);
    const recordedAt = new Date(`${date}T00:00:00.000Z`);
    const source = text(body?.source);
    if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
        return { error: "Enter a positive price in naira with up to two decimal places." };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(recordedAt.getTime())
        || recordedAt.toISOString().slice(0, 10) !== date || recordedAt > new Date()) {
        return { error: "Enter a valid observation date through today." };
    }
    if (!source || source.length > 250) return { error: "Enter a source of up to 250 characters." };

    const seriesId = text(body?.seriesId);
    const observation = { price: new Prisma.Decimal(price), source, recordedAt };
    if (seriesId) return { seriesId, observation };

    const identity = Object.fromEntries(marketIdentity.map((key) => [key, text(body?.[key]).replace(/\s+/g, " ")]));
    if (!identity.commodity || !identity.location || !identity.unit || Object.values(identity).some((value) => value.length > 100)) {
        return { error: "Enter a commodity, location, and unit, each up to 100 characters." };
    }
    return { identity: { ...identity, marketName: identity.marketName || null }, observation };
}

export async function saveMarketQuote({ seriesId, identity, observation }) {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            return await prisma.$transaction(async (tx) => {
                const series = seriesId ? await tx.marketPrice.findUnique({ where: { id: seriesId } })
                    : await tx.marketPrice.findFirst({
                        where: Object.fromEntries(Object.entries(identity).map(([key, value]) => [
                            key, value === null ? null : { equals: value, mode: "insensitive" },
                        ])),
                        orderBy: [{ recordedAt: "desc" }, { id: "asc" }],
                    });
                if (!series) {
                    if (seriesId) return null;
                    return tx.marketPrice.create({
                        data: { ...identity, ...observation, priceHistory: { create: observation } },
                        select: { id: true },
                    });
                }

                const { recordedAt, price, source } = observation;
                const end = nextDay(recordedAt);
                const daily = await tx.marketPriceHistory.findFirst({
                    where: { marketPriceId: series.id, recordedAt: { gte: recordedAt, lt: end } },
                    orderBy: [{ recordedAt: "desc" }, { id: "desc" }],
                    select: { id: true, recordedAt: true },
                });
                if (daily) {
                    await tx.marketPriceHistory.update({ where: { id: daily.id }, data: { price, source } });
                } else {
                    await tx.marketPriceHistory.create({
                        data: { ...observation, marketPriceId: series.id, recordedAt: series.recordedAt >= recordedAt && series.recordedAt < end ? series.recordedAt : recordedAt },
                    });
                }

                if (series.recordedAt < recordedAt) {
                    // Retain the last quote if it predates the history maintained by this form.
                    const previousDay = dayStart(series.recordedAt);
                    const existing = await tx.marketPriceHistory.findFirst({
                        where: { marketPriceId: series.id, recordedAt: { gte: series.recordedAt, lt: nextDay(previousDay) } },
                        select: { id: true },
                    });
                    if (!existing) {
                        await tx.marketPriceHistory.create({
                            data: { marketPriceId: series.id, price: series.price, source: series.source, recordedAt: series.recordedAt },
                        });
                    }
                }
                if (series.recordedAt < end) {
                    const quoteTime = Math.max(recordedAt.getTime(), series.recordedAt.getTime(), daily?.recordedAt.getTime() ?? 0);
                    await tx.marketPrice.update({ where: { id: series.id }, data: { price, source, recordedAt: new Date(quoteTime) } });
                }
                return { id: series.id };
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        } catch (error) {
            if (error.code !== "P2034" || attempt === 2) throw error;
        }
    }
}
