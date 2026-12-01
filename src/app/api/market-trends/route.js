import { getMarketTrends, MARKET_PREVIEW_SIZE } from "@/libs/marketTrends";
import { readPagination } from "@/libs/pagination";

export async function GET(request) {
    const { page, limit, error } = readPagination(request, { defaultLimit: MARKET_PREVIEW_SIZE });
    if (error) return error;
    try {
        return Response.json(await getMarketTrends(page, limit));
    } catch (error) {
        console.error("Market trends error:", error.message);
        return Response.json({ error: "Failed to fetch market trends" }, { status: 500 });
    }
}
