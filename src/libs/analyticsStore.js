import { ANALYTICS_PAGES, REGISTRATION_PAGES } from "@/libs/analyticsPages";
import { APK_DOWNLOAD_SOURCES } from "@/libs/farmverseApk";

const KEY = "gsfn:{analytics}:v1";
const DAY_SECONDS = 86400;
const HISTORY_DAYS = 100;
const dailyCountsKey = (day) => `${KEY}:counts:${day}`;
const dailyVisitorsKey = (day, path) => `${KEY}:visitors:${day}:${path}`;
const totalApkKey = `${KEY}:apk:total`;

function redisConfig() {
    const candidates = [
        [process.env.ANALYTICS_REDIS_REST_URL, process.env.ANALYTICS_REDIS_REST_TOKEN],
        [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
        [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN],
    ];
    return candidates.find(([url, token]) => url && token);
}

export function hasAnalyticsStore() {
    return Boolean(redisConfig());
}

export function allowsAnalytics(headers) {
    return headers.get("sec-gpc") !== "1" && headers.get("dnt") !== "1";
}

async function runRedis(commands, transaction = false) {
    const [url, token] = redisConfig();
    const endpoint = transaction ? "multi-exec" : "pipeline";
    const response = await fetch(`${url.replace(/\/+$/, "")}/${endpoint}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(commands),
        signal: AbortSignal.timeout(2500),
        cache: "no-store",
    });
    if (!response.ok) throw new Error(`Analytics Redis returned HTTP ${response.status}`);
    const replies = await response.json();
    if (!Array.isArray(replies) || replies.length !== commands.length || replies.some((reply) => !reply || reply.error)) {
        throw new Error("Analytics Redis could not complete the requested commands");
    }
    return replies.map(({ result }) => result);
}

function currentBucket() {
    const day = new Date().toISOString().slice(0, 10);
    const expiresAt = Date.parse(day) / 1000 + HISTORY_DAYS * DAY_SECONDS;
    return { day, expiresAt };
}

export async function recordPageView(path, visitorId) {
    const { day, expiresAt } = currentBucket();
    const counts = dailyCountsKey(day);
    const visitors = dailyVisitorsKey(day, "all");
    const pageVisitors = dailyVisitorsKey(day, path);
    await runRedis([
        ["HINCRBY", counts, `page:${path}`, 1],
        ["PFADD", visitors, visitorId],
        ["PFADD", pageVisitors, visitorId],
        ["EXPIREAT", counts, expiresAt],
        ["EXPIREAT", visitors, expiresAt],
        ["EXPIREAT", pageVisitors, expiresAt],
    ], true);
}

export async function recordApkDownload(source) {
    const { day, expiresAt } = currentBucket();
    const counts = dailyCountsKey(day);
    await runRedis([
        ["HINCRBY", counts, `apk:${source}`, 1],
        ["INCR", totalApkKey],
        ["EXPIREAT", counts, expiresAt],
    ], true);
}

function hashEntries(result) {
    if (!Array.isArray(result)) return Object.entries(result ?? {});
    const entries = [];
    for (let index = 0; index < result.length; index += 2) {
        entries.push([result[index], result[index + 1]]);
    }
    return entries;
}

export async function readTraffic(days) {
    if (!hasAnalyticsStore()) return null;

    const [allTimeApk, ...counts] = await runRedis([
        ["GET", totalApkKey],
        ...days.map((day) => ["HGETALL", dailyCountsKey(day)]),
    ]);
    const byPage = new Map();
    const apkSources = Object.fromEntries(Object.keys(APK_DOWNLOAD_SOURCES).map((source) => [source, 0]));
    const daily = days.map((day, index) => {
        const totals = { day, views: 0, downloads: 0 };
        for (const [field, value] of hashEntries(counts[index])) {
            const amount = Number(value);
            const [type, key] = field.split(":");
            if (type === "page" && ANALYTICS_PAGES.has(key)) {
                totals.views += amount;
                byPage.set(key, (byPage.get(key) ?? 0) + amount);
            } else if (type === "apk" && Object.hasOwn(apkSources, key)) {
                totals.downloads += amount;
                apkSources[key] += amount;
            }
        }
        return totals;
    });
    const top = [...byPage.entries()].sort(([left, a], [right, b]) => b - a || left.localeCompare(right)).slice(0, 10);
    const uniquePages = [...new Set(["/", ...top.map(([path]) => path), ...REGISTRATION_PAGES.map(({ path }) => path)])]
        .filter((path) => byPage.has(path));
    const [visitors, ...pageVisitors] = await runRedis([
        ["PFCOUNT", ...days.map((day) => dailyVisitorsKey(day, "all"))],
        ...uniquePages.map((path) => ["PFCOUNT", ...days.map((day) => dailyVisitorsKey(day, path))]),
    ]);
    const pages = Object.fromEntries(uniquePages.map((path, index) => [
        path, { views: byPage.get(path), visitors: Number(pageVisitors[index]) },
    ]));
    return {
        daily,
        visitors: Number(visitors),
        pages,
        topPages: top.map(([path]) => ({ path, label: ANALYTICS_PAGES.get(path), ...pages[path] })),
        apkSources,
        allTimeApk: Number(allTimeApk ?? 0),
    };
}
