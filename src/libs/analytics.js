import { unstable_cache } from "next/cache";
import { prisma } from "@/libs/prisma";
import { REGISTRATION_PAGES } from "@/libs/analyticsPages";
import { hasAnalyticsStore, readTraffic } from "@/libs/analyticsStore";

export const ANALYTICS_PERIODS = [7, 30, 90];
const MAX_PERIOD = ANALYTICS_PERIODS.at(-1);

function utcDay(now, offset = 0) {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset))
        .toISOString().slice(0, 10);
}

const getRegistrationRows = unstable_cache(async (start, end) => {
    const rows = await prisma.$queryRaw`
        WITH completions AS (
            SELECT 'training' AS "kind", "createdAt" AS "completedAt" FROM "TrainingRegistration"
            UNION ALL
            SELECT 'farmverse', "createdAt" FROM "FarmverseRegistration"
            UNION ALL
            SELECT 'investors', "createdAt" FROM "LP2026Registration"
            UNION ALL
            SELECT 'sfm', "paidAt" FROM "SFMRegistration" WHERE "paymentStatus" = 'PAID'
            UNION ALL
            SELECT 'accounts', "createdAt" FROM "User"
        )
        SELECT "kind", "completedAt"::date AS "day", COUNT(*) AS "count"
        FROM completions
        WHERE "completedAt" >= ${start}::date AND "completedAt" < ${end}::date
        GROUP BY "kind", "completedAt"::date
    `;
    return rows.map(({ kind, day, count }) => ({
        kind, day: day.toISOString().slice(0, 10), count: Number(count),
    }));
}, ["gsfn-analytics-registrations-v1"], { revalidate: 60 });

const getTraffic = unstable_cache(readTraffic, ["gsfn-analytics-traffic-v1"], { revalidate: 60 });

export async function getAnalyticsReport(days) {
    const now = new Date();
    const dates = Array.from({ length: days }, (_, index) => utcDay(now, 1 - days + index));
    const start = dates[0];
    const configured = hasAnalyticsStore();
    const [traffic, registrations] = await Promise.all([
        configured ? getTraffic(dates).catch((error) => {
            console.error("Analytics report could not load traffic:", error.message);
            return null;
        }) : null,
        getRegistrationRows(utcDay(now, 1 - MAX_PERIOD), utcDay(now, 1)),
    ]);
    const byDay = new Map();
    const byForm = new Map();

    for (const { kind, day, count } of registrations) {
        if (day < start) continue;
        byDay.set(day, (byDay.get(day) ?? 0) + count);
        byForm.set(kind, (byForm.get(kind) ?? 0) + count);
    }

    const daily = dates.map((day, index) => ({
        day,
        views: traffic?.daily[index]?.views ?? null,
        downloads: traffic?.daily[index]?.downloads ?? null,
        registrations: byDay.get(day) ?? 0,
    }));
    return {
        trafficStatus: traffic ? "ready" : configured ? "unavailable" : "unconfigured",
        totals: {
            views: traffic ? daily.reduce((sum, day) => sum + day.views, 0) : null,
            visitors: traffic?.visitors ?? null,
            registrations: daily.reduce((sum, day) => sum + day.registrations, 0),
            downloads: traffic ? daily.reduce((sum, day) => sum + day.downloads, 0) : null,
        },
        daily,
        homepage: {
            views: traffic ? traffic.pages["/"]?.views ?? 0 : null,
            visitors: traffic ? traffic.pages["/"]?.visitors ?? 0 : null,
        },
        downloads: traffic ? { allTime: traffic.allTimeApk, sources: traffic.apkSources } : null,
        topPages: traffic?.topPages ?? [],
        registrationPages: REGISTRATION_PAGES.map(({ key, label, path }) => ({
            key, label,
            views: traffic ? traffic.pages[path]?.views ?? 0 : null,
            visitors: traffic ? traffic.pages[path]?.visitors ?? 0 : null,
            completed: byForm.get(key) ?? 0,
        })),
    };
}
