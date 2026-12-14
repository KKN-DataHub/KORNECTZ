"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bell, CalendarClock, CheckCircle2, Plus, Target, Trash2 } from "lucide-react";
import { loadMultiAssetsTotalThb } from "@/components/MultiAssetPanel";

export interface SavingGoal {
  id: string;
  name: string;
  targetThb: number;
  savedThb: number;
  deadline?: string;
}

export interface RecurringBill {
  id: string;
  name: string;
  amountThb: number;
  dayOfMonth: number; // 1-31
  category: string;
  paidMonth?: string; // YYYY-MM
}

export const GOALS_BILLS_KEY = "korn_goals_bills_v1";

export default function GoalsCalendarPanel() {
  const [goals, setGoals] = useState<SavingGoal[]>([]);
  const [bills, setBills] = useState<RecurringBill[]>([]);
  const [maturities, setMaturities] = useState<Array<{ name: string; date: string; amount: number }>>([]);

  const [goalForm, setGoalForm] = useState({ name: "", targetThb: "", savedThb: "", deadline: "" });
  const [billForm, setBillForm] = useState({ name: "", amountThb: "", dayOfMonth: "25", category: "บิลประจำ" });

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  function loadLocal() {
    try {
      const raw = localStorage.getItem(GOALS_BILLS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (Array.isArray(p?.goals)) setGoals(p.goals);
        if (Array.isArray(p?.bills)) setBills(p.bills);
      }
      const { items } = loadMultiAssetsTotalThb();
      setMaturities(
        items
          .filter((x) => x.maturityDate)
          .map((x) => ({ name: x.name, date: x.maturityDate || "", amount: x.manualValueThb || x.costThb }))
          .sort((a, b) => a.date.localeCompare(b.date))
      );
    } catch {}
  }

  useEffect(() => {
    loadLocal();
    window.addEventListener("korn-data-updated", loadLocal);
    return () => window.removeEventListener("korn-data-updated", loadLocal);
  }, []);

  function persist(nextGoals: SavingGoal[], nextBills: RecurringBill[]) {
    setGoals(nextGoals);
    setBills(nextBills);
    try {
      localStorage.setItem(GOALS_BILLS_KEY, JSON.stringify({ goals: nextGoals, bills: nextBills }));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const target = parseFloat(goalForm.targetThb);
    if (!goalForm.name.trim() || isNaN(target) || target <= 0) return;
    const g: SavingGoal = {
      id: `gl_${Date.now()}`,
      name: goalForm.name.trim(),
      targetThb: target,
      savedThb: parseFloat(goalForm.savedThb) || 0,
      deadline: goalForm.deadline || undefined,
    };
    persist([g, ...goals], bills);
    setGoalForm({ name: "", targetThb: "", savedThb: "", deadline: "" });
    try {
      window.dispatchEvent(new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: `ตั้งเป้า "${g.name}" แล้ว สู้ ๆ!` } }));
    } catch {}
  }

  function addBill(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(billForm.amountThb);
    const day = Math.min(31, Math.max(1, parseInt(billForm.dayOfMonth, 10) || 1));
    if (!billForm.name.trim() || isNaN(amt) || amt <= 0) return;
    const b: RecurringBill = {
      id: `bl_${Date.now()}`,
      name: billForm.name.trim(),
      amountThb: amt,
      dayOfMonth: day,
      category: billForm.category,
    };
    persist(goals, [b, ...bills].sort((a, b2) => a.dayOfMonth - b2.dayOfMonth));
    setBillForm({ name: "", amountThb: "", dayOfMonth: "25", category: "บิลประจำ" });
  }

  const totalMonthlyBills = useMemo(() => bills.reduce((s, b) => s + b.amountThb, 0), [bills]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
      {/* Left: Saving Goals */}
      <div className="lg:col-span-6 t2-card rounded-2xl p-3.5 sm:p-4 border space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <Target className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> เป้าหมายการเงิน &amp; DCA ({goals.length})
          </h3>
        </div>

        <form onSubmit={addGoal} className="grid grid-cols-2 gap-2 p-3 rounded-2xl border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
          <input
            required
            value={goalForm.name}
            onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
            placeholder="ชื่อเป้า เช่น เงินเก็บซื้อหุ้น / ท่องเที่ยว"
            className="col-span-2 px-3 py-2 rounded-xl border"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
          <input
            type="number"
            required
            value={goalForm.targetThb}
            onChange={(e) => setGoalForm({ ...goalForm, targetThb: e.target.value })}
            placeholder="เป้าหมาย (฿)"
            className="px-3 py-2 rounded-xl border font-mono"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
          <input
            type="number"
            value={goalForm.savedThb}
            onChange={(e) => setGoalForm({ ...goalForm, savedThb: e.target.value })}
            placeholder="เก็บได้แล้ว (฿)"
            className="px-3 py-2 rounded-xl border font-mono"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
          <button
            type="submit"
            className="t2-spring-btn col-span-2 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5"
            style={{ background: "var(--teal)", color: "var(--on-teal)" }}
          >
            <Plus className="w-3.5 h-3.5" /> เพิ่มเป้าหมาย
          </button>
        </form>

        {goals.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed text-center" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
            ยังไม่มีเป้าหมายการเงิน ลองตั้งเป้าหมายแรกให้น้องคอร์นนี่ช่วยเชียร์ได้เลย!
          </div>
        ) : (
          <div className="space-y-2.5">
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.savedThb / Math.max(1, g.targetThb)) * 100));
              return (
                <div key={g.id} className="p-3 rounded-2xl border flex items-center gap-3" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                  {/* Circular Progress Dial (@renproton Motion style) */}
                  <div className="relative w-12 h-12 shrink-0">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      <circle cx="50" cy="50" r="38" fill="none" stroke="var(--border)" strokeWidth="10" />
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke={pct >= 100 ? "var(--pos)" : "var(--teal)"}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray="238.76"
                        strokeDashoffset={238.76 * (1 - Math.min(100, pct) / 100)}
                        style={{ transition: "stroke-dashoffset 0.55s cubic-bezier(0.22,1,0.36,1)" }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold tabular-nums" style={{ color: pct >= 100 ? "var(--pos)" : "var(--teal-ink)" }}>
                      {pct}%
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate" style={{ color: "var(--strong)" }}>{g.name}</span>
                      <button
                        type="button"
                        onClick={() => persist(goals.filter((x) => x.id !== g.id), bills)}
                        aria-label={`ลบเป้า ${g.name}`}
                        className="opacity-60 hover:opacity-100 shrink-0"
                        style={{ color: "var(--neg)" }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="font-mono text-[10.5px] tabular-nums" style={{ color: "var(--muted)" }}>
                      ฿{g.savedThb.toLocaleString()} / ฿{g.targetThb.toLocaleString()}
                    </div>
                    {/* 1-Tap Quick Top-Up Pills */}
                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      {[500, 1000].map((inc) => (
                        <button
                          key={inc}
                          type="button"
                          onClick={() => {
                            persist(goals.map((x) => (x.id === g.id ? { ...x, savedThb: x.savedThb + inc } : x)), bills);
                            window.dispatchEvent(new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: `เติม +฿${inc.toLocaleString()} เข้าเป้า "${g.name}" แล้ว!` } }));
                          }}
                          className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold transition active:scale-95 hover:border-[var(--teal)]"
                          style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--teal-ink)" }}
                        >
                          +฿{inc.toLocaleString()}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const add = Number(window.prompt(`เติมเงินเข้าเป้า "${g.name}" (บาท):`, "5000") || 0);
                          if (add > 0) {
                            persist(goals.map((x) => (x.id === g.id ? { ...x, savedThb: x.savedThb + add } : x)), bills);
                            window.dispatchEvent(new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: `เติม +฿${add.toLocaleString()} เข้าเป้าแล้ว!` } }));
                          }
                        }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold underline"
                        style={{ color: "var(--muted)" }}
                      >
                        กำหนดเอง
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Recurring Bill Calendar & Asset Maturities */}
      <div className="lg:col-span-6 t2-card rounded-2xl p-3.5 sm:p-4 border space-y-3" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4" style={{ color: "var(--amber)" }} /> ปฏิทินบิลประจำ &amp; วันครบกำหนด
          </h3>
          <span className="font-mono font-bold text-[11px] px-2.5 py-0.5 rounded-full" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
            รวม ฿{totalMonthlyBills.toLocaleString()}/ด.
          </span>
        </div>

        {/* Interactive 7-Day Date-Pill Strip (@renproton shadcn/ui style) */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 7 }).map((_, offset) => {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
            const dayNum = d.getDate();
            const weekday = d.toLocaleDateString("th-TH", { weekday: "short" });
            const hasBill = bills.some((b) => b.dayOfMonth === dayNum);
            const isToday = offset === 0;
            return (
              <button
                key={offset}
                type="button"
                onClick={() => setBillForm((f) => ({ ...f, dayOfMonth: String(dayNum) }))}
                className="py-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition active:scale-95"
                style={
                  isToday
                    ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                    : { background: "var(--surface-2)", color: "var(--ink)", borderColor: hasBill ? "var(--amber)" : "var(--border)" }
                }
              >
                <span className="text-[9px] opacity-80">{weekday}</span>
                <span className="text-xs font-mono font-bold leading-none">{dayNum}</span>
                <span
                  className="w-1.5 h-1.5 rounded-full mt-0.5"
                  style={{ background: hasBill ? (isToday ? "#ffffff" : "var(--amber)") : "transparent" }}
                />
              </button>
            );
          })}
        </div>

        <form onSubmit={addBill} className="grid grid-cols-3 gap-2 p-3 rounded-2xl border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
          <input
            required
            value={billForm.name}
            onChange={(e) => setBillForm({ ...billForm, name: e.target.value })}
            placeholder="ชื่อบิล เช่น ค่าไฟ / ประกัน / เน็ต"
            className="col-span-3 px-3 py-2 rounded-xl border"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
          <input
            type="number"
            required
            value={billForm.amountThb}
            onChange={(e) => setBillForm({ ...billForm, amountThb: e.target.value })}
            placeholder="ยอด (฿)"
            className="col-span-2 px-3 py-2 rounded-xl border font-mono"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
          <input
            type="number"
            min={1}
            max={31}
            value={billForm.dayOfMonth}
            onChange={(e) => setBillForm({ ...billForm, dayOfMonth: e.target.value })}
            placeholder="วันที่ (1-31)"
            className="px-3 py-2 rounded-xl border font-mono"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
          <button
            type="submit"
            className="t2-spring-btn col-span-3 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5"
            style={{ background: "var(--teal)", color: "var(--on-teal)" }}
          >
            <Bell className="w-3.5 h-3.5" /> เพิ่มเตือนบิลประจำเดือน
          </button>
        </form>

        <div className="space-y-2">
          {bills.map((b) => {
            const isPaid = b.paidMonth === currentMonth;
            return (
              <div key={b.id} className="p-3 rounded-2xl border flex items-center justify-between gap-2" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl font-mono font-extrabold flex flex-col items-center justify-center shrink-0 text-[10px]" style={{ background: isPaid ? "var(--pos-soft)" : "var(--amber-soft)", color: isPaid ? "var(--pos)" : "var(--amber)" }}>
                    <span>วันที่</span>
                    <span className="text-xs leading-none">{b.dayOfMonth}</span>
                  </span>
                  <div className="min-w-0">
                    <div className={`font-bold truncate ${isPaid ? "line-through opacity-60" : ""}`}>{b.name}</div>
                    <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>฿{b.amountThb.toLocaleString()} / เดือน</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      persist(
                        goals,
                        bills.map((x) => (x.id === b.id ? { ...x, paidMonth: isPaid ? undefined : currentMonth } : x))
                      )
                    }
                    className="t2-spring-btn px-2.5 py-1 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1"
                    style={isPaid ? { background: "var(--pos)", color: "#fff" } : { background: "var(--surface)", color: "var(--ink)" }}
                  >
                    <CheckCircle2 className="w-3 h-3" /> {isPaid ? "จ่ายแล้ว" : "ติ๊กจ่าย"}
                  </button>
                  <button
                    type="button"
                    onClick={() => persist(goals, bills.filter((x) => x.id !== b.id))}
                    aria-label={`ลบบิล ${b.name}`}
                    className="p-1 opacity-70 hover:opacity-100"
                    style={{ color: "var(--neg)" }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {maturities.length > 0 && (
          <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--border)" }}>
            <div className="font-bold text-[11px]" style={{ color: "var(--teal-ink)" }}>
              📅 วันครบกำหนดสลาก / ตราสารหนี้ (ดึงอัตโนมัติจากสินทรัพย์ทั้งหมด)
            </div>
            {maturities.map((m, i) => (
              <div key={i} className="p-2.5 rounded-xl flex justify-between items-center text-[11px]" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                <span className="font-bold truncate">{m.name}</span>
                <span className="font-mono shrink-0">{m.date} · ฿{m.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
