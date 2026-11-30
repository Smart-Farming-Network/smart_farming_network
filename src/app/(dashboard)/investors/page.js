'use client';

import React, { useEffect, useState } from 'react';
import 'bootstrap-icons/font/bootstrap-icons.css';
import ChartClient from '../farmers/ChartClient'; // reuse the chart component

export default function InvestorsPage() {
  const [cropPrices, setCropPrices] = useState([]);
  const [priceMessage, setPriceMessage] = useState("Loading market prices…");

  useEffect(() => {
    const controller = new AbortController();
    async function updatePrices() {
      try {
        const response = await fetch("/api/market-trends", { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error("Market prices unavailable.");
        setCropPrices(result.data);
        setPriceMessage(result.data.length ? "" : "No market prices are available yet.");
      } catch (error) {
        if (!controller.signal.aborted) setPriceMessage("Market prices are temporarily unavailable.");
      }
    }

    updatePrices();
    const interval = setInterval(updatePrices, 5 * 60 * 1000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, []);

  const rising = cropPrices.filter(({ trend }) => trend === "RISING").length;
  const falling = cropPrices.filter(({ trend }) => trend === "FALLING").length;
  const market = rising > falling
    ? { trend: "Bullish", icon: "bi-arrow-up-right", color: "text-success" }
    : falling > rising
      ? { trend: "Bearish", icon: "bi-arrow-down-right", color: "text-danger" }
      : { trend: cropPrices.length ? "Stable" : "Unavailable", icon: "bi-graph-up", color: "text-info" };

  const stats = [
    { title: 'Total Investment', value: '$26,750' },
    { title: 'Active Projects', value: 2 },
    { title: 'Pending Projects', value: 1 },
    { 
      title: 'Market Trend', 
      value: (
        <span className={`d-inline-flex align-items-center gap-2 ${market.color}`}>
          <i className={`bi ${market.icon}`}></i> {market.trend}
        </span>
      )
    },
  ];

  return (
    <div className="container-fluid py-5">
      {/* Header with Live Crop Prices */}
      <header className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div className="d-flex align-items-center gap-3">
          <div>
            <h1 className="display-6 text-heading mb-0">Investor Dashboard</h1>
            <small className="text-muted">Smart Farming Network</small>
          </div>
        </div>
        <div>
          <i className="bi bi-person-circle fs-3 text-secondary"></i>
        </div>
      </header>

      {/* Live Crop Prices Header Ticker */}
      <div id="market-trends" className="card mb-4 bg-light border-0">
        <div className="card-body py-3">
          <div className="d-flex align-items-center gap-2 mb-2">
            <i className="bi bi-graph-up text-primary"></i>
            <span className="fw-bold">Marketplace Prices (Updated every 5 min)</span>
          </div>
          {priceMessage && <p className="text-muted mb-2" role="status">{priceMessage}</p>}
          <div className="row g-3">
            {cropPrices.map((item) => (
              <div key={item.id} className="col-md-4 col-lg-3">
                <div className="d-flex justify-content-between align-items-center p-2 bg-white rounded border">
                  <div>
                    <div className="fw-bold">{item.name}</div>
                    <div className="text-muted small">Per Unit</div>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold fs-6">{item.price.toLocaleString("en-NG", { style: "currency", currency: "NGN" })}</div>
                    <div className={`small ${item.trend === 'RISING' ? 'text-success' : item.trend === 'FALLING' ? 'text-danger' : 'text-muted'}`}>
                      <i className={`bi bi-arrow-${item.trend === 'RISING' ? 'up' : item.trend === 'FALLING' ? 'down' : 'right'}`}></i> {item.changePercentage}%
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="row mb-4 g-3">
        {stats.map((s, idx) => (
          <div key={idx} className="col-6 col-md-3">
            <div className="card stat-card h-100">
              <div className="card-body text-center">
                <div className="stat-title">{s.title}</div>
                <div className="stat-value">{s.value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Portfolio Chart */}
      <div className="row mb-4">
        <div className="col-12">
          <h2 className="section-heading">Investment Growth Overview</h2>
          <div className="card chart-card p-3">
            <ChartClient />
          </div>
        </div>
      </div>

      {/* Portfolio List */}
      <div id="portfolio" className="row">
        <div className="col-12">
          <h2 className="section-heading">My Portfolio</h2>
          <div className="project-list">
            {portfolio.map((p) => (
              <div key={p.id} className="card project-item mb-3">
                <div className="card-body d-flex justify-content-between align-items-center flex-wrap">
                  <div className="d-flex align-items-center gap-3">
                    <div className="project-icon rounded-circle d-flex align-items-center justify-content-center">
                      <i className="bi bi-cash-coin"></i>
                    </div>
                    <div>
                      <div className="fw-bold project-title">{p.name}</div>
                      <div className="text-muted small">Status: {p.status}</div>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold">{p.value}</div>
                    <div className={`small ${p.roi.startsWith('+') ? 'text-success' : 'text-danger'}`}>
                      ROI: {p.roi}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
