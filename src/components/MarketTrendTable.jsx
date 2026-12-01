import { formatMarketChange, formatMarketDate, formatMarketPlace, formatMarketPrice, formatMarketVolatility, marketTrendLabels } from "@/libs/marketDisplay";
import { MARKET_WINDOW_DAYS } from "@/libs/marketTrendMetrics";

const volatilityLabels = { HIGH: "Volatile", MODERATE: "Moderate", LOW: "Low" };
const trendColors = { RISING: "text-success", FALLING: "text-danger" };

export default function MarketTrendTable({ quotes }) {
    return (
        <div className="table-responsive">
            <table className="table align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Commodity and market</th>
                        <th scope="col" className="text-end">Latest price</th>
                        <th scope="col" className="text-end">Observed change</th>
                        <th scope="col">Direction</th>
                        <th scope="col">Daily volatility</th>
                        <th scope="col">Latest observation</th>
                    </tr>
                </thead>
                <tbody>
                    {quotes.map((quote) => (
                        <tr key={quote.id}>
                            <th scope="row">
                                <div>{quote.commodity}</div>
                                <div className="small text-muted fw-normal">{formatMarketPlace(quote)}</div>
                            </th>
                            <td className="text-end">
                                <div className="fw-semibold">{formatMarketPrice(quote.price)}</div>
                                <div className="small text-muted">per {quote.unit}</div>
                            </td>
                            <td className="text-end">
                                <div>{formatMarketChange(quote.changePercentage)}</div>
                                {quote.spanDays > 0 && <div className="small text-muted">{quote.spanDays} days</div>}
                            </td>
                            <td className={trendColors[quote.trend] || "text-muted"}>{marketTrendLabels[quote.trend]}</td>
                            <td>
                                {quote.volatility ? (
                                    <span className={quote.volatility === "HIGH" ? "text-danger fw-semibold" : undefined}>
                                        {volatilityLabels[quote.volatility]} · {formatMarketVolatility(quote.volatilityPercentage)}
                                    </span>
                                ) : "—"}
                            </td>
                            <td style={{ overflowWrap: "anywhere" }}>
                                <time dateTime={quote.recordedAt}>{formatMarketDate(quote.recordedAt)}</time>
                                {quote.source && <div className="small text-muted">{quote.source}</div>}
                                <div className="small text-muted">{quote.observationCount} in the last {MARKET_WINDOW_DAYS} days</div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
