import { after } from "next/server";
import { allowsAnalytics, hasAnalyticsStore, recordApkDownload } from "@/libs/analyticsStore";
import { APK_DOWNLOAD_SOURCES, getApkUrl } from "@/libs/farmverseApk";

export const dynamic = "force-dynamic";

function redirectToApk() {
    return new Response(null, {
        status: 302,
        headers: { Location: getApkUrl(), "Cache-Control": "no-store" },
    });
}

export function HEAD() {
    return redirectToApk();
}

export function GET(request) {
    const { headers } = request;
    const mode = headers.get("sec-fetch-mode");
    const prefetch = /prefetch|prerender/i.test(headers.get("sec-purpose") ?? headers.get("purpose") ?? "");
    if (hasAnalyticsStore() && allowsAnalytics(headers) && !prefetch && (!mode || mode === "navigate")) {
        const source = new URL(request.url).searchParams.get("source");
        const placement = Object.hasOwn(APK_DOWNLOAD_SOURCES, source) ? source : "direct";
        after(async () => {
            try {
                await recordApkDownload(placement);
            } catch (error) {
                console.error("APK analytics collection failed:", error.message);
            }
        });
    }
    return redirectToApk();
}
