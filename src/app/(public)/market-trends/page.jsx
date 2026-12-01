import MarketPagination from "@/components/MarketPagination";
import MarketTrendTable from "@/components/MarketTrendTable";
import { marketPageNumber } from "@/libs/marketDisplay";
import {
    MARKET_DIRECTION_BAND, MARKET_HIGH_VOLATILITY, MARKET_MIN_OBSERVATIONS,
    MARKET_MIN_SPAN, MARKET_MODERATE_VOLATILITY, MARKET_STALE_DAYS, MARKET_WINDOW_DAYS,
} from "@/libs/marketTrendMetrics";
import { getMarketTrends } from "@/libs/marketTrends";

export const metadata = { title: "Market Trends | Smart Farming Network" };

export default async function MarketTrendsPage({ searchParams }) {
    const params = await searchParams;
    const page = marketPageNumber(params.page);
    const { data, meta } = await getMarketTrends(page);

    return (
        <section className="container py-5">
            <h1 className="fw-bold mb-2">Market trends</h1>
            <p className="text-muted mb-4">Recorded commodity prices in Nigerian markets, with the source and date for each quote.</p>
            {data.length > 0 ? <MarketTrendTable quotes={data} /> : (
                <p className="border rounded p-3 text-muted">{meta.total ? "No usable quotes on this page." : "No market prices have been published yet."}</p>
            )}
            <MarketPagination action="/market-trends" page={meta.page} lastPage={meta.lastPage} />
            <details className="border rounded p-3 mt-4">
                <summary className="fw-semibold">How trends are calculated</summary>
                <ul className="mt-3 mb-0">
                    <li>Each series tracks the same commodity, market, location, and unit. The latest observation for each day is used.</li>
                    <li>Observed change compares the first and last quotes available in the trailing {MARKET_WINDOW_DAYS} days.</li>
                    <li>Direction uses a robust median slope of log prices. A fitted move within ±{MARKET_DIRECTION_BAND}% over the observed span is sideways.</li>
                    <li>Daily volatility measures how much observed log returns vary around their average daily rate, accounting for gaps between quotes. Moderate starts at {MARKET_MODERATE_VOLATILITY}%, and volatile starts at {MARKET_HIGH_VOLATILITY}%.</li>
                    <li>Direction and volatility require at least {MARKET_MIN_OBSERVATIONS} observations spanning {MARKET_MIN_SPAN} days. The latest quote is stale after {MARKET_STALE_DAYS} days.</li>
                </ul>
            </details>
        </section>
    );
}
