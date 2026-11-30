"use client";

import { useEffect, useRef } from "react";
import {
    BarController, BarElement, CategoryScale, Chart, Legend, LinearScale,
    LineController, LineElement, PointElement, Tooltip,
} from "chart.js";

Chart.register(BarController, BarElement, CategoryScale, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip);

const dateLabel = new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric", timeZone: "UTC" });

export default function AnalyticsChart({ daily }) {
    const canvas = useRef(null);

    useEffect(() => {
        const chart = new Chart(canvas.current, {
            type: "bar",
            data: {
                labels: daily.map(({ day }) => dateLabel.format(new Date(day))),
                datasets: [
                    {
                        type: "line",
                        label: "Page views",
                        data: daily.map(({ views }) => views),
                        borderColor: "#187748",
                        backgroundColor: "#187748",
                        pointRadius: 0,
                        pointHoverRadius: 4,
                        borderWidth: 2,
                    },
                    {
                        type: "bar",
                        label: "Registrations",
                        data: daily.map(({ registrations }) => registrations),
                        backgroundColor: "#a47b22",
                        borderRadius: 3,
                    },
                    {
                        type: "bar",
                        label: "APK requests",
                        data: daily.map(({ downloads }) => downloads),
                        backgroundColor: "#486ca4",
                        borderRadius: 3,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                interaction: { mode: "index", intersect: false },
                scales: {
                    x: { ticks: { maxTicksLimit: 9 }, grid: { display: false } },
                    y: { beginAtZero: true, ticks: { precision: 0 } },
                },
                plugins: { legend: { position: "bottom" } },
            },
        });
        return () => chart.destroy();
    }, [daily]);

    return (
        <div style={{ height: 280 }}>
            <canvas ref={canvas} role="img" aria-label="Daily page views, registrations and APK requests. Data is available in the table below." />
        </div>
    );
}
