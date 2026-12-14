"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { AlertTriangle, Calculator, Layers, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import { StockHolding, WatchlistItem } from "@/lib/types";

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Filler);

type StrategyId = "long_call" | "long_put" | "covered_call" | "cash_secured_put";

const STRATEGIES: Array<{
  id: StrategyId;
  name: string;
  tag: string;
  outlook: string;
  desc: string;
}> = [
  {
    id: "long_call",
    name: "Long Call",
    tag: "ซื้อสิทธิ์ซื้อ",
    outlook: "มองขึ้นแรง (Bullish)",
    desc: "จ่ายค่า Premium เพื่อซื้อสิทธิ์ในการซื้อหุ้นที่ราคา Strike หากหุ้นขึ้นแรงจะได้กำไรไม่จำกัด ขาดทุนสูงสุดจำกัดแค่ค่า Premium ที่จ่าย",
  },
  {
    id: "long_put",
    name: "Long Put",
    tag: "ซื้อสิทธิ์ขาย / ประกันพอร์ต",
    outlook: "มองลง / กันความเสี่ยง",
    desc: "จ่ายค่า Premium เพื่อซื้อสิทธิ์ขายหุ้นที่ราคา Strike เหมาะสำหรับทำกำไรขาลง หรือซื้อป้องกันความเสี่ยงให้พอร์ตหุ้นเดิม",
  },
  {
    id: "covered_call",
    name: "Covered Call",
    tag: "สร้างกระแสเงินสดจากหุ้นเดิม",
    outlook: "ไซด์เวย์ / ขึ้นช้าๆ",
    desc: "ถือหุ้นอยู่แล้ว 100 หุ้น แล้วขาย Call ที่ราคาสูงกว่าปัจจุบันเพื่อเก็บค่า Premium เข้ากระเป๋า (คล้ายรับปันผลเพิ่ม) แต่กำไรจะถูกจำกัดที่ Strike",
  },
  {
    id: "cash_secured_put",
    name: "Cash-Secured Put (CSP)",
    tag: "รับ Premium ระหว่างรอซื้อถูก",
    outlook: "อยากเก็บหุ้นที่ราคาต่ำกว่านี้",
    desc: "วางเงินสดสำรองไว้เต็มจำนวนเพื่อขาย Put หากหุ้นไม่หลุด Strike จะรับค่า Premium ฟรี แต่ถ้าหลุดจะได้ซื้อหุ้นในราคา Strike หักค่า Premium",
  },
];

function payoffAtPrice(strategy: StrategyId, spotNow: number, strike: number, premium: number, contracts: number, finalPrice: number): number {
  const shares = contracts * 100;
  if (strategy === "long_call") {
    return (Math.max(0, finalPrice - strike) - premium) * shares;
  }
  if (strategy === "long_put") {
    return (Math.max(0, strike - finalPrice) - premium) * shares;
  }
  if (strategy === "covered_call") {
    const stockPl = (finalPrice - spotNow) * shares;
    const shortCallPl = (premium - Math.max(0, finalPrice - strike)) * shares;
    return stockPl + shortCallPl;
  }
  // cash_secured_put
  return (premium - Math.max(0, strike - finalPrice)) * shares;
}

export default function OptionsLabPanel({
  holdings,
  watchlist,
}: {
  holdings: StockHolding[];
  watchlist: WatchlistItem[];
}) {
  const usPresets = useMemo(() => {
    const list: Array<{ sym: string; price: number }> = [];
    const seen = new Set<string>();
    [...holdings, ...watchlist].forEach((x) => {
      if (x.market === "US" && x.price > 0 && !seen.has(x.sym)) {
        seen.add(x.sym);
        list.push({ sym: x.sym, price: Number(x.price.toFixed(2)) });
      }
    });
    if (list.length === 0) list.push({ sym: "AAPL", price: 230 }, { sym: "NVDA", price: 140 }, { sym: "MSFT", price: 420 });
    return list.slice(0, 8);
  }, [holdings, watchlist]);

  const [strategy, setStrategy] = useState<StrategyId>("covered_call");
  const [sym, setSym] = useState(usPresets[0]?.sym || "AAPL");
  const [spot, setSpot] = useState(usPresets[0]?.price || 230);
  const [strike, setStrike] = useState(Math.round((usPresets[0]?.price || 230) * 1.05));
  const [premium, setPremium] = useState(Number(((usPresets[0]?.price || 230) * 0.025).toFixed(2)));
  const [contracts, setContracts] = useState(1);
  const [dte, setDte] = useState(30);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  function selectPreset(p: { sym: string; price: number }) {
    setSym(p.sym);
    setSpot(p.price);
    const mult = strategy === "cash_secured_put" || strategy === "long_put" ? 0.95 : 1.05;
    setStrike(Number((p.price * mult).toFixed(1)));
    setPremium(Number((p.price * 0.025).toFixed(2)));
  }

  const metrics = useMemo(() => {
    const shares = contracts * 100;
    const totalPrem = premium * shares;
    let breakeven = 0;
    let maxProfitText = "";
    let maxLossText = "";
    let capitalReq = 0;
    let annualizedYield: number | null = null;

    if (strategy === "long_call") {
      breakeven = strike + premium;
      maxProfitText = "ไม่จำกัด (Unlimited)";
      maxLossText = `-$${totalPrem.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      capitalReq = totalPrem;
    } else if (strategy === "long_put") {
      breakeven = Math.max(0, strike - premium);
      maxProfitText = `+$${Math.max(0, (strike - premium) * shares).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      maxLossText = `-$${totalPrem.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      capitalReq = totalPrem;
    } else if (strategy === "covered_call") {
      breakeven = Math.max(0, spot - premium);
      const maxP = (strike - spot + premium) * shares;
      maxProfitText = `${maxP >= 0 ? "+" : ""}$${maxP.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      maxLossText = `-$${Math.max(0, (spot - premium) * shares).toLocaleString(undefined, { maximumFractionDigits: 0 })} (หากหุ้นเป็น 0)`;
      capitalReq = spot * shares;
      annualizedYield = capitalReq > 0 && dte > 0 ? (totalPrem / capitalReq) * (365 / dte) * 100 : 0;
    } else {
      // cash_secured_put
      breakeven = Math.max(0, strike - premium);
      maxProfitText = `+$${totalPrem.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
      maxLossText = `-$${Math.max(0, (strike - premium) * shares).toLocaleString(undefined, { maximumFractionDigits: 0 })} (หากหุ้นเป็น 0)`;
      capitalReq = strike * shares;
      annualizedYield = capitalReq > 0 && dte > 0 ? (totalPrem / capitalReq) * (365 / dte) * 100 : 0;
    }

    return { breakeven, maxProfitText, maxLossText, capitalReq, totalPrem, annualizedYield };
  }, [strategy, spot, strike, premium, contracts, dte]);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();

    const cs = getComputedStyle(document.documentElement);
    const muted = cs.getPropertyValue("--muted").trim() || "#94a3b8";
    const pos = cs.getPropertyValue("--pos").trim() || "#10b981";
    const neg = cs.getPropertyValue("--neg").trim() || "#ef4444";

    const lo = Math.max(1, spot * 0.72);
    const hi = spot * 1.28;
    const steps = 28;
    const labels: string[] = [];
    const values: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = lo + ((hi - lo) * i) / steps;
      labels.push(`$${p.toFixed(0)}`);
      values.push(Math.round(payoffAtPrice(strategy, spot, strike, premium, contracts, p)));
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "กำไร/ขาดทุนเมื่อหมดอายุ ($)",
            data: values,
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            tension: 0.05,
            fill: { target: "origin", above: "rgba(16,185,129,0.22)", below: "rgba(239,68,68,0.20)" },
            segment: {
              borderColor: (ctx) => ((ctx.p1.parsed.y ?? 0) >= 0 ? pos : neg),
            },
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          x: { ticks: { color: muted, maxTicksLimit: 7, font: { size: 10 } }, grid: { display: false } },
          y: {
            ticks: { color: muted, font: { size: 10 }, callback: (v) => `$${Number(v).toLocaleString()}` },
            grid: { color: "rgba(128,128,128,0.12)" },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = Number(ctx.parsed.y || 0);
                return ` P/L: ${v >= 0 ? "+" : "-"}$${Math.abs(v).toLocaleString()}`;
              },
            },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); };
  }, [strategy, spot, strike, premium, contracts]);

  const activeStrat = STRATEGIES.find((s) => s.id === strategy) || STRATEGIES[0];

  return (
    <section className="space-y-4 text-xs">
      {/* Header & Strategy Selector */}
      <div className="t2-card rounded-3xl p-5 border space-y-3.5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Layers className="w-5 h-5" style={{ color: "var(--teal-ink)" }} /> Options Lab · จำลองกลยุทธ์ออปชันหุ้นสหรัฐฯ
            </h2>
            <p className="text-[11px]" style={{ color: "var(--muted)" }}>
              คำนวณจุดคุ้มทุน (Breakeven), กำไร/ขาดทุนสูงสุด และกราฟ Payoff Curve ก่อนลงสนามจริง (1 สัญญา = 100 หุ้น)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {usPresets.map((p) => (
              <button
                key={p.sym}
                type="button"
                onClick={() => selectPreset(p)}
                className="t2-spring-btn px-2.5 py-1 rounded-full font-mono font-bold text-[11px] border"
                style={
                  sym === p.sym
                    ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                    : { background: "var(--surface-2)", color: "var(--ink)", borderColor: "var(--border)" }
                }
              >
                {p.sym} ${p.price}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {STRATEGIES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStrategy(s.id)}
              className="t2-spring-btn p-3 rounded-2xl border text-left space-y-1"
              style={
                strategy === s.id
                  ? { background: "var(--teal-soft)", borderColor: "var(--teal)", color: "var(--teal-ink)" }
                  : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }
              }
            >
              <div className="font-extrabold text-xs">{s.name}</div>
              <div className="text-[10.5px] opacity-85">{s.tag}</div>
              <div className="text-[10px] font-semibold opacity-70">{s.outlook}</div>
            </button>
          ))}
        </div>

        <div className="p-3 rounded-2xl border text-[11.5px] flex items-start gap-2" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--teal-ink)" }} />
          <span><strong>{activeStrat.name}:</strong> {activeStrat.desc}</span>
        </div>
      </div>

      {/* Inputs + Payoff Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 t2-card rounded-3xl p-5 border space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <Calculator className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> พารามิเตอร์สัญญา ({sym})
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>ราคาหุ้นปัจจุบัน ($)</label>
              <input type="number" step="0.5" value={spot} onChange={(e) => setSpot(Math.max(1, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl border font-mono font-bold" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
            </div>
            <div>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>ราคาใช้สิทธิ์ Strike ($)</label>
              <input type="number" step="0.5" value={strike} onChange={(e) => setStrike(Math.max(1, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl border font-mono font-bold" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
            </div>
            <div>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>ค่า Premium ($/หุ้น)</label>
              <input type="number" step="0.1" value={premium} onChange={(e) => setPremium(Math.max(0.05, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl border font-mono font-bold" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
            </div>
            <div>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>จำนวนสัญญา (×100 หุ้น)</label>
              <input type="number" min={1} max={100} value={contracts} onChange={(e) => setContracts(Math.max(1, parseInt(e.target.value, 10) || 1))} className="w-full px-3 py-2 rounded-xl border font-mono font-bold" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
            </div>
            <div className="col-span-2">
              <label className="block mb-1" style={{ color: "var(--muted)" }}>อายุสัญญาคงเหลือ (DTE: {dte} วัน)</label>
              <input type="range" min={7} max={180} value={dte} onChange={(e) => setDte(Number(e.target.value))} className="w-full accent-teal-600" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
            <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
              <div className="text-[10px]" style={{ color: "var(--muted)" }}>จุดคุ้มทุน (Breakeven)</div>
              <div className="font-mono font-extrabold text-sm" style={{ color: "var(--strong)" }}>${metrics.breakeven.toFixed(2)}</div>
            </div>
            <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
              <div className="text-[10px]" style={{ color: "var(--muted)" }}>เงินลงทุน / หลักประกัน</div>
              <div className="font-mono font-extrabold text-sm">${metrics.capitalReq.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
            </div>
            <div className="p-2.5 rounded-xl" style={{ background: "var(--pos-soft)" }}>
              <div className="text-[10px] inline-flex items-center gap-1" style={{ color: "var(--pos)" }}><TrendingUp className="w-3 h-3" /> กำไรสูงสุด</div>
              <div className="font-mono font-extrabold text-xs mt-0.5" style={{ color: "var(--pos)" }}>{metrics.maxProfitText}</div>
            </div>
            <div className="p-2.5 rounded-xl" style={{ background: "var(--neg-soft)" }}>
              <div className="text-[10px] inline-flex items-center gap-1" style={{ color: "var(--neg)" }}><TrendingDown className="w-3 h-3" /> ขาดทุนสูงสุด</div>
              <div className="font-mono font-extrabold text-xs mt-0.5" style={{ color: "var(--neg)" }}>{metrics.maxLossText}</div>
            </div>
          </div>

          {metrics.annualizedYield !== null && (
            <div className="p-3 rounded-2xl text-center font-bold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
              ผลตอบแทนค่า Premium เฉลี่ยต่อปี (Annualized): <span className="font-mono text-sm">{metrics.annualizedYield.toFixed(1)}% / ปี</span>
            </div>
          )}
        </div>

        {/* Payoff Chart */}
        <div className="lg:col-span-8 t2-card rounded-3xl p-5 border flex flex-col justify-between gap-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold">กราฟ Payoff Curve ณ วันหมดอายุ ({sym} · {activeStrat.name})</h3>
              <p className="text-[11px]" style={{ color: "var(--muted)" }}>โซนสีเขียว = กำไรสุทธิ · โซนสีแดง = ขาดทุนสุทธิ (หน่วย USD)</p>
            </div>
            <span className="px-2.5 py-1 rounded-full font-mono text-[11px] font-bold" style={{ background: "var(--surface-2)", color: "var(--muted)" }}>
              Premium รวม ${metrics.totalPrem.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div className="relative h-64 w-full">
            <canvas ref={canvasRef} />
          </div>
          <div className="p-2.5 rounded-xl text-[11px] flex items-center gap-2" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>ออปชันมีความเสี่ยงสูงและมีวันหมดอายุ (Time Decay / Theta) เครื่องมือนี้ใช้จำลองเพื่อการศึกษาเท่านั้น</span>
          </div>
        </div>
      </div>
    </section>
  );
}
