"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
} from "chart.js";
import { RefreshCw, TrendingDown, TrendingUp } from "lucide-react";

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Filler);

const RANGES = ["1M", "3M", "6M", "1Y", "5Y"] as const;

export default function StockChartCard({
  symbol,
  yahooSym,
  costLine,
  fairValueLine,
  compact = false,
}: {
  symbol: string;
  yahooSym?: string;
  costLine?: number;
  fairValueLine?: number;
  compact?: boolean;
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]>("6M");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{
    points: Array<{ date: string; price: number }>;
    lastPrice: number;
    changePct: number;
    currency: string;
    high52: number;
    low52: number;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);
  const lookupSym = yahooSym || symbol;

  useEffect(() => {
    if (!lookupSym) return;
    let alive = true;
    setLoading(true);
    setData((prev) => (prev && prev.points.length > 0 && (prev as { symbol?: string }).symbol === lookupSym ? prev : null));
    fetch(`/api/chart?symbol=${encodeURIComponent(lookupSym)}&range=${range}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        if (j.ok && Array.isArray(j.points) && j.points.length > 0) {
          setData(j);
        } else {
          setData(null);
        }
      })
      .catch(() => { if (alive) setData(null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [lookupSym, range]);

  useEffect(() => {
    if (!canvasRef.current || !data || data.points.length === 0) return;
    const cs = getComputedStyle(document.documentElement);
    const muted = cs.getPropertyValue("--muted").trim() || "#94a3b8";
    const pos = cs.getPropertyValue("--pos").trim() || "#10b981";
    const neg = cs.getPropertyValue("--neg").trim() || "#ef4444";
    const amber = cs.getPropertyValue("--amber").trim() || "#f59e0b";
    const teal = cs.getPropertyValue("--teal").trim() || "#0d9488";
    const lineCol = data.changePct >= 0 ? pos : neg;

    chartRef.current?.destroy();
    const ctx = canvasRef.current.getContext("2d");
    let fillStyle: string | CanvasGradient = "transparent";
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, compact ? 135 : 185);
      grad.addColorStop(0, data.changePct >= 0 ? "rgba(16,185,129,0.22)" : "rgba(239,68,68,0.22)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      fillStyle = grad;
    }

    const labels = data.points.map((p) => p.date);
    const prices = data.points.map((p) => p.price);

    const datasets: Array<Record<string, unknown>> = [
      {
        label: symbol,
        data: prices,
        borderColor: lineCol,
        backgroundColor: fillStyle,
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        tension: 0.25,
      },
    ];

    if (costLine && costLine > 0) {
      datasets.push({
        label: `ต้นทุน (${costLine})`,
        data: prices.map(() => costLine),
        borderColor: amber,
        borderDash: [4, 4],
        borderWidth: 1.5,
        pointRadius: 0,
      });
    }

    if (fairValueLine && fairValueLine > 0) {
      datasets.push({
        label: `DDM (${fairValueLine.toFixed(1)})`,
        data: prices.map(() => fairValueLine),
        borderColor: teal,
        borderDash: [5, 3],
        borderWidth: 1.5,
        pointRadius: 0,
      });
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: { labels, datasets: datasets as never },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          x: { ticks: { color: muted, maxTicksLimit: 5, font: { size: 10 } }, grid: { display: false } },
          y: { position: "right", ticks: { color: muted, maxTicksLimit: 4, font: { size: 10 } }, grid: { color: "rgba(128,128,128,0.1)" } },
        },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: true },
        },
      },
    });

    return () => { chartRef.current?.destroy(); };
  }, [data, symbol, costLine, fairValueLine, compact]);

  const isUp = (data?.changePct ?? 0) >= 0;

  return (
    <div className="t2-card rounded-2xl p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm font-mono">{symbol}</span>
          {data && (
            <>
              <span className="font-mono font-bold text-sm">
                {data.lastPrice.toLocaleString("en-US", { maximumFractionDigits: 2 })} <span className="text-[10px] opacity-70">{data.currency}</span>
              </span>
              <span
                className="px-2 py-0.5 rounded-full font-mono font-bold text-[10.5px] inline-flex items-center gap-0.5"
                style={{ background: isUp ? "var(--pos-soft)" : "var(--neg-soft)", color: isUp ? "var(--pos)" : "var(--neg)" }}
              >
                {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {isUp ? "+" : ""}{data.changePct.toFixed(1)}% ({range})
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className="px-2 py-0.5 rounded-lg font-mono text-[10.5px] font-bold border transition"
              style={
                range === r
                  ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                  : { background: "var(--surface-2)", color: "var(--muted)", borderColor: "var(--border)" }
              }
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className={`relative ${compact ? "h-36" : "h-48"}`}>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center text-[11px] gap-1.5" style={{ color: "var(--muted)" }}>
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> โหลดกราฟ {symbol}...
          </div>
        )}
        {!loading && !data && (
          <div className="absolute inset-0 flex items-center justify-center text-[11px]" style={{ color: "var(--muted)" }}>
            ไม่พบข้อมูลกราฟสำหรับ {lookupSym}
          </div>
        )}
        <canvas ref={canvasRef} />
      </div>

      {data && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]" style={{ color: "var(--muted)" }}>
          <span>52W: <strong className="font-mono">{data.low52.toFixed(1)}</strong> – <strong className="font-mono">{data.high52.toFixed(1)}</strong></span>
          <div className="flex gap-3">
            {costLine ? <span style={{ color: "var(--amber)" }}>--- ต้นทุน {costLine}</span> : null}
            {fairValueLine ? <span style={{ color: "var(--teal-ink)" }}>--- DDM {fairValueLine.toFixed(1)}</span> : null}
          </div>
        </div>
      )}
    </div>
  );
}
