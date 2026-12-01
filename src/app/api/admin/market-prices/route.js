import { revalidateTag } from "next/cache";
import { requireApiRole } from "@/libs/authGuard";
import { MARKET_TRENDS_TAG } from "@/libs/marketTrends";
import { saveMarketQuote, validateMarketQuote } from "@/libs/marketPriceRecords";

export async function POST(request) {
    const { response } = await requireApiRole(["ADMIN"]);
    if (response) return response;

    const quote = validateMarketQuote(await request.json().catch(() => null));
    if (quote.error) return Response.json({ error: quote.error }, { status: 400 });

    try {
        const saved = await saveMarketQuote(quote);
        if (!saved) return Response.json({ error: "The market price series could not be found." }, { status: 404 });
        revalidateTag(MARKET_TRENDS_TAG);
        return Response.json({ data: saved });
    } catch (error) {
        console.error("Market quote save failed:", error.code || error.name);
        return Response.json({ error: "Unable to save the observation. Please try again." }, { status: 500 });
    }
}
