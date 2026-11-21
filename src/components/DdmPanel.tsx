"use client";

import React, { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { StockHolding } from "@/lib/types";

interface DdmStockPreset {
  sym: string;
  name: string;
  ccy: string;
  price: number;
  dps: number;
  roe: number;
  payout: number;
  note: string;
}

const THAI_BANK_PRESETS: DdmStockPreset[] = [
  { sym: "KTB",   name: "ธนาคารกรุงไทย",        ccy: "฿", price: 44.0,  dps: 2.67,  roe: 11.54, payout: 74.73, note: "หุ้นปันผลไทย (DDM ต้นฉบับ)" },
  { sym: "TCAP",  name: "ทุนธนชาต",             ccy: "฿", price: 81.5,  dps: 3.5,   roe: 10.91, payout: 41.98, note: "หุ้นปันผลไทย (DDM ต้นฉบับ)" },
  { sym: "TISCO", name: "ทิสโก้ไฟแนนเชียลกรุ๊ป",  ccy: "฿", price: 125.5, dps: 7.75,  roe: 16.34, payout: 93.17, note: "หุ้นปันผลไทย (DDM ต้นฉบับ)" },
  { sym: "TTB",   name: "ทหารไทยธนชาต",         ccy: "฿", price: 2.74,  dps: 0.134, roe: 9.0,   payout: 58.3,  note: "หุ้นปันผลไทย (DDM ต้นฉบับ)" },
  { sym: "BBL",   name: "ธนาคารกรุงเทพ",         ccy: "฿", price: 183.5, dps: 10.0,  roe: 7.34,  payout: 45.4,  note: "หุ้นปันผลไทย (DDM ต้นฉบับ)" },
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

export default function DdmPanel({ holdings, initialSym }: { holdings: StockHolding[]; initialSym?: string }) {
  const presets = useMemo<DdmStockPreset[]>(() => {
    const portDivs: DdmStockPreset[] = holdings
      .filter((h) => h.yield > 0)
      .map((h) => {
        const dps = Number(((h.price * h.yield) / 100).toFixed(3));
        const payout = h.eps > 0 ? Math.min(95, Math.max(15, (dps / h.eps) * 100)) : 55;
        const roe = h.pe > 0 ? Math.min(28, Math.max(8, (100 / h.pe) * 1.4)) : 12;
        return {
          sym: h.sym,
          name: h.name,
          ccy: h.ccy === "THB" ? "฿" : h.ccy === "USD" ? "$" : `${h.ccy} `,
          price: h.price,
          dps,
          roe: Number(roe.toFixed(1)),
          payout: Number(payout.toFixed(1)),
          note: "ดึงจากพอร์ตปัจจุบัน (แก้ราคา/ปันผลได้)",
        };
      });
    const map = new Map<string, DdmStockPreset>();
    THAI_BANK_PRESETS.forEach((p) => map.set(p.sym, p));
    portDivs.forEach((p) => { if (!map.has(p.sym)) map.set(p.sym, p); });
    return Array.from(map.values());
  }, [holdings]);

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
  const headlineText = baseDiff == null
    ? "ปรับสมมติฐานให้ผลตอบแทนที่ต้องการ (k) มากกว่าการเติบโตระยะยาว"
    : Math.abs(baseDiff) < 5
      ? `${activePreset.sym}: ใกล้เคียงราคาตลาด มูลค่า ${activePreset.ccy}${results.base!.total.toFixed(2)} เทียบราคา ${activePreset.ccy}${price.toFixed(2)}`
      : baseDiff > 0
        ? `${activePreset.sym}: ราคาตลาดต่ำกว่ามูลค่ากรณีฐาน มูลค่า ${activePreset.ccy}${results.base!.total.toFixed(2)} เทียบราคา ${activePreset.ccy}${price.toFixed(2)}`
        : `${activePreset.sym}: ราคาตลาดสูงกว่ามูลค่ากรณีฐาน มูลค่า ${activePreset.ccy}${results.base!.total.toFixed(2)} เทียบราคา ${activePreset.ccy}${price.toFixed(2)}`;

  const ks = [8, 9, 10, 11, 12];
  const gs = [0, 1, 2, 3, 4];
  const nearK = ks.reduce((p, c) => (Math.abs(c - sc.base.k) < Math.abs(p - sc.base.k) ? c : p));
  const nearG = gs.reduce((p, c) => (Math.abs(c - sc.base.gt) < Math.abs(p - sc.base.gt) ? c : p));

  return (
    <section className="space-y-4">
      {/* Stock Selector */}
      <div className="t2-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">ประเมินมูลค่าหุ้นปันผล (2-Stage DDM + Sensitivity Matrix)</h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>รวมหุ้นปันผลไทย 5 แบงก์ต้นฉบับ + หุ้นปันผลทั้งหมดในพอร์ตของคุณ</p>
          </div>
          <button
            type="button"
            onClick={() => { setPrice(activePreset.price); setDps(activePreset.dps); setSc(defaultScenarios(activePreset.roe, activePreset.payout)); }}
            className="px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1"
            style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> คืนค่าเริ่มต้น
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.sym}
              type="button"
              onClick={() => setSelectedSym(p.sym)}
              className="px-3 py-1 rounded-full text-xs font-bold border transition"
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

        {/* Editable Key Inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
          <div className="rounded-lg p-2.5 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <label className="block text-[11px]" style={{ color: "var(--muted)" }}>ราคาตลาด ({activePreset.ccy})</label>
            <input type="number" step="0.01" min="0.01" value={price} onChange={(e) => setPrice(parseFloat(e.target.value) || 0)} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
          </div>
          <div className="rounded-lg p-2.5 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <label className="block text-[11px]" style={{ color: "var(--muted)" }}>ปันผล/หุ้น ({activePreset.ccy})</label>
            <input type="number" step="0.01" min="0" value={dps} onChange={(e) => setDps(parseFloat(e.target.value) || 0)} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
          </div>
          <div className="rounded-lg p-2.5 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[11px]" style={{ color: "var(--muted)" }}>อัตราปันผล ณ ราคานี้</div>
            <div className="font-mono font-bold text-base">{yieldNow.toFixed(2)}%</div>
          </div>
          <div className="rounded-lg p-2.5 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[11px]" style={{ color: "var(--muted)" }}>ROE</div>
            <div className="font-mono font-bold text-base">{activePreset.roe.toFixed(1)}%</div>
          </div>
          <div className="rounded-lg p-2.5 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[11px]" style={{ color: "var(--muted)" }}>Payout Ratio</div>
            <div className="font-mono font-bold text-base">{activePreset.payout.toFixed(1)}%</div>
          </div>
          <div className="rounded-lg p-2.5 border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
            <div className="text-[11px]" style={{ color: "var(--muted)" }}>การเติบโตที่ยั่งยืน</div>
            <div className="font-mono font-bold text-base">{sg.toFixed(1)}%</div>
          </div>
        </div>
        <p className="text-[11px]" style={{ color: "var(--muted)" }}>{activePreset.sym} · {activePreset.name} · {activePreset.note}</p>
      </div>

      {/* Verdict Banner */}
      <div className="t2-card rounded-xl p-4 space-y-1">
        <div className="text-base sm:text-lg font-bold" style={{ color: "var(--strong)" }}>{headlineText}</div>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          ช่วงมูลค่า Bear ถึง Bull: <strong>{results.bear ? `${activePreset.ccy}${results.bear.total.toFixed(2)}` : "-"}</strong> ถึง <strong>{results.bull ? `${activePreset.ccy}${results.bull.total.toFixed(2)}` : "-"}</strong>
          {impliedReturn != null && ` • ถ้าปันผลโตตามกรณีฐาน ผู้ซื้อที่ราคานี้จะได้ผลตอบแทนราว ${impliedReturn.toFixed(1)}% ต่อปี`}
        </p>
      </div>

      {/* 3 Scenario Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(
          [
            { key: "bear", title: "Bear", sub: "กรณีแย่", color: "var(--neg)" },
            { key: "base", title: "Base", sub: "กรณีฐาน", color: "var(--teal)" },
            { key: "bull", title: "Bull", sub: "กรณีดี", color: "var(--pos)" },
          ] as const
        ).map((item) => {
          const v = results[item.key];
          const diff = v && price > 0 ? (v.total / price - 1) * 100 : null;
          const a = sc[item.key];
          return (
            <div key={item.key} className="t2-card rounded-xl p-4 space-y-3" style={{ borderTop: `3px solid ${item.color}` }}>
              <div className="flex justify-between items-baseline">
                <h3 className="text-sm font-bold">{item.title} <span className="text-xs font-normal" style={{ color: "var(--muted)" }}>{item.sub}</span></h3>
                {diff != null && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: diff >= 0 ? "var(--pos-soft)" : "var(--neg-soft)", color: diff >= 0 ? "var(--pos)" : "var(--neg)" }}>
                    {diff >= 0 ? "ถูกกว่า " : "แพงกว่า "}{Math.abs(diff).toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold font-mono" style={{ color: item.color }}>
                {v ? `${activePreset.ccy}${v.total.toFixed(2)}` : "–"}
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between"><span>ปันผลโต 5 ปีแรก (g1)</span><strong className="font-mono">{a.g1 > 0 ? "+" : ""}{a.g1.toFixed(1)}%</strong></div>
                  <input type="range" min={-5} max={12} step={0.5} value={a.g1} onChange={(e) => setSc({ ...sc, [item.key]: { ...a, g1: parseFloat(e.target.value) } })} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between"><span>ปันผลโตระยะยาว (g∞)</span><strong className="font-mono">{a.gt > 0 ? "+" : ""}{a.gt.toFixed(1)}%</strong></div>
                  <input type="range" min={0} max={5} step={0.5} value={a.gt} onChange={(e) => setSc({ ...sc, [item.key]: { ...a, gt: parseFloat(e.target.value) } })} className="w-full" />
                </div>
                <div>
                  <div className="flex justify-between"><span>ผลตอบแทนที่ต้องการ (k)</span><strong className="font-mono">{a.k.toFixed(1)}%</strong></div>
                  <input type="range" min={6} max={15} step={0.5} value={a.k} onChange={(e) => setSc({ ...sc, [item.key]: { ...a, k: parseFloat(e.target.value) } })} className="w-full" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PV vs Terminal Value Bar + Sensitivity 5x5 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 t2-card rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold">สัดส่วนมูลค่า (ปันผล 5 ปีแรก vs หลังปีที่ 5) เทียบราคาตลาด</h3>
          <div className="relative pt-6 space-y-3">
            {(["bear", "base", "bull"] as const).map((k) => {
              const v = results[k];
              const w = v ? Math.min(100, (v.total / maxBar) * 100) : 0;
              const pvW = v ? (v.pv / v.total) * 100 : 0;
              const col = k === "bear" ? "var(--neg)" : k === "bull" ? "var(--pos)" : "var(--teal)";
              return (
                <div key={k} className="grid grid-cols-[48px_1fr] items-center gap-2 text-xs">
                  <span className="font-bold uppercase">{k}</span>
                  <div className="relative h-6 rounded overflow-hidden" style={{ background: "var(--surface-2)" }}>
                    <div className="h-full flex" style={{ width: `${w}%` }}>
                      <div style={{ width: `${pvW}%`, background: col }} />
                      <div style={{ width: `${100 - pvW}%`, background: col, opacity: 0.42 }} />
                    </div>
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono font-bold text-[11px]">
                      {v ? `${activePreset.ccy}${v.total.toFixed(2)}` : "-"}
                    </span>
                  </div>
                </div>
              );
            })}
            {price > 0 && (
              <div className="pointer-events-none absolute top-0 bottom-0 left-[56px] right-0">
                <div className="absolute top-5 bottom-0 border-l-2 border-dashed" style={{ left: `${Math.min(96, (price / maxBar) * 100)}%`, borderColor: "var(--ink)" }} />
                <div className="absolute top-0 -translate-x-1/2 text-[11px] font-mono font-bold whitespace-nowrap" style={{ left: `${Math.min(85, Math.max(12, (price / maxBar) * 100))}%` }}>
                  ตลาด {activePreset.ccy}{price.toFixed(2)}
                </div>
              </div>
            )}
          </div>
          <p className="text-[11px]" style={{ color: "var(--muted)" }}>
            สีเข้ม = มูลค่าปัจจุบันของปันผล 5 ปีแรก • สีอ่อน = มูลค่าปัจจุบันของปันผลหลังปีที่ 5 (Terminal Value)
          </p>
        </div>

        <div className="lg:col-span-6 t2-card rounded-xl p-4 space-y-2 overflow-x-auto">
          <h3 className="text-sm font-bold">ตารางความอ่อนไหวกรณีฐาน (k ↓ · g ระยะยาว →)</h3>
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
          <p className="text-[11px]" style={{ color: "var(--muted)" }}>ช่องเขียว = มูลค่าสูงกว่าราคาตลาด • ช่องแดง = ต่ำกว่า • กรอบเข้ม = ใกล้กรณีฐานปัจจุบันที่สุด</p>
        </div>
      </div>
    </section>
  );
}
