import Link from "next/link";
import MarketTrendTable from "@/components/MarketTrendTable";
import { requireRole } from "@/libs/authGuard";
import { getMarketTrends, MARKET_PREVIEW_SIZE } from "@/libs/marketTrends";

export default async function InvestorsPage() {
  await requireRole(["INVESTOR"]);
  const market = await getMarketTrends(1, MARKET_PREVIEW_SIZE).catch((error) => {
    console.error("Market trends unavailable:", error.message);
    return null;
  });

  return (
    <div className="container-fluid py-4">
      <h1 className="display-6 text-heading mb-4">Investor Dashboard</h1>

      <section id="market-trends" className="card mb-4 bg-light border-0">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 className="fs-5 fw-semibold mb-0">Market trends</h2>
            <Link href="/market-trends" className="btn btn-sm btn-outline-success">View all market trends</Link>
          </div>
          {market?.data.length ? <MarketTrendTable quotes={market.data} /> : (
            <p className="text-muted mb-0">{market ? "No market prices have been published yet." : "Market prices are temporarily unavailable."}</p>
          )}
        </div>
      </section>

      <section id="portfolio">
        <h2 className="section-heading">My Portfolio</h2>
        <div className="card">
          <p className="card-body text-muted mb-0">Investment tracking is currently unavailable.</p>
        </div>
      </section>
    </div>
  );
}
