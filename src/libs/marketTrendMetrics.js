export const MARKET_DAY_MS = 86_400_000;
export const MARKET_WINDOW_DAYS = 30;
export const MARKET_STALE_DAYS = 7;
export const MARKET_MIN_OBSERVATIONS = 5;
export const MARKET_MIN_SPAN = 7;
export const MARKET_DIRECTION_BAND = 2;
export const MARKET_MODERATE_VOLATILITY = 1;
export const MARKET_HIGH_VOLATILITY = 2.5;

const round = (value) => Math.round(value * 100) / 100;

function median(numbers) {
    numbers.sort((a, b) => a - b);
    const middle = Math.floor(numbers.length / 2);
    return numbers.length % 2 ? numbers[middle] : (numbers[middle - 1] + numbers[middle]) / 2;
}

export function measureMarketTrend(observations, now = new Date()) {
    const asOf = now.getTime();
    const today = Math.floor(asOf / MARKET_DAY_MS);
    const byDay = new Map();

    for (const quote of observations) {
        const recordedAt = new Date(quote.recordedAt).getTime();
        const price = Number(quote.price);
        if (!Number.isFinite(recordedAt) || recordedAt > asOf || !Number.isFinite(price) || price <= 0) continue;
        const day = Math.floor(recordedAt / MARKET_DAY_MS);
        if (!byDay.has(day) || recordedAt >= byDay.get(day).recordedAt) {
            byDay.set(day, { day, recordedAt, price, source: quote.source ?? null, logPrice: Math.log(price) });
        }
    }

    const ordered = [...byDay.values()].sort((a, b) => a.day - b.day);
    const latest = ordered.at(-1);
    if (!latest) return null;
    const recent = ordered.filter(({ day }) => day >= today - MARKET_WINDOW_DAYS + 1);
    const first = recent[0];
    const comparable = recent.length > 1;
    const span = comparable ? latest.day - first.day : 0;
    const change = comparable ? latest.price - first.price : null;
    const result = {
        price: latest.price,
        source: latest.source,
        recordedAt: new Date(latest.recordedAt).toISOString(),
        previousPrice: comparable ? first.price : null,
        change: comparable ? round(change) : null,
        changePercentage: comparable ? round(100 * (change / first.price)) : null,
        observationCount: recent.length,
        spanDays: span,
        volatility: null,
        volatilityPercentage: null,
    };

    if (today - latest.day > MARKET_STALE_DAYS) return { ...result, trend: "STALE" };
    if (recent.length < MARKET_MIN_OBSERVATIONS || span < MARKET_MIN_SPAN) {
        return { ...result, trend: "INSUFFICIENT_DATA" };
    }

    // Theil–Sen estimates the daily log-price slope from all observed pairs.
    const slopes = [];
    for (const [index, base] of recent.entries()) {
        for (const quote of recent.slice(index + 1)) {
            slopes.push((quote.logPrice - base.logPrice) / (quote.day - base.day));
        }
    }
    const fittedChange = median(slopes) * span;
    const trend = fittedChange >= Math.log1p(MARKET_DIRECTION_BAND / 100) ? "RISING"
        : fittedChange <= Math.log1p(-MARKET_DIRECTION_BAND / 100) ? "FALLING" : "STABLE";

    // Remove the drift and scale each observed log return by the square root of its gap.
    const drift = (latest.logPrice - first.logPrice) / span;
    const residual = recent.slice(1).reduce((sum, quote, index) => {
        const previous = recent[index];
        const gap = quote.day - previous.day;
        return sum + (quote.logPrice - previous.logPrice - drift * gap) ** 2 / gap;
    }, 0);
    const dailyVolatility = 100 * Math.sqrt(residual / (recent.length - 2));
    const volatility = dailyVolatility >= MARKET_HIGH_VOLATILITY ? "HIGH"
        : dailyVolatility >= MARKET_MODERATE_VOLATILITY ? "MODERATE" : "LOW";
    return { ...result, trend, volatility, volatilityPercentage: round(dailyVolatility) };
}
