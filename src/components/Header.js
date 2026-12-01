import Link from "next/link";
import { getServerSession } from "next-auth";
import HeaderClient from "./HeaderClient";
import { authOptions } from "@/libs/auth";
import { formatMarketPlace, formatMarketPrice, marketTrendLabels } from "@/libs/marketDisplay";
import { getMarketTrends, MARKET_PREVIEW_SIZE } from "@/libs/marketTrends";

export default async function Header() {
  const [session, market] = await Promise.all([
    getServerSession(authOptions),
    getMarketTrends(1, MARKET_PREVIEW_SIZE).catch((error) => {
      console.error("Market trends unavailable:", error.message);
      return null;
    }),
  ]);

  return (
    <header>
      <nav
        aria-label="Market prices"
        className="navbar navbar-default validnavs dark bg-success py-1"
      >
        <div className="container-fluid d-flex flex-nowrap align-items-center gap-3">
          <Link href="/market-trends" className="text-white text-decoration-underline flex-shrink-0">
            Market trends
          </Link>
          {market?.data.length ? (
            <div className="ticker-wrapper" role="region" aria-label="Latest recorded quotes" tabIndex={0}>
              <div className="ticker">
                {market.data.map((quote) => (
                  <span className="ticker-item" key={quote.id}>
                    {quote.commodity} ({formatMarketPlace(quote)}) · {formatMarketPrice(quote.price)} per {quote.unit} · {marketTrendLabels[quote.trend]}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <span className="text-white small">{market ? "No quotes published yet." : "Quotes temporarily unavailable."}</span>
          )}
        </div>
      </nav>

      <nav className="navbar mobile-sidenav inc-shape navbar-default validnavs dark py-0">
        <HeaderClient session={session} />
      </nav>
    </header>
  );
}
