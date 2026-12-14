"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Coins,
  Cpu,
  ExternalLink,
  Flame,
  Newspaper,
  PieChart,
  Plus,
  Receipt,
  RotateCw,
  Search,
  ShoppingBag,
  Tag,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Undo2,
  Wallet,
  Zap,
} from "lucide-react";
import { FxRates, MacroEvent, WatchlistItem } from "@/lib/types";
import { formatDisplayMoney } from "@/lib/finance";
import {
  computeGoodsInsights,
  GOODS_MARKET_CACHE_KEY,
  GOODS_STORAGE_KEY,
  GoodsPriceRecord,
  MarketPriceCheck,
} from "@/components/GoodsPricePanel";
import {
  ASSET_TYPE_META,
  LIVE_PRICES_CACHE_KEY,
  LiveAssetPrices,
  loadMultiAssetsTotalThb,
  MultiAssetType,
} from "@/components/MultiAssetPanel";
import CornNect3DModel from "@/components/CornNect3DModel";
import { CornyQuickMenuOverlay, Korn3dMarketDeck, MenuDeckModule } from "@/components/MotionShowcase";
import { safeHttpUrl } from "@/lib/safeUrl";

interface LedgerEntryMini {
  id: string;
  date: string;
  type: "expense" | "income";
  amount: number;
}

function getLocalDateStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function OverviewPanel({
  totalStockThb,
  totalPLThb,
  totalPLPct,
  portYield,
  holdingsCount,
  ccy,
  fx,
  events,
  newsUpdatedAt,
  liveHeadlines,
  watchlist = [],
  userGeminiKey = "",
  ownerSecret = "",
  onSelectStock,
  onNavigate,
  onOpenAddStock,
  onRequireConnect,
}: {
  totalStockThb: number;
  totalPLThb: number;
  totalPLPct: number;
  portYield: number;
  holdingsCount: number;
  ccy: "THB" | "USD";
  fx: FxRates;
  events: MacroEvent[];
  eventsUpdatedAt: string;
  newsUpdatedAt: string;
  liveHeadlines: Array<{ title: string; link: string; pubDate: string }>;
  watchlist?: WatchlistItem[];
  userGeminiKey?: string;
  ownerSecret?: string;
  onSelectStock?: (sym: string, yahooSym?: string, name?: string) => void;
  onNavigate: (tab: "overview" | "finance" | "goods" | "portfolio" | "market_ai" | "news" | "guide") => void;
  onOpenAddStock?: () => void;
  onRequireConnect?: (reason: string) => void;
}) {
  const [ledger, setLedger] = useState<LedgerEntryMini[]>([]);
  const [wealth, setWealth] = useState({ cash: 0, otherAssets: 0, debt: 0, monthlyExp: 25000 });
  const [multiAssetTotal, setMultiAssetTotal] = useState(0);
  const [multiAssetByType, setMultiAssetByType] = useState<Partial<Record<MultiAssetType, number>>>({});
  const [livePrices, setLivePrices] = useState<
    (LiveAssetPrices & {
      indices?: Array<{ sym: string; label: string; price: number; changePct: number; unit?: string }>;
      futures?: Array<{ sym: string; label: string; price: number; changePct: number; unit?: string }>;
      currencies?: Array<{ sym: string; label: string; price: number; changePct: number; unit?: string }>;
    }) | null
  >(null);
  const [marketCat, setMarketCat] = useState<"indices" | "gold" | "crypto" | "currencies">("indices");
  const [goods, setGoods] = useState<GoodsPriceRecord[]>([]);
  const [marketCache, setMarketCache] = useState<Record<string, MarketPriceCheck>>({});
  const [checkingDeal, setCheckingDeal] = useState(false);
  const [dealStatusMsg, setDealStatusMsg] = useState<string | null>(null);
  const [cornyMenuOpen, setCornyMenuOpen] = useState(false);
  const [expandedNewsIdx, setExpandedNewsIdx] = useState<number | null>(null);
  const [undoState, setUndoState] = useState<{ label: string; prevGoods: GoodsPriceRecord[]; prevLedgerRaw: string | null } | null>(null);

  // Next-Gen 3D + Liquid Glass + Gamified Home States
  const [activeWorld, setActiveWorld] = useState<"overview" | "finance" | "portfolio" | "goods">("overview");
  const [worldFlipping, setWorldFlipping] = useState(false);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [holoTilt, setHoloTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  const [completedQuests, setCompletedQuests] = useState<string[]>([]);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [streakDays, setStreakDays] = useState(1);

  useEffect(() => {
    try {
      const today = getLocalDateStr();
      const qRaw = localStorage.getItem(`korn_daily_quests_${today}`);
      if (qRaw) {
        const parsed = JSON.parse(qRaw);
        if (Array.isArray(parsed)) setCompletedQuests(parsed);
      }
      const sRaw = localStorage.getItem("korn_streak_v1");
      if (sRaw) {
        const s = JSON.parse(sRaw);
        if (s?.lastDate === today) {
          setStreakDays(Math.max(1, Number(s.count) || 1));
        } else {
          const yest = new Date();
          yest.setDate(yest.getDate() - 1);
          const nextCount = s?.lastDate === getLocalDateStr(yest) ? (Number(s.count) || 1) + 1 : 1;
          setStreakDays(nextCount);
          localStorage.setItem("korn_streak_v1", JSON.stringify({ lastDate: today, count: nextCount }));
        }
      } else {
        localStorage.setItem("korn_streak_v1", JSON.stringify({ lastDate: today, count: 1 }));
      }
    } catch {}
  }, []);

  function switchWorld(next: "overview" | "finance" | "portfolio" | "goods") {
    if (next === activeWorld) return;
    setWorldFlipping(true);
    setTimeout(() => {
      setActiveWorld(next);
      setWorldFlipping(false);
    }, 130);
  }

  function toggleDailyQuest(id: string, xpGain: number, label: string) {
    const today = getLocalDateStr();
    setCompletedQuests((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(`korn_daily_quests_${today}`, JSON.stringify(next));
      } catch {}
      if (!exists) {
        window.dispatchEvent(
          new CustomEvent("korn-mascot-react", {
            detail: { type: "celebrate", message: `เยี่ยมเลย! ทำภารกิจ "${label}" สำเร็จ +${xpGain} XP ⚡` },
          })
        );
      }
      return next;
    });
  }

  function handleHeroPointerMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const ry = (px - 0.5) * 9;
    const rx = (0.5 - py) * 7;
    setHoloTilt({ rx, ry, gx: Math.round(px * 100), gy: Math.round(py * 100), active: true });
  }

  function handleHeroPointerLeave() {
    setHoloTilt({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });
  }

  function loadLocalData() {
    try {
      const l = localStorage.getItem("korn_personal_ledger_v10");
      if (l) {
        const parsed = JSON.parse(l);
        if (Array.isArray(parsed)) setLedger(parsed);
      }
      const h = localStorage.getItem("korn_hub_quick_v7");
      if (h) {
        const p = JSON.parse(h);
        setWealth({
          cash: Number(p.cash) || 0,
          otherAssets: Number(p.otherAssets) || 0,
          debt: Number(p.debt) || 0,
          monthlyExp: Number(p.monthlyExp) || 25000,
        });
      }
      const g = localStorage.getItem(GOODS_STORAGE_KEY);
      if (g) {
        const parsedG = JSON.parse(g);
        if (Array.isArray(parsedG)) setGoods(parsedG);
      }
      const mc = localStorage.getItem(GOODS_MARKET_CACHE_KEY);
      if (mc) {
        const parsedMc = JSON.parse(mc);
        if (parsedMc && typeof parsedMc === "object") setMarketCache(parsedMc);
      }
      const lp = localStorage.getItem(LIVE_PRICES_CACHE_KEY);
      if (lp) {
        setLivePrices(JSON.parse(lp));
      }
      const multi = loadMultiAssetsTotalThb();
      setMultiAssetTotal(multi.total);
      setMultiAssetByType(multi.byType || {});
    } catch {}
  }

  useEffect(() => {
    loadLocalData();
    const onUpdate = () => loadLocalData();
    window.addEventListener("korn-data-updated", onUpdate);
    // Refresh live indices, futures, gold, crypto & FX prices
    fetch("/api/assets-price")
      .then((r) => r.json())
      .then((j) => {
        if (j?.ok) {
          setLivePrices(j);
          try {
            localStorage.setItem(LIVE_PRICES_CACHE_KEY, JSON.stringify(j));
          } catch {}
        }
      })
      .catch(() => {});
    return () => window.removeEventListener("korn-data-updated", onUpdate);
  }, []);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const hr = now.getHours();
  const greeting = hr < 12 ? "สวัสดีตอนเช้า" : hr < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";

  const financeStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    ledger.forEach((x) => {
      if (x.date && x.date.startsWith(currentMonth)) {
        if (x.type === "income") income += x.amount;
        else expense += x.amount;
      }
    });
    const net = income - expense;
    const savingRate = income > 0 ? Math.max(0, Math.min(100, (net / income) * 100)) : 0;
    const combinedOther = wealth.otherAssets + multiAssetTotal;
    const netWorth = wealth.cash + totalStockThb + combinedOther - wealth.debt;
    const effExp = Math.max(wealth.monthlyExp, expense);
    const emergencyMonths = effExp > 0 ? wealth.cash / effExp : 0;
    const emergencyPct = Math.min(100, (emergencyMonths / 6) * 100);
    // Health score 0-100
    const score = Math.min(
      100,
      Math.round(
        (emergencyPct * 0.45) +
          (Math.min(100, savingRate * 2) * 0.35) +
          (wealth.debt <= 0 ? 20 : Math.max(0, 20 - (wealth.debt / Math.max(1, netWorth + wealth.debt)) * 20))
      )
    );
    return { income, expense, net, savingRate, netWorth, combinedOther, emergencyMonths, emergencyPct, score };
  }, [ledger, wealth, multiAssetTotal, totalStockThb, currentMonth]);

  // Non-zero asset breakdown (hide ฿0 automatically!)
  const nonZeroAssets = useMemo(() => {
    const rows: Array<{ id: string; label: string; value: number; color: string }> = [];
    if (totalStockThb > 0) {
      rows.push({ id: "stocks", label: `📊 พอร์ตหุ้นโลก (${holdingsCount} ตัว)`, value: totalStockThb, color: "var(--teal)" });
    }
    if (wealth.cash > 0) {
      rows.push({ id: "cash", label: "💵 เงินสด / เงินฝาก", value: wealth.cash, color: "var(--pos)" });
    }
    (Object.entries(multiAssetByType) as Array<[MultiAssetType, number]>).forEach(([type, val]) => {
      if (val && val > 0) {
        const meta = ASSET_TYPE_META[type];
        rows.push({ id: type, label: meta ? meta.short : type, value: val, color: meta?.color || "var(--amber)" });
      }
    });
    if (wealth.otherAssets > 0) {
      rows.push({ id: "other", label: "📦 ทรัพย์สินอื่น", value: wealth.otherAssets, color: "var(--violet)" });
    }
    const gross = rows.reduce((s, r) => s + r.value, 0);
    return rows
      .sort((a, b) => b.value - a.value)
      .map((r) => ({ ...r, pct: gross > 0 ? Math.round((r.value / gross) * 100) : 0 }));
  }, [totalStockThb, holdingsCount, wealth.cash, wealth.otherAssets, multiAssetByType]);

  // Goods insights: Running Low + Web-checked / Historical Deals
  const goodsInsights = useMemo(() => computeGoodsInsights(goods), [goods]);
  const restockItems = useMemo(() => goodsInsights.filter((x) => x.dueSoon).slice(0, 4), [goodsInsights]);

  const goodDealHighlights = useMemo(() => {
    return goodsInsights
      .map((item) => {
        const cached = marketCache[item.name] || marketCache[item.name.toLowerCase()];
        const lastPrice = item.latest.price;
        let marketPrice = cached?.marketAvgPrice || 0;
        let comparePrice = lastPrice;
        let compareLabel = "ครั้งล่าสุด";
        let discountPct = 0;
        let sourceNote = "";
        if (marketPrice > 0 && lastPrice > 0) {
          discountPct = Math.round(((marketPrice - lastPrice) / lastPrice) * 100);
          const cheapest = cached?.stores?.length
            ? [...cached.stores].sort((a, b) => a.price - b.price)[0]
            : null;
          if (cheapest && cheapest.price > 0 && cheapest.price < marketPrice) {
            marketPrice = cheapest.price;
            discountPct = Math.round(((marketPrice - lastPrice) / lastPrice) * 100);
            sourceNote = cheapest.store;
          } else {
            sourceNote = cached?.verdict || "ราคาตลาดสด";
          }
        } else if (item.isGoodDeal) {
          discountPct = Math.round(item.diffPctVsAvg);
          marketPrice = item.latest.price;
          const refUnit = item.histAvgUnitPrice ?? item.avgUnitPrice;
          comparePrice = refUnit > 0 ? Math.round(refUnit * item.latest.qty) : lastPrice;
          compareLabel = "เฉลี่ยเดิม";
          sourceNote = item.latest.store || "ประวัติราคาดี";
        }
        return { item, cached, marketPrice, comparePrice, compareLabel, discountPct, sourceNote };
      })
      .filter((x) => x.cached || x.item.isGoodDeal || x.item.latest.isPromo)
      .sort((a, b) => a.discountPct - b.discountPct)
      .slice(0, 3);
  }, [goodsInsights, marketCache]);

  // Quick "Bought" with Monzo-style Undo + Auto-link to Expense Ledger!
  function handleQuickBought(itemName: string, latest: GoodsPriceRecord) {
    const prevGoods = [...goods];
    let prevLedgerRaw: string | null = null;
    const newRec: GoodsPriceRecord = {
      ...latest,
      id: `quick-${Date.now()}`,
      date: getLocalDateStr(),
    };
    const nextGoods = [newRec, ...goods];
    setGoods(nextGoods);
    try {
      localStorage.setItem(GOODS_STORAGE_KEY, JSON.stringify(nextGoods));
      prevLedgerRaw = localStorage.getItem("korn_personal_ledger_v10");
      const prevL = prevLedgerRaw ? JSON.parse(prevLedgerRaw) : [];
      const ledgerItem = {
        id: `tx_quick_${Date.now()}`,
        date: newRec.date,
        type: "expense",
        amount: newRec.price,
        title: `${newRec.itemName} (${newRec.qty} ${newRec.unit})`,
        category: "ช้อปปิ้ง/ของใช้",
        bank: newRec.store || "ร้านค้า",
        note: "เชื่อมอัตโนมัติจากปุ่มซื้อแล้วหน้าแรก",
      };
      const nextL = Array.isArray(prevL) ? [ledgerItem, ...prevL] : [ledgerItem];
      localStorage.setItem("korn_personal_ledger_v10", JSON.stringify(nextL));
      window.dispatchEvent(new Event("korn-data-updated"));
      window.dispatchEvent(
        new CustomEvent("korn-mascot-react", {
          detail: { type: "celebrate", message: `บันทึกซื้อ "${itemName}" + ลงรายจ่ายให้แล้วฮะ 🛍️` },
        })
      );
    } catch {}
    setUndoState({ label: itemName, prevGoods, prevLedgerRaw });
  }

  function handleUndoBought() {
    if (!undoState) return;
    setGoods(undoState.prevGoods);
    try {
      localStorage.setItem(GOODS_STORAGE_KEY, JSON.stringify(undoState.prevGoods));
      if (undoState.prevLedgerRaw !== null) {
        localStorage.setItem("korn_personal_ledger_v10", undoState.prevLedgerRaw);
      }
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
    setUndoState(null);
  }

  // Live web price check from Home using user's purchase history
  async function checkTopItemWebPrice() {
    const target = restockItems[0] || goodsInsights[0];
    if (!target) {
      onNavigate("goods");
      return;
    }
    if (!userGeminiKey.trim() && !ownerSecret.trim()) {
      if (onRequireConnect) {
        onRequireConnect(`เชื่อม Gemini API Key ฟรี เพื่อเช็กราคาเว็บสดของ "${target.name}"`);
      } else {
        onNavigate("goods");
      }
      return;
    }
    setCheckingDeal(true);
    setDealStatusMsg(`กำลังค้นราคาเว็บสดของ "${target.name}"...`);
    try {
      const res = await fetch("/api/price-check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userGeminiKey.trim() ? { "x-user-gemini-key": userGeminiKey.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        body: JSON.stringify({
          itemName: target.name,
          sizeUnit: `${target.latest.qty} ${target.latest.unit}`,
          unit: target.latest.unit,
          userLastPrice: target.latest.price,
          userLastUnitPrice: target.unitPriceLatest,
          userAvgUnitPrice: target.avgUnitPrice,
          userMinUnitPrice: target.minUnitPrice,
        }),
      });
      const json = await res.json();
      if (json.ok && json.data) {
        const nextCache = { ...marketCache, [target.name]: { ...json.data, checkedAt: json.updatedAt } };
        setMarketCache(nextCache);
        try {
          localStorage.setItem(GOODS_MARKET_CACHE_KEY, JSON.stringify(nextCache));
        } catch {}
        setDealStatusMsg(`อัปเดตราคา "${target.name}" แล้ว: ${json.data.verdict || "สำเร็จ"}`);
      } else {
        setDealStatusMsg(json.error || "ไม่สามารถเช็กราคาได้ในขณะนี้");
      }
    } catch {
      setDealStatusMsg("เชื่อมต่อเช็กราคาไม่สำเร็จ");
    } finally {
      setCheckingDeal(false);
    }
  }

  // Dual-mode 3D Deck Menu Modules
  const menuModules: MenuDeckModule[] = useMemo(
    () => [
      {
        id: "portfolio",
        tag: "01 / GLOBAL PORTFOLIO",
        title: "พอร์ตหุ้น 6 ตลาดโลก",
        subtitle: "US · TH · EU · JP · CN · IN + ปันผล DDM",
        metricLabel: "มูลค่าพอร์ต",
        metricValue: formatDisplayMoney(totalStockThb, ccy, fx),
        secondaryLabel: "กำไร/ขาดทุน",
        secondaryValue: `${totalPLThb >= 0 ? "+" : ""}${totalPLPct.toFixed(2)}%`,
        cta: "เปิดพอร์ต & กราฟสด",
        shader: "linear-gradient(125deg, #1d4ed8, #0ea5e9, #6366f1)",
        tab: "portfolio",
        Icon: PieChart,
      },
      {
        id: "finance",
        tag: "02 / WEALTH & SLIP AI",
        title: "ความมั่งคั่ง & สแกนสลิป AI",
        subtitle: "รายรับ-จ่าย · สินทรัพย์ · เป้าหมาย · สุขภาพเงิน",
        metricLabel: "อัตราออมเดือนนี้",
        metricValue: `${financeStats.savingRate.toFixed(0)}%`,
        secondaryLabel: "สุขภาพการเงิน",
        secondaryValue: `${financeStats.score}/100`,
        cta: "เปิดหน้าการเงิน",
        shader: "linear-gradient(125deg, #059669, #10b981, #14b8a6)",
        tab: "finance",
        Icon: Receipt,
      },
      {
        id: "goods",
        tag: "03 / SMART GOODS",
        title: "ของใช้ใกล้หมด & จับโป๊ะป้ายลด",
        subtitle: "เทียบราคาต่อหน่วย + กราฟย้อนหลัง + เช็กราคาเว็บ",
        metricLabel: "ใกล้หมด",
        metricValue: `${restockItems.length} รายการ`,
        secondaryLabel: "ดีลน่าซื้อ",
        secondaryValue: `${goodDealHighlights.length} รายการ`,
        cta: "เช็กราคาของใช้",
        shader: "linear-gradient(125deg, #d97706, #f59e0b, #fb923c)",
        tab: "goods",
        Icon: ShoppingBag,
      },
      {
        id: "market_ai",
        tag: "04 / AI 5-ANGLE",
        title: "AI วิเคราะห์หุ้น 5 มุม",
        subtitle: "งบการเงิน · คู่แข่ง · Bull/Bear · What-If Fair Value",
        metricLabel: "หุ้นพรีเซ็ต",
        metricValue: `${watchlist.length || 34} ตัว`,
        secondaryLabel: "ครอบคลุม",
        secondaryValue: "6 ตลาดโลก",
        cta: "วิเคราะห์หุ้นเลย",
        shader: "linear-gradient(125deg, #4f46e5, #8b5cf6, #ec4899)",
        tab: "market_ai",
        Icon: Cpu,
      },
    ],
    [totalStockThb, ccy, fx, totalPLThb, totalPLPct, financeStats.savingRate, financeStats.score, restockItems.length, goodDealHighlights.length, watchlist.length]
  );

  const annualDivThb = (totalStockThb * portYield) / 100;
  const savingDashOffset = 238.76 * (1 - Math.min(100, financeStats.savingRate) / 100);
  const emergencyDashOffset = 238.76 * (1 - Math.min(100, financeStats.emergencyPct) / 100);

  // Gamified Wealth XP & Daily Quests
  const dailyQuestList = useMemo(
    () => [
      { id: "q_ledger", label: "จดรายรับ-จ่าย หรือสแกนสลิป", xp: 20, tab: "finance" as const },
      { id: "q_port", label: "เช็กพอร์ต & หุ้นน่าสนใจ", xp: 15, tab: "portfolio" as const },
      { id: "q_goods", label: "เช็กของใช้ใกล้หมด / ดีลถูก", xp: 15, tab: "goods" as const },
    ],
    []
  );

  const questXp = useMemo(
    () => dailyQuestList.reduce((sum, q) => (completedQuests.includes(q.id) ? sum + q.xp : sum), 0),
    [dailyQuestList, completedQuests]
  );

  const totalXp = Math.max(
    45,
    holdingsCount * 15 + ledger.length * 8 + goods.length * 10 + Math.round(financeStats.score * 1.5) + questXp
  );
  const wealthLevel = Math.floor(totalXp / 150) + 1;
  const xpInLevel = totalXp % 150;
  const xpPct = Math.min(100, Math.round((xpInLevel / 150) * 100));

  const worldTabs: Array<{ id: "overview" | "finance" | "portfolio" | "goods"; label: string }> = [
    { id: "overview", label: "ภาพรวม" },
    { id: "finance", label: "การเงิน" },
    { id: "portfolio", label: "พอร์ต" },
    { id: "goods", label: "ของใช้" },
  ];
  const activeWorldIdx = Math.max(0, worldTabs.findIndex((w) => w.id === activeWorld));

  return (
    <section className="relative space-y-4 overflow-x-clip">
      {/* Subtle Theme-Adaptive Aurora Ambient Glow (Works with all 16 KORNECTZ T2.1 Themes!) */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-6 -top-6 h-72 t2-aurora-mesh opacity-60 -z-10" />

      {/* ================================================================ */}
      {/* 1. SPATIAL 3D FLIP HOLOGRAPHIC LIQUID GLASS HERO + 3D CORNY     */}
      {/* ================================================================ */}
      <div className="space-y-3">
        {/* 3D Flip Scene: Front (Net Worth + 3D Corny + Neon XP Edge) / Back (Asset Breakdown) */}
        <div className="t2-flip-scene">
          <div className={`t2-flip-inner ${heroFlipped ? "is-flipped" : ""}`}>
            {/* FRONT FACE */}
            <div
              onMouseMove={handleHeroPointerMove}
              onMouseLeave={handleHeroPointerLeave}
              className={`t2-flip-face t2-card relative overflow-hidden rounded-[26px] p-4 sm:p-5 border transition-all duration-300 ease-out ${
                heroFlipped ? "z-0 opacity-0 pointer-events-none" : "z-20 opacity-100"
              }`}
              style={{
                transform: !heroFlipped && holoTilt.active ? `rotateX(${holoTilt.rx}deg) rotateY(${holoTilt.ry}deg)` : undefined,
                background:
                  "radial-gradient(24rem 15rem at 92% 18%, rgba(250,204,21,0.16), transparent 65%), radial-gradient(22rem 14rem at 6% 0%, var(--teal-soft), transparent 60%), color-mix(in srgb, var(--card-art) 90%, transparent)",
                borderColor: "color-mix(in srgb, var(--teal) 32%, var(--border))",
                boxShadow:
                  "0 18px 40px -16px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.48), inset 0 -1px 0 rgba(0,0,0,0.06)",
              }}
            >
              {/* Dynamic Holographic Glare Sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: holoTilt.active ? 0.85 : 0.25,
                  background: `radial-gradient(220px circle at ${holoTilt.gx}% ${holoTilt.gy}%, rgba(255,255,255,0.28), transparent 68%)`,
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2.5">
                {/* Left: Clean Net Worth Focus */}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: "var(--muted)" }}>
                    <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--pos)" }} />
                    <span>{greeting} · ความมั่งคั่งสุทธิ</span>
                  </div>

                  <div className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight leading-none" style={{ color: "var(--strong)" }}>
                    {formatDisplayMoney(financeStats.netWorth, ccy, fx)}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span
                      className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums"
                      style={{
                        background: totalPLThb >= 0 ? "var(--pos-soft)" : "var(--neg-soft)",
                        color: totalPLThb >= 0 ? "var(--pos)" : "var(--neg)",
                      }}
                    >
                      {totalPLThb >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {totalPLThb >= 0 ? "+" : ""}
                      {totalPLPct.toFixed(2)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setHeroFlipped(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition active:scale-95 cursor-pointer"
                      style={{
                        background: "color-mix(in srgb, var(--surface) 82%, transparent)",
                        borderColor: "var(--border)",
                        color: "var(--ink)",
                      }}
                    >
                      พลิกดูสัดส่วน ↻
                    </button>
                  </div>
                </div>

                {/* Right: Holographic 3D Corny Pedestal Stage (pointer-events-none on 3D canvas so tap ALWAYS opens menu!) */}
                <button
                  type="button"
                  onClick={() => setCornyMenuOpen(true)}
                  aria-label="แตะน้องคอร์นนี่เพื่อเปิดเมนูทางลัด"
                  className="relative shrink-0 flex flex-col items-center group cursor-pointer active:scale-95 transition -my-1"
                  title="แตะน้องคอร์นนี่ 3D เพื่อเปิดเมนูทางลัดรอบตัว"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 w-24 h-24 rounded-full blur-2xl opacity-55 transition-opacity group-hover:opacity-85"
                    style={{ background: "radial-gradient(circle, var(--teal) 0%, transparent 72%)" }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-4 w-[94px] sm:w-[112px] h-[22px] rounded-full border-2 opacity-75"
                    style={{
                      borderColor: "var(--teal)",
                      background: "radial-gradient(ellipse at center, color-mix(in srgb, var(--teal) 35%, transparent), transparent 72%)",
                      boxShadow: "0 0 18px color-mix(in srgb, var(--teal) 45%, transparent)",
                    }}
                  />
                  <div className="pointer-events-none relative z-10 w-[104px] h-[104px] sm:w-[126px] sm:h-[126px] flex items-center justify-center transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-1 drop-shadow-[0_12px_20px_rgba(0,0,0,0.22)]">
                    <CornNect3DModel size={122} initialAction="idle" />
                  </div>
                  <span
                    className="relative z-10 -mt-2 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border backdrop-blur-md"
                    style={{ background: "color-mix(in srgb, var(--surface) 90%, transparent)", borderColor: "var(--teal)", color: "var(--teal-ink)" }}
                  >
                    แตะเมนู
                  </span>
                </button>
              </div>

              {/* Slim Glowing Neon XP Bar integrated cleanly inside Hero bottom edge */}
              <button
                type="button"
                onClick={() => setQuestsOpen((v) => !v)}
                className="relative z-10 w-full mt-3 pt-2.5 border-t text-left group cursor-pointer"
                style={{ borderColor: "var(--border)" }}
                title="แตะเพื่อเปิด/ซ่อนภารกิจการเงินวันนี้"
              >
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${xpPct}%`,
                      background: "linear-gradient(90deg, var(--teal), var(--pos))",
                      boxShadow: "0 0 10px color-mix(in srgb, var(--teal) 55%, transparent)",
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums" style={{ color: "var(--muted)" }}>
                    <span className="inline-flex items-center gap-0.5 font-extrabold" style={{ color: "var(--teal-ink)" }}>
                      <Trophy className="w-3 h-3" /> LV.{wealthLevel}
                    </span>
                    <span>· {xpInLevel}/150 XP</span>
                    <span className="inline-flex items-center gap-0.5" style={{ color: "var(--amber)" }}>
                      <Flame className="w-3 h-3" /> {streakDays} วัน
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-0.5" style={{ color: "var(--teal-ink)" }}>
                    ภารกิจ {completedQuests.length}/{dailyQuestList.length} {questsOpen ? "▴" : "▾"}
                  </span>
                </div>
              </button>
            </div>

            {/* BACK FACE (Asset Breakdown — Rich Detail without Clutter!) */}
            <div
              className={`t2-flip-face t2-flip-back t2-card rounded-[26px] p-4 sm:p-5 border flex flex-col justify-between gap-3 transition-opacity duration-300 ${
                heroFlipped ? "z-20 opacity-100 pointer-events-auto" : "z-0 opacity-0 pointer-events-none"
              }`}
              style={{
                background:
                  "radial-gradient(22rem 14rem at 12% 10%, var(--teal-soft), transparent 65%), color-mix(in srgb, var(--card-art) 94%, transparent)",
                borderColor: "color-mix(in srgb, var(--teal) 32%, var(--border))",
                boxShadow: "0 18px 40px -16px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-extrabold flex items-center gap-1.5" style={{ color: "var(--strong)" }}>
                  <Coins className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> สัดส่วนสินทรัพย์ทั้งหมด
                </div>
                <button
                  type="button"
                  onClick={() => setHeroFlipped(false)}
                  className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border cursor-pointer"
                  style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--ink)" }}
                >
                  พลิกกลับ ↺
                </button>
              </div>

              {nonZeroAssets.length > 0 ? (
                <>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-1" style={{ background: "var(--surface-2)" }}>
                    {nonZeroAssets.map((a) => (
                      <div key={a.id} style={{ width: `${Math.max(4, a.pct)}%`, background: a.color }} className="h-full rounded-full" />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {nonZeroAssets.slice(0, 4).map((a) => (
                      <div
                        key={a.id}
                        className="px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-1 text-[11px]"
                        style={{ background: "var(--surface-2)" }}
                      >
                        <span className="truncate font-semibold" style={{ color: "var(--ink)" }}>{a.label}</span>
                        <span className="font-mono font-extrabold shrink-0" style={{ color: "var(--strong)" }}>{a.pct}%</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-xs py-3 text-center" style={{ color: "var(--muted)" }}>
                  ยังไม่มีสินทรัพย์ที่บันทึก — เริ่มเพิ่มหุ้นหรือเงินสดได้เลย
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono" style={{ color: "var(--muted)" }}>
                  พอร์ต {holdingsCount} หุ้น · ปันผล {portYield.toFixed(2)}%
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("finance")}
                  className="font-bold hover:underline"
                  style={{ color: "var(--teal-ink)" }}
                >
                  จัดการสินทรัพย์ →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Liquid Glass Daily Quests Drawer (Hidden until XP edge is tapped) */}
        {questsOpen && (
          <div
            className="t2-card rounded-2xl p-3 border backdrop-blur-2xl space-y-2"
            style={{
              background: "color-mix(in srgb, var(--surface) 92%, transparent)",
              borderColor: "color-mix(in srgb, var(--teal) 32%, var(--border))",
              boxShadow: "0 12px 28px -10px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.4)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" style={{ color: "var(--teal-ink)" }} />
                <span className="text-xs font-extrabold" style={{ color: "var(--strong)" }}>
                  ภารกิจการเงินวันนี้
                </span>
                <span className="text-[10px] font-mono font-bold" style={{ color: "var(--pos)" }}>
                  +{questXp} XP
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQuestsOpen(false)}
                className="text-[10.5px] font-bold px-2 py-0.5 rounded-full border"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--muted)" }}
              >
                ซ่อน
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {dailyQuestList.map((q) => {
                const done = completedQuests.includes(q.id);
                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all duration-200"
                    style={{
                      background: done ? "var(--pos-soft)" : "var(--surface-2)",
                      borderColor: done ? "var(--pos)" : "var(--border)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleDailyQuest(q.id, q.xp, q.label)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer active:scale-[0.98] transition"
                    >
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors"
                        style={{
                          background: done ? "var(--pos)" : "var(--surface)",
                          borderColor: done ? "var(--pos)" : "var(--border)",
                          color: done ? "#fff" : "transparent",
                        }}
                      >
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      <div className="min-w-0">
                        <div className={`text-[11px] font-bold truncate ${done ? "line-through opacity-75" : ""}`} style={{ color: "var(--strong)" }}>
                          {q.label}
                        </div>
                        <div className="text-[9.5px] font-mono font-bold" style={{ color: done ? "var(--pos)" : "var(--teal-ink)" }}>
                          {done ? "สำเร็จแล้ว ✓" : `+${q.xp} XP`}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setQuestsOpen(false); onNavigate(q.tab); }}
                      className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold border transition active:scale-95"
                      style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--ink)" }}
                    >
                      ไป →
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3 Crisp Minimalist Tactile Quick Tiles (TravelPal-inspired — 1 Primary + 2 Frosted Glass) */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("finance")}
            className="t2-card rounded-[20px] py-3 px-2 border flex flex-col items-center justify-center gap-1.5 transition active:scale-95 shadow-sm"
            style={{
              background: "var(--teal)",
              color: "var(--on-teal)",
              borderColor: "var(--teal)",
            }}
          >
            <Zap className="w-5 h-5 shrink-0" />
            <span className="text-[11.5px] font-extrabold leading-none whitespace-nowrap">จดรายจ่าย</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("portfolio")}
            className="t2-card rounded-[20px] py-3 px-2 border flex flex-col items-center justify-center gap-1.5 transition active:scale-95 backdrop-blur-xl"
            style={{
              background: "color-mix(in srgb, var(--surface) 88%, transparent)",
              color: "var(--strong)",
              borderColor: "var(--border)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4)",
            }}
          >
            <PieChart className="w-5 h-5 shrink-0" style={{ color: "var(--teal-ink)" }} />
            <span className="text-[11.5px] font-extrabold leading-none whitespace-nowrap">พอร์ตหุ้น</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("goods")}
            className="relative t2-card rounded-[20px] py-3 px-2 border flex flex-col items-center justify-center gap-1.5 transition active:scale-95 backdrop-blur-xl"
            style={{
              background: "color-mix(in srgb, var(--surface) 88%, transparent)",
              color: "var(--strong)",
              borderColor: "var(--border)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4)",
            }}
          >
            {(restockItems.length > 0 || goodDealHighlights.length > 0) && (
              <span
                className="absolute -top-1.5 right-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold shadow-sm"
                style={{
                  background: restockItems.length > 0 ? "var(--amber)" : "var(--pos)",
                  color: "#ffffff",
                }}
              >
                {restockItems.length > 0 ? `หมด ${restockItems.length}` : `ดีล ${goodDealHighlights.length}`}
              </span>
            )}
            <ShoppingBag className="w-5 h-5 shrink-0" style={{ color: "var(--amber)" }} />
            <span className="text-[11.5px] font-extrabold leading-none whitespace-nowrap">ของใช้</span>
          </button>
        </div>

        {/* Clean Single-Row Budget & Saving Progress Card (TravelPal-inspired Progress Pill) */}
        <button
          type="button"
          onClick={() => onNavigate("finance")}
          className="w-full t2-card rounded-[20px] px-3.5 py-3 border backdrop-blur-xl flex items-center gap-3 text-left transition active:scale-[0.99]"
          style={{
            background: "color-mix(in srgb, var(--surface) 88%, transparent)",
            borderColor: "var(--border)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.38)",
          }}
        >
          <span
            className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}
          >
            <Target className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold truncate" style={{ color: "var(--strong)" }}>
                ออมเดือนนี้ · {formatDisplayMoney(Math.max(0, financeStats.net), ccy, fx)}
              </span>
              <span className="font-mono font-extrabold shrink-0" style={{ color: "var(--teal-ink)" }}>
                {Math.round(financeStats.savingRate)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(6, Math.min(100, Math.round(financeStats.savingRate)))}%`,
                  background: "var(--teal)",
                }}
              />
            </div>
          </div>
        </button>
      </div>

      {/* ================================================================ */}
      {/* 2. สุขภาพการเงิน — โชว์เฉพาะเมื่อเลือกโลก "การเงิน" (ไม่ตีกัน!) */}
      {/* ================================================================ */}
      {activeWorld === "finance" && (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-xs font-extrabold tracking-tight flex items-center gap-1.5" style={{ color: "var(--strong)" }}>
            <Wallet className="w-3.5 h-3.5" style={{ color: "var(--teal-ink)" }} />
            สุขภาพการเงินเดือนนี้
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("finance")}
            className="text-[11px] font-semibold inline-flex items-center gap-0.5 hover:underline"
            style={{ color: "var(--teal-ink)" }}
          >
            คะแนน {financeStats.score}/100 <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("finance")}
            className="t2-card rounded-2xl p-3 border text-left flex items-center gap-2.5 transition hover:border-[var(--teal)] backdrop-blur-xl"
            style={{ background: "color-mix(in srgb, var(--surface) 88%, transparent)", borderColor: "var(--border)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)" }}
          >
            <div className="relative w-10 h-10 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="38" fill="none" stroke="var(--border)" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="var(--pos)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="238.76"
                  strokeDashoffset={savingDashOffset}
                  style={{ transition: "stroke-dashoffset 0.6s ease" }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold tabular-nums" style={{ color: "var(--pos)" }}>
                {financeStats.savingRate.toFixed(0)}%
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-[10px]" style={{ color: "var(--muted)" }}>ออมเดือนนี้</div>
              <div className="text-xs sm:text-sm font-bold font-mono tabular-nums truncate" style={{ color: "var(--strong)" }}>
                {financeStats.net >= 0 ? "+" : ""}{formatDisplayMoney(financeStats.net, ccy, fx)}
              </div>
              <div className="text-[9.5px] font-mono tabular-nums truncate" style={{ color: "var(--muted)" }}>
                รับ {formatDisplayMoney(financeStats.income, ccy, fx)}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("finance")}
            className="t2-card rounded-2xl p-3 border text-left flex items-center gap-2.5 transition hover:border-[var(--teal)] backdrop-blur-xl"
            style={{ background: "color-mix(in srgb, var(--surface) 88%, transparent)", borderColor: "var(--border)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)" }}
          >
            <div className="relative w-10 h-10 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="38" fill="none" stroke="var(--border)" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="var(--teal)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="238.76"
                  strokeDashoffset={emergencyDashOffset}
                  style={{ transition: "stroke-dashoffset 0.6s ease" }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-bold tabular-nums" style={{ color: "var(--teal-ink)" }}>
                {Math.round(financeStats.emergencyPct)}%
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-[10px]" style={{ color: "var(--muted)" }}>สำรองฉุกเฉิน</div>
              <div className="text-xs sm:text-sm font-bold font-mono tabular-nums truncate" style={{ color: "var(--strong)" }}>
                {financeStats.emergencyMonths.toFixed(1)} / 6 ด.
              </div>
              <div className="text-[9.5px] font-mono tabular-nums truncate" style={{ color: "var(--muted)" }}>
                สด {formatDisplayMoney(wealth.cash, ccy, fx)}
              </div>
            </div>
          </button>
        </div>
      </div>
      )}

      {/* ================================================================ */}
      {/* 3. ตลาดโลกสด — โชว์ในโลก "ภาพรวม" และ "พอร์ต"                   */}
      {/* ================================================================ */}
      {(activeWorld === "overview" || activeWorld === "portfolio") && (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--pos)" }} />
            <h2 className="text-sm font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
              ตลาดโลกสด
            </h2>
          </div>
          <span className="text-[10.5px] font-semibold" style={{ color: "var(--muted)" }}>
            แยกตามประเภทสินทรัพย์
          </span>
        </div>

        {/* 4 Easy-to-Tap Category Pills (ดัชนี · ทองคำ · คริปโต · ค่าเงิน) */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: "indices", label: "ดัชนีหุ้น" },
            { id: "gold", label: "ทองคำ" },
            { id: "crypto", label: "คริปโต" },
            { id: "currencies", label: "ค่าเงิน" },
          ].map((t) => {
            const isAct = marketCat === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setMarketCat(t.id as "indices" | "gold" | "crypto" | "currencies")}
                className="py-2 px-1 rounded-xl border text-[11.5px] font-extrabold whitespace-nowrap transition active:scale-95 cursor-pointer"
                style={
                  isAct
                    ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                    : { background: "color-mix(in srgb, var(--surface) 88%, transparent)", color: "var(--ink)", borderColor: "var(--border)" }
                }
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Glowing 2x2 / 4-col Spatial Market Glass Grid with Mini Sparklines */}
        <div
          className="t2-card rounded-2xl border backdrop-blur-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4"
          style={{
            background: "color-mix(in srgb, var(--surface) 88%, transparent)",
            borderColor: "var(--border)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.38)",
          }}
        >
          {(() => {
            const futuresAll = livePrices?.futures || [];
            const goldList = futuresAll.filter((x) => /GOLD|GC=F|CL=F|SI=F/i.test(x.sym) || /ทอง|Gold|WTI/i.test(x.label));
            const cryptoList = futuresAll.filter((x) => /BTC|ETH|SOL|BNB/i.test(x.sym));
            const items =
              marketCat === "indices"
                ? (livePrices?.indices || [
                    { sym: "SET", label: "SET ไทย", price: 1450, changePct: -0.4 },
                    { sym: "S&P 500", label: "S&P 500", price: 6000, changePct: 1.2 },
                    { sym: "Dow Jones", label: "Dow Jones", price: 44500, changePct: 0.8 },
                    { sym: "Nasdaq", label: "Nasdaq", price: 19200, changePct: 1.5 },
                  ]).slice(0, 4)
                : marketCat === "gold"
                ? (goldList.length > 0
                    ? goldList
                    : [
                        { sym: "GOLD 96.5%", label: "ทอง 96.5%", price: livePrices?.goldThbBaht || 46800, changePct: 0.6, unit: "฿/บาท" },
                        { sym: "GC=F", label: "Gold Spot", price: livePrices?.goldUsdOz || 2650, changePct: 0.4, unit: "$/oz" },
                      ]
                  ).slice(0, 4)
                : marketCat === "crypto"
                ? (cryptoList.length > 0
                    ? cryptoList
                    : [
                        { sym: "BTC", label: "Bitcoin (BTC)", price: livePrices?.btcUsd || 95000, changePct: 2.1, unit: "$" },
                        { sym: "ETH", label: "Ethereum (ETH)", price: livePrices?.ethUsd || 3300, changePct: 1.4, unit: "$" },
                      ]
                  ).slice(0, 4)
                : (livePrices?.currencies || [
                    { sym: "USD/THB", label: "USD / THB", price: fx.USD || 34.2, changePct: 0.2, unit: "฿" },
                    { sym: "EUR/THB", label: "EUR / THB", price: fx.EUR || 37.0, changePct: -0.1, unit: "฿" },
                    { sym: "GBP/THB", label: "GBP / THB", price: 43.4, changePct: 0.1, unit: "฿" },
                    { sym: "100 JPY", label: "100 JPY", price: (fx.JPY || 0.228) * 100, changePct: -0.3, unit: "฿" },
                  ]).slice(0, 4);
            return items;
          })().map((q, idx) => {
            const isUp = q.changePct >= 0;
            const sparkPath = isUp
              ? idx % 2 === 0
                ? "M2 18 L12 14 L22 16 L32 8 L44 4"
                : "M2 16 L14 15 L24 10 L34 11 L44 5"
              : idx % 2 === 0
              ? "M2 5 L12 9 L22 7 L32 15 L44 19"
              : "M2 7 L14 8 L24 13 L34 12 L44 18";
            return (
              <button
                key={q.sym}
                type="button"
                onClick={() => onNavigate(marketCat === "currencies" ? "portfolio" : "market_ai")}
                className="p-3 text-left flex items-center justify-between gap-2 border-b border-r transition hover:opacity-85"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-semibold truncate" style={{ color: "var(--muted)" }}>{q.label}</div>
                  <div className="text-xs sm:text-sm font-extrabold font-mono tabular-nums mt-0.5 truncate" style={{ color: "var(--strong)" }}>
                    {q.unit === "฿" || q.unit === "฿/บาท" ? "฿" : q.unit === "$" || q.unit === "$/oz" || q.unit === "$/bbl" ? "$" : ""}
                    {q.price.toLocaleString("en-US", { maximumFractionDigits: q.price < 100 ? 2 : 0 })}
                  </div>
                  <div className="font-mono text-[10px] font-bold tabular-nums" style={{ color: isUp ? "var(--pos)" : "var(--neg)" }}>
                    {isUp ? "+" : ""}{q.changePct.toFixed(1)}%
                  </div>
                </div>
                <svg width="44" height="22" viewBox="0 0 46 24" className="shrink-0 opacity-90">
                  <path
                    d={sparkPath}
                    fill="none"
                    stroke={isUp ? "var(--pos)" : "var(--neg)"}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* ================================================================ */}
      {/* 4. ของเครื่องใช้ & ดีลราคาดี — แสดงเฉพาะเมื่อมีของใกล้หมด (ป้ายดีลรวมอยู่ในไทล์ด้านบนแล้ว!) */}
      {/* ================================================================ */}
      {(activeWorld === "goods" || restockItems.length > 0) && (
      <div
        className="t2-card rounded-2xl p-3.5 border space-y-2 backdrop-blur-xl"
        style={{
          background: "color-mix(in srgb, var(--surface) 88%, transparent)",
          borderColor: "var(--border)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShoppingBag className="w-4 h-4 shrink-0" style={{ color: "var(--amber)" }} />
            <h2 className="text-sm font-extrabold tracking-tight truncate" style={{ color: "var(--strong)" }}>
              ของเครื่องใช้ &amp; ดีลราคาดี
            </h2>
          </div>
          <div className="flex items-center gap-2.5 text-[11px] shrink-0">
            <button
              type="button"
              onClick={checkTopItemWebPrice}
              disabled={checkingDeal}
              className="inline-flex items-center gap-1 font-semibold hover:underline disabled:opacity-60"
              style={{ color: "var(--teal-ink)" }}
            >
              {checkingDeal ? <RotateCw className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
              {checkingDeal ? "เช็ก..." : "เช็กเว็บ"}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("goods")}
              className="font-semibold hover:underline"
              style={{ color: "var(--muted)" }}
            >
              ทั้งหมด →
            </button>
          </div>
        </div>

        {dealStatusMsg && (
          <div className="px-2.5 py-1 rounded-lg text-[10.5px] font-medium" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
            {dealStatusMsg}
          </div>
        )}

        {undoState && (
          <div
            className="px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] font-semibold"
            style={{ background: "var(--surface-2)", borderColor: "var(--teal)", color: "var(--strong)" }}
          >
            <span>✓ บันทึกซื้อ &quot;{undoState.label}&quot; แล้ว</span>
            <button
              type="button"
              onClick={handleUndoBought}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
              style={{ background: "var(--teal)", color: "var(--on-teal)" }}
            >
              <Undo2 className="w-3 h-3" /> เลิกทำ
            </button>
          </div>
        )}

        <div className="divide-y border-t" style={{ borderColor: "var(--border)" }}>
          {restockItems.length === 0 && goodDealHighlights.length === 0 ? (
            <div className="py-2 flex items-center justify-between gap-2 text-[11px]" style={{ color: "var(--muted)" }}>
              <span>ยังไม่มีรายการของใช้หรือดีลที่บันทึกไว้</span>
              <button
                type="button"
                onClick={() => onNavigate("goods")}
                className="font-bold px-2.5 py-1 rounded-full shrink-0"
                style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}
              >
                + จดของใช้
              </button>
            </div>
          ) : (
            restockItems.map((it) => (
              <div key={`restock-${it.name}`} className="py-1.5 flex items-center justify-between gap-2">
                <button type="button" onClick={() => onNavigate("goods")} className="min-w-0 text-left flex-1">
                  <div className="text-[11.5px] font-medium truncate" style={{ color: "var(--ink)" }}>
                    {it.name}
                  </div>
                  <div className="text-[10px]" style={{ color: "var(--muted)" }}>
                    {it.daysUntilNext <= 0 ? "ถึงรอบซื้อแล้ว" : `ใกล้หมด ~${it.daysUntilNext} วัน`} · ฿{it.latest.price.toLocaleString("th-TH")}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickBought(it.name, it.latest)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold shrink-0 active:scale-95 transition"
                  style={{ background: "var(--pos-soft)", color: "var(--pos)" }}
                >
                  <Check className="w-3 h-3" /> ซื้อแล้ว
                </button>
              </div>
            ))
          )}

          {goodDealHighlights.map(({ item, marketPrice, comparePrice, compareLabel, discountPct, sourceNote }) => (
            <button
              key={`deal-${item.name}`}
              type="button"
              onClick={() => onNavigate("goods")}
              className="w-full py-1.5 text-left flex items-center justify-between gap-2 transition hover:opacity-80"
            >
              <div className="min-w-0">
                <div className="text-[11.5px] font-medium truncate" style={{ color: "var(--ink)" }}>
                  {item.name}
                </div>
                <div className="text-[10px] truncate" style={{ color: "var(--muted)" }}>
                  {discountPct < 0 && comparePrice !== marketPrice
                    ? `ถูกกว่า${compareLabel} ${Math.abs(discountPct)}% (฿${marketPrice.toLocaleString("th-TH")} vs ฿${comparePrice.toLocaleString("th-TH")})`
                    : discountPct < 0
                    ? `ถูกกว่า${compareLabel} ${Math.abs(discountPct)}% · ฿${marketPrice.toLocaleString("th-TH")}`
                    : `${sourceNote} · ฿${item.latest.price.toLocaleString("th-TH")}`}
                </div>
              </div>
              <span
                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0"
                style={{
                  background: discountPct <= 0 ? "var(--pos-soft)" : "var(--amber-soft)",
                  color: discountPct <= 0 ? "var(--pos)" : "var(--amber)",
                }}
              >
                <Tag className="w-2.5 h-2.5" />
                {discountPct < 0 ? `${discountPct}%` : "กราฟ"}
              </span>
            </button>
          ))}

        </div>
      </div>
      )}

      {/* ================================================================ */}
      {/* 5. ข่าวคัดย่อวันนี้ — 2 หัวข้อคลีนๆ (ตัด #hashtag รกๆ ออกอัตโนมัติ) */}
      {/* ================================================================ */}
      {activeWorld === "overview" && (
      <div
        className="t2-card rounded-2xl p-3.5 border backdrop-blur-xl space-y-2 min-w-0"
        style={{
          background: "color-mix(in srgb, var(--surface) 88%, transparent)",
          borderColor: "var(--border)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Newspaper className="w-4 h-4 shrink-0" style={{ color: "var(--violet)" }} />
            <h2 className="text-sm font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
              ข่าวคัดย่อวันนี้
            </h2>
            {newsUpdatedAt && (
              <span className="text-[10px]" style={{ color: "var(--muted)" }}>
                · {new Date(newsUpdatedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("news")}
            className="text-[11px] font-bold inline-flex items-center gap-0.5 hover:underline"
            style={{ color: "var(--teal-ink)" }}
          >
            ทั้งหมด <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="divide-y border-t" style={{ borderColor: "var(--border)" }}>
          {events.slice(0, 2).map((ev, idx) => {
            const isOpen = expandedNewsIdx === idx;
            const href = safeHttpUrl(ev.sourceUrl);
            const cleanTitle = (ev.title || "").replace(/#\S+/g, "").replace(/\s{2,}/g, " ").trim();
            return (
              <div
                key={ev.id || idx}
                onClick={() => setExpandedNewsIdx(isOpen ? null : idx)}
                className="py-2 cursor-pointer transition hover:opacity-80"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] mb-0.5">
                  <span
                    className="font-semibold"
                    style={{
                      color: ev.impact > 0 ? "var(--pos)" : ev.impact < 0 ? "var(--neg)" : "var(--amber)",
                    }}
                  >
                    ● {ev.cat}
                  </span>
                  <span className="font-mono" style={{ color: "var(--muted)" }}>
                    {ev.sourceLabel || "AI Brief"}
                  </span>
                </div>
                <div className="text-[12px] font-semibold leading-snug line-clamp-2 break-words" style={{ color: "var(--strong)" }}>
                  {cleanTitle || ev.title}
                </div>
                {isOpen && (
                  <div className="mt-1.5 text-[11px] space-y-1" style={{ color: "var(--muted)" }}>
                    <p className="leading-relaxed">{ev.summary}</p>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-semibold underline"
                        style={{ color: "var(--teal-ink)" }}
                      >
                        อ่านต้นฉบับ <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {events.length === 0 &&
            liveHeadlines.slice(0, 2).map((hl, idx) => {
              const href = safeHttpUrl(hl.link);
              const cleanHl = (hl.title || "").replace(/#\S+/g, "").replace(/\s{2,}/g, " ").trim();
              return (
                <a
                  key={idx}
                  href={href || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block py-2 transition hover:opacity-80"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] mb-0.5">
                    <span className="font-semibold" style={{ color: "var(--teal-ink)" }}>
                      ● ข่าวสด #{idx + 1}
                    </span>
                    <span style={{ color: "var(--muted)" }}>{hl.pubDate ? new Date(hl.pubDate).toLocaleDateString("th-TH") : ""}</span>
                  </div>
                  <div className="text-[12px] font-semibold leading-snug line-clamp-2 break-words" style={{ color: "var(--strong)" }}>
                    {cleanHl || hl.title}
                  </div>
                </a>
              );
            })}
        </div>
      </div>
      )}

      {/* In-Place Radial 3D Corny Gesture Overlay */}
      <CornyQuickMenuOverlay
        open={cornyMenuOpen}
        onClose={() => setCornyMenuOpen(false)}
        onNavigate={onNavigate}
        onOpenAddStock={onOpenAddStock}
      />
    </section>
  );
}
