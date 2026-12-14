"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HeartPulse,
  Newspaper,
  RotateCw,
  Scale,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { DeepAnalysisResult, INITIAL_DEEP_ANALYSES, INITIAL_WATCHLIST } from "@/lib/defaultData";
import { StockHolding, WatchlistItem } from "@/lib/types";
import StockChartCard from "@/components/StockChartCard";

const REGION_FILTERS = [
  { id: "PORT", label: "พอร์ต" },
  { id: "US", label: "🇺🇸 US" },
  { id: "TH", label: "🇹🇭 TH" },
  { id: "EU", label: "🇪🇺 EU" },
  { id: "JP", label: "🇯🇵 JP" },
  { id: "CN", label: "🇨🇳 CN/HK" },
  { id: "IN", label: "🇮🇳 IN" },
];

export default function DeepAnalyzePanel({
  holdings,
  watchlist = INITIAL_WATCHLIST,
  userGeminiKey,
  ownerSecret,
  initialTicker,
  onRequireConnect,
}: {
  holdings: StockHolding[];
  watchlist?: WatchlistItem[];
  userGeminiKey: string;
  ownerSecret: string;
  initialTicker?: string;
  onRequireConnect: (reason: string) => void;
}) {
  const startSym = initialTicker && INITIAL_DEEP_ANALYSES[initialTicker] ? initialTicker : "AAPL";

  const [ticker, setTicker] = useState(startSym);
  const [regionTab, setRegionTab] = useState<string>(holdings.length > 0 ? "PORT" : "US");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DeepAnalysisResult | null>(INITIAL_DEEP_ANALYSES[startSym] || INITIAL_DEEP_ANALYSES.AAPL);
  const [meta, setMeta] = useState<string>("ข้อมูลตั้งต้น");
  const [whatIfGrowth, setWhatIfGrowth] = useState<number>(12);
  const [angleTab, setAngleTab] = useState<"all" | "chart" | "health" | "bullbear" | "risk">("all");

  const matchedQuote = useMemo(() => {
    if (!result) return null;
    return (
      holdings.find((h) => h.sym === result.ticker) ||
      watchlist.find((w) => w.sym === result.ticker) ||
      null
    );
  }, [result, holdings, watchlist]);

  const heroGradient = useMemo(() => {
    const m = matchedQuote?.market || "US";
    const map: Record<string, string> = {
      US: "linear-gradient(125deg, #1d4ed8, #0ea5e9, #6366f1)",
      TH: "linear-gradient(125deg, #0f766e, #10b981, #f59e0b)",
      EU: "linear-gradient(125deg, #4338ca, #8b5cf6, #ec4899)",
      JP: "linear-gradient(125deg, #be123c, #f43f5e, #fb923c)",
      CN: "linear-gradient(125deg, #b45309, #ef4444, #f59e0b)",
      IN: "linear-gradient(125deg, #ea580c, #eab308, #16a34a)",
    };
    return map[m] || map.US;
  }, [matchedQuote]);

  const pickerList = useMemo(() => {
    if (regionTab === "PORT") {
      return holdings.map((h) => ({ sym: h.sym, name: h.name }));
    }
    return watchlist.filter((w) => w.market === regionTab).map((w) => ({ sym: w.sym, name: w.name }));
  }, [regionTab, holdings, watchlist]);

  const activeYahooSym = useMemo(() => {
    if (!result) return undefined;
    const h = holdings.find((x) => x.sym === result.ticker);
    if (h) return h.yahooSym || (h.market === "TH" ? `${h.sym}.BK` : h.sym);
    const w = watchlist.find((x) => x.sym === result.ticker);
    if (w) return w.yahooSym || (w.market === "TH" ? `${w.sym}.BK` : w.sym);
    return result.ticker;
  }, [result, holdings, watchlist]);

  function selectTicker(sym: string) {
    setTicker(sym);
    setError(null);
    if (INITIAL_DEEP_ANALYSES[sym]) {
      setResult(INITIAL_DEEP_ANALYSES[sym]);
      setMeta("ข้อมูลตั้งต้น");
    } else {
      runDeepAnalyze(sym);
    }
  }

  async function runDeepAnalyze(targetSym?: string) {
    const sym = (targetSym || ticker).trim().toUpperCase();
    if (!sym) return;
    setTicker(sym);

    if (!userGeminiKey.trim() && !ownerSecret.trim()) {
      if (INITIAL_DEEP_ANALYSES[sym]) {
        setResult(INITIAL_DEEP_ANALYSES[sym]);
        setMeta("ข้อมูลตั้งต้น");
        return;
      }
      onRequireConnect(`เชื่อม Gemini API Key ฟรี เพื่อวิเคราะห์สดหุ้น ${sym} (หรือเลือกหุ้นที่มี ★ ดูได้ทันที)`);
      return;
    }

    setLoading(true);
    setError(null);
    const matched = holdings.find((h) => h.sym === sym) || watchlist.find((w) => w.sym === sym);
    const context = matched
      ? `ราคา ${matched.price} ${matched.ccy}, P/E ${matched.pe}x, ปันผล ${matched.yield}%, ตลาด ${matched.market}`
      : "";

    try {
      const res = await fetch("/api/deep-analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userGeminiKey.trim() ? { "x-user-gemini-key": userGeminiKey.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        body: JSON.stringify({ ticker: sym, context }),
      });
      const json = await res.json();
      if (json.requireConnect) {
        onRequireConnect(json.error || "กรุณาเชื่อม Gemini API Key ก่อนใช้งาน AI");
        setError(json.error);
      } else if (!json.ok) {
        setError(json.error || "วิเคราะห์ไม่สำเร็จ");
      } else {
        setResult(json.data);
        setMeta(`AI สด • ${json.source === "gemini-byok" ? "BYOK" : "Owner"}`);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3.5">
      <div className="t2-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <Cpu className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> AI วิเคราะห์ 5 มุม
          </h2>
          <form onSubmit={(e) => { e.preventDefault(); runDeepAnalyze(); }} className="flex gap-1.5 items-center w-full sm:w-auto">
            <input
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="AAPL, PTT, ASML..."
              className="px-3 py-1.5 rounded-xl border text-xs font-mono uppercase flex-1 sm:w-40"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0"
              style={{ background: "var(--teal)", color: "var(--on-teal)" }}
            >
              {loading ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
              {loading ? "วิเคราะห์..." : "วิเคราะห์สด"}
            </button>
          </form>
        </div>

        {/* Region Filter + Quick Stock Chips */}
        <div className="space-y-2">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 text-[11px] font-semibold">
            {REGION_FILTERS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRegionTab(r.id)}
                className="px-2.5 py-1 rounded-full border shrink-0 transition"
                style={
                  regionTab === r.id
                    ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                    : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }
                }
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 items-center text-xs">
            {pickerList.length === 0 ? (
              <span className="text-[11px]" style={{ color: "var(--muted)" }}>ยังไม่มีหุ้นในพอร์ต — เลือกตลาดด้านบนได้เลย</span>
            ) : (
              pickerList.map((item) => (
                <button
                  key={item.sym}
                  type="button"
                  onClick={() => selectTicker(item.sym)}
                  title={item.name}
                  className="px-2.5 py-0.5 rounded-full border font-semibold transition active:scale-95"
                  style={{
                    borderColor: ticker === item.sym ? "var(--teal)" : "var(--border)",
                    background: ticker === item.sym ? "var(--teal-soft)" : "var(--surface-2)",
                    color: ticker === item.sym ? "var(--teal-ink)" : "var(--ink)",
                  }}
                >
                  {item.sym}{INITIAL_DEEP_ANALYSES[item.sym] ? " ★" : ""}
                </button>
              ))
            )}
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2" style={{ background: "var(--neg-soft)", color: "var(--neg)" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-3">
          {/* Minimal 3D-Matched Gradient Hero Card + SVG Health Ring */}
          <div
            className="t2-card rounded-2xl overflow-hidden border shadow-sm"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            <div
              className="p-4 text-white flex flex-wrap items-center justify-between gap-3 rounded-t-[15px]"
              style={{ background: heroGradient }}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap text-[10.5px] font-semibold opacity-90">
                  <span>{matchedQuote?.market || "GLOBAL"} · AI 5-ANGLE</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm">{meta}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold font-mono tracking-tight">
                  {result.ticker} <span className="text-xs sm:text-sm font-sans font-semibold opacity-90">— {result.companyName}</span>
                </h3>
                <p className="text-xs opacity-90 max-w-2xl leading-relaxed">{result.summaryOneLine}</p>
              </div>

              {/* Clean White SVG Health Score Ring */}
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="40" fill="rgba(0,0,0,0.16)" stroke="rgba(255,255,255,0.25)" strokeWidth="9" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray="251.3"
                    strokeDashoffset={251.3 * (1 - Math.min(100, Math.max(0, result.financialHealth.score)) / 100)}
                    style={{ transition: "stroke-dashoffset 0.65s cubic-bezier(0.22,1,0.36,1)" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-base font-extrabold font-mono tabular-nums leading-none">{result.financialHealth.score}</span>
                  <span className="text-[8px] font-bold opacity-85 mt-0.5">HEALTH</span>
                </div>
              </div>
            </div>

            <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full font-bold text-[11px]" style={{ background: "var(--pos-soft)", color: "var(--pos)" }}>
                  {result.verdictBadge}
                </span>
                {matchedQuote && (
                  <span className="px-2 py-0.5 rounded-full font-mono font-semibold text-[11px] tabular-nums" style={{ background: "var(--surface-2)", color: "var(--ink)" }}>
                    P/E {matchedQuote.pe}x · Yield {matchedQuote.yield}%
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold" style={{ color: "var(--teal-ink)" }}>
                Bull {(result.bullCase || []).length} · Bear {(result.bearCase || []).length}
              </span>
            </div>
          </div>

          {/* Interactive Angle Focus Switcher (@guanmo_ai Tabs) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-semibold no-scrollbar">
            {[
              { id: "all", label: "ทั้งหมด (5 มุม)" },
              { id: "chart", label: "กราฟ & What-If" },
              { id: "health", label: "งบการเงิน & คู่แข่ง" },
              { id: "bullbear", label: "Bull vs Bear" },
              { id: "risk", label: "ความเสี่ยง 6 ด้าน" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAngleTab(t.id as "all" | "chart" | "health" | "bullbear" | "risk")}
                className="px-3 py-1 rounded-full border shrink-0 transition active:scale-95"
                style={
                  angleTab === t.id
                    ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                    : { background: "var(--surface)", color: "var(--muted)", borderColor: "var(--border)" }
                }
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Interactive What-If Valuation Simulator */}
          {(angleTab === "all" || angleTab === "chart") && matchedQuote && matchedQuote.price > 0 && matchedQuote.pe > 0 && (() => {
            const impliedEps = matchedQuote.price / matchedQuote.pe;
            const fairVal = impliedEps * (1 + whatIfGrowth / 100) * matchedQuote.pe;
            const upside = ((fairVal - matchedQuote.price) / matchedQuote.price) * 100;
            const unit = matchedQuote.ccy === "THB" ? "฿" : matchedQuote.ccy === "EUR" ? "€" : "$";
            return (
              <div className="t2-card rounded-2xl p-3.5 border space-y-2 text-xs" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
                    จำลองการเติบโตกำไร 1 ปี (What-If)
                  </h4>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold px-2.5 py-0.5 rounded-full" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                      +{whatIfGrowth}% / ปี
                    </span>
                    <button type="button" onClick={() => setWhatIfGrowth(5)} className="px-2 py-0.5 rounded-lg border text-[10.5px] font-bold" style={{ borderColor: "var(--border)" }}>อนุรักษ์ +5%</button>
                    <button type="button" onClick={() => setWhatIfGrowth(18)} className="px-2 py-0.5 rounded-lg border text-[10.5px] font-bold" style={{ borderColor: "var(--border)" }}>โตแรง +18%</button>
                  </div>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={35}
                  value={whatIfGrowth}
                  onChange={(e) => setWhatIfGrowth(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#0f766e]"
                />
                <div className="p-3 rounded-xl flex items-center justify-between gap-2" style={{ background: "var(--surface-2)" }}>
                  <div>
                    <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>
                      ราคาเป้าหมายจำลอง (ปัจจุบัน {unit}{matchedQuote.price.toFixed(2)})
                    </div>
                    <div className="text-base font-extrabold font-mono" style={{ color: "var(--strong)" }}>
                      {unit}{fairVal.toFixed(2)}
                    </div>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full font-mono font-extrabold text-xs"
                    style={{
                      background: upside >= 0 ? "var(--pos-soft)" : "var(--neg-soft)",
                      color: upside >= 0 ? "var(--pos)" : "var(--neg)",
                    }}
                  >
                    {upside >= 0 ? "+" : ""}{upside.toFixed(1)}% {upside >= 0 ? "Upside" : "Downside"}
                  </span>
                </div>
              </div>
            );
          })()}

          {(angleTab === "all" || angleTab === "chart") && (
            <StockChartCard symbol={result.ticker} yahooSym={activeYahooSym} compact />
          )}

          {(angleTab === "all" || angleTab === "health") && (
          <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="t2-card rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4" style={{ color: "var(--pos)" }} /> สุขภาพการเงิน
                </h4>
                <span className="px-2 py-0.5 rounded-full font-mono font-bold" style={{ background: "var(--pos-soft)", color: "var(--pos)" }}>
                  {result.financialHealth.score}/100
                </span>
              </div>
              <p className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>{result.financialHealth.plainSummary}</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>รายได้:</strong> {result.financialHealth.revenueTrend}</div>
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>มาร์จิ้น:</strong> {result.financialHealth.profitMargin}</div>
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>หนี้สิน:</strong> {result.financialHealth.debtStatus}</div>
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>FCF:</strong> {result.financialHealth.cashFlow}</div>
              </div>
            </div>

            <div className="t2-card rounded-2xl p-4 space-y-2.5 text-xs">
              <h4 className="text-sm font-bold flex items-center gap-1.5">
                <Newspaper className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> ผลกระทบข่าว
              </h4>
              <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--amber-soft)" }}>
                <div className="font-bold mb-0.5" style={{ color: "var(--amber)" }}>ระยะสั้น</div>
                <div>{result.newsImpact.shortTerm}</div>
              </div>
              <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--teal-soft)" }}>
                <div className="font-bold mb-0.5" style={{ color: "var(--teal-ink)" }}>ระยะยาว</div>
                <div>{result.newsImpact.longTerm}</div>
              </div>
              <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)" }}>
                <strong>จับตา:</strong> {result.newsImpact.catalystWatch}
              </div>
            </div>
          </div>

          <div className="t2-card rounded-2xl p-4 space-y-2 overflow-x-auto">
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              <Scale className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> เทียบคู่แข่ง
            </h4>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                  <th className="py-2 text-left">Ticker</th>
                  <th className="text-left">บริษัท</th>
                  <th className="text-right">P/E</th>
                  <th className="text-right">Growth</th>
                  <th className="text-right">Margin</th>
                  <th className="pl-3 text-left">จุดยืน</th>
                </tr>
              </thead>
              <tbody>
                {(result.peers || []).map((p) => (
                  <tr key={p.sym} className="border-b" style={{ borderColor: "var(--border)" }}>
                    <td className="py-2 font-bold font-mono">{p.sym}</td>
                    <td>{p.name}</td>
                    <td className="text-right font-mono">{p.pe}</td>
                    <td className="text-right font-mono">{p.growth}</td>
                    <td className="text-right font-mono">{p.margin}</td>
                    <td className="pl-3">{p.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
          )}

          {(angleTab === "all" || angleTab === "bullbear") && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="t2-card rounded-2xl p-4 space-y-2" style={{ borderTop: "3px solid var(--pos)" }}>
              <h4 className="text-sm font-bold flex items-center gap-1.5" style={{ color: "var(--pos)" }}>
                <TrendingUp className="w-4 h-4" /> Bull Case
              </h4>
              <ul className="space-y-1.5 list-disc pl-4">
                {(result.bullCase || []).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
            <div className="t2-card rounded-2xl p-4 space-y-2" style={{ borderTop: "3px solid var(--neg)" }}>
              <h4 className="text-sm font-bold flex items-center gap-1.5" style={{ color: "var(--neg)" }}>
                <TrendingDown className="w-4 h-4" /> Bear Case
              </h4>
              <ul className="space-y-1.5 list-disc pl-4">
                {(result.bearCase || []).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          </div>
          )}

          {(angleTab === "all" || angleTab === "risk") && (
          <div className="t2-card rounded-2xl p-4 space-y-2.5 text-xs">
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" style={{ color: "var(--amber)" }} /> ความเสี่ยง 6 ด้าน
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(result.riskChecklist || []).map((r, i) => {
                const bg = r.level === "สูง" ? "var(--neg-soft)" : r.level === "ต่ำ" ? "var(--pos-soft)" : "var(--amber-soft)";
                const col = r.level === "สูง" ? "var(--neg)" : r.level === "ต่ำ" ? "var(--pos)" : "var(--amber)";
                return (
                  <div key={i} className="p-3 rounded-xl border space-y-1" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-bold">{r.category}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0" style={{ background: bg, color: col }}>{r.level}</span>
                    </div>
                    <p style={{ color: "var(--muted)" }}>{r.detail}</p>
                  </div>
                );
              })}
            </div>
            <p className="text-[10.5px] flex items-center gap-1.5 pt-1" style={{ color: "var(--muted)" }}>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน
            </p>
          </div>
          )}
        </div>
      )}
    </section>
  );
}
