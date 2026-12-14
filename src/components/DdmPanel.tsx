"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, Calculator, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { StockHolding, WatchlistItem } from "@/lib/types";
import StockChartCard from "@/components/StockChartCard";

interface DdmStockPreset {
  sym: string;
  yahooSym: string;
  name: string;
  ccy: string;
  price: number;
  dps: number;
  roe: number;
  payout: number;
  note: string;
}

const THAI_BANK_PRESETS: DdmStockPreset[] = [
  { sym: "KTB",   yahooSym: "KTB.BK",   name: "ธนาคารกรุงไทย",       ccy: "฿", price: 44.0,  dps: 2.67,  roe: 11.54, payout: 74.73, note: "SET • ปันผลไทย" },
  { sym: "TCAP",  yahooSym: "TCAP.BK",  name: "ทุนธนชาต",            ccy: "฿", price: 81.5,  dps: 3.5,   roe: 10.91, payout: 41.98, note: "SET • ปันผลไทย" },
  { sym: "TISCO", yahooSym: "TISCO.BK", name: "ทิสโก้ไฟแนนเชียลกรุ๊ป", ccy: "฿", price: 125.5, dps: 7.75,  roe: 16.34, payout: 93.17, note: "SET • ปันผลไทย" },
  { sym: "TTB",   yahooSym: "TTB.BK",   name: "ทหารไทยธนชาต",        ccy: "฿", price: 2.74,  dps: 0.134, roe: 9.0,   payout: 58.3,  note: "SET • ปันผลไทย" },
  { sym: "BBL",   yahooSym: "BBL.BK",   name: "ธนาคารกรุงเทพ",        ccy: "฿", price: 183.5, dps: 10.0,  roe: 7.34,  payout: 45.4,  note: "SET • ปันผลไทย" },
];

type ScKey = "bear" | "base" | "bull";
interface ScParams { g1: number; gt: number; k: number }

function half(x: number) { return Math.round(x * 2) / 2; }
function sustainable(roe: number, payout: number) { return roe * (1 - payout / 100); }

function defaultScenarios(roe: number, payout: number): Record<ScKey, ScParams> {
  const g = Math.min(8, Math.max(0, half(sustainable(roe, payout))));
  return {
    bear: { g1: Math.max(-5, g - 3), gt: 1, k: 11 },
    base: { g1: g, gt: 2, k: 10 },
    bull: { g1: Math.min(12, g + 3), gt: 3, k: 9 },
  };
}

function calcDdm(d0: number, g1: number, gt: number, k: number) {
  const a = g1 / 100, b = gt / 100, r = k / 100;
  if (r <= b || d0 <= 0) return null;
  let d = d0, pv = 0;
  for (let t = 1; t <= 5; t++) {
    d *= 1 + a;
    pv += d / Math.pow(1 + r, t);
  }
  const tv = (d * (1 + b) / (r - b)) / Math.pow(1 + r, 5);
  return { pv, tv, total: pv + tv };
}

function calcImpliedK(d0: number, g1: number, gt: number, price: number): number | null {
  if (d0 <= 0 || price <= 0) return null;
  let lo = gt + 0.05, hi = 60;
  const at = (k: number) => {
    const v = calcDdm(d0, g1, gt, k);
    return v ? v.total : Infinity;
  };
  if (at(hi) > price) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid) > price) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export default function DdmPanel({ holdings, watchlist = [], initialSym }: { holdings: StockHolding[]; watchlist?: WatchlistItem[]; initialSym?: string }) {
  const presets = useMemo<DdmStockPreset[]>(() => {
    const livePriceMap = new Map<string, number>();
    watchlist.forEach((w) => { if (w.price > 0) livePriceMap.set(w.sym, w.price); });
    holdings.forEach((h) => { if (h.price > 0) livePriceMap.set(h.sym, h.price); });

    const portDivs: DdmStockPreset[] = holdings
      .filter((h) => h.yield > 0)
      .map((h) => {
        const dps = Number(((h.price * h.yield) / 100).toFixed(3));
        const payout = h.eps > 0 ? Math.min(95, Math.max(15, (dps / h.eps) * 100)) : 55;
        const roe = h.pe > 0 ? Math.min(28, Math.max(8, (100 / h.pe) * 1.4)) : 12;
        return {
          sym: h.sym,
          yahooSym: h.yahooSym || (h.market === "TH" ? `${h.sym}.BK` : h.sym),
          name: h.name,
          ccy: h.ccy === "THB" ? "฿" : h.ccy === "USD" ? "$" : `${h.ccy} `,
          price: h.price,
          dps,
          roe: Number(roe.toFixed(1)),
          payout: Number(payout.toFixed(1)),
          note: "จากพอร์ตของคุณ",
        };
      });
    const map = new Map<string, DdmStockPreset>();
    THAI_BANK_PRESETS.forEach((p) => {
      const liveP = livePriceMap.get(p.sym);
      map.set(p.sym, liveP ? { ...p, price: liveP } : p);
    });
    portDivs.forEach((p) => { if (!map.has(p.sym)) map.set(p.sym, p); });
    return Array.from(map.values());
  }, [holdings, watchlist]);

  const [selectedSym, setSelectedSym] = useState<string>(initialSym && presets.some((p) => p.sym === initialSym) ? initialSym : "KTB");
  const activePreset = useMemo(() => presets.find((p) => p.sym === selectedSym) || presets[0], [presets, selectedSym]);

  const [price, setPrice] = useState<number>(activePreset.price);
  const [dps, setDps] = useState<number>(activePreset.dps);
  const [sc, setSc] = useState<Record<ScKey, ScParams>>(() => defaultScenarios(activePreset.roe, activePreset.payout));

  useEffect(() => {
    if (initialSym && presets.some((p) => p.sym === initialSym)) {
      setSelectedSym(initialSym);
    }
  }, [initialSym, presets]);

  useEffect(() => {
    setPrice(activePreset.price);
    setDps(activePreset.dps);
    setSc(defaultScenarios(activePreset.roe, activePreset.payout));
  }, [activePreset]);

  const results = useMemo(() => ({
    bear: calcDdm(dps, sc.bear.g1, sc.bear.gt, sc.bear.k),
    base: calcDdm(dps, sc.base.g1, sc.base.gt, sc.base.k),
    bull: calcDdm(dps, sc.bull.g1, sc.bull.gt, sc.bull.k),
  }), [dps, sc]);

  const impliedReturn = useMemo(() => calcImpliedK(dps, sc.base.g1, sc.base.gt, price), [dps, sc.base, price]);
  const yieldNow = price > 0 ? (dps / price) * 100 : 0;
  const sg = sustainable(activePreset.roe, activePreset.payout);
  const maxBar = Math.max(price, results.bear?.total || 0, results.base?.total || 0, results.bull?.total || 0) * 1.25 || 1;

  const baseDiff = results.base && price > 0 ? (results.base.total / price - 1) * 100 : null;
  const statusBadge = baseDiff == null
    ? { label: "ปรับค่า k > g∞", tone: "amber" }
    : Math.abs(baseDiff) < 5
      ? { label: "ใกล้ราคายุติธรรม", tone: "teal" }
      : baseDiff > 0
        ? { label: `ถูกกว่ามูลค่า +${baseDiff.toFixed(1)}%`, tone: "pos" }
        : { label: `สูงกว่ามูลค่า ${baseDiff.toFixed(1)}%`, tone: "neg" };

  const ks = [8, 9, 10, 11, 12];
  const gs = [0, 1, 2, 3, 4];
  const nearK = ks.reduce((p, c) => (Math.abs(c - sc.base.k) < Math.abs(p - sc.base.k) ? c : p));
  const nearG = gs.reduce((p, c) => (Math.abs(c - sc.base.gt) < Math.abs(p - sc.base.gt) ? c : p));

  return (
    <section className="space-y-3.5">
      {/* Stock Selector & Inputs */}
      <div className="t2-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <Calculator className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
            DDM Fair Value <span className="text-xs font-normal" style={{ color: "var(--muted)" }}>• {activePreset.sym} ({activePreset.name})</span>
          </h2>
          <button
            type="button"
            onClick={() => { setPrice(activePreset.price); setDps(activePreset.dps); setSc(defaultScenarios(activePreset.roe, activePreset.payout)); }}
            className="px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1"
            style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ต
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.sym}
              type="button"
              onClick={() => setSelectedSym(p.sym)}
              className="px-3 py-1 rounded-full text-xs font-bold border transition active:scale-95"
              style={
                selectedSym === p.sym
                  ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                  : { background: "var(--surface-2)", color: "var(--ink)", borderColor: "var(--border)" }
              }
            >
              {p.sym}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
          <div className="rounded-xl p-2 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <label className="block text-[10.5px]" style={{ color: "var(--muted)" }}>ราคา ({activePreset.ccy})</label>
            <input type="number" step="0.01" min="0.01" value={price} onChange={(e) => setPrice(parseFloat(e.target.value) || 0)} className="w-full bg-transparent font-mono font-bold text-sm border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
          </div>
          <div className="rounded-xl p-2 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <label className="block text-[10.5px]" style={{ color: "var(--muted)" }}>DPS ({activePreset.ccy})</label>
            <input type="number" step="0.01" min="0" value={dps} onChange={(e) => setDps(parseFloat(e.target.value) || 0)} className="w-full bg-transparent font-mono font-bold text-sm border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
          </div>
          <div className="rounded-xl p-2 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>Yield</div>
            <div className="font-mono font-bold text-sm">{yieldNow.toFixed(2)}%</div>
          </div>
          <div className="rounded-xl p-2 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>ROE</div>
            <div className="font-mono font-bold text-sm">{activePreset.roe.toFixed(1)}%</div>
          </div>
          <div className="rounded-xl p-2 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>Payout</div>
            <div className="font-mono font-bold text-sm">{activePreset.payout.toFixed(1)}%</div>
          </div>
          <div className="rounded-xl p-2 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>Sust. g</div>
            <div className="font-mono font-bold text-sm">{sg.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* Verdict Strip + Live Price Chart with Fair Value Line */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-5 t2-card rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold" style={{ color: "var(--muted)" }}>มูลค่าเหมาะสม (Base DDM)</span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1"
                style={{ background: `var(--${statusBadge.tone}-soft)`, color: `var(--${statusBadge.tone})` }}
              >
                {baseDiff != null && baseDiff >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {statusBadge.label}
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-bold font-mono" style={{ color: "var(--teal-ink)" }}>
                {results.base ? `${activePreset.ccy}${results.base.total.toFixed(2)}` : "–"}
              </span>
              <span className="text-xs font-mono" style={{ color: "var(--muted)" }}>vs ตลาด {activePreset.ccy}{price.toFixed(2)}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>กรอบ Bear – Bull</div>
              <div className="font-mono font-bold mt-0.5">
                {results.bear ? `${activePreset.ccy}${results.bear.total.toFixed(1)}` : "-"} – {results.bull ? `${activePreset.ccy}${results.bull.total.toFixed(1)}` : "-"}
              </div>
            </div>
            <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>Implied Return</div>
              <div className="font-mono font-bold mt-0.5" style={{ color: "var(--pos)" }}>
                {impliedReturn != null ? `${impliedReturn.toFixed(1)}% / ปี` : "–"}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <StockChartCard
            symbol={activePreset.sym}
            yahooSym={activePreset.yahooSym}
            fairValueLine={results.base?.total}
            compact
          />
        </div>
      </div>

      {/* 3 Scenario Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(
          [
            { key: "bear", title: "Bear", color: "var(--neg)" },
            { key: "base", title: "Base", color: "var(--teal)" },
            { key: "bull", title: "Bull", color: "var(--pos)" },
          ] as const
        ).map((item) => {
          const v = results[item.key];
          const diff = v && price > 0 ? (v.total / price - 1) * 100 : null;
          const a = sc[item.key];
          return (
            <div key={item.key} className="t2-card rounded-2xl p-4 space-y-2.5" style={{ borderTop: `3px solid ${item.color}` }}>
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold">{item.title}</h3>
                {diff != null && (
                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold font-mono" style={{ background: diff >= 0 ? "var(--pos-soft)" : "var(--neg-soft)", color: diff >= 0 ? "var(--pos)" : "var(--neg)" }}>
                    {diff >= 0 ? "+" : ""}{diff.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold font-mono" style={{ color: item.color }}>
                {v ? `${activePreset.ccy}${v.total.toFixed(2)}` : "–"}
              </div>
              <div className="space-y-1.5 text-xs">
                <div>
                  <div className="flex justify-between"><span>โต 5 ปี (g1)</span><strong className="font-mono">{a.g1 > 0 ? "+" : ""}{a.g1.toFixed(1)}%</strong></div>
                  <input type="range" min={-5} max={12} step={0.5} value={a.g1} onChange={(e) => setSc({ ...sc, [item.key]: { ...a, g1: parseFloat(e.target.value) } })} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between"><span>ระยะยาว (g∞)</span><strong className="font-mono">{a.gt > 0 ? "+" : ""}{a.gt.toFixed(1)}%</strong></div>
                  <input type="range" min={0} max={5} step={0.5} value={a.gt} onChange={(e) => setSc({ ...sc, [item.key]: { ...a, gt: parseFloat(e.target.value) } })} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between"><span>ผลตอบแทน (k)</span><strong className="font-mono">{a.k.toFixed(1)}%</strong></div>
                  <input type="range" min={6} max={15} step={0.5} value={a.k} onChange={(e) => setSc({ ...sc, [item.key]: { ...a, k: parseFloat(e.target.value) } })} className="w-full" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PV vs Terminal Value Bar + Sensitivity 5x5 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-6 t2-card rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> PV 5 ปี vs Terminal Value
          </h3>
          <div className="relative pt-6 space-y-3">
            {(["bear", "base", "bull"] as const).map((k) => {
              const v = results[k];
              const w = v ? Math.min(100, (v.total / maxBar) * 100) : 0;
              const pvW = v ? (v.pv / v.total) * 100 : 0;
              const col = k === "bear" ? "var(--neg)" : k === "bull" ? "var(--pos)" : "var(--teal)";
              return (
                <div key={k} className="grid grid-cols-[44px_1fr] items-center gap-2 text-xs">
                  <span className="font-bold uppercase">{k}</span>
                  <div className="relative h-6 rounded overflow-hidden" style={{ background: "var(--surface-2)" }}>
                    <div className="h-full flex" style={{ width: `${w}%` }}>
                      <div style={{ width: `${pvW}%`, background: col }} />
                      <div style={{ width: `${100 - pvW}%`, background: col, opacity: 0.4 }} />
                    </div>
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono font-bold text-[11px]">
                      {v ? `${activePreset.ccy}${v.total.toFixed(2)}` : "-"}
                    </span>
                  </div>
                </div>
              );
            })}
            {price > 0 && (
              <div className="pointer-events-none absolute top-0 bottom-0 left-[52px] right-0">
                <div className="absolute top-5 bottom-0 border-l-2 border-dashed" style={{ left: `${Math.min(96, (price / maxBar) * 100)}%`, borderColor: "var(--ink)" }} />
                <div className="absolute top-0 -translate-x-1/2 text-[11px] font-mono font-bold whitespace-nowrap" style={{ left: `${Math.min(85, Math.max(12, (price / maxBar) * 100))}%` }}>
                  ตลาด {activePreset.ccy}{price.toFixed(2)}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-3 text-[10.5px]" style={{ color: "var(--muted)" }}>
            <span>■ เข้ม = ปันผล 5 ปีแรก</span>
            <span>■ อ่อน = หลังปีที่ 5 (TV)</span>
          </div>
        </div>

        <div className="lg:col-span-6 t2-card rounded-2xl p-4 space-y-2 overflow-x-auto">
          <h3 className="text-sm font-bold">Sensitivity Matrix (k ↓ · g∞ →)</h3>
          <table className="w-full text-xs font-mono">
            <thead>
              <tr style={{ background: "var(--teal-soft)", color: "var(--strong)" }}>
                <th className="p-2 text-left">k \ g∞</th>
                {gs.map((g) => <th key={g} className="p-2 text-right">{g}%</th>)}
              </tr>
            </thead>
            <tbody>
              {ks.map((k) => (
                <tr key={k} className="border-b" style={{ borderColor: "var(--border)" }}>
                  <th className="p-2 text-left font-bold">{k}%</th>
                  {gs.map((g) => {
                    const v = calcDdm(dps, sc.base.g1, g, k);
                    const isHere = k === nearK && g === nearG;
                    const isUp = v && v.total >= price;
                    return (
                      <td
                        key={g}
                        className="p-2 text-right font-semibold"
                        style={{
                          background: !v ? "transparent" : isUp ? "var(--pos-soft)" : "var(--neg-soft)",
                          color: !v ? "var(--muted)" : isUp ? "var(--pos)" : "var(--neg)",
                          outline: isHere ? "2px solid var(--ink)" : "none",
                          outlineOffset: "-2px",
                        }}
                      >
                        {v ? v.total.toFixed(2) : "–"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
