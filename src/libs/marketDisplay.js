const currency = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });
const date = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "UTC" });
const percent = new Intl.NumberFormat("en-NG", { style: "percent", maximumFractionDigits: 2 });
const signedPercent = new Intl.NumberFormat("en-NG", { style: "percent", maximumFractionDigits: 2, signDisplay: "exceptZero" });

export const marketTrendLabels = {
    RISING: "Rising",
    FALLING: "Falling",
    STABLE: "Sideways",
    STALE: "Stale quote",
    INSUFFICIENT_DATA: "Insufficient history",
};

export function formatMarketPlace(quote) {
    return [quote.marketName, quote.location].filter(Boolean).join(", ");
}

export const formatMarketPrice = (price) => currency.format(price);
export const formatMarketDate = (value) => date.format(new Date(value));
export const formatMarketChange = (value) => value === null ? "—" : signedPercent.format(value / 100);
export const formatMarketVolatility = (value) => value === null ? "—" : percent.format(value / 100);

export function marketPageNumber(value) {
    const page = typeof value === "string" ? Number(value) : 1;
    return Number.isInteger(page) && page > 0 && page <= 1_000_000 ? page : 1;
}
