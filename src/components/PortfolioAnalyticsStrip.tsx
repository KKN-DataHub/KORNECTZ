"use client";

import React from "react";
import { Activity, Coins, Layers, ShieldAlert } from "lucide-react";
import { FxRates } from "@/lib/types";
import { computePortfolioSummary, formatDisplayMoney, formatNativePrice } from "@/lib/finance";

type SummaryData = ReturnType<typeof computePortfolioSummary>;

export default function PortfolioAnalyticsStrip({
  summary,
  ccy,
  fx,
  onOpenDdm,
}: {
  summary: SummaryData;
  ccy: "THB" | "USD";
  fx: FxRates;
  onOpenDdm: () => void;
}) {
  if (summary.enriched.length === 0) return null;

  const avgCostThb = summary.totalThb / Math.max(1, summary.enriched.length);
  const hhiLabel =
    summary.concentrationHhi >= 2500
      ? "กระจุกตัวสูง"
      : summary.concentrationHhi >= 1500
      ? "กระจุกตัวปานกลาง"
      : "กระจายตัวดี";

  const betaLabel =
    summary.portfolioBeta > 1.25
      ? "ผันผวนสูงกว่าตลาด"
      : summary.portfolioBeta < 0.85
      ? "ผันผวนต่ำ / Defensive"
      : "ใกล้เคียงตลาด";

  return (
    <div className="space-y-4">
      {/* 4 Deep Portfolio Calculation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
        <div className="t2-card rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between" style={{ color: "var(--muted)" }}>
            <span className="font-semibold">กระแสเงินปันผล &amp; คืนทุน</span>
            <Coins className="w-4 h-4" style={{ color: "var(--pos)" }} />
          </div>
          <div className="text-lg font-bold font-mono" style={{ color: "var(--strong)" }}>
            ~{formatDisplayMoney(summary.monthlyDivThb, ccy, fx)} / เดือน
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono" style={{ color: "var(--muted)" }}>
            <span>YoC {summary.portYoC.toFixed(2)}%</span>
            <span>คืนทุน {summary.portPaybackYears ? `${summary.portPaybackYears.toFixed(1)} ปี` : "-"}</span>
          </div>
          <button
            type="button"
            onClick={onOpenDdm}
            className="text-[11px] font-bold underline pt-0.5"
            style={{ color: "var(--teal-ink)" }}
          >
            คำนวณมูลค่าเหมาะสม 2-Stage DDM →
          </button>
        </div>

        <div className="t2-card rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between" style={{ color: "var(--muted)" }}>
            <span className="font-semibold">ความเสี่ยงพอร์ต (Weighted Beta)</span>
            <Activity className="w-4 h-4" style={{ color: "var(--amber)" }} />
          </div>
          <div className="text-lg font-bold font-mono" style={{ color: "var(--strong)" }}>
            Beta {summary.portfolioBeta.toFixed(2)}x
          </div>
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>
            {betaLabel} • Rate Sens. <span className="font-mono">{summary.portfolioRateSens >= 0 ? "+" : ""}{summary.portfolioRateSens.toFixed(2)}</span>
          </div>
        </div>

        <div className="t2-card rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between" style={{ color: "var(--muted)" }}>
            <span className="font-semibold">ความถูกแพงเฉลี่ยพอร์ต (P/E)</span>
            <Layers className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
          </div>
          <div className="text-lg font-bold font-mono" style={{ color: "var(--strong)" }}>
            {summary.portfolioPe > 0 ? `${summary.portfolioPe.toFixed(1)}x` : "N/A"}
          </div>
          <div className="text-[11px] font-mono" style={{ color: "var(--muted)" }}>
            Earnings Yield {summary.portfolioEarningsYield > 0 ? `${summary.portfolioEarningsYield.toFixed(2)}%` : "-"}
          </div>
        </div>

        <div className="t2-card rounded-3xl p-4 space-y-2">
          <div className="flex items-center justify-between" style={{ color: "var(--muted)" }}>
            <span className="font-semibold">การกระจุกตัว (HHI Concentration)</span>
            <ShieldAlert className="w-4 h-4" style={{ color: summary.concentrationHhi >= 2500 ? "var(--neg)" : "var(--teal-ink)" }} />
          </div>
          <div className="text-lg font-bold font-mono" style={{ color: summary.concentrationHhi >= 2500 ? "var(--neg)" : "var(--strong)" }}>
            HHI {summary.concentrationHhi.toLocaleString()}
          </div>
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>
            {hhiLabel} • มากสุด {summary.topSymbol} ({summary.maxWeightPct.toFixed(1)}%)
          </div>
        </div>
      </div>

      {/* Per-Holding Deep Calculation Breakdown Table */}
      <div className="t2-card rounded-3xl p-5 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">ตารางเจาะลึกการคำนวณรายหุ้นในพอร์ต</h3>
            <p className="text-[11px]" style={{ color: "var(--muted)" }}>
              แสดงสัดส่วนพอร์ต • กำไร/ขาดทุนสุทธิ • YoC • Earnings Yield • ระยะห่างจากจุดสูงสุด 52 สัปดาห์ • ปีคืนทุนจากปันผล
            </p>
          </div>
          <span className="text-[11px] font-mono" style={{ color: "var(--muted)" }}>
            เฉลี่ยต่อตัว ~{formatDisplayMoney(avgCostThb, ccy, fx)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                <th className="py-2 text-left">หุ้น</th>
                <th className="text-right">สัดส่วน</th>
                <th className="text-right">มูลค่า / P/L</th>
                <th className="text-right">YoC</th>
                <th className="text-right">Earn Yield</th>
                <th className="text-right">ห่าง High 52W</th>
                <th className="text-right">คืนทุนปันผล</th>
              </tr>
            </thead>
            <tbody>
              {summary.enriched.map((h) => (
                <tr key={h.sym} className="border-b" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2 font-bold">
                    <div>{h.sym}</div>
                    <div className="text-[10px] font-normal font-mono" style={{ color: "var(--muted)" }}>
                      ทุน {formatNativePrice(h.cost, h.ccy)} • Beta {h.beta.toFixed(2)}
                    </div>
                  </td>
                  <td className="text-right font-mono font-semibold">{h.weightPct.toFixed(1)}%</td>
                  <td className="text-right font-mono">
                    <div>{formatDisplayMoney(h.valThb, ccy, fx)}</div>
                    <div className="text-[10px] font-bold" style={{ color: h.plThb >= 0 ? "var(--pos)" : "var(--neg)" }}>
                      {h.plThb >= 0 ? "+" : ""}{formatDisplayMoney(h.plThb, ccy, fx)}
                    </div>
                  </td>
                  <td className="text-right font-mono font-semibold" style={{ color: "var(--pos)" }}>{h.yoc.toFixed(2)}%</td>
                  <td className="text-right font-mono">{h.earningsYield > 0 ? `${h.earningsYield.toFixed(2)}%` : "-"}</td>
                  <td className="text-right font-mono" style={{ color: h.distFromHigh52Pct <= -15 ? "var(--pos)" : "var(--muted)" }}>
                    {h.distFromHigh52Pct.toFixed(1)}%
                  </td>
                  <td className="text-right font-mono">{h.paybackYears ? `${h.paybackYears.toFixed(1)} ปี` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
