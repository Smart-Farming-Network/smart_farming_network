"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getAnalyticsPath, VISITOR_ID_PATTERN } from "@/libs/analyticsPages";

const STORAGE_KEY = "gsfn-analytics-visitor";
const VISITOR_TTL = 90 * 24 * 60 * 60 * 1000;

function getVisitorId() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
        if (typeof saved?.id === "string" && VISITOR_ID_PATTERN.test(saved.id) && saved.expiresAt > Date.now()) {
            return saved.id;
        }
        const id = window.crypto.randomUUID();
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ id, expiresAt: Date.now() + VISITOR_TTL }));
        return id;
    } catch {
        return null;
    }
}

export default function AnalyticsTracker() {
    const pathname = usePathname();
    const navigation = useRef({ pathname: null, sent: false });

    useEffect(() => {
        if (navigation.current.pathname !== pathname) navigation.current = { pathname, sent: false };
        const path = getAnalyticsPath(pathname);
        if (!path || navigator.globalPrivacyControl || navigator.doNotTrack === "1" || window.doNotTrack === "1") return;

        function recordView() {
            if (navigation.current.sent || document.visibilityState !== "visible") return;
            const visitorId = getVisitorId();
            if (!visitorId) return;

            navigation.current.sent = true;
            void fetch("/api/analytics", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "omit",
                referrerPolicy: "no-referrer",
                keepalive: true,
                body: JSON.stringify({ path, visitorId }),
            }).catch(() => {});
        }

        recordView();
        document.addEventListener("visibilitychange", recordView);
        return () => document.removeEventListener("visibilitychange", recordView);
    }, [pathname]);

    return null;
}
