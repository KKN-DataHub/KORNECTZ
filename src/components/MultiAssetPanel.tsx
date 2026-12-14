"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bitcoin,
  Building2,
  Coins,
  FileText,
  Landmark,
  Plus,
  RotateCw,
  ShieldCheck,
  Ticket,
  Trash2,
  TrendingUp,
} from "lucide-react";

export type MultiAssetType = "gold" | "btc" | "eth" | "sol" | "gpf" | "coop" | "lottery" | "bond" | "fund";

export interface MultiAssetItem {
  id: string;
  type: MultiAssetType;
  name: string;
  quantity: number;      // ทอง (บาททอง), คริปโต (เหรียญ), อื่นๆ (ใส่ 1)
  costThb: number;       // ต้นทุนรวม (บาท)
  manualValueThb: number;// มูลค่าปัจจุบัน (บาท) สำหรับ กบข./สหกรณ์/สลาก/ตราสารหนี้/กองทุน
  yieldPct: number;      // ดอกเบี้ย / ปันผลคาดหวัง (% ต่อปี)
  maturityDate?: string; // วันครบกำหนด (YYYY-MM-DD) สำหรับสลาก / หุ้นกู้
  note?: string;
}

export interface LiveAssetPrices {
  updatedAt: string;
  usdThb: number;
  goldUsdOz: number;
  goldThbBaht: number;
  btcUsd: number;
  btcThb: number;
  ethUsd: number;
  ethThb: number;
  solUsd: number;
  solThb: number;
}

export const MULTI_ASSETS_KEY = "korn_multi_assets_v1";
export const LIVE_PRICES_CACHE_KEY = "korn_live_asset_prices_v1";

export const ASSET_TYPE_META: Record<
  MultiAssetType,
  { label: string; short: string; unit: string; live: boolean; color: string; softBg: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  gold:    { label: "ทองคำแท่ง 96.5% (ราคาสด)", short: "ทองคำ", unit: "บาททอง", live: true, color: "#d97706", softBg: "rgba(217,119,6,0.13)", Icon: Coins },
  btc:     { label: "Bitcoin (BTC ราคาสด)", short: "BTC", unit: "BTC", live: true, color: "#ea580c", softBg: "rgba(234,88,12,0.13)", Icon: Bitcoin },
  eth:     { label: "Ethereum (ETH ราคาสด)", short: "ETH", unit: "ETH", live: true, color: "#6366f1", softBg: "rgba(99,102,241,0.13)", Icon: Bitcoin },
  sol:     { label: "Solana (SOL ราคาสด)", short: "SOL", unit: "SOL", live: true, color: "#8b5cf6", softBg: "rgba(139,92,246,0.13)", Icon: Bitcoin },
  gpf:     { label: "กบข. (กองทุนบำเหน็จบำนาญฯ)", short: "กบข.", unit: "บัญชี", live: false, color: "#0f766e", softBg: "rgba(15,118,110,0.13)", Icon: Landmark },
  coop:    { label: "สหกรณ์ออมทรัพย์ (หุ้น/เงินฝาก)", short: "สหกรณ์", unit: "บัญชี", live: false, color: "#15803d", softBg: "rgba(21,128,61,0.13)", Icon: Building2 },
  lottery: { label: "สลากออมทรัพย์ (ออมสิน/ธ.ก.ส.)", short: "สลากออมทรัพย์", unit: "ชุด", live: false, color: "#db2777", softBg: "rgba(219,39,119,0.13)", Icon: Ticket },
  bond:    { label: "ตราสารหนี้ (หุ้นกู้ / พันธบัตร)", short: "ตราสารหนี้", unit: "รายการ", live: false, color: "#2563eb", softBg: "rgba(37,99,235,0.13)", Icon: FileText },
  fund:    { label: "ตราสารทุน / กองทุนรวม (RMF/SSF)", short: "กองทุน/ตราสารทุน", unit: "กองทุน", live: false, color: "#7c3aed", softBg: "rgba(124,58,237,0.13)", Icon: TrendingUp },
};

export function computeAssetValueThb(item: MultiAssetItem, prices: LiveAssetPrices | null): number {
  if (item.type === "gold" && prices?.goldThbBaht) return item.quantity * prices.goldThbBaht;
  if (item.type === "btc" && prices?.btcThb) return item.quantity * prices.btcThb;
  if (item.type === "eth" && prices?.ethThb) return item.quantity * prices.ethThb;
  if (item.type === "sol" && prices?.solThb) return item.quantity * prices.solThb;
  return item.manualValueThb || 0;
}

export function loadMultiAssetsTotalThb(): {
  total: number;
  goldCrypto: number;
  thaiInst: number;
  items: MultiAssetItem[];
  byType: Partial<Record<MultiAssetType, number>>;
} {
  try {
    const raw = localStorage.getItem(MULTI_ASSETS_KEY);
    const pRaw = localStorage.getItem(LIVE_PRICES_CACHE_KEY);
    const items: MultiAssetItem[] = raw ? JSON.parse(raw) : [];
    const prices: LiveAssetPrices | null = pRaw ? JSON.parse(pRaw) : null;
    if (!Array.isArray(items)) return { total: 0, goldCrypto: 0, thaiInst: 0, items: [], byType: {} };
    let total = 0;
    let goldCrypto = 0;
    let thaiInst = 0;
    const byType: Partial<Record<MultiAssetType, number>> = {};
    items.forEach((it) => {
      const v = computeAssetValueThb(it, prices);
      total += v;
      byType[it.type] = (byType[it.type] || 0) + v;
      if (it.type === "gold" || it.type === "btc" || it.type === "eth" || it.type === "sol") goldCrypto += v;
      else thaiInst += v;
    });
    return { total, goldCrypto, thaiInst, items, byType };
  } catch {
    return { total: 0, goldCrypto: 0, thaiInst: 0, items: [], byType: {} };
  }
}

export default function MultiAssetPanel() {
  const [items, setItems] = useState<MultiAssetItem[]>([]);
  const [prices, setPrices] = useState<LiveAssetPrices | null>(null);
  const [loadingPrices, setLoadingPrices] = useState(false);

  const [form, setForm] = useState({
    type: "gold" as MultiAssetType,
    name: "",
    quantity: "1",
    costThb: "",
    manualValueThb: "",
    yieldPct: "3.5",
    maturityDate: "",
    note: "",
  });

  function loadLocal() {
    try {
      const raw = localStorage.getItem(MULTI_ASSETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const pRaw = localStorage.getItem(LIVE_PRICES_CACHE_KEY);
      if (pRaw) setPrices(JSON.parse(pRaw));
    } catch {}
  }

  async function refreshLivePrices(showToast = false) {
    setLoadingPrices(true);
    try {
      const res = await fetch("/api/assets-price", { cache: "no-store" });
      const data = await res.json();
      if (data?.ok) {
        setPrices(data);
        try {
          localStorage.setItem(LIVE_PRICES_CACHE_KEY, JSON.stringify(data));
          window.dispatchEvent(new Event("korn-data-updated"));
        } catch {}
        if (showToast) {
          window.dispatchEvent(
            new CustomEvent("korn-toast", {
              detail: { text: `อัปเดตราคาทอง (฿${data.goldThbBaht.toLocaleString()}/บาท) & BTC สดแล้ว`, tone: "pos" },
            })
          );
          window.dispatchEvent(
            new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: "อัปเดตราคาทอง & คริปโตสดแล้ว!" } })
          );
        }
      }
    } catch {
    } finally {
      setLoadingPrices(false);
    }
  }

  useEffect(() => {
    loadLocal();
    refreshLivePrices(false);
    const onUp = () => loadLocal();
    window.addEventListener("korn-data-updated", onUp);
    return () => window.removeEventListener("korn-data-updated", onUp);
  }, []);

  function saveItems(next: MultiAssetItem[]) {
    setItems(next);
    try {
      localStorage.setItem(MULTI_ASSETS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const meta = ASSET_TYPE_META[form.type];
    const qty = parseFloat(form.quantity) || 1;
    const manualVal = parseFloat(form.manualValueThb) || 0;
    const cost = parseFloat(form.costThb) || (meta.live ? 0 : manualVal);
    if (!meta.live && manualVal <= 0) return;

    const newItem: MultiAssetItem = {
      id: `ma_${Date.now()}`,
      type: form.type,
      name: form.name.trim() || meta.short,
      quantity: meta.live ? qty : 1,
      costThb: cost,
      manualValueThb: meta.live ? 0 : manualVal,
      yieldPct: parseFloat(form.yieldPct) || 0,
      maturityDate: form.maturityDate || undefined,
      note: form.note.trim() || undefined,
    };

    saveItems([newItem, ...items]);
    setForm({ ...form, name: "", costThb: "", manualValueThb: "", note: "" });
    try {
      window.dispatchEvent(
        new CustomEvent("korn-toast", { detail: { text: `เพิ่มสินทรัพย์ "${newItem.name}" เข้าพอร์ตความมั่งคั่งแล้ว`, tone: "pos" } })
      );
      window.dispatchEvent(
        new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: `เพิ่ม ${newItem.name} เข้าฝักเรียบร้อย!` } })
      );
    } catch {}
  }

  const stats = useMemo(() => {
    let totalVal = 0;
    let totalCost = 0;
    let annualIncome = 0;
    items.forEach((it) => {
      const v = computeAssetValueThb(it, prices);
      totalVal += v;
      totalCost += it.costThb > 0 ? it.costThb : v;
      annualIncome += v * ((it.yieldPct || 0) / 100);
    });
    const pl = totalVal - totalCost;
    const plPct = totalCost > 0 ? (pl / totalCost) * 100 : 0;
    return { totalVal, totalCost, pl, plPct, annualIncome };
  }, [items, prices]);

  const activeMeta = ASSET_TYPE_META[form.type];

  return (
    <div className="space-y-3">
      {/* Live Real-Time Gold & Crypto Ticker Strip */}
      <div className="t2-card rounded-2xl p-3.5 sm:p-4 border space-y-2.5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-sm font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>ราคาทองคำ &amp; คริปโตสด</h3>
          </div>
          <button
            type="button"
            onClick={() => refreshLivePrices(true)}
            disabled={loadingPrices}
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1"
            style={{ background: "var(--surface-2)", color: "var(--teal-ink)", borderColor: "var(--border)" }}
          >
            <RotateCw className={`w-3 h-3 ${loadingPrices ? "animate-spin" : ""}`} />
            {loadingPrices ? "อัปเดต..." : "อัปเดตสด"}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl border" style={{ background: "rgba(217,119,6,0.09)", borderColor: "var(--border)" }}>
            <div className="text-[11px] font-bold" style={{ color: "#b45309" }}>🥇 ทองคำแท่ง 96.5% (ไทย)</div>
            <div className="mt-1 text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--strong)" }}>
              {prices ? `฿${prices.goldThbBaht.toLocaleString()}` : "..."}
              <span className="text-[10px] font-normal ml-1">/บาท</span>
            </div>
            <div className="text-[10px] font-mono" style={{ color: "var(--muted)" }}>
              Spot ${prices?.goldUsdOz.toLocaleString() || "-"} / oz
            </div>
          </div>

          <div className="p-3 rounded-2xl border" style={{ background: "rgba(234,88,12,0.09)", borderColor: "var(--border)" }}>
            <div className="text-[11px] font-bold" style={{ color: "#c2410c" }}>₿ Bitcoin (BTC)</div>
            <div className="mt-1 text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--strong)" }}>
              {prices ? `฿${prices.btcThb.toLocaleString()}` : "..."}
            </div>
            <div className="text-[10px] font-mono" style={{ color: "var(--muted)" }}>
              ${prices?.btcUsd.toLocaleString() || "-"} USD
            </div>
          </div>

          <div className="p-3 rounded-2xl border" style={{ background: "rgba(99,102,241,0.09)", borderColor: "var(--border)" }}>
            <div className="text-[11px] font-bold" style={{ color: "#4f46e5" }}>◆ Ethereum (ETH)</div>
            <div className="mt-1 text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--strong)" }}>
              {prices ? `฿${prices.ethThb.toLocaleString()}` : "..."}
            </div>
            <div className="text-[10px] font-mono" style={{ color: "var(--muted)" }}>
              ${prices?.ethUsd.toLocaleString() || "-"} USD
            </div>
          </div>

          <div className="p-3 rounded-2xl border" style={{ background: "rgba(139,92,246,0.09)", borderColor: "var(--border)" }}>
            <div className="text-[11px] font-bold" style={{ color: "#7c3aed" }}>◎ Solana (SOL)</div>
            <div className="mt-1 text-base sm:text-lg font-extrabold font-mono" style={{ color: "var(--strong)" }}>
              {prices ? `฿${prices.solThb.toLocaleString()}` : "..."}
            </div>
            <div className="text-[10px] font-mono" style={{ color: "var(--muted)" }}>
              ${prices?.solUsd.toLocaleString() || "-"} USD
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Asset Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="t2-card rounded-2xl p-4 border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div style={{ color: "var(--muted)" }}>มูลค่าสินทรัพย์ทางเลือก &amp; ตราสารรวม</div>
          <div className="mt-1 text-xl font-extrabold font-mono" style={{ color: "var(--strong)" }}>
            ฿{Math.round(stats.totalVal).toLocaleString()}
          </div>
          <div className="text-[11px] mt-0.5" style={{ color: "var(--muted)" }}>{items.length} รายการ (รวมเข้า Net Worth อัตโนมัติ)</div>
        </div>
        <div className="t2-card rounded-2xl p-4 border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div style={{ color: "var(--muted)" }}>กำไร / ขาดทุนประเมิน (P/L)</div>
          <div className="mt-1 text-xl font-extrabold font-mono" style={{ color: stats.pl >= 0 ? "var(--pos)" : "var(--neg)" }}>
            {stats.pl >= 0 ? "+" : "-"}฿{Math.round(Math.abs(stats.pl)).toLocaleString()}
          </div>
          <div className="text-[11px] font-mono mt-0.5" style={{ color: stats.pl >= 0 ? "var(--pos)" : "var(--neg)" }}>
            {stats.pl >= 0 ? "+" : ""}{stats.plPct.toFixed(2)}% เทียบต้นทุน
          </div>
        </div>
        <div className="t2-card rounded-2xl p-4 border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div style={{ color: "var(--muted)" }}>ดอกเบี้ย / ปันผลคาดการณ์ต่อปี</div>
          <div className="mt-1 text-xl font-extrabold font-mono" style={{ color: "var(--pos)" }}>
            +฿{Math.round(stats.annualIncome).toLocaleString()}/ปี
          </div>
          <div className="text-[11px] font-mono mt-0.5" style={{ color: "var(--muted)" }}>
            เฉลี่ย ~฿{Math.round(stats.annualIncome / 12).toLocaleString()} / เดือน
          </div>
        </div>
      </div>

      {/* Add Form + Asset List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 t2-card rounded-3xl p-5 border space-y-3 text-xs"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <Plus className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> เพิ่มสินทรัพย์ (ทอง · BTC · กบข. · สหกรณ์ · สลาก · ตราสาร)
          </h3>

          <div>
            <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>ประเภทสินทรัพย์</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as MultiAssetType })}
              className="w-full px-3 py-2 rounded-xl border font-semibold"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            >
              {(Object.keys(ASSET_TYPE_META) as MultiAssetType[]).map((k) => (
                <option key={k} value={k}>{ASSET_TYPE_META[k].label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>ชื่อรายการ / สถาบัน</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={
                form.type === "gold" ? "เช่น ทองคำแท่งฮั่วเซ่งเฮง / แอปออมทอง" :
                form.type === "gpf" ? "เช่น กบข. แผนสมดุลตามอายุ" :
                form.type === "coop" ? "เช่น สหกรณ์ออมทรัพย์ครู / หน่วยงาน" :
                form.type === "lottery" ? "เช่น สลากออมสินพิเศษ 2 ปี" :
                form.type === "bond" ? "เช่น หุ้นกู้ PTT / พันธบัตรออมทรัพย์" :
                "ระบุชื่อสินทรัพย์"
              }
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {activeMeta.live ? (
              <div>
                <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>จำนวน ({activeMeta.unit})</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border font-mono"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                />
              </div>
            ) : (
              <div>
                <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>มูลค่าปัจจุบัน (฿)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.manualValueThb}
                  onChange={(e) => setForm({ ...form, manualValueThb: e.target.value })}
                  placeholder="เช่น 250000"
                  className="w-full px-3 py-2 rounded-xl border font-mono"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                />
              </div>
            )}

            <div>
              <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>ต้นทุนรวม (฿ · ไม่บังคับ)</label>
              <input
                type="number"
                step="any"
                value={form.costThb}
                onChange={(e) => setForm({ ...form, costThb: e.target.value })}
                placeholder="ใส่เพื่อคำนวณ P/L"
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>ดอกเบี้ย/ปันผล (%/ปี)</label>
              <input
                type="number"
                step="0.1"
                value={form.yieldPct}
                onChange={(e) => setForm({ ...form, yieldPct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold" style={{ color: "var(--muted)" }}>วันครบกำหนด (ถ้ามี)</label>
              <input
                type="date"
                value={form.maturityDate}
                onChange={(e) => setForm({ ...form, maturityDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="t2-spring-btn w-full py-2.5 rounded-2xl font-bold shadow-md flex items-center justify-center gap-1.5"
            style={{ background: "var(--teal)", color: "var(--on-teal)" }}
          >
            <Plus className="w-4 h-4" /> บันทึกเข้าพอร์ตความมั่งคั่ง
          </button>
        </form>

        {/* Asset List */}
        <div className="lg:col-span-7 t2-card rounded-3xl p-5 border space-y-3 text-xs" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" style={{ color: "var(--pos)" }} /> รายการสินทรัพย์ทั้งหมด ({items.length})
            </h3>
            <span className="text-[11px]" style={{ color: "var(--muted)" }}>ซิงก์ขึ้น Google Sheet อัตโนมัติเมื่อกดบันทึก Sheet</span>
          </div>

          {items.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed text-center space-y-1.5" style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--muted)" }}>
              <div className="font-bold">ยังไม่มีรายการสินทรัพย์ทางเลือก / ตราสาร</div>
              <div className="text-[11px]">ลองเพิ่ม ทองคำ, Bitcoin, กบข., สหกรณ์, สลากออมทรัพย์ หรือหุ้นกู้ทางซ้าย — ระบบจะรวมเข้า Net Worth อัตโนมัติครับ</div>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {items.map((it) => {
                const meta = ASSET_TYPE_META[it.type];
                const curVal = computeAssetValueThb(it, prices);
                const cost = it.costThb > 0 ? it.costThb : curVal;
                const pl = curVal - cost;
                const plPct = cost > 0 ? (pl / cost) * 100 : 0;
                return (
                  <div
                    key={it.id}
                    className="p-3.5 rounded-2xl border flex items-center justify-between gap-3"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ background: meta.softBg, color: meta.color }}>
                        <meta.Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold truncate">{it.name}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: meta.softBg, color: meta.color }}>
                            {meta.short}
                          </span>
                          {meta.live && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-emerald-500/15 text-emerald-700">
                              LIVE · {it.quantity} {meta.unit}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] mt-0.5 flex flex-wrap gap-x-3" style={{ color: "var(--muted)" }}>
                          {it.yieldPct > 0 && <span>ผลตอบแทน {it.yieldPct}%/ปี</span>}
                          {it.maturityDate && <span>ครบกำหนด {it.maturityDate}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <div className="font-mono font-extrabold text-sm" style={{ color: "var(--strong)" }}>
                          ฿{Math.round(curVal).toLocaleString()}
                        </div>
                        {it.costThb > 0 && (
                          <div className="font-mono text-[10.5px] font-bold" style={{ color: pl >= 0 ? "var(--pos)" : "var(--neg)" }}>
                            {pl >= 0 ? "+" : ""}{plPct.toFixed(1)}%
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => saveItems(items.filter((x) => x.id !== it.id))}
                        aria-label={`ลบ ${it.name}`}
                        className="p-1.5 rounded-xl hover:bg-red-500/15 transition"
                        style={{ color: "var(--neg)" }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
