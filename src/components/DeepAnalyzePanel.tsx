"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { DeepAnalysisResult, INITIAL_DEEP_ANALYSES } from "@/lib/defaultData";
import { StockHolding } from "@/lib/types";

export default function DeepAnalyzePanel({
  holdings,
  userGeminiKey,
  ownerSecret,
  initialTicker,
  onRequireConnect,
}: {
  holdings: StockHolding[];
  userGeminiKey: string;
  ownerSecret: string;
  initialTicker?: string;
  onRequireConnect: (reason: string) => void;
}) {
  const starterKeys = Object.keys(INITIAL_DEEP_ANALYSES);
  const startSym = initialTicker && INITIAL_DEEP_ANALYSES[initialTicker] ? initialTicker : "NVDA";

  const [ticker, setTicker] = useState(startSym);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DeepAnalysisResult | null>(INITIAL_DEEP_ANALYSES[startSym]);
  const [meta, setMeta] = useState<string>("บทวิเคราะห์ตั้งต้น (ดูได้ทันทีโดยไม่ต้องเชื่อม API)");

  function selectStarter(sym: string) {
    setTicker(sym);
    setError(null);
    if (INITIAL_DEEP_ANALYSES[sym]) {
      setResult(INITIAL_DEEP_ANALYSES[sym]);
      setMeta("บทวิเคราะห์ตั้งต้น • กด 'วิเคราะห์สด (AI)' เพื่ออัปเดตล่าสุด");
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
        setMeta("บทวิเคราะห์ตั้งต้น • เชื่อม Gemini API Key ฟรีเพื่อวิเคราะห์สดหุ้นทั่วโลก");
        return;
      }
      onRequireConnect(`หากต้องการวิเคราะห์สดหุ้น ${sym} กรุณาเชื่อม Gemini API Key ฟรีของคุณเองก่อน (หรือเลือกดูหุ้นตั้งต้น NVDA, KTB, SCHD, ADVANC ได้ทันที)`);
      return;
    }

    setLoading(true);
    setError(null);
    const matched = holdings.find((h) => h.sym === sym);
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
        onRequireConnect(json.error || "กรุณาเชื่อม Gemini API Key ของคุณก่อนใช้งาน AI");
        setError(json.error);
      } else if (!json.ok) {
        setError(json.error || "วิเคราะห์ไม่สำเร็จ");
      } else {
        setResult(json.data);
        setMeta(`วิเคราะห์สด: ${json.model} • ${json.source === "gemini-byok" ? "คีย์ส่วนตัว (BYOK)" : "โหมดเจ้าของเว็บ"}`);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  const quickTickers = Array.from(new Set([...starterKeys, ...holdings.map((h) => h.sym)])).slice(0, 10);

  return (
    <section className="space-y-4">
      <div className="t2-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">AI วิเคราะห์หุ้นครบ 5 มุม (ดูตัวอย่างได้ทันที หรือเชื่อมคีย์เพื่อวิเคราะห์สดทุกตัว)</h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              1. สุขภาพการเงิน • 2. ข่าวระยะสั้น vs ระยะยาว • 3. เทียบคู่แข่ง • 4. Bull vs Bear • 5. เช็กลิสต์ความเสี่ยง 6 ด้าน
            </p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); runDeepAnalyze(); }} className="flex gap-2 items-center w-full sm:w-auto">
            <input
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="พิมพ์ Ticker เช่น AAPL, PTT"
              className="px-3 py-1.5 rounded-lg border text-xs font-mono uppercase flex-1 sm:w-44"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0"
              style={{ background: "var(--teal)", color: "var(--on-teal)" }}
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {loading ? "กำลังวิเคราะห์..." : "วิเคราะห์สด (AI)"}
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-1.5 items-center text-xs">
          <span style={{ color: "var(--muted)" }}>ดูได้ทันที:</span>
          {quickTickers.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => selectStarter(sym)}
              className="px-2.5 py-0.5 rounded-full border font-semibold hover:opacity-80"
              style={{
                borderColor: ticker === sym ? "var(--teal)" : "var(--border)",
                background: ticker === sym ? "var(--teal-soft)" : "var(--surface-2)",
                color: ticker === sym ? "var(--teal-ink)" : "var(--ink)",
              }}
            >
              {sym}{INITIAL_DEEP_ANALYSES[sym] ? " ★" : ""}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl text-xs font-semibold flex items-center gap-2" style={{ background: "var(--neg-soft)", color: "var(--neg)" }}>
            <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-4">
          <div className="t2-card rounded-2xl p-4 flex flex-wrap justify-between items-start gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold">{result.ticker} — {result.companyName}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                  {result.verdictBadge}
                </span>
              </div>
              <p className="text-xs" style={{ color: "var(--muted)" }}>{result.summaryOneLine}</p>
            </div>
            <div className="text-[11px] font-medium px-2.5 py-1 rounded-full" style={{ background: "var(--surface-2)", color: "var(--muted)" }}>{meta}</div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="t2-card rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold">1. สแกนสุขภาพการเงินบริษัท</h4>
                <span className="px-2 py-0.5 rounded-full font-mono font-bold" style={{ background: "var(--pos-soft)", color: "var(--pos)" }}>
                  Score {result.financialHealth.score}/100
                </span>
              </div>
              <p className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>{result.financialHealth.plainSummary}</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>รายได้:</strong> {result.financialHealth.revenueTrend}</div>
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>กำไร/มาร์จิ้น:</strong> {result.financialHealth.profitMargin}</div>
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>หนี้สิน/D-E:</strong> {result.financialHealth.debtStatus}</div>
                <div className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}><strong>กระแสเงินสด:</strong> {result.financialHealth.cashFlow}</div>
              </div>
            </div>

            <div className="t2-card rounded-2xl p-4 space-y-2.5 text-xs">
              <h4 className="text-sm font-bold">2. แกะข่าวกระทบหุ้น (ระยะสั้น vs ระยะยาว)</h4>
              <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--amber-soft)" }}>
                <div className="font-bold mb-0.5" style={{ color: "var(--amber)" }}>ระยะสั้น (วัน–สัปดาห์)</div>
                <div>{result.newsImpact.shortTerm}</div>
              </div>
              <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--teal-soft)" }}>
                <div className="font-bold mb-0.5" style={{ color: "var(--teal-ink)" }}>ระยะยาว (ไตรมาส–ปี)</div>
                <div>{result.newsImpact.longTerm}</div>
              </div>
              <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)" }}>
                <strong>ปัจจัยที่ต้องจับตา:</strong> {result.newsImpact.catalystWatch}
              </div>
            </div>
          </div>

          <div className="t2-card rounded-2xl p-4 space-y-2 overflow-x-auto">
            <h4 className="text-sm font-bold">3. เทียบหุ้นคู่แข่งในกลุ่มเดียวกัน</h4>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                  <th className="py-2 text-left">Ticker</th>
                  <th className="text-left">บริษัท</th>
                  <th className="text-right">P/E</th>
                  <th className="text-right">Growth</th>
                  <th className="text-right">Margin</th>
                  <th className="pl-3 text-left">จุดยืนในตลาด</th>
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="t2-card rounded-2xl p-4 space-y-2" style={{ borderTop: "3px solid var(--pos)" }}>
              <h4 className="text-sm font-bold flex items-center gap-1.5" style={{ color: "var(--pos)" }}>
                <TrendingUp className="w-4 h-4" /> 4. Bull Case (ฝั่งมองขึ้น)
              </h4>
              <ul className="space-y-1.5 list-disc pl-4">
                {(result.bullCase || []).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
            <div className="t2-card rounded-2xl p-4 space-y-2" style={{ borderTop: "3px solid var(--neg)" }}>
              <h4 className="text-sm font-bold flex items-center gap-1.5" style={{ color: "var(--neg)" }}>
                <TrendingDown className="w-4 h-4" /> 4. Bear Case (ฝั่งมองลง)
              </h4>
              <ul className="space-y-1.5 list-disc pl-4">
                {(result.bearCase || []).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          </div>

          <div className="t2-card rounded-2xl p-4 space-y-3 text-xs">
            <h4 className="text-sm font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" /> 5. เช็กลิสต์ความเสี่ยงก่อนลงเงิน (6 ด้าน)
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
            <p className="text-[11px] flex items-center gap-1.5 pt-1" style={{ color: "var(--muted)" }}>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> ข้อมูลนี้จัดทำเพื่อการศึกษาและช่วยตัดสินใจเท่านั้น ไม่ใช่คำแนะนำการลงทุนหรือการชี้ชวนซื้อขายหลักทรัพย์
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
