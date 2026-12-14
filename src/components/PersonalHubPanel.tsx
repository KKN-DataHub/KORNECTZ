"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Camera,
  ClipboardPaste,
  Cpu,
  Download,
  HeartPulse,
  Plus,
  Receipt,
  RotateCw,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import CornNectMascot from "@/components/CornNectMascot";
import GoalsCalendarPanel from "@/components/GoalsCalendarPanel";
import { CreditCard, Target } from "lucide-react";

const PAYMENT_METHODS = ["เงินสด", "โอน", "บัตรเครดิต", "บัตรเดบิต", "สินเชื่อ"] as const;

export interface LedgerEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: "expense" | "income";
  amount: number;
  title: string;
  category: string;
  bank: string;
  note: string;
}

const CATEGORIES = [
  "อาหาร/เครื่องดื่ม",
  "เดินทาง/น้ำมัน",
  "ช้อปปิ้ง",
  "บิล/ค่าบริการ",
  "ลงทุน/ออม",
  "สุขภาพ",
  "เงินเดือน/รายได้",
  "อื่นๆ",
];

const LEDGER_KEY = "korn_personal_ledger_v10";
const HUB_KEY = "korn_hub_quick_v7";

function getLocalDateStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getLocalMonthStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function PersonalHubPanel({
  stockValueThb,
  userGeminiKey,
  ownerSecret,
  onRequireConnect,
}: {
  stockValueThb: number;
  liveUsdThb?: number;
  userGeminiKey: string;
  ownerSecret: string;
  onRequireConnect: (reason: string) => void;
}) {
  const [subTab, setSubTab] = useState<"ledger" | "goals" | "wealth">("ledger");

  // Ledger state (clean empty default — 100% private per device)
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [monthFilter, setMonthFilter] = useState<string>(() => getLocalMonthStr());
  const [payFilter, setPayFilter] = useState<string>("ทั้งหมด");
  const [scanning, setScanning] = useState(false);
  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [bannerCollapsed, setBannerCollapsed] = useState(true);
  const [selectedSpendCat, setSelectedSpendCat] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [whatIfAdd, setWhatIfAdd] = useState(0);
  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<LedgerEntry | null>(null);

  const [txForm, setTxForm] = useState({
    type: "expense" as "expense" | "income",
    amount: "",
    date: getLocalDateStr(),
    title: "",
    category: "อาหาร/เครื่องดื่ม",
    bank: "โอน",
    note: "",
  });

  // Net worth state
  const [cash, setCash] = useState(0);
  const [otherAssets, setOtherAssets] = useState(0);
  const [debt, setDebt] = useState(0);
  const [monthlyExpManual, setMonthlyExpManual] = useState(25000);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const load = () => {
    try {
      const savedLedger = localStorage.getItem(LEDGER_KEY);
      if (savedLedger) {
        const parsed = JSON.parse(savedLedger);
        if (Array.isArray(parsed)) setEntries(parsed);
      }
      const savedHub = localStorage.getItem(HUB_KEY);
      if (savedHub) {
        const p = JSON.parse(savedHub);
        if (typeof p.cash === "number") setCash(p.cash);
        if (typeof p.otherAssets === "number") setOtherAssets(p.otherAssets);
        if (typeof p.debt === "number") setDebt(p.debt);
        if (typeof p.monthlyExp === "number") setMonthlyExpManual(p.monthlyExp);
      }
    } catch {}
    };
    load();
    window.addEventListener("korn-data-updated", load);
    return () => window.removeEventListener("korn-data-updated", load);
  }, []);

  function saveEntries(next: LedgerEntry[]) {
    setEntries(next);
    try {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  function updateWealth(next: { cash?: number; otherAssets?: number; debt?: number; monthlyExp?: number }) {
    const c = next.cash ?? cash;
    const o = next.otherAssets ?? otherAssets;
    const d = next.debt ?? debt;
    const m = next.monthlyExp ?? monthlyExpManual;
    setCash(c); setOtherAssets(o); setDebt(d); setMonthlyExpManual(m);
    try {
      localStorage.setItem(HUB_KEY, JSON.stringify({ cash: c, otherAssets: o, debt: d, monthlyExp: m }));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  async function processSlipImage(file: File) {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      setSlipPreview(dataUrl);

      if (!userGeminiKey.trim() && !ownerSecret.trim()) {
        setScanMsg("อัปโหลดรูปสลิปแล้ว — เชื่อม Gemini API Key ฟรีเพื่อให้ AI อ่านยอดให้อัตโนมัติ หรือกรอกยอดด้านล่างได้เลย");
        onRequireConnect("หากต้องการให้ AI อ่านสลิปโอนเงินให้อัตโนมัติ กรุณาเชื่อม Gemini API Key ฟรีของคุณเองก่อน (หรือกรอกรายการด้วยตัวเองได้ทันที)");
        return;
      }

      setScanning(true);
      setScanMsg("กำลังให้ AI อ่านข้อมูลจากสลิป...");
      try {
        const res = await fetch("/api/parse-slip", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(userGeminiKey.trim() ? { "x-user-gemini-key": userGeminiKey.trim() } : {}),
            ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
          },
          body: JSON.stringify({ imageBase64: dataUrl, mimeType: file.type || "image/jpeg" }),
        });
        const json = await res.json();
        if (json.requireConnect) {
          onRequireConnect(json.error);
          setScanMsg(json.error);
        } else if (!json.ok) {
          setScanMsg(json.error || "อ่านสลิปไม่สำเร็จ กรุณากรอกเอง");
        } else {
          const d = json.data;
          setTxForm({
            type: d.type === "income" ? "income" : "expense",
            amount: d.amount ? String(d.amount) : "",
            date: d.date || getLocalDateStr(),
            title: d.title || "",
            category: CATEGORIES.includes(d.category) ? d.category : "อื่นๆ",
            bank: d.bank || "สลิปโอนเงิน",
            note: d.note || "",
          });
          setScanMsg(`อ่านสลิปสำเร็จ (${d.bank}) — ตรวจสอบยอดแล้วกด "บันทึกรายการ" ได้เลยครับ`);
        }
      } catch (e) {
        setScanMsg(`เกิดข้อผิดพลาดในการอ่านสลิป: ${String(e)}`);
      } finally {
        setScanning(false);
      }
    };
    reader.readAsDataURL(file);
  }

  function handlePasteSlip(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          processSlipImage(file);
          return;
        }
      }
    }
  }

  function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(txForm.amount);
    if (isNaN(amount) || amount <= 0) return;
    const item: LedgerEntry = {
      id: `tx_${Date.now()}`,
      date: txForm.date || getLocalDateStr(),
      type: txForm.type,
      amount,
      title: txForm.title.trim() || txForm.category,
      category: txForm.category,
      bank: txForm.bank.trim() || "เงินสด/โอน",
      note: txForm.note.trim(),
    };
    saveEntries([item, ...entries]);
    setTxForm({
      ...txForm,
      amount: "",
      title: "",
      note: "",
    });
    setSlipPreview(null);
    setScanMsg("บันทึกรายการเรียบร้อยแล้ว!");
    setJustSaved(true);
    setLastReceipt(item);
    setTimeout(() => setJustSaved(false), 1600);
    try { window.dispatchEvent(new CustomEvent("korn-toast", { detail: { text: `บันทึก "${item.title}" (฿${amount.toLocaleString()}) แล้ว`, tone: "pos" } })); } catch {}
  }

  function handleDeleteTx(id: string) {
    const tx = entries.find((x) => x.id === id);
    if (!tx) return;
    if (!window.confirm(`ลบรายการ "${tx.title}" ฿${tx.amount.toLocaleString()} วันที่ ${tx.date} ใช่ไหม?\nลบแล้วกู้คืนในเครื่องไม่ได้`)) return;
    saveEntries(entries.filter((x) => x.id !== id));
    try { window.dispatchEvent(new CustomEvent("korn-toast", { detail: { text: "ลบรายการเรียบร้อยแล้ว", tone: "info" } })); } catch {}
  }

  function exportCsv() {
    if (monthEntries.length === 0) return;
    const header = "Date,Type,Category,Title,Amount,Bank,Note\n";
    const rows = monthEntries
      .map((x) => `${x.date},${x.type},"${x.category}","${x.title.replace(/"/g, '""')}",${x.amount},"${x.bank.replace(/"/g, '""')}","${x.note.replace(/"/g, '""')}"`)
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kornectz-ledger-${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    try { window.dispatchEvent(new CustomEvent("korn-toast", { detail: { text: `ดาวน์โหลด CSV เดือน ${monthFilter} แล้ว`, tone: "pos" } })); } catch {}
  }

  const monthEntries = useMemo(
    () => entries.filter((x) => !monthFilter || x.date.startsWith(monthFilter)),
    [entries, monthFilter]
  );

  const monthStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCat: Record<string, number> = {};
    monthEntries.forEach((x) => {
      if (x.type === "income") income += x.amount;
      else {
        expense += x.amount;
        byCat[x.category] = (byCat[x.category] || 0) + x.amount;
      }
    });
    const net = income - expense;
    const savingRate = income > 0 ? (net / income) * 100 : 0;
    const catList = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    return { income, expense, net, savingRate, catList };
  }, [monthEntries]);

  const effectiveMonthlyExp = Math.max(monthlyExpManual, monthStats.expense);
  const totalAssets = cash + stockValueThb + otherAssets;
  const netWorth = totalAssets - debt;
  const emergencyMonths = effectiveMonthlyExp > 0 ? cash / effectiveMonthlyExp : 0;
  // มีหนี้แต่ไม่มีทรัพย์สิน = สัดส่วนหนี้เต็ม (ไม่ใช่ 0)
  const debtRatio = totalAssets > 0 ? (debt / totalAssets) * 100 : debt > 0 ? 100 : 0;
  // ยังไม่กรอกเงินสด ทรัพย์สิน หนี้ และไม่มีหุ้น = ยังไม่คิดคะแนน
  const hasWealthData = cash > 0 || otherAssets > 0 || debt > 0 || stockValueThb > 0;
  const healthScore: number | null = hasWealthData
    ? Math.min(
        100,
        Math.round(
          Math.min(40, (emergencyMonths / 6) * 40) +
          Math.min(35, Math.max(0, (1 - debtRatio / 80) * 35)) +
          (stockValueThb > 0 ? 25 : 10)
        )
      )
    : null;

  return (
    <section className="space-y-3.5" onPaste={handlePasteSlip}>
      {/* Compact 3-Tab Segmented Switcher */}
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl border text-xs font-bold"
        style={{ background: "var(--surface)", borderColor: "var(--border)", boxShadow: "var(--card-shadow)" }}
      >
        {[
          { id: "ledger", label: "รายรับ-จ่าย", Icon: Receipt },
          { id: "goals",  label: "เป้าหมาย", Icon: Target },
          { id: "wealth", label: "สุขภาพ", Icon: HeartPulse },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id as "ledger" | "goals" | "wealth")}
            className="t2-spring-btn px-2 py-2 rounded-xl flex items-center justify-center gap-1 transition-all whitespace-nowrap"
            style={
              subTab === id
                ? { background: "var(--teal)", color: "var(--on-teal)", boxShadow: "0 4px 12px -4px rgba(0,0,0,0.22)" }
                : { background: "transparent", color: "var(--muted)" }
            }
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {subTab === "goals" ? (
        <GoalsCalendarPanel />
      ) : subTab === "ledger" ? (
        <div className="flex flex-col gap-3">
          {/* KORNECTZ 3D Animated Slip Journal Showcase Card (Desktop only — Mobile goes straight to Quick Entry!) */}
          <div className="hidden md:block order-1 t2-card rounded-2xl p-3.5 space-y-2.5 border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl p-1 border shrink-0 flex items-center justify-center" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                  <img src="/mascot/cornnect-captain-solo.png" alt="น้องคอร์นนี่" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold tracking-tight truncate" style={{ color: "var(--strong)" }}>สมุดบันทึกรายจ่าย &amp; สแกนสลิป</h3>
                  <p className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
                    {entries.length} รายการ · กด Ctrl+V วางรูปสลิปให้น้องคอร์นนี่อ่านได้เลย
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBannerCollapsed((v) => !v)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--teal-ink)" }}
              >
                {bannerCollapsed ? "ดูน้องคอร์นนี่ ▾" : "ย่อ ▴"}
              </button>
            </div>
            {!bannerCollapsed && <CornNectMascot variant="scene" mood="working" />}
          </div>

          {/* 3D Glowing Saving Ring + Interactive What-If Saving Slider (Summary-First!) */}
          {(() => {
            const simNet = Math.max(0, monthStats.net) + whatIfAdd;
            const simBase = Math.max(monthStats.income, simNet, 1);
            const simPct = monthStats.income > 0 ? Math.min(98, Math.round((simNet / simBase) * 100)) : whatIfAdd > 0 ? Math.min(98, Math.round((whatIfAdd / 15000) * 100)) : 0;
            const ringOffset = Math.round(238.76 * (1 - simPct / 100));
            return (
              <div
                className="order-1 t2-card rounded-[24px] p-4 border backdrop-blur-xl space-y-3"
                style={{
                  background: "color-mix(in srgb, var(--surface) 88%, transparent)",
                  borderColor: "color-mix(in srgb, var(--teal) 24%, var(--border))",
                  boxShadow: "0 14px 32px -14px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.4)",
                }}
              >
                <div className="flex items-center gap-3.5">
                  <div className="relative w-20 h-20 shrink-0">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-[0_0_10px_rgba(16,185,129,0.28)]">
                      <circle cx="50" cy="50" r="38" fill="none" stroke="var(--surface-2)" strokeWidth="10" />
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke="var(--teal)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray="238.76"
                        strokeDashoffset={ringOffset}
                        style={{ transition: "stroke-dashoffset 0.35s ease" }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold font-mono tabular-nums" style={{ color: "var(--strong)" }}>
                      {simPct}%
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold" style={{ color: "var(--muted)" }}>
                      คงเหลือเดือนนี้ ({monthFilter})
                    </div>
                    <div
                      className="text-2xl font-extrabold font-mono tabular-nums tracking-tight leading-tight mt-0.5"
                      style={{ color: monthStats.net >= 0 ? "var(--strong)" : "var(--neg)" }}
                    >
                      {monthStats.net >= 0 ? "+" : "-"}฿{Math.abs(monthStats.net).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums mt-0.5 flex items-center gap-2 flex-wrap" style={{ color: "var(--muted)" }}>
                      <span>รับ <strong style={{ color: "var(--pos)" }}>฿{monthStats.income.toLocaleString()}</strong></span>
                      <span>·</span>
                      <span>จ่าย <strong style={{ color: "var(--neg)" }}>฿{monthStats.expense.toLocaleString()}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Interactive What-If Saving Slider */}
                <div className="px-3 py-2 rounded-xl border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span style={{ color: "var(--ink)" }}>
                      จำลองออมเพิ่ม/เดือน: <span className="font-mono" style={{ color: "var(--teal-ink)" }}>+฿{whatIfAdd.toLocaleString()}</span>
                    </span>
                    <span className="font-mono" style={{ color: "var(--pos)" }}>
                      1 ปีมี ฿{(simNet * 12).toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10000}
                    step={500}
                    value={whatIfAdd}
                    onChange={(e) => setWhatIfAdd(Number(e.target.value))}
                    className="w-full mt-1.5 accent-[var(--teal)] cursor-pointer"
                  />
                </div>

                {/* Mobile 1-Tap Quick Entry Toggle (Summary-First — No Wall of Forms!) */}
                <button
                  type="button"
                  onClick={() => setMobileFormOpen((v) => !v)}
                  className="md:hidden w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
                  style={{ background: "var(--teal)", color: "var(--on-teal)" }}
                >
                  <Plus className="w-4 h-4" />
                  {mobileFormOpen ? "ซ่อนฟอร์มจดรายการ ▴" : "จดรายรับ–จ่าย / สแกนสลิป"}
                </button>
              </div>
            );
          })()}

          {/* Interactive Spending Ring (Copilot Money Style) */}
          {monthStats.catList.length > 0 && (() => {
            const palette = ["#f59e0b", "#2563eb", "#10b981", "#8b5cf6", "#ec4899", "#0f766e"];
            const activeCat = selectedSpendCat && monthStats.catList.some(([c]) => c === selectedSpendCat)
              ? selectedSpendCat
              : monthStats.catList[0][0];
            const activeIdx = Math.max(0, monthStats.catList.findIndex(([c]) => c === activeCat));
            const activeAmt = monthStats.catList[activeIdx]?.[1] || 0;
            const activePct = monthStats.expense > 0 ? Math.round((activeAmt / monthStats.expense) * 100) : 0;
            const activeColor = palette[activeIdx % palette.length];
            const dashOffset = 238.76 * (1 - activePct / 100);
            return (
              <div className="order-3 md:order-3 t2-card rounded-2xl p-3.5 border space-y-2.5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
                    สัดส่วนรายจ่ายเดือนนี้
                  </h3>
                  <span className="text-[11px] font-mono font-bold" style={{ color: "var(--neg)" }}>
                    รวม ฿{monthStats.expense.toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-28 h-28 shrink-0">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      <circle cx="50" cy="50" r="38" fill="none" stroke="var(--surface-2)" strokeWidth="12" />
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke={activeColor}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray="238.76"
                        strokeDashoffset={dashOffset}
                        style={{ transition: "stroke-dashoffset 0.55s cubic-bezier(0.22,1,0.36,1), stroke 0.3s ease" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                      <span className="text-base font-extrabold font-mono" style={{ color: "var(--strong)" }}>{activePct}%</span>
                      <span className="text-[10px] font-bold truncate max-w-[72px]" style={{ color: "var(--muted)" }}>{activeCat}</span>
                    </div>
                  </div>
                  <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {monthStats.catList.slice(0, 6).map(([cat, amt], idx) => {
                      const isSel = cat === activeCat;
                      const col = palette[idx % palette.length];
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedSpendCat(cat)}
                          className="p-2.5 rounded-2xl border text-left transition-all active:scale-95"
                          style={{
                            background: isSel ? "var(--surface)" : "var(--surface-2)",
                            borderColor: isSel ? col : "var(--border)",
                            boxShadow: isSel ? `0 0 0 2px ${col}33` : "none",
                          }}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-bold truncate" style={{ color: "var(--ink)" }}>
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: col }} />
                            <span className="truncate">{cat}</span>
                          </div>
                          <div className="text-xs font-extrabold font-mono mt-0.5" style={{ color: "var(--strong)" }}>
                            ฿{amt.toLocaleString()}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="order-2 md:order-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Quick Entry First + 1-Tap Slip Scan (Collapsible on mobile, always open on desktop) */}
            <div className={`${mobileFormOpen ? "block" : "hidden md:block"} lg:col-span-5 t2-card rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-xs`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: "var(--strong)" }}>
                  <Receipt className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> จดรายรับ–จ่ายไว
                </h3>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold border transition active:scale-95"
                  style={{ background: "var(--teal-soft)", borderColor: "var(--teal)", color: "var(--teal-ink)" }}
                >
                  {scanning ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  {scanning ? "กำลังอ่าน..." : "สแกนสลิป"}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) processSlipImage(f); }}
                className="hidden"
              />

              {/* Desktop Dropzone or Active Slip Preview (Hidden on mobile when empty to save 180px!) */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`${slipPreview ? "block" : "hidden md:block"} rounded-2xl border-2 border-dashed p-3.5 text-center cursor-pointer transition hover:opacity-90 space-y-1.5`}
                style={{ borderColor: "var(--teal)", background: "var(--surface-2)" }}
              >
                {slipPreview ? (
                  <img src={slipPreview} alt="สลิปที่อัปโหลด" className="max-h-36 mx-auto rounded-xl shadow-sm" />
                ) : (
                  <div className="flex justify-center gap-2" style={{ color: "var(--teal-ink)" }}>
                    <Camera className="w-4 h-4" />
                    <ClipboardPaste className="w-4 h-4" />
                  </div>
                )}
                <div className="font-bold text-[11.5px]">
                  {scanning ? (
                    <span className="inline-flex items-center gap-1.5"><RotateCw className="w-3.5 h-3.5 animate-spin" /> AI กำลังอ่านสลิป...</span>
                  ) : (
                    "คลิกเลือกรูปสลิป หรือกด Ctrl+V วางสลิปได้เลย"
                  )}
                </div>
                <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>
                  รองรับ K PLUS, SCB, Krungthai NEXT, PromptPay
                </div>
              </div>

              {scanMsg && (
                <div className="p-2.5 rounded-xl text-[11px] font-semibold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                  {scanMsg}
                </div>
              )}

              <form onSubmit={handleAddTransaction} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTxForm({ ...txForm, type: "expense" })}
                    className="py-2 rounded-xl font-bold border flex items-center justify-center gap-1.5"
                    style={txForm.type === "expense" ? { background: "var(--neg-soft)", color: "var(--neg)", borderColor: "var(--neg)" } : { borderColor: "var(--border)" }}
                  >
                    <ArrowUpCircle className="w-4 h-4" /> รายจ่าย
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxForm({ ...txForm, type: "income", category: "เงินเดือน/รายได้" })}
                    className="py-2 rounded-xl font-bold border flex items-center justify-center gap-1.5"
                    style={txForm.type === "income" ? { background: "var(--pos-soft)", color: "var(--pos)", borderColor: "var(--pos)" } : { borderColor: "var(--border)" }}
                  >
                    <ArrowDownCircle className="w-4 h-4" /> รายรับ
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block mb-1" style={{ color: "var(--muted)" }}>จำนวนเงิน (฿)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={txForm.amount}
                      onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-2.5 py-2 rounded-xl border font-mono font-bold"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                    />
                  </div>
                  <div>
                    <label className="block mb-1" style={{ color: "var(--muted)" }}>วันที่</label>
                    <input
                      type="date"
                      required
                      value={txForm.date}
                      onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl border font-mono"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                    />
                  </div>
                </div>

                {/* Quick Amount Chips */}
                <div className="flex items-center gap-1 flex-wrap">
                  {[50, 100, 250, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTxForm((f) => ({ ...f, amount: String((parseFloat(f.amount) || 0) + amt) }))}
                      className="px-2 py-0.5 rounded-full border text-[10.5px] font-mono font-semibold transition active:scale-95 hover:border-[var(--teal)]"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }}
                    >
                      +฿{amt.toLocaleString()}
                    </button>
                  ))}
                </div>

                {/* Payment Method 1-Tap Pill Selector */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold flex items-center gap-1" style={{ color: "var(--muted)" }}>
                    <CreditCard className="w-3 h-3" /> ช่องทางการจ่ายเงิน
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PAYMENT_METHODS.map((pm) => {
                      const active = txForm.bank === pm;
                      return (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setTxForm({ ...txForm, bank: pm })}
                          className="px-2.5 py-1 rounded-full border text-[11px] font-semibold transition active:scale-95"
                          style={
                            active
                              ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                              : { background: "var(--surface-2)", color: "var(--ink)", borderColor: "var(--border)" }
                          }
                        >
                          {pm}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>หมวดหมู่</label>
                  <select
                    value={txForm.category}
                    onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl border"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>รายละเอียดรายการ</label>
                  <input
                    value={txForm.title}
                    onChange={(e) => setTxForm({ ...txForm, title: e.target.value })}
                    placeholder="เช่น กาแฟ, ค่าน้ำมัน, โอนเข้าพอร์ตหุ้น"
                    className="w-full px-2.5 py-2 rounded-xl border"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all duration-300 active:scale-95"
                  style={
                    justSaved
                      ? { background: "var(--pos)", color: "#ffffff", transform: "scale(1.01)" }
                      : { background: "var(--teal)", color: "var(--on-teal)" }
                  }
                >
                  {justSaved ? (
                    <>✓ บันทึกเข้าบัญชีเรียบร้อย!</>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" /> บันทึกรายการ
                      {txForm.amount && Number(txForm.amount) > 0 ? ` (฿${Number(txForm.amount).toLocaleString()})` : ""}
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right: Category Breakdown & History */}
            <div className="lg:col-span-7 space-y-3">
              <div className="t2-card rounded-2xl p-3.5 sm:p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
                    รายการเดือน {monthFilter} ({monthEntries.length})
                  </h3>
                  <div className="flex items-center gap-2">
                    <input
                      type="month"
                      value={monthFilter}
                      onChange={(e) => setMonthFilter(e.target.value)}
                      className="px-2 py-1 rounded-lg border font-mono text-xs"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                    />
                    {monthEntries.length > 0 && (
                      <button onClick={exportCsv} className="px-2.5 py-1 rounded-lg border font-semibold inline-flex items-center gap-1" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                        <Download className="w-3.5 h-3.5" /> CSV
                      </button>
                    )}
                  </div>
                </div>

                {monthStats.catList.length > 0 && (() => {
                  const [yy, mm] = monthFilter.split("-").map(Number);
                  const prevDate = new Date(yy, (mm || 1) - 2, 1);
                  const prevMonthStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
                  const prevByCat: Record<string, number> = {};
                  entries.forEach((e) => {
                    if (e.type === "expense" && e.date?.startsWith(prevMonthStr)) {
                      prevByCat[e.category] = (prevByCat[e.category] || 0) + e.amount;
                    }
                  });
                  const topCat = monthStats.catList[0];
                  return (
                    <div className="space-y-2 pb-3 border-b" style={{ borderColor: "var(--border)" }}>
                      <div className="flex items-center justify-between text-[11px] font-bold" style={{ color: "var(--teal-ink)" }}>
                        <span>เปรียบเทียบรายหมวดหมู่ ({monthFilter} vs {prevMonthStr})</span>
                        <span>หมวดสูงสุด: {topCat[0]}</span>
                      </div>
                      {monthStats.catList.map(([cat, val]) => {
                        const pct = monthStats.expense > 0 ? (val / monthStats.expense) * 100 : 0;
                        const prevVal = prevByCat[cat] || 0;
                        const diffPct = prevVal > 0 ? ((val - prevVal) / prevVal) * 100 : null;
                        return (
                          <div key={cat} className="space-y-0.5">
                            <div className="flex justify-between items-center text-[11px] gap-2">
                              <span className="font-semibold truncate">{cat}</span>
                              <span className="font-mono shrink-0 flex items-center gap-1.5">
                                <span>฿{val.toLocaleString()} ({pct.toFixed(0)}%)</span>
                                {diffPct !== null && (
                                  <span
                                    className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold"
                                    style={{
                                      background: diffPct > 0 ? "var(--neg-soft)" : "var(--pos-soft)",
                                      color: diffPct > 0 ? "var(--neg)" : "var(--pos)",
                                    }}
                                  >
                                    {diffPct > 0 ? "+" : ""}{diffPct.toFixed(0)}%
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--teal)" }} />
                            </div>
                          </div>
                        );
                      })}
                      <div className="p-2.5 rounded-xl text-[11px] mt-1" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                        💡 <strong>จุดประหยัดที่น้องคอร์นนี่แนะนำ:</strong> หมวด <strong>{topCat[0]}</strong> ใช้ไป ฿{topCat[1].toLocaleString()} ({monthStats.expense > 0 ? ((topCat[1] / monthStats.expense) * 100).toFixed(0) : 0}% ของรายจ่ายทั้งหมด) — ลองเช็กราคาต่อหน่วยและรอบโปรฯ ในแท็บ <strong>ของเครื่องใช้</strong> เพื่อลดค่าใช้จ่ายซ้ำซ้อนครับ
                      </div>
                    </div>
                  );
                })()}

                {/* Interactive Payment Channel Filter Strip */}
                {monthEntries.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {["ทั้งหมด", ...PAYMENT_METHODS].map((pm) => {
                      const active = payFilter === pm;
                      const sum = monthEntries
                        .filter((e) => e.type === "expense" && (pm === "ทั้งหมด" || (e.bank || "").includes(pm)))
                        .reduce((s, e) => s + e.amount, 0);
                      return (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setPayFilter(pm)}
                          className="px-2.5 py-1 rounded-full border text-[10.5px] font-semibold shrink-0 inline-flex items-center gap-1 transition active:scale-95"
                          style={
                            active
                              ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                              : { background: "var(--surface-2)", color: "var(--muted)", borderColor: "var(--border)" }
                          }
                        >
                          <span>{pm}</span>
                          {sum > 0 && <span className="font-mono text-[9.5px] opacity-85">฿{sum.toLocaleString()}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}

                {monthEntries.length === 0 ? (
                  <div className="py-8 text-center space-y-1" style={{ color: "var(--muted)" }}>
                    <Receipt className="w-7 h-7 mx-auto opacity-40" />
                    <div className="font-semibold text-xs">ยังไม่มีรายการในเดือนนี้</div>
                    <div className="text-[11px]">ลองแปะรูปสลิปโอนเงินในแบบฟอร์ม หรือกรอกรายการแรกของคุณได้เลยครับ</div>
                  </div>
                ) : (
                  <div className="divide-y border-t max-h-[24rem] overflow-y-auto" style={{ borderColor: "var(--border)" }}>
                    {monthEntries
                      .filter((tx) => payFilter === "ทั้งหมด" || (tx.bank || "").includes(payFilter))
                      .map((tx) => (
                      <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-xs truncate" style={{ color: "var(--strong)" }}>{tx.title}</div>
                          <div className="text-[10.5px] flex items-center gap-1.5 flex-wrap mt-0.5" style={{ color: "var(--muted)" }}>
                            <span>{tx.date}</span>
                            <span>·</span>
                            <span>{tx.category}</span>
                            <span className="px-1.5 py-0.2 rounded-full text-[9.5px] font-semibold" style={{ background: "var(--surface-2)", color: "var(--ink)" }}>
                              {tx.bank}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-bold text-xs tabular-nums" style={{ color: tx.type === "income" ? "var(--pos)" : "var(--neg)" }}>
                            {tx.type === "income" ? "+" : "-"}฿{tx.amount.toLocaleString()}
                          </span>
                          <button onClick={() => handleDeleteTx(tx.id)} title="ลบ" className="p-1 opacity-60 hover:opacity-100" style={{ color: "var(--neg)" }}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="t2-card rounded-3xl p-5 sm:p-5 space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <Wallet className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> ความมั่งคั่งสุทธิ &amp; สุขภาพการเงิน
            </h2>
            <p className="text-xs" style={{ color: "var(--muted)" }}>รวมมูลค่าพอร์ตหุ้นและรายจ่ายเดือนนี้อัตโนมัติ (เก็บข้อมูลส่วนตัวเฉพาะในเครื่องของคุณ)</p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>เงินสด / เงินฉุกเฉิน (฿)</label>
              <input type="number" min={0} step={1000} value={cash} onChange={(e) => updateWealth({ cash: Number(e.target.value) || 0 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
            </div>
            <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <div className="mb-1" style={{ color: "var(--muted)" }}>พอร์ตหุ้น (ดึงอัตโนมัติ)</div>
              <div className="font-mono font-bold text-base">฿{Math.round(stockValueThb).toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>กบข. / กองทุน / ทอง / อื่นๆ (฿)</label>
              <input type="number" min={0} step={1000} value={otherAssets} onChange={(e) => updateWealth({ otherAssets: Number(e.target.value) || 0 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
            </div>
            <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <label className="block mb-1" style={{ color: "var(--muted)" }}>หนี้สินรวม (฿)</label>
              <input type="number" min={0} step={1000} value={debt} onChange={(e) => updateWealth({ debt: Number(e.target.value) || 0 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
            <div className="p-3 rounded-xl" style={{ background: "var(--teal-soft)" }}>
              <div style={{ color: "var(--muted)" }}>ความมั่งคั่งสุทธิ (Net Worth)</div>
              <div className="text-lg font-bold font-mono" style={{ color: "var(--teal-ink)" }}>฿{Math.round(netWorth).toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "var(--surface-2)" }}>
              <div style={{ color: "var(--muted)" }}>คะแนนสุขภาพการเงิน</div>
              {healthScore === null ? (
                <>
                  <div className="text-lg font-bold font-mono" style={{ color: "var(--muted)" }}>—</div>
                  <div className="text-[10px]" style={{ color: "var(--muted)" }}>กรอกเงินสด ทรัพย์สิน หรือหนี้ก่อน</div>
                </>
              ) : (
                <div className="text-lg font-bold font-mono" style={{ color: healthScore >= 70 ? "var(--pos)" : "var(--amber)" }}>{healthScore} / 100</div>
              )}
            </div>
            <div className="p-3 rounded-xl" style={{ background: "var(--surface-2)" }}>
              <div style={{ color: "var(--muted)" }}>เงินฉุกเฉินครอบคลุม</div>
              <div className="text-lg font-bold font-mono">{emergencyMonths.toFixed(1)} เดือน</div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "var(--surface-2)" }}>
              <label className="block" style={{ color: "var(--muted)" }}>รายจ่ายเฉลี่ย/เดือน (฿)</label>
              <input type="number" min={1000} step={1000} value={monthlyExpManual} onChange={(e) => updateWealth({ monthlyExp: Number(e.target.value) || 1000 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
            </div>
          </div>

          <p className="text-[11px] flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> ข้อมูลรายรับ–รายจ่ายและทรัพย์สินเก็บในอุปกรณ์นี้ และขึ้น Google Sheet ของคุณเองเมื่อกด &quot;บันทึก Sheet&quot; เท่านั้น
          </p>
        </div>
      )}
      {/* TravelPal-Style Scalloped Receipt Confirmation Modal */}
      {lastReceipt && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setLastReceipt(null)}
        >
          <div
            className="w-full max-w-xs space-y-3 animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center space-y-1">
              <div
                className="w-12 h-12 rounded-full mx-auto flex items-center justify-center shadow-lg border-4"
                style={{ background: "var(--pos)", borderColor: "var(--pos-soft)", color: "#ffffff" }}
              >
                <span className="text-xl font-extrabold">✓</span>
              </div>
              <h3 className="text-base font-extrabold text-white">บันทึกรายการสำเร็จ!</h3>
              <p className="text-[11px] text-white/75">ลงสมุดรายรับ–จ่าย KORNECTZ เรียบร้อยแล้ว</p>
            </div>

            <div className="relative rounded-t-3xl pt-5 px-5 pb-6 shadow-2xl korn-receipt-scallop" style={{ background: "var(--card-art)", color: "var(--strong)" }}>
              <div className="flex items-center justify-between text-[10.5px] font-bold pb-3 border-b border-dashed" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                <span>KORNECTZ</span>
                <span>ใบเสร็จบันทึกย่อ</span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-2 border-b border-dashed" style={{ borderColor: "var(--border)" }}>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate">{lastReceipt.title}</div>
                  <div className="text-[11px]" style={{ color: "var(--muted)" }}>{lastReceipt.category}</div>
                </div>
                <div
                  className="text-lg font-extrabold font-mono tabular-nums shrink-0"
                  style={{ color: lastReceipt.type === "income" ? "var(--pos)" : "var(--neg)" }}
                >
                  {lastReceipt.type === "income" ? "+" : "-"}฿{lastReceipt.amount.toLocaleString()}
                </div>
              </div>

              <div className="py-3 space-y-1.5 text-[11.5px]">
                <div className="flex justify-between">
                  <span style={{ color: "var(--muted)" }}>ช่องทาง</span>
                  <span className="font-bold">{lastReceipt.bank}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "var(--muted)" }}>วันที่</span>
                  <span className="font-mono font-semibold">{lastReceipt.date}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "var(--muted)" }}>รหัสอ้างอิง</span>
                  <span className="font-mono text-[10.5px]">{lastReceipt.id.slice(-8).toUpperCase()}</span>
                </div>
              </div>

              {/* Crisp Decorative Barcode */}
              <div className="pt-2 flex flex-col items-center gap-1 opacity-75">
                <div className="flex items-stretch justify-center gap-[2px] h-7 w-full max-w-[180px]">
                  {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 3, 1, 2, 1, 2].map((w, i) => (
                    <span
                      key={i}
                      style={{ width: `${w * 2}px`, background: "var(--strong)" }}
                      className="h-full rounded-[1px]"
                    />
                  ))}
                </div>
                <span className="text-[9.5px] font-mono tracking-[0.22em]" style={{ color: "var(--muted)" }}>
                  KRN {lastReceipt.id.slice(-7)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLastReceipt(null)}
              className="w-full py-3 rounded-2xl font-extrabold text-xs shadow-lg transition active:scale-95"
              style={{ background: "var(--teal)", color: "var(--on-teal)" }}
            >
              เสร็จสิ้น →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
