export const REGISTRATION_PAGES = [
    { key: "training", label: "Smart Agriculture Training", path: "/knowledge-hub/traning/smart-agriculture" },
    { key: "farmverse", label: "Farmverse waitlist", path: "/farmverse" },
    { key: "investors", label: "Investors & Partners applications", path: "/L&P2026" },
    { key: "sfm", label: "Smart Farmers Movement paid passes", path: "/SFM2026" },
    { key: "accounts", label: "New accounts", path: "/register" },
];

export const ANALYTICS_PAGES = new Map([
    ["/", "Home"],
    ["/about", "About"],
    ["/contact", "Contact"],
    ["/login", "Sign in"],
    ["/services", "Services"],
    ["/services/weather-intelligence", "Weather Intelligence"],
    ["/market-place", "Marketplace"],
    ["/market-trends", "Market Trends"],
    ["/market-place/[slug]", "Marketplace product pages"],
    ["/checkout", "Checkout"],
    ["/community", "Community"],
    ["/knowledge-hub", "Knowledge Hub"],
    ["/knowledge-hub/[slug]", "Knowledge Hub articles"],
    ["/project-farm-100", "Project Farm 100"],
    ["/smart-farmers-movement", "Smart Farmers Movement"],
    ["/content-details", "Content details"],
    ["/privacy-policy", "Privacy Policy"],
    ["/terms-conditions", "Terms & Conditions"],
    ...REGISTRATION_PAGES.map(({ path, label }) => [path, label]),
]);

export const VISITOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getAnalyticsPath(pathname) {
    if (typeof pathname !== "string") return null;
    const path = pathname.replace(/\/+$/, "") || "/";
    if (ANALYTICS_PAGES.has(path)) return path;
    if (/^\/market-place\/[^/?#]+$/.test(path)) return "/market-place/[slug]";
    if (/^\/knowledge-hub\/[^/?#]+$/.test(path)) return "/knowledge-hub/[slug]";
    return null;
}
