import { getMarketTrends } from "@/libs/marketTrends";

export async function GET() {
    try {
        return Response.json({ data: await getMarketTrends() });
    } catch (error) {
        console.error("Market trends error:", error.message);
        return Response.json({ error: "Failed to fetch market trends" }, { status: 500 });
    }
}
