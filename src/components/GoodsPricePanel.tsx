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
  Legend,
  Filler,
} from "chart.js";
import {
  AlertTriangle,
  Calendar,
  Clock,
  ExternalLink,
  Plus,
  RotateCw,
  Scale,
  ShoppingBag,
  Cpu,
  Store,
  Tag,
  Trash2,
  TrendingDown,
} from "lucide-react";

import { safeHttpUrl } from "@/lib/safeUrl";

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler);

function getLocalDateStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export interface GoodsPriceRecord {
  id: string;
  itemName: string;
  price: number;        // ราคาที่จ่ายหรือพบเห็น (บาท)
  qty: number;          // ปริมาณ/จำนวน (เช่น 500 หรือ 1)
  unit: string;         // หน่วย (เช่น ชิ้น, มล., กรัม, แพ็ก)
  store: string;        // ร้านค้า (7-Eleven, Lotus's, Big C, Makro, ร้านปลีกทั่วไป, ออนไลน์)
  date: string;         // YYYY-MM-DD
  isPromo: boolean;     // ติดป้ายลดราคา/โปรโมชันไหม
  cycleDays?: number;   // รอบการซื้อโดยประมาณ (วัน) เช่น 30 วัน
  note?: string;
}

export interface MarketPriceCheck {
  itemName: string;
  marketAvgPrice: number;
  verdict: string;
  stores: Array<{ store: string; price: number; promoNote?: string; url?: string }>;
  bulkAdvice: string;
  timingAdvice: string;
  checkedAt?: string;
}

export const GOODS_STORAGE_KEY = "korn_goods_price_v1";
export const GOODS_MARKET_CACHE_KEY = "korn_goods_market_cache_v1";

const DEFAULT_STORES = [
  "7-Eleven",
  "Lotus's",
  "Big C",
  "Makro",
  "Tops",
  "ร้านปลีกทั่วไป",
  "ออนไลน์ (Shopee/Lazada)",
];

const DEFAULT_UNITS = ["ชิ้น", "ขวด", "แพ็ก", "มล.", "กรัม", "ลิตร", "กก."];

/** ราคาต่อหน่วยของรายการ (ราคารวม ÷ ปริมาณ) */
export function unitPriceOf(r: Pick<GoodsPriceRecord, "price" | "qty">): number {
  return r.qty > 0 ? r.price / r.qty : r.price;
}

/** แสดงราคาต่อหน่วย เช่น ฿0.40/มล. หรือ ฿69.00/ชิ้น */
export function formatUnitPrice(v: number, unit: string): string {
  const digits = v > 0 && v < 0.1 ? 4 : 2;
  return `฿${v.toLocaleString("th-TH", { minimumFractionDigits: digits, maximumFractionDigits: digits })}/${unit}`;
}

function normUnit(u: string | undefined): string {
  return String(u || "").trim();
}

export function computeGoodsInsights(records: GoodsPriceRecord[]) {
  const byItem: Record<string, GoodsPriceRecord[]> = {};
  records.forEach((r) => {
    const key = r.itemName.trim();
    if (!key) return;
    if (!byItem[key]) byItem[key] = [];
    byItem[key].push(r);
  });

  const todayMs = new Date().setHours(0, 0, 0, 0);

  const items = Object.entries(byItem).map(([name, list]) => {
    // เรียงตามวันที่ ถ้าวันเดียวกันเรียงตาม id (id มีเวลาที่บันทึก)
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
    const latest = sorted[sorted.length - 1];
    const unit = normUnit(latest.unit);

    // เทียบเฉพาะรายการหน่วยเดียวกับรายการล่าสุด (เช่น มล. กับ มล.) ด้วยราคาต่อหน่วย
    const comparable = sorted.filter((x) => normUnit(x.unit) === unit);
    const otherUnitCount = sorted.length - comparable.length;
    const history = comparable.slice(0, -1); // รายการหน่วยเดียวกันก่อนรายการล่าสุด
    const prev = history.length > 0 ? history[history.length - 1] : null;
    const hasComparison = history.length > 0; // ต้องมีอย่างน้อย 2 รายการหน่วยเดียวกันจึงตัดสินดีล

    const unitPriceLatest = unitPriceOf(latest);
    const unitPricePrev = prev ? unitPriceOf(prev) : null;
    const allUnitPrices = comparable.map(unitPriceOf);
    const histUnitPrices = history.map(unitPriceOf);
    const minUnitPrice = Math.min(...allUnitPrices);
    const maxUnitPrice = Math.max(...allUnitPrices);
    const avgUnitPrice = allUnitPrices.reduce((s, v) => s + v, 0) / allUnitPrices.length;
    // ค่าที่ใช้ตัดสิน: เทียบกับประวัติก่อนหน้า (ไม่รวมรายการล่าสุด)
    const histMinUnitPrice = hasComparison ? Math.min(...histUnitPrices) : null;
    const histAvgUnitPrice = hasComparison ? histUnitPrices.reduce((s, v) => s + v, 0) / histUnitPrices.length : null;

    const diffPctVsPrev = unitPricePrev && unitPricePrev > 0 ? ((unitPriceLatest - unitPricePrev) / unitPricePrev) * 100 : 0;
    const diffPctVsAvg = histAvgUnitPrice && histAvgUnitPrice > 0 ? ((unitPriceLatest - histAvgUnitPrice) / histAvgUnitPrice) * 100 : 0;

    // ป้ายลดหลอก = ติดป้ายลดแต่ราคาต่อหน่วยแพงกว่าครั้งก่อนหรือแพงกว่าค่าเฉลี่ยเดิม
    const isFakeDiscount =
      latest.isPromo &&
      hasComparison &&
      ((unitPricePrev !== null && unitPriceLatest > unitPricePrev) || (histAvgUnitPrice !== null && unitPriceLatest > histAvgUnitPrice * 1.01));
    // ราคาดี = ต่ำกว่าหรือเท่าราคาต่ำสุดเดิม หรือต่ำกว่าค่าเฉลี่ยเดิมอย่างน้อย 3%
    const isGoodDeal =
      hasComparison &&
      !isFakeDiscount &&
      ((histMinUnitPrice !== null && unitPriceLatest <= histMinUnitPrice) || diffPctVsAvg <= -3);

    // Restock cycle estimation
    let avgCycleDays = latest.cycleDays || 30;
    if (sorted.length >= 2) {
      const gaps: number[] = [];
      for (let i = 1; i < sorted.length; i++) {
        const d1 = new Date(sorted[i - 1].date + "T00:00:00").getTime();
        const d2 = new Date(sorted[i].date + "T00:00:00").getTime();
        const days = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
        if (days > 0) gaps.push(days);
      }
      if (gaps.length > 0) {
        avgCycleDays = Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length);
      }
    }

    const lastDateMs = new Date(latest.date + "T00:00:00").getTime();
    const daysSinceLast = Math.max(0, Math.round((todayMs - lastDateMs) / (1000 * 60 * 60 * 24)));
    const daysUntilNext = avgCycleDays - daysSinceLast;
    const dueSoon = daysUntilNext <= 5; // ใกล้ครบหรือเกินรอบซื้อแล้ว

    const bestStoreRec = [...comparable].sort((a, b) => unitPriceOf(a) - unitPriceOf(b))[0];

    return {
      name,
      records: sorted,
      comparable,
      otherUnitCount,
      unit,
      latest,
      prev,
      hasComparison,
      minUnitPrice,
      maxUnitPrice,
      avgUnitPrice,
      histAvgUnitPrice,
      histMinUnitPrice,
      unitPriceLatest,
      unitPricePrev,
      diffPctVsPrev,
      diffPctVsAvg,
      isFakeDiscount,
      isGoodDeal,
      avgCycleDays,
      daysSinceLast,
      daysUntilNext,
      dueSoon,
      bestStore: bestStoreRec.store,
      bestStoreUnitPrice: unitPriceOf(bestStoreRec),
    };
  });

  return items.sort((a, b) => a.daysUntilNext - b.daysUntilNext);
}

export default function GoodsPricePanel({
  userGeminiKey,
  ownerSecret,
  onRequireConnect,
}: {
  userGeminiKey: string;
  ownerSecret: string;
  onRequireConnect: (reason: string) => void;
}) {
  const [records, setRecords] = useState<GoodsPriceRecord[]>([]);
  const [selectedItem, setSelectedItem] = useState<string>("");
  const [marketCache, setMarketCache] = useState<Record<string, MarketPriceCheck>>({});
  const [checkingMarket, setCheckingMarket] = useState(false);
  const [marketMsg, setMarketMsg] = useState<string | null>(null);
  const [showExtraFields, setShowExtraFields] = useState(false);

  // Add price record form
  const [form, setForm] = useState({
    itemName: "",
    price: "",
    qty: "1",
    unit: "ชิ้น",
    store: "7-Eleven",
    date: getLocalDateStr(),
    isPromo: false,
    syncToLedger: false,
    cycleDays: "30",
    note: "",
  });

  // Bulk vs Single quick comparator
  const [bulk, setBulk] = useState({
    singlePrice: "69",
    singleQty: "1",
    bulkPrice: "199",
    bulkQty: "3",
    unitLabel: "ชิ้น/ขวด",
  });

  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInst = useRef<Chart | null>(null);

  useEffect(() => {
    const reload = () => {
      try {
        const saved = localStorage.getItem(GOODS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setRecords(parsed);
        }
      } catch {}
    };
    window.addEventListener("korn-data-updated", reload);
    try {
      const saved = localStorage.getItem(GOODS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRecords(parsed);
      }
      const mc = localStorage.getItem(GOODS_MARKET_CACHE_KEY);
      if (mc) {
        const parsedMc = JSON.parse(mc);
        if (parsedMc && typeof parsedMc === "object") setMarketCache(parsedMc);
      }
    } catch {}
    return () => window.removeEventListener("korn-data-updated", reload);
  }, []);

  function saveRecords(next: GoodsPriceRecord[]) {
    setRecords(next);
    try {
      localStorage.setItem(GOODS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  function saveMarketCache(next: Record<string, MarketPriceCheck>) {
    setMarketCache(next);
    try {
      localStorage.setItem(GOODS_MARKET_CACHE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  const insights = useMemo(() => computeGoodsInsights(records), [records]);
  const activeItem = useMemo(
    () => insights.find((x) => x.name === selectedItem) || insights[0] || null,
    [insights, selectedItem]
  );

  useEffect(() => {
    if (!selectedItem && insights.length > 0) {
      setSelectedItem(insights[0].name);
    }
  }, [insights, selectedItem]);

  // Draw Chart.js line chart for selected item
  useEffect(() => {
    if (!activeItem || !chartRef.current) return;
    chartInst.current?.destroy();
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue("--ink").trim() || "#f1f5f9";
    const muted = cs.getPropertyValue("--muted").trim() || "#94a3b8";
    const teal = cs.getPropertyValue("--teal").trim() || "#2dd4bf";
    const amber = cs.getPropertyValue("--amber").trim() || "#fbbf24";

    // กราฟราคาต่อหน่วย เฉพาะรายการหน่วยเดียวกับรายการล่าสุด
    const pts = activeItem.comparable;
    const dp = activeItem.avgUnitPrice < 0.1 ? 4 : 2;
    const labels = pts.map((r) => `${r.date.slice(5)} (${r.store})`);
    const data = pts.map((r) => Number(unitPriceOf(r).toFixed(dp)));
    const avgLine = pts.map(() => Number(activeItem.avgUnitPrice.toFixed(dp)));

    chartInst.current = new Chart(chartRef.current, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: `ราคาต่อ${activeItem.unit} (฿)`,
            data,
            borderColor: teal,
            backgroundColor: "rgba(45, 212, 191, 0.14)",
            fill: true,
            tension: 0.28,
            borderWidth: 2.5,
            pointRadius: 4.5,
          },
          {
            label: `เฉลี่ยทุกครั้ง (${formatUnitPrice(activeItem.avgUnitPrice, activeItem.unit)})`,
            data: avgLine,
            borderColor: amber,
            borderDash: [5, 5],
            borderWidth: 1.5,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { ticks: { color: muted, maxRotation: 25 } },
          y: { ticks: { color: muted } },
        },
        plugins: {
          legend: { labels: { color: ink } },
        },
      },
    });
    return () => {
      chartInst.current?.destroy();
    };
  }, [activeItem]);

  function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    const name = form.itemName.trim();
    const price = parseFloat(form.price);
    const qty = parseFloat(form.qty) || 1;
    const cycleDays = parseInt(form.cycleDays, 10) || 30;
    if (!name || isNaN(price) || price <= 0) return;

    const rec: GoodsPriceRecord = {
      id: `gd_${Date.now()}`,
      itemName: name,
      price,
      qty,
      unit: form.unit,
      store: form.store,
      date: form.date || getLocalDateStr(),
      isPromo: form.isPromo,
      cycleDays,
      note: form.note.trim(),
    };
    saveRecords([rec, ...records]);
    if (form.syncToLedger) {
      try {
        const rawL = localStorage.getItem("korn_personal_ledger_v10");
        const prevL = rawL ? JSON.parse(rawL) : [];
        const ledgerItem = {
          id: `tx_gd_${Date.now()}`,
          date: rec.date,
          type: "expense",
          amount: rec.price,
          title: `${rec.itemName} (${rec.qty} ${rec.unit})`,
          category: "ช้อปปิ้ง/ของใช้",
          bank: rec.store,
          note: rec.note ? `เชื่อมจากของเครื่องใช้ · ${rec.note}` : "เชื่อมอัตโนมัติจากแท็บของเครื่องใช้",
        };
        const nextL = Array.isArray(prevL) ? [ledgerItem, ...prevL] : [ledgerItem];
        localStorage.setItem("korn_personal_ledger_v10", JSON.stringify(nextL));
        window.dispatchEvent(new Event("korn-data-updated"));
      } catch {}
    }
    setSelectedItem(name);
    setForm((prev) => ({ ...prev, price: "", note: "", isPromo: false }));
    try {
      window.dispatchEvent(
        new CustomEvent("korn-toast", {
          detail: {
            text: form.syncToLedger
              ? `บันทึกราคา "${name}" (฿${price}) และเชื่อมลงรายจ่ายเดือนนี้แล้ว`
              : `บันทึกราคา "${name}" (฿${price}) เรียบร้อยแล้ว`,
            tone: "pos",
          },
        })
      );
      window.dispatchEvent(
        new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: `จดราคา ${name} เรียบร้อย!` } })
      );
    } catch {}
  }

  function handleDeleteRecord(id: string) {
    const rec = records.find((r) => r.id === id);
    if (!rec) return;
    if (!window.confirm(`ลบราคา "${rec.itemName}" ฿${rec.price.toLocaleString()} วันที่ ${rec.date} (${rec.store}) ใช่ไหม?\nลบแล้วกู้คืนในเครื่องไม่ได้`)) return;
    saveRecords(records.filter((r) => r.id !== id));
    try { window.dispatchEvent(new CustomEvent("korn-toast", { detail: { text: "ลบรายการราคาสินค้าแล้ว", tone: "info" } })); } catch {}
  }

  async function handleCheckMarketPrice(targetName?: string) {
    const queryName = (targetName || activeItem?.name || form.itemName).trim();
    if (!queryName) return;
    if (!userGeminiKey.trim() && !ownerSecret.trim()) {
      onRequireConnect("กรุณาเชื่อม Gemini API Key ฟรีของคุณเอง (หรือรหัสเจ้าของ) ก่อนใช้ AI ค้นหาราคาตลาดปัจจุบัน");
      return;
    }

    const match = insights.find((x) => x.name === queryName);
    setCheckingMarket(true);
    setMarketMsg(`กำลังค้นหาราคาตลาดปัจจุบันของ "${queryName}" จากร้านค้าในไทย...`);
    try {
      const res = await fetch("/api/price-check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userGeminiKey.trim() ? { "x-user-gemini-key": userGeminiKey.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        // ราคาล่าสุดเป็นราคารวมของขนาด sizeUnit · ค่าเทียบอื่นเป็นราคาต่อหน่วย (unit) เดียวกัน
        body: JSON.stringify({
          itemName: queryName,
          sizeUnit: match ? `${match.latest.qty} ${match.latest.unit}` : `${form.qty} ${form.unit}`,
          unit: match ? match.unit : form.unit,
          userLastPrice: match?.latest.price || 0,
          userLastUnitPrice: match ? match.unitPriceLatest : 0,
          userAvgUnitPrice: match?.histAvgUnitPrice || 0,
          userMinUnitPrice: match?.histMinUnitPrice || 0,
        }),
      });
      const json = await res.json();
      if (json.requireConnect) {
        onRequireConnect(json.error);
        setMarketMsg(json.error);
      } else if (!json.ok) {
        setMarketMsg(`เช็กราคาไม่สำเร็จ: ${json.error || "ลองใหม่อีกครั้ง"}`);
      } else {
        const result: MarketPriceCheck = { ...json.data, checkedAt: json.updatedAt };
        saveMarketCache({ ...marketCache, [queryName]: result });
        setMarketMsg(null);
        try { window.dispatchEvent(new CustomEvent("korn-toast", { detail: { text: `อัปเดตราคาตลาด "${queryName}" สำเร็จ!`, tone: "pos" } })); } catch {}
      }
    } catch (err) {
      setMarketMsg(`เช็กราคาไม่สำเร็จ: ${String(err)}`);
    } finally {
      setCheckingMarket(false);
    }
  }

  // Bulk vs Single calculation
  const bulkCalc = useMemo(() => {
    const sp = parseFloat(bulk.singlePrice) || 0;
    const sq = parseFloat(bulk.singleQty) || 1;
    const bp = parseFloat(bulk.bulkPrice) || 0;
    const bq = parseFloat(bulk.bulkQty) || 1;
    const uSingle = sq > 0 ? sp / sq : 0;
    const uBulk = bq > 0 ? bp / bq : 0;
    const diffPct = uSingle > 0 ? ((uBulk - uSingle) / uSingle) * 100 : 0;
    const savePerUnit = uSingle - uBulk;
    return { uSingle, uBulk, diffPct, savePerUnit };
  }, [bulk]);

  const activeMarket = activeItem ? marketCache[activeItem.name] : null;
  const dueItems = insights.filter((x) => x.dueSoon);

  return (
    <section className="flex flex-col gap-4">
      {/* Top KPI Strip (Below Quick Form on Mobile so users can log in 3 fields immediately!) */}
      <div className="order-2 lg:order-1 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="t2-card rounded-2xl p-3.5">
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>สินค้าที่ติดตามทั้งหมด</div>
          <div className="mt-1 text-lg font-bold font-mono" style={{ color: "var(--strong)" }}>{insights.length} รายการ</div>
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>บันทึกแล้ว {records.length} ครั้ง</div>
        </div>
        <div className="t2-card rounded-2xl p-3.5">
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>ใกล้ถึงรอบซื้อซ้ำ</div>
          <div className="mt-1 text-lg font-bold font-mono" style={{ color: dueItems.length > 0 ? "var(--amber)" : "var(--pos)" }}>
            {dueItems.length} รายการ
          </div>
          <div className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
            {dueItems.length > 0 ? dueItems.map((x) => x.name).slice(0, 2).join(", ") : "ยังไม่มีรายการครบกำหนด"}
          </div>
        </div>
        <div className="t2-card rounded-2xl p-3.5">
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>พบป้ายลดหลอก (แพงกว่าเดิม)</div>
          <div className="mt-1 text-lg font-bold font-mono" style={{ color: "var(--neg)" }}>
            {insights.filter((x) => x.isFakeDiscount).length} รายการ
          </div>
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>เทียบกับสถิติราคาเดิมของคุณ</div>
        </div>
        <div className="t2-card rounded-2xl p-3.5">
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>ราคาดีน่าตุน (ต่ำกว่าเฉลี่ย)</div>
          <div className="mt-1 text-lg font-bold font-mono" style={{ color: "var(--pos)" }}>
            {insights.filter((x) => x.isGoodDeal).length} รายการ
          </div>
          <div className="text-[11px]" style={{ color: "var(--muted)" }}>ราคาต่ำสุดหรือลดจริง</div>
        </div>
      </div>

      <div className="order-1 lg:order-2 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Add Price Record (3-Field Quick Form + Expandable Details) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="t2-card rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: "var(--strong)" }}>
                <ShoppingBag className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> จดราคาของใช้ไว
              </h3>
              <span className="text-[10px] font-semibold" style={{ color: "var(--muted)" }}>
                แค่ 3 ช่องก็บันทึกได้
              </span>
            </div>
            <form onSubmit={handleAddRecord} className="space-y-2.5">
              <div>
                <label className="block mb-1" style={{ color: "var(--muted)" }}>ชื่อสินค้า</label>
                <input
                  list="goods-item-suggestions"
                  required
                  value={form.itemName}
                  onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                  placeholder="เช่น น้ำยาซักผ้า, ไข่ไก่, สบู่เหลว"
                  className="w-full px-2.5 py-2 rounded-xl border font-semibold"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                />
                <datalist id="goods-item-suggestions">
                  {insights.map((x) => <option key={x.name} value={x.name} />)}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ราคา (฿)</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="เช่น 59"
                    className="w-full px-2.5 py-2 rounded-xl border font-mono font-bold"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  />
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ร้านค้า</label>
                  <select
                    value={form.store}
                    onChange={(e) => setForm({ ...form, store: e.target.value })}
                    className="w-full px-2 py-2 rounded-xl border"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  >
                    {DEFAULT_STORES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* Progressive Disclosure Toggle for 7 Extra Fields */}
              <button
                type="button"
                onClick={() => setShowExtraFields((v) => !v)}
                className="w-full py-2 px-3 rounded-xl border border-dashed text-[11px] font-bold transition hover:border-[var(--teal)]"
                style={{ borderColor: "var(--border)", color: "var(--teal-ink)", background: "transparent" }}
              >
                {showExtraFields
                  ? "ซ่อนรายละเอียดเพิ่มเติม ▴"
                  : "รายละเอียดเพิ่มเติม (ปริมาณ / รอบซื้อซ้ำ / ลงรายจ่าย) ▾"}
              </button>

              {showExtraFields && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block mb-1" style={{ color: "var(--muted)" }}>ปริมาณ/ชิ้น</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={form.qty}
                        onChange={(e) => setForm({ ...form, qty: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl border font-mono"
                        style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                      />
                    </div>
                    <div>
                      <label className="block mb-1" style={{ color: "var(--muted)" }}>หน่วย</label>
                      <select
                        value={form.unit}
                        onChange={(e) => setForm({ ...form, unit: e.target.value })}
                        className="w-full px-2 py-2 rounded-xl border"
                        style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                      >
                        {DEFAULT_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1" style={{ color: "var(--muted)" }}>วันที่</label>
                      <input
                        type="date"
                        value={form.date}
                        onChange={(e) => setForm({ ...form, date: e.target.value })}
                        className="w-full px-1.5 py-2 rounded-xl border font-mono text-[11px]"
                        style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-center">
                    <div>
                      <label className="block mb-1" style={{ color: "var(--muted)" }}>รอบซื้อซ้ำ (วัน)</label>
                      <input
                        type="number"
                        min="1"
                        value={form.cycleDays}
                        onChange={(e) => setForm({ ...form, cycleDays: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-xl border font-mono"
                        style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                      />
                    </div>
                    <label className="flex items-center gap-2 pt-4 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        checked={form.isPromo}
                        onChange={(e) => setForm({ ...form, isPromo: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <span>ติดป้ายลดราคา/โปรฯ</span>
                    </label>
                  </div>

                  <label
                    className="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-semibold text-[11px]"
                    style={{ background: "var(--teal-soft)", borderColor: "var(--teal)", color: "var(--teal-ink)" }}
                  >
                    <input
                      type="checkbox"
                      checked={form.syncToLedger}
                      onChange={(e) => setForm({ ...form, syncToLedger: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span>บันทึกลงรายจ่ายเดือนนี้ด้วย (เชื่อมแท็บการเงินอัตโนมัติ)</span>
                  </label>

                  <input
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    placeholder="หมายเหตุ (เช่น โปร 1 แถม 1)"
                    className="w-full px-2.5 py-2 rounded-xl border"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-sm"
                style={{ background: "var(--teal)", color: "var(--on-teal)" }}
              >
                <Plus className="w-4 h-4" /> บันทึกราคาสินค้า
              </button>
            </form>
          </div>

          {/* Bulk vs Single Calculator */}
          <div className="t2-card rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-xs">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Scale className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> ซื้อเยอะถูกกว่าจริงไหม? (Bulk vs Single)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl border space-y-1.5" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <div className="font-bold">แบบชิ้นเดี่ยว</div>
                <input
                  type="number"
                  value={bulk.singlePrice}
                  onChange={(e) => setBulk({ ...bulk, singlePrice: e.target.value })}
                  placeholder="ราคา (฿)"
                  className="w-full px-2 py-1 rounded-lg border font-mono"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <input
                  type="number"
                  value={bulk.singleQty}
                  onChange={(e) => setBulk({ ...bulk, singleQty: e.target.value })}
                  placeholder="จำนวน/ปริมาณ"
                  className="w-full px-2 py-1 rounded-lg border font-mono"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
                  เฉลี่ย <strong>฿{bulkCalc.uSingle.toFixed(2)}</strong> / หน่วย
                </div>
              </div>

              <div className="p-2.5 rounded-xl border space-y-1.5" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <div className="font-bold">แบบแพ็ก/ซื้อเยอะ</div>
                <input
                  type="number"
                  value={bulk.bulkPrice}
                  onChange={(e) => setBulk({ ...bulk, bulkPrice: e.target.value })}
                  placeholder="ราคารวม (฿)"
                  className="w-full px-2 py-1 rounded-lg border font-mono"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <input
                  type="number"
                  value={bulk.bulkQty}
                  onChange={(e) => setBulk({ ...bulk, bulkQty: e.target.value })}
                  placeholder="จำนวน/ปริมาณรวม"
                  className="w-full px-2 py-1 rounded-lg border font-mono"
                  style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                />
                <div className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
                  เฉลี่ย <strong>฿{bulkCalc.uBulk.toFixed(2)}</strong> / หน่วย
                </div>
              </div>
            </div>

            {/* Live Visual Unit-Price Battle Bar */}
            {bulkCalc.uSingle > 0 && bulkCalc.uBulk > 0 && (() => {
              const total = bulkCalc.uSingle + bulkCalc.uBulk;
              const bulkShare = Math.min(82, Math.max(18, (bulkCalc.uBulk / total) * 100));
              const bulkWins = bulkCalc.uBulk < bulkCalc.uSingle;
              return (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-semibold" style={{ color: "var(--muted)" }}>
                    <span>แพ็ก {bulkWins ? "✓ คุ้มกว่า" : ""}</span>
                    <span>เดี่ยว {!bulkWins ? "✓ คุ้มกว่า" : ""}</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden flex gap-0.5" style={{ background: "var(--surface-2)" }}>
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${100 - bulkShare}%`, background: bulkWins ? "var(--pos)" : "var(--amber)" }}
                    />
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${bulkShare}%`, background: !bulkWins ? "var(--pos)" : "var(--border)" }}
                    />
                  </div>
                </div>
              );
            })()}

            <div
              className="p-2.5 rounded-xl font-bold text-center"
              style={{
                background: bulkCalc.diffPct < 0 ? "var(--pos-soft)" : bulkCalc.diffPct > 0 ? "var(--neg-soft)" : "var(--surface-2)",
                color: bulkCalc.diffPct < 0 ? "var(--pos)" : bulkCalc.diffPct > 0 ? "var(--neg)" : "var(--ink)",
              }}
            >
              {bulkCalc.diffPct < -0.1
                ? `ซื้อเยอะถูกกว่าจริง! ประหยัด ${Math.abs(bulkCalc.diffPct).toFixed(1)}% (ลดไป ฿${bulkCalc.savePerUnit.toFixed(2)}/หน่วย)`
                : bulkCalc.diffPct > 0.1
                ? `ระวังกับดักแพ็กใหญ่! ซื้อเยอะแพงกว่าชิ้นเดี่ยว +${bulkCalc.diffPct.toFixed(1)}%`
                : "ราคาต่อหน่วยเท่ากันพอดี"}
            </div>
          </div>
        </div>

        {/* Right: Item List, Chart, AI Market Comparison & History */}
        <div className="lg:col-span-8 space-y-4">
          {insights.length === 0 ? (
            <div className="t2-card rounded-2xl p-8 text-center space-y-2 text-xs">
              <ShoppingBag className="w-10 h-10 mx-auto opacity-40" />
              <div className="text-sm font-bold">ยังไม่มีประวัติราคาของใช้</div>
              <p style={{ color: "var(--muted)" }}>
                เริ่มบันทึกสินค้าที่คุณซื้อประจำทางด้านซ้าย (เช่น สบู่ 200 บาท) เพื่อเช็กกราฟราคา จับโป๊ะป้ายลดหลอก แจ้งเตือนรอบซื้อซ้ำ และให้ AI เทียบราคาตลาดวันนี้ครับ
              </p>
            </div>
          ) : (
            <>
              {/* Item Selector Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
                {insights.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setSelectedItem(item.name)}
                    className="px-3 py-1.5 rounded-full border font-semibold shrink-0 flex items-center gap-1.5 transition"
                    style={
                      activeItem?.name === item.name
                        ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                        : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }
                    }
                  >
                    <span>{item.name}</span>
                    <span className="font-mono text-[11px] opacity-85">{formatUnitPrice(item.unitPriceLatest, item.unit)}</span>
                    {item.dueSoon && <Clock className="w-3 h-3 text-amber-300" />}
                  </button>
                ))}
              </div>

              {activeItem && (
                <div className="space-y-4">
                  {/* Price Analysis + Fake Discount Alert + Restock Cycle */}
                  <div className="t2-card rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          {activeItem.name}
                          {activeItem.isFakeDiscount ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] inline-flex items-center gap-1" style={{ background: "var(--neg-soft)", color: "var(--neg)" }}>
                              <AlertTriangle className="w-3 h-3" /> ป้ายลดหลอก ({activeItem.diffPctVsAvg > 0
                                ? `แพงกว่าเฉลี่ยเดิม +${activeItem.diffPctVsAvg.toFixed(1)}%`
                                : `แพงกว่าครั้งก่อน +${activeItem.diffPctVsPrev.toFixed(1)}%`})
                            </span>
                          ) : activeItem.isGoodDeal ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] inline-flex items-center gap-1" style={{ background: "var(--pos-soft)", color: "var(--pos)" }}>
                              <TrendingDown className="w-3 h-3" /> ราคาดีน่าซื้อ
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[11px]" style={{ background: "var(--surface-2)", color: "var(--muted)" }}>
                              {activeItem.hasComparison ? "ราคาปกติ" : "ยังไม่มีประวัติเทียบ (ต้องมี 2 ครั้งขึ้นไป หน่วยเดียวกัน)"}
                            </span>
                          )}
                        </h2>
                        <div className="text-[11px] mt-0.5" style={{ color: "var(--muted)" }}>
                          ล่าสุด {activeItem.latest.date} ที่ {activeItem.latest.store} • รอบซื้อเฉลี่ยทุก {activeItem.avgCycleDays} วัน (
                          {activeItem.daysUntilNext <= 0
                            ? `เลยรอบมา ${Math.abs(activeItem.daysUntilNext)} วันแล้ว — ควรเตรียมซื้อ`
                            : activeItem.daysUntilNext <= 5
                            ? `อีก ${activeItem.daysUntilNext} วันจะครบเดือน/รอบซื้อ`
                            : `อีก ${activeItem.daysUntilNext} วันครบกำหนด`}
                          )
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCheckMarketPrice(activeItem.name)}
                        disabled={checkingMarket}
                        className="px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow-sm"
                        style={{ background: "var(--teal)", color: "var(--on-teal)" }}
                      >
                        {checkingMarket ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
                        {checkingMarket ? "กำลังค้นหาราคาตลาด..." : "AI เทียบราคาตลาดวันนี้"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
                        <div style={{ color: "var(--muted)" }}>ราคาล่าสุด (ต่อ{activeItem.unit})</div>
                        <div className="text-base font-bold font-mono">{formatUnitPrice(activeItem.unitPriceLatest, activeItem.unit)}</div>
                        <div className="text-[10px]" style={{ color: "var(--muted)" }}>
                          จ่าย ฿{activeItem.latest.price.toLocaleString()} ได้ {activeItem.latest.qty} {activeItem.latest.unit}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
                        <div style={{ color: "var(--muted)" }}>เฉลี่ยครั้งก่อนๆ (ต่อ{activeItem.unit})</div>
                        <div className="text-base font-bold font-mono">
                          {activeItem.histAvgUnitPrice !== null ? formatUnitPrice(activeItem.histAvgUnitPrice, activeItem.unit) : "—"}
                        </div>
                        <div className="text-[10px]" style={{ color: !activeItem.hasComparison ? "var(--muted)" : activeItem.diffPctVsAvg > 0 ? "var(--neg)" : "var(--pos)" }}>
                          {activeItem.hasComparison
                            ? `ล่าสุด ${activeItem.diffPctVsAvg >= 0 ? "+" : ""}${activeItem.diffPctVsAvg.toFixed(1)}% เทียบเฉลี่ยเดิม`
                            : "ยังไม่มีครั้งก่อนให้เทียบ"}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl" style={{ background: "var(--pos-soft)" }}>
                        <div style={{ color: "var(--muted)" }}>ถูกสุดที่เคยเจอ (ต่อ{activeItem.unit})</div>
                        <div className="text-base font-bold font-mono" style={{ color: "var(--pos)" }}>{formatUnitPrice(activeItem.minUnitPrice, activeItem.unit)}</div>
                        <div className="text-[10px] truncate" style={{ color: "var(--muted)" }}>ที่ {activeItem.bestStore}</div>
                      </div>
                      <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
                        <div style={{ color: "var(--muted)" }}>แพงสุดที่เคยเจอ (ต่อ{activeItem.unit})</div>
                        <div className="text-base font-bold font-mono" style={{ color: "var(--neg)" }}>{formatUnitPrice(activeItem.maxUnitPrice, activeItem.unit)}</div>
                        <div className="text-[10px]" style={{ color: "var(--muted)" }}>ส่วนต่าง {formatUnitPrice(activeItem.maxUnitPrice - activeItem.minUnitPrice, activeItem.unit)}</div>
                      </div>
                    </div>
                    {activeItem.otherUnitCount > 0 && (
                      <div className="text-[11px]" style={{ color: "var(--amber)" }}>
                        มี {activeItem.otherUnitCount} รายการที่บันทึกเป็นหน่วยอื่น (ไม่ใช่ &quot;{activeItem.unit}&quot;) จึงไม่นำมาเทียบราคาและไม่แสดงในกราฟ
                      </div>
                    )}

                    {/* Price History Chart */}
                    <div className="relative h-56 pt-2">
                      <canvas ref={chartRef} />
                    </div>
                  </div>

                  {/* AI Market Comparison Result */}
                  {marketMsg && (
                    <div className="p-3 rounded-xl text-xs font-semibold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                      {marketMsg}
                    </div>
                  )}

                  {activeMarket && (
                    <div className="t2-card rounded-3xl p-5 space-y-3 text-xs border-2" style={{ borderColor: "var(--teal)" }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-sm flex items-center gap-1.5">
                          <Store className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> เทียบราคาตลาดวันนี้: {activeMarket.itemName}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm" style={{ color: "var(--teal-ink)" }}>
                            เฉลี่ยตลาด ฿{activeMarket.marketAvgPrice} ({activeItem.latest.qty} {activeItem.latest.unit})
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full font-bold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                            {activeMarket.verdict}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(activeMarket.stores || []).map((st, idx) => (
                          <div key={idx} className="p-2.5 rounded-xl border flex items-center justify-between gap-2" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                            <div className="min-w-0">
                              <div className="font-bold truncate">{st.store}</div>
                              {st.promoNote && <div className="text-[11px] truncate" style={{ color: "var(--muted)" }}>{st.promoNote}</div>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold text-sm">฿{st.price}</span>
                              {safeHttpUrl(st.url) && (
                                <a href={safeHttpUrl(st.url)} target="_blank" rel="noreferrer" className="p-1 opacity-75 hover:opacity-100" style={{ color: "var(--teal-ink)" }}>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="p-3 rounded-xl space-y-1" style={{ background: "var(--teal-soft)" }}>
                          <div className="font-bold flex items-center gap-1" style={{ color: "var(--teal-ink)" }}>
                            <Calendar className="w-3.5 h-3.5" /> คำแนะนำจังหวะซื้อ
                          </div>
                          <p>{activeMarket.timingAdvice}</p>
                        </div>
                        <div className="p-3 rounded-xl space-y-1" style={{ background: "var(--surface-2)" }}>
                          <div className="font-bold flex items-center gap-1">
                            <Tag className="w-3.5 h-3.5" /> วิเคราะห์ซื้อเยอะ / แพ็กใหญ่
                          </div>
                          <p style={{ color: "var(--muted)" }}>{activeMarket.bulkAdvice}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Detailed History Table */}
                  <div className="t2-card rounded-3xl p-5 space-y-2 text-xs">
                    <div className="font-bold text-sm">ประวัติการบันทึกทั้งหมดของ {activeItem.name}</div>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                      {[...activeItem.records].reverse().map((r) => (
                        <div key={r.id} className="p-2.5 rounded-xl border flex items-center justify-between gap-2" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                          <div className="min-w-0">
                            <div className="font-bold flex items-center gap-1.5 flex-wrap">
                              <span>{r.store}</span>
                              <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>({r.qty} {r.unit})</span>
                              {r.isPromo && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                                  ป้ายลดราคา
                                </span>
                              )}
                            </div>
                            <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                              {r.date} {r.note ? `• ${r.note}` : ""}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <div className="font-mono font-bold text-sm">฿{r.price.toLocaleString()}</div>
                              <div className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>{formatUnitPrice(unitPriceOf(r), normUnit(r.unit))}</div>
                            </div>
                            <button onClick={() => handleDeleteRecord(r.id)} title="ลบ" className="p-1 opacity-70 hover:opacity-100" style={{ color: "var(--neg)" }}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
