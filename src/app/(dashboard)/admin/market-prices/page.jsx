import Link from "next/link";
import MarketPagination from "@/components/MarketPagination";
import MarketPriceManager from "@/components/dashboard/MarketPriceManager";
import { requireRole } from "@/libs/authGuard";
import { marketPageNumber } from "@/libs/marketDisplay";
import { getMarketPriceRecords } from "@/libs/marketPriceRecords";
import { MARKET_PAGE_SIZE } from "@/libs/marketTrends";

export default async function MarketPricesPage({ searchParams }) {
    await requireRole(["ADMIN"]);
    const page = marketPageNumber((await searchParams).page);
    const { rows, total } = await getMarketPriceRecords(page, MARKET_PAGE_SIZE);

    return (
        <section className="container-fluid px-0">
            <header className="d-flex justify-content-between align-items-center gap-3 flex-wrap mb-4">
                <h1 className="fs-3 fw-bold mb-0">Market Prices</h1>
                <Link href="/market-trends" className="btn btn-sm btn-outline-success">View public trends</Link>
            </header>
            <MarketPriceManager rows={rows} today={new Date().toISOString().slice(0, 10)} />
            <MarketPagination action="/admin/market-prices" page={page} lastPage={Math.max(1, Math.ceil(total / MARKET_PAGE_SIZE))} />
        </section>
    );
}
