import { ANALYTICS_PAGES, VISITOR_ID_PATTERN } from "@/libs/analyticsPages";
import { allowsAnalytics, hasAnalyticsStore, recordPageView } from "@/libs/analyticsStore";

export async function POST(request) {
    if (!hasAnalyticsStore() || !allowsAnalytics(request.headers)) {
        return new Response(null, { status: 204 });
    }
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin") return new Response(null, { status: 403 });
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
        return new Response(null, { status: 415 });
    }
    if (Number(request.headers.get("content-length")) > 512) return new Response(null, { status: 413 });
    const { path, visitorId } = await request.json().catch(() => null) ?? {};
    if (!ANALYTICS_PAGES.has(path) || typeof visitorId !== "string" || !VISITOR_ID_PATTERN.test(visitorId)) {
        return new Response(null, { status: 400 });
    }

    try {
        await recordPageView(path, visitorId);
        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("Analytics collection failed:", error.message);
        return new Response(null, { status: 503 });
    }
}
