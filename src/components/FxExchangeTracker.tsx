"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

export interface FxTransferRecord {
  id: string;
  date: string;
  direction: "deposit" | "withdraw"; // deposit: THB -> USD, withdraw: USD -> THB
  thbAmount: number; // บาทที่โอนออก (deposit) หรือ บาทที่ได้รับสุทธิ (withdraw)
  usdAmount: number; // USD ที่ได้รับ (deposit) หรือ USD ที่ถอน (withdraw)
  rate: number;      // เรทที่แลก (THB per 1 USD)
  feeThb: number;    // ค่าธรรมเนียม (บาท)
  note: string;
}

export const FX_TRANSFERS_KEY = "korn_fx_transfers_v1";

function getLocalDateStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function FxExchangeTracker({
  liveUsdThb,
}: {
  liveUsdThb: number;
}) {
  const [records, setRecords] = useState<FxTransferRecord[]>([]);
  const [direction, setDirection] = useState<"deposit" | "withdraw">("deposit");
  const [amountInput, setAmountInput] = useState("");
  const [rateInput, setRateInput] = useState(() => (liveUsdThb > 0 ? liveUsdThb.toFixed(2) : "34.00"));
  const [feeInput, setFeeInput] = useState("0");
  const [dateInput, setDateInput] = useState(getLocalDateStr());
  const [noteInput, setNoteInput] = useState("");
  const [syncToLedger, setSyncToLedger] = useState(true);
  const [simRate, setSimRate] = useState<number>(() => Number((liveUsdThb > 0 ? liveUsdThb : 34.2).toFixed(2)));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FX_TRANSFERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecords(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (liveUsdThb > 0 && !amountInput) {
      setRateInput(liveUsdThb.toFixed(2));
    }
  }, [liveUsdThb, amountInput]);

  function save(next: FxTransferRecord[]) {
    setRecords(next);
    try {
      localStorage.setItem(FX_TRANSFERS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  // Weighted-average FX cost & Realized / Unrealized FX P&L
  const stats = useMemo(() => {
    const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    let totalDepositedThb = 0;
    let totalDepositedUsd = 0;
    let totalWithdrawnThb = 0;
    let totalWithdrawnUsd = 0;
    let totalFeesThb = 0;

    let holdingUsd = 0;
    let holdingCostThb = 0;
    let realizedFxPlThb = 0;

    for (const r of sorted) {
      totalFeesThb += r.feeThb || 0;
      if (r.direction === "deposit") {
        totalDepositedThb += r.thbAmount;
        totalDepositedUsd += r.usdAmount;
        holdingUsd += r.usdAmount;
        holdingCostThb += r.thbAmount; // รวมค่าธรรมเนียมในต้นทุนบาทจริง
      } else {
        totalWithdrawnThb += r.thbAmount;
        totalWithdrawnUsd += r.usdAmount;
        const avgCostBefore = holdingUsd > 0 ? holdingCostThb / holdingUsd : r.rate;
        const costOfWithdrawnThb = r.usdAmount * avgCostBefore;
        realizedFxPlThb += r.thbAmount - costOfWithdrawnThb;
        holdingUsd = Math.max(0, holdingUsd - r.usdAmount);
        holdingCostThb = Math.max(0, holdingCostThb - costOfWithdrawnThb);
      }
    }

    const avgCostRate = holdingUsd > 0 ? holdingCostThb / holdingUsd : totalDepositedUsd > 0 ? totalDepositedThb / totalDepositedUsd : 0;
    const currentMarketValueThb = holdingUsd * liveUsdThb;
    const unrealizedFxPlThb = holdingUsd > 0 ? currentMarketValueThb - holdingCostThb : 0;
    const netFxPlThb = realizedFxPlThb + unrealizedFxPlThb;
    const netFxPlPct = totalDepositedThb > 0 ? (netFxPlThb / totalDepositedThb) * 100 : 0;

    return {
      totalDepositedThb,
      totalDepositedUsd,
      totalWithdrawnThb,
      totalWithdrawnUsd,
      totalFeesThb,
      holdingUsd,
      holdingCostThb,
      avgCostRate,
      currentMarketValueThb,
      unrealizedFxPlThb,
      realizedFxPlThb,
      netFxPlThb,
      netFxPlPct,
    };
  }, [records, liveUsdThb]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amountInput);
    const rate = parseFloat(rateInput);
    const fee = parseFloat(feeInput) || 0;
    if (isNaN(amt) || amt <= 0 || isNaN(rate) || rate <= 0) return;

    let thbAmount = 0;
    let usdAmount = 0;
    if (direction === "deposit") {
      // ผู้ใช้กรอกจำนวนบาทที่โอนไปแลก USD
      thbAmount = amt;
      usdAmount = Math.max(0, amt - fee) / rate;
    } else {
      // ผู้ใช้กรอกจำนวน USD ที่ถอนกลับมาเป็นบาท
      usdAmount = amt;
      thbAmount = Math.max(0, amt * rate - fee);
    }

    const rec: FxTransferRecord = {
      id: `fx_${Date.now()}`,
      date: dateInput || getLocalDateStr(),
      direction,
      thbAmount: Math.round(thbAmount * 100) / 100,
      usdAmount: Math.round(usdAmount * 100) / 100,
      rate,
      feeThb: fee,
      note: noteInput.trim(),
    };
    save([rec, ...records]);
    if (syncToLedger) {
      try {
        const rawL = localStorage.getItem("korn_personal_ledger_v10");
        const prevL = rawL ? JSON.parse(rawL) : [];
        const ledgerItem = {
          id: `fx_ledger_${rec.id}`,
          date: rec.date,
          type: direction === "deposit" ? "expense" : "income",
          amount: rec.thbAmount,
          title:
            direction === "deposit"
              ? `ฝากแลก USD ($${rec.usdAmount.toFixed(2)} @ ฿${rec.rate.toFixed(2)})`
              : `ถอนแลก USD → THB ($${rec.usdAmount.toFixed(2)} @ ฿${rec.rate.toFixed(2)})`,
          category: "ลงทุน/ออม",
          bank: "โอน",
          note: rec.note || "เชื่อมอัตโนมัติจากหน้าประวัติค่าเงิน FX",
        };
        const nextL = Array.isArray(prevL) ? [ledgerItem, ...prevL] : [ledgerItem];
        localStorage.setItem("korn_personal_ledger_v10", JSON.stringify(nextL));
        window.dispatchEvent(new Event("korn-data-updated"));
      } catch {}
    }
    setAmountInput("");
    setFeeInput("0");
    setNoteInput("");
    try {
      window.dispatchEvent(
        new CustomEvent("korn-toast", {
          detail: {
            text:
              direction === "deposit"
                ? `บันทึกแลก ฿${rec.thbAmount.toLocaleString()} → $${rec.usdAmount.toFixed(2)} (เรท ${rate})${syncToLedger ? " + ลงรายจ่ายแล้ว" : ""}`
                : `บันทึกถอน $${rec.usdAmount.toFixed(2)} → ฿${rec.thbAmount.toLocaleString()} (เรท ${rate})${syncToLedger ? " + ลงรายรับแล้ว" : ""}`,
            tone: "pos",
          },
        })
      );
    } catch {}
  }

  function handleDelete(id: string) {
    save(records.filter((x) => x.id !== id));
    try {
      const rawL = localStorage.getItem("korn_personal_ledger_v10");
      if (rawL) {
        const prevL = JSON.parse(rawL);
        if (Array.isArray(prevL)) {
          const nextL = prevL.filter((e: { id?: string }) => e.id !== `fx_ledger_${id}`);
          if (nextL.length !== prevL.length) {
            localStorage.setItem("korn_personal_ledger_v10", JSON.stringify(nextL));
            window.dispatchEvent(new Event("korn-data-updated"));
          }
        }
      }
    } catch {}
  }

  return (
    <div className="space-y-4">
      {/* Theme-Native Minimal FX P&L Summary */}
      <div
        className="t2-card rounded-2xl p-3.5 sm:p-4 border space-y-3"
        style={{ background: "var(--surface)", borderColor: "var(--border)", boxShadow: "var(--card-shadow)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold tracking-tight flex items-center gap-1.5" style={{ color: "var(--strong)" }}>
              <ArrowLeftRight className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
              กำไร / ขาดทุนจากอัตราแลกเปลี่ยน (THB ↔ USD)
            </h3>
          </div>
          <span
            className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums border"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--teal-ink)" }}
          >
            เรทสด ฿{liveUsdThb.toFixed(2)} / $1
          </span>
        </div>

        {/* 4 Clean Borderless/Subtle FX KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
          <div className="rounded-xl p-2.5" style={{ background: "var(--surface-2)" }}>
            <div className="text-[10px]" style={{ color: "var(--muted)" }}>ต้นทุนเรทเฉลี่ย</div>
            <div className="text-base font-bold font-mono tabular-nums mt-0.5" style={{ color: "var(--strong)" }}>
              {stats.avgCostRate > 0 ? `฿${stats.avgCostRate.toFixed(2)}` : "—"}
            </div>
            <div className="text-[10px] truncate" style={{ color: "var(--muted)" }}>
              {stats.avgCostRate > 0
                ? liveUsdThb >= stats.avgCostRate
                  ? `สูงกว่า +฿${(liveUsdThb - stats.avgCostRate).toFixed(2)}`
                  : `ต่ำกว่า -฿${(stats.avgCostRate - liveUsdThb).toFixed(2)}`
                : "ยังไม่มีประวัติ"}
            </div>
          </div>

          <div className="rounded-xl p-2.5" style={{ background: "var(--surface-2)" }}>
            <div className="text-[10px]" style={{ color: "var(--muted)" }}>ยอด USD คงเหลือ</div>
            <div className="text-base font-bold font-mono tabular-nums mt-0.5" style={{ color: "var(--teal-ink)" }}>
              ${stats.holdingUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[10px] font-mono tabular-nums truncate" style={{ color: "var(--muted)" }}>
              ≈ ฿{Math.round(stats.currentMarketValueThb).toLocaleString("th-TH")}
            </div>
          </div>

          <div className="rounded-xl p-2.5" style={{ background: "var(--surface-2)" }}>
            <div className="text-[10px]" style={{ color: "var(--muted)" }}>ยังไม่ถอน (Unrealized)</div>
            <div
              className="text-base font-bold font-mono tabular-nums mt-0.5"
              style={{ color: stats.unrealizedFxPlThb >= 0 ? "var(--pos)" : "var(--neg)" }}
            >
              {stats.unrealizedFxPlThb >= 0 ? "+" : "-"}฿{Math.abs(Math.round(stats.unrealizedFxPlThb)).toLocaleString("th-TH")}
            </div>
            <div className="text-[10px]" style={{ color: "var(--muted)" }}>FX P&amp;L</div>
          </div>

          <div className="rounded-xl p-2.5" style={{ background: "var(--surface-2)" }}>
            <div className="text-[10px]" style={{ color: "var(--muted)" }}>ถอนจริงแล้ว (Realized)</div>
            <div
              className="text-base font-bold font-mono tabular-nums mt-0.5"
              style={{ color: stats.realizedFxPlThb >= 0 ? "var(--pos)" : "var(--neg)" }}
            >
              {stats.realizedFxPlThb >= 0 ? "+" : "-"}฿{Math.abs(Math.round(stats.realizedFxPlThb)).toLocaleString("th-TH")}
            </div>
            <div className="text-[10px]" style={{ color: "var(--muted)" }}>FX P&amp;L</div>
          </div>
        </div>

        {/* Interactive FX What-If Rate Simulator Slider (@renproton style) */}
        <div className="pt-2.5 border-t space-y-2 text-xs" style={{ borderColor: "var(--border)" }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold" style={{ color: "var(--strong)" }}>
              จำลองเรทถอน/แลก (What-If Rate)
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold tabular-nums px-2 py-0.5 rounded-full text-[11px]" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                ฿{simRate.toFixed(2)} / $1
              </span>
              {[
                { label: "32.0", val: 32 },
                { label: "เรทสด", val: Number(liveUsdThb.toFixed(2)) },
                { label: "36.0", val: 36 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setSimRate(p.val)}
                  className="px-2 py-0.5 rounded-full border text-[10px] font-semibold transition active:scale-95"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min={30}
            max={38}
            step={0.1}
            value={simRate}
            onChange={(e) => setSimRate(Number(e.target.value))}
            className="w-full cursor-pointer accent-[var(--teal)]"
          />
          {(() => {
            const simUsd = stats.holdingUsd > 0 ? stats.holdingUsd : 1000;
            const baseRate = stats.avgCostRate > 0 ? stats.avgCostRate : liveUsdThb;
            const simPl = (simRate - baseRate) * simUsd;
            return (
              <div className="flex items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
                <span style={{ color: "var(--muted)" }}>
                  {stats.holdingUsd > 0
                    ? `หากถอน $${simUsd.toFixed(0)} ที่ ฿${simRate.toFixed(2)}:`
                    : `ตัวอย่างพอร์ต $1,000 ที่ ฿${simRate.toFixed(2)} (เทียบเรทสด):`}
                </span>
                <span className="font-mono font-bold tabular-nums shrink-0" style={{ color: simPl >= 0 ? "var(--pos)" : "var(--neg)" }}>
                  {simPl >= 0 ? "+" : "-"}฿{Math.abs(Math.round(simPl)).toLocaleString("th-TH")}
                </span>
              </div>
            );
          })()}
        </div>

        {/* Clear Plain-Thai Verdict */}
        {records.length > 0 && (
          <div
            className="rounded-xl px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-xs font-semibold border"
            style={{
              background: stats.netFxPlThb >= 0 ? "var(--pos-soft)" : "var(--neg-soft)",
              borderColor: "var(--border)",
              color: stats.netFxPlThb >= 0 ? "var(--pos)" : "var(--neg)",
            }}
          >
            <div className="flex items-center gap-1.5">
              {stats.netFxPlThb >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <TrendingDown className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>
                สรุปสุทธิเรื่องค่าเงิน: ตอนนี้คุณ
                {stats.netFxPlThb >= 0 ? " กำไรจากค่าเงิน " : " ขาดทุนจากค่าเงินอยู่ "}
                <strong className="font-mono text-sm">
                  {stats.netFxPlThb >= 0 ? "+" : "-"}฿{Math.abs(Math.round(stats.netFxPlThb)).toLocaleString("th-TH")} ({stats.netFxPlPct >= 0 ? "+" : ""}{stats.netFxPlPct.toFixed(2)}%)
                </strong>
                {stats.totalFeesThb > 0 ? ` (รวมค่าธรรมเนียมแล้ว ฿${stats.totalFeesThb.toLocaleString()})` : ""}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Form + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Log Deposit / Withdraw */}
        <form onSubmit={handleAdd} className="lg:col-span-5 t2-card rounded-3xl p-4 border space-y-3 text-xs" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="font-extrabold text-sm" style={{ color: "var(--strong)" }}>
            บันทึกการฝาก / แปลงค่าเงิน / ถอนใช้
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl" style={{ background: "var(--surface-2)" }}>
            <button
              type="button"
              onClick={() => setDirection("deposit")}
              className="py-2 rounded-xl font-extrabold flex items-center justify-center gap-1.5 transition"
              style={direction === "deposit" ? { background: "var(--teal)", color: "var(--on-teal)" } : { color: "var(--muted)" }}
            >
              <ArrowUpRight className="w-3.5 h-3.5" /> ฝากเงิน (THB → USD)
            </button>
            <button
              type="button"
              onClick={() => setDirection("withdraw")}
              className="py-2 rounded-xl font-extrabold flex items-center justify-center gap-1.5 transition"
              style={direction === "withdraw" ? { background: "#d97706", color: "#fff" } : { color: "var(--muted)" }}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" /> ถอนใช้ (USD → THB)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold" style={{ color: "var(--muted)" }}>
                {direction === "deposit" ? "จำนวนเงินบาทที่โอน (฿)" : "จำนวนดอลลาร์ที่ถอน ($)"}
              </span>
              <input
                type="number"
                step="any"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={direction === "deposit" ? "เช่น 10000" : "เช่น 200"}
                className="w-full px-3 py-2 rounded-xl border font-mono font-bold"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold" style={{ color: "var(--muted)" }}>เรทที่ได้ (฿ / $1)</span>
              <input
                type="number"
                step="0.01"
                required
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border font-mono font-bold"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold" style={{ color: "var(--muted)" }}>ค่าธรรมเนียม (฿)</span>
              <input
                type="number"
                step="any"
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold" style={{ color: "var(--muted)" }}>วันที่ทำรายการ</span>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </label>
          </div>

          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="หมายเหตุ เช่น แลกผ่าน Dime / InnovestX / โอนเข้าพอร์ตสหรัฐฯ"
            className="w-full px-3 py-2 rounded-xl border"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          />

          <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer select-none" style={{ color: "var(--ink)" }}>
            <input
              type="checkbox"
              checked={syncToLedger}
              onChange={(e) => setSyncToLedger(e.target.checked)}
              className="rounded accent-[var(--teal)]"
            />
            <span>เชื่อมลงบัญชีรายรับ–รายจ่ายอัตโนมัติ (ฝาก = รายจ่าย / ถอน = รายรับ)</span>
          </label>

          <button
            type="submit"
            className="w-full py-2.5 rounded-2xl font-extrabold flex items-center justify-center gap-1.5 transition active:scale-95"
            style={{ background: "var(--teal)", color: "var(--on-teal)" }}
          >
            <Plus className="w-4 h-4" /> บันทึกประวัติค่าเงิน
          </button>
        </form>

        {/* Right: History List */}
        <div className="lg:col-span-7 t2-card rounded-3xl p-4 border space-y-2.5 text-xs" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-sm" style={{ color: "var(--strong)" }}>
              ประวัติการแลก &amp; ถอนเงิน ({records.length} รายการ)
            </span>
          </div>

          {records.length === 0 ? (
            <div className="py-8 text-center space-y-1.5" style={{ color: "var(--muted)" }}>
              <div className="font-bold">ยังไม่มีประวัติการฝาก/แลกเงิน THB ↔ USD</div>
              <div>ลองกรอกยอดที่เคยแลกเข้าพอร์ตหุ้นต่างประเทศในแบบฟอร์ม แล้วระบบจะคำนวณให้ทันทีว่าตอนนี้กำไรหรือขาดทุนค่าเงินอยู่กี่บาท!</div>
            </div>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {records.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-2xl border flex items-center justify-between gap-2"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                        style={
                          r.direction === "deposit"
                            ? { background: "var(--teal-soft)", color: "var(--teal-ink)" }
                            : { background: "var(--amber-soft)", color: "var(--amber)" }
                        }
                      >
                        {r.direction === "deposit" ? "ฝาก THB → USD" : "ถอน USD → THB"}
                      </span>
                      <span className="font-mono font-extrabold" style={{ color: "var(--strong)" }}>
                        {r.direction === "deposit"
                          ? `฿${r.thbAmount.toLocaleString()} → $${r.usdAmount.toFixed(2)}`
                          : `$${r.usdAmount.toFixed(2)} → ฿${r.thbAmount.toLocaleString()}`}
                      </span>
                    </div>
                    <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>
                      {r.date} · เรท <strong className="font-mono">฿{r.rate.toFixed(2)}</strong>
                      {r.feeThb > 0 ? ` · ค่าธรรมเนียม ฿${r.feeThb}` : ""}
                      {r.note ? ` · ${r.note}` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="p-1.5 rounded-xl hover:bg-rose-500/15 text-rose-500 shrink-0"
                    title="ลบรายการ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
