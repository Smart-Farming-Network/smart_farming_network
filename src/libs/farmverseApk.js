const DEFAULT_APK_URL = "https://drive.google.com/file/d/11w4iFshz6ipmmK9tqvH7bnxKGTain_YW/view?usp=sharing";

export const APK_DOWNLOAD_SOURCES = {
    home: "Homepage",
    farmverse: "Farmverse page",
    sfm: "Smart Farmers Movement page",
    footer: "Site footer",
    direct: "Direct link",
};

export function getApkUrl() {
    const configuredUrl = process.env.FARMVERSE_APK_URL;
    if (configuredUrl) {
        try {
            const url = new URL(configuredUrl);
            if (url.protocol === "https:") return url.href;
        } catch {
            // Keep the existing download available if the override is invalid.
        }
    }
    return DEFAULT_APK_URL;
}
