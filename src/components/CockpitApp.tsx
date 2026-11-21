"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Chart,
  DoughnutController,
  BarController,
  BubbleController,
  LineController,
  ArcElement,
  BarElement,
  PointElement,
  LineElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import {
  AlertCircle,
  BookOpen,
  Brain,
  Calculator,
  ChevronDown,
  Coins,
  Crosshair,
  Globe,
  Home,
  MoreHorizontal,
  Pencil,
  PieChart,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { INITIAL_HOLDINGS, INITIAL_MACRO_EVENTS, INITIAL_WATCHLIST } from "@/lib/defaultData";
import {
  classifyPriceVsDividend,
  computePortfolioSummary,
  DEFAULT_FX,
  formatDisplayMoney,
  formatNativePrice,
} from "@/lib/finance";
import { DAY_THEME_KEY, getAutoTheme, getSelectableThemes, isNightHour, THEMES } from "@/lib/themes";
import { CurrencyCode, FxRates, MacroEvent, MarketRegion, StockHolding, StrategyGroup, WatchlistItem } from "@/lib/types";
import DdmPanel from "@/components/DdmPanel";
import DeepAnalyzePanel from "@/components/DeepAnalyzePanel";
import GuidePanel from "@/components/GuidePanel";
import PersonalHubPanel from "@/components/PersonalHubPanel";

Chart.register(
  DoughnutController,
  BarController,
  BubbleController,
  LineController,
  ArcElement,
  BarElement,
  PointElement,
  LineElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler
);

type MainTab = "portfolio" | "ai" | "tools" | "hub" | "guide";
type PortSub = "holdings" | "ddm" | "dividend";
type AiSub = "deep" | "radar";
type ToolSub = "sim" | "screener";

export default function CockpitApp() {
  const [themeId, setThemeId] = useState<string>("sunrise");
  const [nightMode, setNightMode] = useState<boolean>(false);
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);
  const [showMobileMore, setShowMobileMore] = useState<boolean>(false);
  const [ccy, setCcy] = useState<"THB" | "USD">("THB");

  const [mainTab, setMainTab] = useState<MainTab>("portfolio");
  const [portSub, setPortSub] = useState<PortSub>("holdings");
  const [aiSub, setAiSub] = useState<AiSub>("deep");
  const [toolSub, setToolSub] = useState<ToolSub>("sim");

  const [fx, setFx] = useState<FxRates>(DEFAULT_FX);
  const [holdings, setHoldings] = useState<StockHolding[]>(INITIAL_HOLDINGS);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(INITIAL_WATCHLIST);
  const [events, setEvents] = useState<MacroEvent[]>(INITIAL_MACRO_EVENTS);
  const [selectedSym, setSelectedSym] = useState<string>("NVDA");
  const [selectedEventId, setSelectedEventId] = useState<string>("ev1");
  const [regionFilter, setRegionFilter] = useState<string>("ALL");
  const [mos, setMos] = useState<number>(10);
  const [dcaBudget, setDcaBudget] = useState<number>(15000);
  const [targetGrowth, setTargetGrowth] = useState<number>(55);
  const [sim, setSim] = useState({ fed: 0, tech: 10, def: 6, fx: 33.9 });
  const [syncing, setSyncing] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("พร้อมใช้งาน");

  // Modals & Credentials
  const [showModal, setShowModal] = useState(false);
  const [editingSym, setEditingSym] = useState<string | null>(null);
  const [fetchingQuote, setFetchingQuote] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [connectReason, setConnectReason] = useState<string | null>(null);
  const [userGeminiKey, setUserGeminiKey] = useState("");
  const [userSheetUrl, setUserSheetUrl] = useState("");
  const [userSheetSecret, setUserSheetSecret] = useState("");
  const [ownerSecret, setOwnerSecret] = useState("");

  const [form, setForm] = useState({
    sym: "", yahooSym: "", name: "", market: "US" as MarketRegion, ccy: "USD" as CurrencyCode,
    group: "Magnificent Growth" as StrategyGroup, shares: "1", cost: "", price: "", pe: "20", yield: "1.5",
  });

  const allocRef = useRef<HTMLCanvasElement | null>(null);
  const valDivRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<HTMLCanvasElement | null>(null);
  const chartInst = useRef<Record<string, Chart | null>>({});

  useEffect(() => {
    const syncClockTheme = () => {
      const night = isNightHour();
      setNightMode(night);
      const auto = getAutoTheme();
      setThemeId((prev) => {
        const prevDef = THEMES.find((t) => t.id === prev);
        if (prevDef && !!prevDef.dark === night) return prev;
        return auto;
      });
    };
    const initial = getAutoTheme();
    setNightMode(isNightHour());
    setThemeId(initial);
    document.documentElement.setAttribute("data-theme", initial);

    try {
      // Use fresh key v7 so old personal holdings don't auto-appear for new users
      const saved = localStorage.getItem("korn_prod_holdings_v7");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setHoldings(parsed);
      }
      const k = localStorage.getItem("korn_byok_gemini_key");
      if (k) setUserGeminiKey(k);
      const su = localStorage.getItem("korn_byok_sheet_url");
      if (su) setUserSheetUrl(su);
      const ss = localStorage.getItem("korn_byok_sheet_secret");
      if (ss) setUserSheetSecret(ss);
      const os = localStorage.getItem("korn_owner_secret");
      if (os) setOwnerSecret(os);
    } catch {}

    const timer = setInterval(syncClockTheme, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const t = THEMES.find((x) => x.id === themeId) || THEMES[0];
    document.documentElement.setAttribute("data-theme", t.id);
    document.documentElement.style.colorScheme = t.dark ? "dark" : "light";
    if (!t.dark) {
      try { localStorage.setItem(DAY_THEME_KEY, t.id); } catch {}
    }
  }, [themeId]);

  const selectableThemes = useMemo(() => getSelectableThemes(nightMode ? 20 : 10), [nightMode]);
  const activeThemeObj = useMemo(() => THEMES.find((t) => t.id === themeId) || THEMES[0], [themeId]);
  const isDarkTheme = !!activeThemeObj.dark;
  const isAiConnected = Boolean(userGeminiKey.trim() || ownerSecret.trim());
  const isSheetConnected = Boolean(userSheetUrl.trim() || ownerSecret.trim());

  function promptConnect(reason: string) {
    setConnectReason(reason);
    setShowSettings(true);
  }

  function saveLocal(nextHoldings: StockHolding[]) {
    setHoldings(nextHoldings);
    try { localStorage.setItem("korn_prod_holdings_v7", JSON.stringify(nextHoldings)); } catch {}
  }

  const summary = useMemo(() => computePortfolioSummary(holdings, fx), [holdings, fx]);
  const selectedHolding = useMemo(
    () => summary.enriched.find((h) => h.sym === selectedSym) || summary.enriched[0],
    [summary.enriched, selectedSym]
  );

  function addFromWatchlist(w: WatchlistItem) {
    const existing = holdings.find((h) => h.sym === w.sym);
    if (existing) {
      setSelectedSym(w.sym);
      setStatusMsg(`${w.sym} อยู่ในพอร์ตแล้ว`);
      return;
    }
    const newItem: StockHolding = {
      ...w,
      shares: w.ccy === "THB" ? 100 : 1,
      cost: w.price,
      rateSens: -0.5,
      stance: "NEW",
      bull: w.note,
      bear: "ติดตามความผันผวนตลาด",
    };
    saveLocal([...holdings, newItem]);
    setSelectedSym(w.sym);
    setStatusMsg(`เพิ่ม ${w.sym} เข้าพอร์ตแล้ว`);
  }

  function openAddModal() {
    setEditingSym(null);
    setForm({
      sym: "", yahooSym: "", name: "", market: "US", ccy: "USD",
      group: "Magnificent Growth", shares: "1", cost: "", price: "", pe: "20", yield: "1.5",
    });
    setShowModal(true);
  }

  function openEditModal(h: StockHolding) {
    setEditingSym(h.sym);
    setForm({
      sym: h.sym, yahooSym: h.yahooSym || h.sym, name: h.name, market: h.market, ccy: h.ccy,
      group: h.group, shares: String(h.shares), cost: String(h.cost), price: String(h.price),
      pe: String(h.pe || 0), yield: String(h.yield || 0),
    });
    setShowModal(true);
  }

  function adjustShares(sym: string, delta: number) {
    const next = holdings
      .map((h) => (h.sym === sym ? { ...h, shares: Math.max(0, Number((h.shares + delta).toFixed(4))) } : h))
      .filter((h) => h.shares > 0);
    saveLocal(next);
    setStatusMsg(`ปรับจำนวนหุ้น ${sym} แล้ว`);
  }

  function deleteHolding(sym: string) {
    const next = holdings.filter((h) => h.sym !== sym);
    saveLocal(next);
    if (selectedSym === sym) setSelectedSym(next[0]?.sym || "NVDA");
    setStatusMsg(`ลบ ${sym} ออกจากพอร์ตแล้ว`);
  }

  async function handleLookupQuote() {
    const raw = (form.yahooSym || form.sym).trim().toUpperCase();
    if (!raw) return;
    const lookupSym = form.market === "TH" && !raw.endsWith(".BK") ? `${raw}.BK` : raw;
    setFetchingQuote(true);
    try {
      const res = await fetch(`/api/market?symbols=${encodeURIComponent(lookupSym)}`);
      const json = await res.json();
      const q = json?.quotes?.[lookupSym];
      if (q && q.price > 0) {
        setForm((prev) => ({
          ...prev,
          sym: raw.replace(/\.BK$/i, ""),
          yahooSym: lookupSym,
          price: String(q.price),
          cost: prev.cost || String(q.price),
          ccy: (["USD", "THB", "JPY", "HKD", "EUR"].includes(q.currency) ? q.currency : prev.ccy) as CurrencyCode,
        }));
        setStatusMsg(`ดึงราคาสด ${lookupSym} = ${q.price} ${q.currency}`);
      } else {
        setStatusMsg(`ไม่พบราคาสำหรับ ${lookupSym}`);
      }
    } catch {
      setStatusMsg("ดึงราคาสดไม่สำเร็จ กรุณากรอกราคาเอง");
    } finally {
      setFetchingQuote(false);
    }
  }

  function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    const sym = form.sym.trim().toUpperCase();
    const shares = parseFloat(form.shares);
    const price = parseFloat(form.price);
    const cost = parseFloat(form.cost) || price;
    const pe = parseFloat(form.pe) || 0;
    const yld = parseFloat(form.yield) || 0;
    if (!sym || isNaN(shares) || shares <= 0 || isNaN(price) || price <= 0) return;

    const yahooSym = form.yahooSym.trim().toUpperCase() || (form.market === "TH" ? `${sym}.BK` : sym);
    const exchMap: Record<MarketRegion, string> = { US: "NYSE/NASDAQ", TH: "SET (BKK)", ASIA: "ASIA", EU: "EUROPE" };

    if (editingSym) {
      const next = holdings.map((h) =>
        h.sym === editingSym
          ? { ...h, sym, yahooSym, name: form.name || h.name, market: form.market, ccy: form.ccy, group: form.group, shares, cost, price, pe, yield: yld }
          : h
      );
      saveLocal(next);
      setSelectedSym(sym);
      setStatusMsg(`แก้ไขข้อมูล ${sym} แล้ว`);
    } else {
      const existing = holdings.find((h) => h.sym === sym);
      if (existing) {
        const totalSh = existing.shares + shares;
        const avgCost = (existing.shares * existing.cost + shares * cost) / totalSh;
        const next = holdings.map((h) => (h.sym === sym ? { ...h, shares: Number(totalSh.toFixed(4)), cost: Number(avgCost.toFixed(2)), price } : h));
        saveLocal(next);
      } else {
        const newItem: StockHolding = {
          sym, yahooSym, name: form.name.trim() || `${sym} (${form.market})`,
          market: form.market, exchange: exchMap[form.market], ccy: form.ccy, group: form.group,
          shares, cost, price, dayChg: 0, mktCap: "-", eps: pe > 0 ? Number((price / pe).toFixed(2)) : 0,
          pe, high52: Number((price * 1.15).toFixed(2)), low52: Number((price * 0.85).toFixed(2)),
          yield: yld, freq: form.market === "TH" ? "Semi-Annual" : "Quarterly", beta: 1.0, rateSens: -0.5,
          stance: "NEW POSITION", bull: "เพิ่มเข้ามาใหม่โดยผู้ใช้", bear: "กดแท็บ AI 5 มุม เพื่อวิเคราะห์เต็มรูปแบบ",
        };
        saveLocal([...holdings, newItem]);
      }
      setSelectedSym(sym);
      setStatusMsg(`เพิ่ม ${sym} เข้าพอร์ตแล้ว`);
    }
    setShowModal(false);
  }

  async function handleSaveToWealthSheet() {
    if (!isSheetConnected) {
      promptConnect("กรุณาเชื่อม Google Sheet (Apps Script URL) ของคุณเองก่อนบันทึกข้อมูลขึ้น Cloud เพื่อไม่ให้ข้อมูลไปปนกับผู้อื่น");
      return;
    }
    setSavingSheet(true);
    setStatusMsg("กำลังบันทึกพอร์ตลง Google Sheet...");
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userSheetUrl.trim() ? { "x-user-sheet-url": userSheetUrl.trim() } : {}),
          ...(userSheetSecret.trim() ? { "x-user-sheet-secret": userSheetSecret.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        body: JSON.stringify({ holdings, watchlist, updatedAt: new Date().toISOString() }),
      });
      const json = await res.json();
      if (json.requireConnect) {
        promptConnect(json.error || "กรุณาเชื่อม Google Sheet ของคุณก่อนบันทึก");
      } else {
        setStatusMsg(json.ok ? "บันทึกพอร์ตลง Google Sheet สำเร็จ!" : `บันทึกไม่สำเร็จ: ${json.error || "ตรวจสอบ URL"}`);
      }
    } catch (err) {
      setStatusMsg(`บันทึกไม่สำเร็จ: ${String(err)}`);
    } finally {
      setSavingSheet(false);
    }
  }

  async function handleLoadFromSheet() {
    if (!isSheetConnected) {
      promptConnect("กรุณาเชื่อม Google Sheet หรือใส่รหัสเจ้าของก่อนดึงพอร์ตจาก Cloud");
      return;
    }
    setSyncing(true);
    setStatusMsg("กำลังดึงพอร์ตจาก Google Sheet...");
    try {
      const res = await fetch("/api/portfolio", {
        headers: {
          ...(userSheetUrl.trim() ? { "x-user-sheet-url": userSheetUrl.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
      });
      const json = await res.json();
      if (Array.isArray(json.holdings) && json.holdings.length > 0) {
        saveLocal(json.holdings);
        setSelectedSym(json.holdings[0].sym);
        setStatusMsg(`ดึงพอร์ต ${json.holdings.length} หุ้นจาก Google Sheet สำเร็จ!`);
      } else {
        setStatusMsg("ไม่พบรายการหุ้นใน Sheet หรือยังไม่ได้เชื่อม Sheet");
      }
    } catch (e) {
      setStatusMsg(`ดึงพอร์ตไม่สำเร็จ: ${String(e)}`);
    } finally {
      setSyncing(false);
    }
  }

  async function handleFullSync() {
    setSyncing(true);
    setStatusMsg("กำลังอัปเดตราคาตลาดโลก...");
    try {
      const allYahooSyms = Array.from(
        new Set([...holdings.map((h) => h.yahooSym || h.sym), ...watchlist.map((w) => w.yahooSym || w.sym)])
      );
      const mktRes = await fetch(`/api/market?symbols=${encodeURIComponent(allYahooSyms.join(","))}`);
      const mktJson = await mktRes.json();
      if (mktJson.fx) setFx(mktJson.fx);

      const quotes = mktJson.quotes || {};
      const updatedHoldings = holdings.map((h) => {
        const q = quotes[h.yahooSym || h.sym];
        return q ? { ...h, price: q.price, dayChg: q.dayChg, high52: q.high52, low52: q.low52 } : h;
      });
      const updatedWatch = watchlist.map((w) => {
        const q = quotes[w.yahooSym || w.sym];
        return q ? { ...w, price: q.price, dayChg: q.dayChg, high52: q.high52, low52: q.low52 } : w;
      });
      saveLocal(updatedHoldings);
      setWatchlist(updatedWatch);

      if (!isAiConnected) {
        setStatusMsg("อัปเดตราคาตลาดโลกสดแล้ว (เชื่อมคีย์ AI เพื่ออัปเดตข่าวสด)");
        return;
      }

      const aiRes = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userGeminiKey.trim() ? { "x-user-gemini-key": userGeminiKey.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        body: JSON.stringify({ tickers: [...updatedHoldings.map((h) => h.sym), ...updatedWatch.map((w) => w.sym)].slice(0, 12) }),
      });
      const aiJson = await aiRes.json();
      if (Array.isArray(aiJson.macroEvents)) setEvents(aiJson.macroEvents);

      const mergedHoldings = updatedHoldings.map((h) => {
        const th = aiJson?.stockTheses?.[h.sym];
        return th ? { ...h, stance: th.stance || h.stance, bull: th.bull || h.bull, bear: th.bear || h.bear } : h;
      });
      saveLocal(mergedHoldings);
      setStatusMsg(
        aiJson.source === "gemini-byok" || aiJson.source === "gemini-owner"
          ? `อัปเดตราคาสด + วิเคราะห์ข่าว Gemini สำเร็จ!`
          : `อัปเดตราคาสดแล้ว`
      );
    } catch (err) {
      setStatusMsg(`ซิงก์ไม่สำเร็จ: ${String(err)}`);
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue("--ink").trim() || "#f1f5f9";
    const muted = cs.getPropertyValue("--muted").trim() || "#94a3b8";
    const teal = cs.getPropertyValue("--teal").trim() || "#2dd4bf";
    const amber = cs.getPropertyValue("--amber").trim() || "#fbbf24";
    const pos = cs.getPropertyValue("--pos").trim() || "#34d399";
    const neg = cs.getPropertyValue("--neg").trim() || "#fb7185";

    if (mainTab === "portfolio" && portSub === "holdings" && holdings.length > 0 && allocRef.current) {
      chartInst.current.alloc?.destroy();
      chartInst.current.alloc = new Chart(allocRef.current, {
        type: "doughnut",
        data: {
          labels: ["Magnificent Growth", "Cash Flow Machine"],
          datasets: [{ data: [summary.growthThb, summary.cfThb], backgroundColor: [teal, amber], borderWidth: 0 }],
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { position: "right", labels: { color: ink } } } },
      });
    }

    if (mainTab === "portfolio" && portSub === "dividend" && valDivRef.current) {
      chartInst.current.valDiv?.destroy();
      const pts = [
        ...summary.enriched.map((h) => ({ sym: h.sym, pe: h.pe, yield: h.yield, isPort: true })),
        ...watchlist.map((w) => ({ sym: w.sym, pe: w.pe, yield: w.yield, isPort: false })),
      ].filter((p) => p.pe > 0 && p.pe <= 60);

      chartInst.current.valDiv = new Chart(valDivRef.current, {
        type: "bubble",
        data: {
          datasets: pts.map((p) => ({
            label: p.sym,
            data: [{ x: p.pe, y: p.yield, r: p.isPort ? 10 : 7 }],
            backgroundColor: p.yield >= 3 && p.pe <= 20 ? pos : p.yield >= 2.5 ? amber : teal,
            borderColor: p.isPort ? ink : "transparent",
            borderWidth: p.isPort ? 2 : 0,
          })),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { min: 0, max: 60, title: { display: true, text: "P/E Ratio", color: muted }, ticks: { color: muted } },
            y: { min: 0, max: 9, title: { display: true, text: "Dividend Yield (%)", color: muted }, ticks: { color: muted } },
          },
          plugins: { legend: { display: false } },
        },
      });
    }

    if (mainTab === "tools" && toolSub === "sim" && simRef.current) {
      chartInst.current.sim?.destroy();
      const baseItems = summary.enriched.length > 0
        ? summary.enriched
        : watchlist.slice(0, 6).map((w) => ({ ...w, valThb: 50000, rateSens: -0.5 }));
      const baseTotal = baseItems.reduce((s, h) => s + h.valThb, 0);
      const fxRatio = sim.fx / fx.USD;
      let baseEnd = 0, bearEnd = 0, bullEnd = 0;
      baseItems.forEach((h) => {
        const ret = (h.group === "Magnificent Growth" ? sim.tech : sim.def) + (sim.fed / 25) * h.rateSens * 1.4 + h.yield;
        const m = h.ccy === "THB" ? 1 : fxRatio;
        baseEnd += h.valThb * (1 + ret / 100) * m;
        bearEnd += h.valThb * Math.max(0.25, 1 + (ret - 12 * h.beta) / 100) * m;
        bullEnd += h.valThb * (1 + (ret + 14 * h.beta) / 100) * m;
      });
      const conv = (v: number) => (ccy === "THB" ? Math.round(v) : Number((v / sim.fx).toFixed(2)));
      const interp = (s: number, e: number) => [0, 0.25, 0.5, 0.75, 1].map((p) => conv(s + (e - s) * p));

      chartInst.current.sim = new Chart(simRef.current, {
        type: "line",
        data: {
          labels: ["ปัจจุบัน", "+3M", "+6M", "+9M", "+12M"],
          datasets: [
            { label: "Bull", data: interp(baseTotal, bullEnd), borderColor: pos, borderDash: [4, 4], tension: 0.3 },
            { label: "Base", data: interp(baseTotal, baseEnd), borderColor: teal, tension: 0.3, borderWidth: 2.5 },
            { label: "Bear", data: interp(baseTotal, bearEnd), borderColor: neg, borderDash: [4, 4], tension: 0.3 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { x: { ticks: { color: muted } }, y: { ticks: { color: muted } } },
          plugins: { legend: { labels: { color: ink } } },
        },
      });
    }
  }, [mainTab, portSub, toolSub, themeId, ccy, summary, holdings, watchlist, sim, fx]);

  function render52WBar(h: StockHolding) {
    const lo = Math.min(h.low52, h.price, h.cost);
    const hi = Math.max(h.high52, h.price, h.cost);
    const span = hi - lo || 1;
    const costPos = Math.min(98, Math.max(2, ((h.cost - lo) / span) * 100));
    const pricePos = Math.min(98, Math.max(2, ((h.price - lo) / span) * 100));
    return (
      <div className="w-28 sm:w-36 space-y-0.5">
        <div className="relative h-2 rounded-full" style={{ background: "var(--surface-2)" }}>
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-white" title={`ต้นทุน ${h.cost}`} style={{ left: `${costPos}%`, background: "var(--muted)" }} />
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-white" title={`ราคาปัจจุบัน ${h.price}`} style={{ left: `${pricePos}%`, background: "var(--teal)" }} />
        </div>
        <div className="flex justify-between text-[9px] font-mono" style={{ color: "var(--muted)" }}>
          <span>{h.low52.toFixed(0)}</span>
          <span>{h.high52.toFixed(0)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-28 md:pb-8">
      {/* COMPACT SLIM HEADER (Official KORNECTZ Horizontal Dark Logo on Gradient) */}
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-2.5">
        <header
          className="rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-md"
          style={{ background: "linear-gradient(120deg, var(--navy) 0%, var(--hero2) 62%, var(--hero3) 100%)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Official KORNECTZ Horizontal Logo (Dark-bg version) */}
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/logo-h-dark.svg" alt="KORNECTZ" className="h-7 sm:h-8 w-auto shrink-0" />
              <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full border border-white/20 truncate max-w-[260px]" style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}>
                {statusMsg}
              </span>
            </div>

            {/* Compact Action Bar */}
            <div className="flex items-center gap-1.5 text-xs font-semibold flex-wrap">
              <button
                type="button"
                onClick={openAddModal}
                className="px-2.5 py-1.5 rounded-xl border border-white/20 flex items-center gap-1"
                style={{ background: "rgba(255,255,255,.14)", color: "var(--navver)" }}
              >
                <Plus className="w-3.5 h-3.5" /> <span className="hidden xs:inline">เพิ่มหุ้น</span>
              </button>
              <button
                type="button"
                onClick={handleFullSync}
                disabled={syncing}
                className="px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 shadow-sm"
                style={{ background: "var(--teal)", color: "var(--on-teal)" }}
              >
                {syncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>อัปเดตสด</span>
              </button>
              <button
                type="button"
                onClick={handleSaveToWealthSheet}
                disabled={savingSheet}
                title="บันทึกพอร์ตลง Google Sheet"
                className="px-2.5 py-1.5 rounded-xl border border-white/20 flex items-center gap-1"
                style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}
              >
                <Save className="w-3.5 h-3.5" /> <span className="hidden md:inline">บันทึก Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => setCcy(ccy === "THB" ? "USD" : "THB")}
                className="px-2 py-1.5 rounded-xl border border-white/20 font-mono"
                style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}
              >
                {ccy === "THB" ? "฿" : "$"}
              </button>
              <button
                type="button"
                onClick={() => { setConnectReason(null); setShowSettings(true); }}
                title="เชื่อมต่อ API & Sheet"
                className="px-2 py-1.5 rounded-xl border border-white/20 flex items-center gap-1"
                style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              {/* Bulletproof Theme Picker Trigger (Opens Full Modal on Mobile & Desktop) */}
              <button
                type="button"
                onClick={() => setShowThemeModal(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-white/25"
                style={{ background: "rgba(255,255,255,.16)", color: "var(--navver)" }}
              >
                <span className="w-2.5 h-2.5 rounded-full border border-white/70" style={{ background: activeThemeObj.sw }} />
                <span className="text-[11px] max-w-[78px] truncate">{activeThemeObj.name}</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>
            </div>
          </div>
        </header>

        {/* Desktop Navigation Bar */}
        <nav className="hidden md:flex items-center justify-between gap-2 pt-3">
          <div className="flex gap-1.5 text-xs font-bold">
            {[
              { id: "portfolio", label: "พอร์ต & มูลค่า", Icon: PieChart },
              { id: "ai",        label: "AI 5 มุม & ข่าวโลก", Icon: Brain },
              { id: "tools",     label: "จำลอง & หุ้นน่าสนใจ", Icon: Sliders },
              { id: "hub",       label: "ศูนย์การเงิน", Icon: Home },
              { id: "guide",     label: "คู่มือใช้งาน", Icon: BookOpen },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setMainTab(id as MainTab)}
                className="px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 border transition"
                style={
                  mainTab === id
                    ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                    : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }
                }
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          {mainTab === "portfolio" && (
            <div className="flex gap-1 text-xs font-semibold">
              {[
                { id: "holdings", label: "พอร์ต & 52W", Icon: PieChart },
                { id: "ddm",      label: "ประเมินมูลค่า DDM", Icon: Calculator },
                { id: "dividend", label: "ปันผล & คุ้มค่า", Icon: Coins },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setPortSub(id as PortSub)}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border"
                  style={portSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "transparent", color: "var(--muted)" }}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>
          )}
          {mainTab === "ai" && (
            <div className="flex gap-1 text-xs font-semibold">
              {[
                { id: "deep",  label: "AI วิเคราะห์ 5 มุม", Icon: Sparkles },
                { id: "radar", label: "เรดาร์ข่าวโลก", Icon: Globe },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setAiSub(id as AiSub)}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border"
                  style={aiSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "transparent", color: "var(--muted)" }}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>
          )}
          {mainTab === "tools" && (
            <div className="flex gap-1 text-xs font-semibold">
              {[
                { id: "sim",      label: "Stress Test 12 เดือน", Icon: Sliders },
                { id: "screener", label: "หุ้นน่าสนใจ & DCA", Icon: Crosshair },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setToolSub(id as ToolSub)}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border"
                  style={toolSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "transparent", color: "var(--muted)" }}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>
          )}
        </nav>

        {/* Mobile Contextual Sub-Pills */}
        <div className="flex md:hidden gap-1.5 overflow-x-auto pt-2.5 text-xs font-semibold">
          {mainTab === "portfolio" && [
            { id: "holdings", label: "พอร์ต & 52W" },
            { id: "ddm", label: "ประเมินมูลค่า DDM" },
            { id: "dividend", label: "ปันผล & คุ้มค่า" },
          ].map((s) => (
            <button key={s.id} onClick={() => setPortSub(s.id as PortSub)} className="px-3 py-1 rounded-full border shrink-0" style={portSub === s.id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}>
              {s.label}
            </button>
          ))}
          {mainTab === "ai" && [
            { id: "deep", label: "AI วิเคราะห์ 5 มุม" },
            { id: "radar", label: "เรดาร์ข่าวโลก" },
          ].map((s) => (
            <button key={s.id} onClick={() => setAiSub(s.id as AiSub)} className="px-3 py-1 rounded-full border shrink-0" style={aiSub === s.id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}>
              {s.label}
            </button>
          ))}
          {mainTab === "tools" && [
            { id: "sim", label: "Stress Test 12 เดือน" },
            { id: "screener", label: "หุ้นน่าสนใจ & DCA" },
          ].map((s) => (
            <button key={s.id} onClick={() => setToolSub(s.id as ToolSub)} className="px-3 py-1 rounded-full border shrink-0" style={toolSub === s.id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-3 sm:px-4 py-4 space-y-4">
        {/* KPI Strip (Only when portfolio has holdings) */}
        {mainTab !== "hub" && mainTab !== "guide" && holdings.length > 0 && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {[
              { title: "มูลค่าพอร์ตหุ้นรวม", val: formatDisplayMoney(summary.totalThb, ccy, fx), sub: `ต้นทุน ${formatDisplayMoney(summary.totalCostThb, ccy, fx)}` },
              { title: "กำไร/ขาดทุนสะสม", val: formatDisplayMoney(summary.totalPLThb, ccy, fx), sub: `${summary.totalPLPct >= 0 ? "+" : ""}${summary.totalPLPct.toFixed(2)}%` },
              { title: "ปันผลต่อปี / YoC", val: formatDisplayMoney(summary.annualDivThb, ccy, fx), sub: `Yield ${summary.portYield.toFixed(2)}% • YoC ${summary.portYoC.toFixed(2)}%` },
              { title: "Growth / Cash Flow", val: `${summary.growthPct.toFixed(0)}% / ${summary.cfPct.toFixed(0)}%`, sub: `USD/THB ${fx.USD.toFixed(2)}` },
            ].map((k) => (
              <div key={k.title} className="t2-card rounded-2xl p-3.5 sm:p-4">
                <div className="text-[11px] sm:text-xs" style={{ color: "var(--muted)" }}>{k.title}</div>
                <div className="mt-1 text-lg sm:text-xl font-bold font-mono" style={{ color: "var(--strong)" }}>{k.val}</div>
                <div className="mt-0.5 text-[11px] sm:text-xs truncate" style={{ color: "var(--muted)" }}>{k.sub}</div>
              </div>
            ))}
          </section>
        )}

        {/* PILLAR 1A: Portfolio (Clean Empty State OR Active Portfolio) */}
        {mainTab === "portfolio" && portSub === "holdings" && (
          holdings.length === 0 ? (
            <section className="space-y-4">
              <div className="t2-card rounded-2xl p-6 sm:p-8 text-center space-y-4">
                {/* Official Vertical KORNECTZ Logo matched to Day/Night background */}
                <img
                  src={isDarkTheme ? "/logo-v-dark.svg" : "/logo-v-light.svg"}
                  alt="KORNECTZ"
                  className="h-24 w-auto mx-auto"
                />
                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-bold" style={{ color: "var(--strong)" }}>
                    เริ่มสร้างพอร์ตการลงทุนของคุณเอง
                  </h2>
                  <p className="text-xs max-w-md mx-auto" style={{ color: "var(--muted)" }}>
                    ค่าเริ่มต้นเป็นพอร์ตว่างเพื่อให้ทุกคนเริ่มต้นใหม่ได้ทันที พอร์ตที่เพิ่มจะเก็บแยกเฉพาะในอุปกรณ์ของคุณ หรือดึงจาก Google Sheet ส่วนตัวได้ครับ
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 text-xs">
                  <button onClick={openAddModal} className="px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow-sm" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                    <Plus className="w-4 h-4" /> เพิ่มหุ้นตัวแรกของคุณ
                  </button>
                  <button onClick={handleLoadFromSheet} className="px-4 py-2 rounded-xl font-semibold border flex items-center gap-1.5" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                    <Save className="w-4 h-4" /> ดึงพอร์ตจาก Google Sheet
                  </button>
                </div>
              </div>

              {/* Curated Interesting Stocks (1-click Add or Analyze) */}
              <div className="t2-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">หุ้นน่าสนใจคัดพิเศษ (Global & SET)</h3>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>คลิก + เพื่อเพิ่มเข้าพอร์ตของคุณ หรือคลิกดูบทวิเคราะห์ 5 มุมได้ทันที</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {watchlist.map((w) => (
                    <div key={w.sym} className="p-3.5 rounded-xl border space-y-2" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                      <div className="flex justify-between items-baseline font-bold text-sm">
                        <span>{w.sym} <span className="text-[10px] font-normal opacity-75">({w.exchange})</span></span>
                        <span className="font-mono">{formatNativePrice(w.price, w.ccy)}</span>
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--muted)" }}>{w.name} • P/E {w.pe.toFixed(1)}x • Yield {w.yield.toFixed(2)}%</div>
                      <p className="text-[11px]" style={{ color: "var(--muted)" }}>{w.note}</p>
                      <div className="flex justify-between items-center pt-1 gap-2">
                        <button onClick={() => { setSelectedSym(w.sym); setMainTab("ai"); setAiSub("deep"); }} className="px-2.5 py-1 rounded-lg border font-semibold" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
                          AI 5 มุม
                        </button>
                        <button onClick={() => addFromWatchlist(w)} className="px-3 py-1 rounded-lg font-bold" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                          + เพิ่มเข้าพอร์ต
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ) : (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 t2-card rounded-2xl p-4 space-y-3">
                <h2 className="text-sm font-bold">สัดส่วนกลยุทธ์พอร์ต</h2>
                <div className="relative h-52"><canvas ref={allocRef} /></div>
                {selectedHolding && (
                  <div className="pt-2 border-t text-xs space-y-2" style={{ borderColor: "var(--border)" }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm">{selectedHolding.sym} — {selectedHolding.stance || "MONITOR"}</span>
                      <div className="flex gap-1">
                        <button onClick={() => { setMainTab("ai"); setAiSub("deep"); }} className="px-2 py-0.5 rounded-md font-bold text-[11px]" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>AI 5 มุม</button>
                        {selectedHolding.yield > 0 && (
                          <button onClick={() => setPortSub("ddm")} className="px-2 py-0.5 rounded-md font-bold text-[11px] border" style={{ borderColor: "var(--teal)", color: "var(--teal-ink)" }}>DDM</button>
                        )}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl" style={{ background: "var(--pos-soft)" }}><strong style={{ color: "var(--pos)" }}>Bull:</strong> {selectedHolding.bull}</div>
                    <div className="p-2 rounded-xl" style={{ background: "var(--neg-soft)" }}><strong style={{ color: "var(--neg)" }}>Bear:</strong> {selectedHolding.bear}</div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-8 t2-card rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm font-bold">รายการหุ้นในพอร์ต ({holdings.length} ตัว)</h2>
                    <p className="text-[11px]" style={{ color: "var(--muted)" }}>แถบ 52W: จุดเทา = ต้นทุนเฉลี่ย • จุดสีเน้น = ราคาตลาด</p>
                  </div>
                  <button onClick={openAddModal} className="px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                    <Plus className="w-3.5 h-3.5" /> เพิ่มหุ้นใหม่
                  </button>
                </div>
                <div className="overflow-x-auto max-h-[26rem]">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                        <th className="py-2 text-left">Ticker</th>
                        <th className="text-center">จำนวน</th>
                        <th className="text-right">ราคา</th>
                        <th className="text-center">ช่วง 52W</th>
                        <th className="text-right">P/L</th>
                        <th className="text-right">Yield</th>
                        <th className="text-right">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.enriched.map((h) => (
                        <tr key={h.sym} onClick={() => setSelectedSym(h.sym)} className="cursor-pointer border-b" style={{ borderColor: "var(--border)", background: h.sym === selectedSym ? "var(--teal-soft)" : "transparent" }}>
                          <td className="py-2 font-bold">{h.sym} <span className="text-[10px] opacity-70">({h.market})</span></td>
                          <td className="py-2 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button onClick={() => adjustShares(h.sym, h.ccy === "THB" ? -100 : -0.1)} className="px-1.5 py-0.5 rounded border text-[11px] font-bold" style={{ borderColor: "var(--border)" }}>-</button>
                              <span className="font-mono w-10 text-center">{h.shares}</span>
                              <button onClick={() => adjustShares(h.sym, h.ccy === "THB" ? 100 : 0.1)} className="px-1.5 py-0.5 rounded border text-[11px] font-bold" style={{ borderColor: "var(--border)" }}>+</button>
                            </div>
                          </td>
                          <td className="text-right font-mono">{formatNativePrice(h.price, h.ccy)}</td>
                          <td className="py-2"><div className="flex justify-center">{render52WBar(h)}</div></td>
                          <td className="text-right font-mono font-semibold" style={{ color: h.plPct >= 0 ? "var(--pos)" : "var(--neg)" }}>{h.plPct >= 0 ? "+" : ""}{h.plPct.toFixed(1)}%</td>
                          <td className="text-right font-mono">{h.yield.toFixed(2)}%</td>
                          <td className="text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button onClick={() => openEditModal(h)} title="แก้ไข" className="p-1 rounded hover:opacity-80" style={{ color: "var(--teal-ink)" }}><Pencil className="w-3.5 h-3.5" /></button>
                              <button onClick={() => deleteHolding(h.sym)} title="ลบ" className="p-1 rounded hover:opacity-80" style={{ color: "var(--neg)" }}><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )
        )}

        {/* PILLAR 1B: DDM Valuation */}
        {mainTab === "portfolio" && portSub === "ddm" && (
          <DdmPanel holdings={holdings} initialSym={selectedSym} />
        )}

        {/* PILLAR 1C: Dividend & Value-vs-Yield */}
        {mainTab === "portfolio" && portSub === "dividend" && (
          <section className="space-y-4">
            <div className="t2-card rounded-2xl p-4">
              <h2 className="text-sm font-bold mb-2">แผนที่ความคุ้มค่า: ราคาหุ้น (P/E) เทียบกับ ปันผล (Yield %)</h2>
              <div className="relative h-72"><canvas ref={valDivRef} /></div>
            </div>
            <div className="t2-card rounded-2xl p-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--muted)" }}><th className="py-2 text-left">Ticker</th><th className="text-right">P/E</th><th className="text-right">Earnings Yield</th><th className="text-right">Div Yield</th><th className="text-right">คืนทุนจากปันผล</th><th className="pl-3 text-left">Verdict</th></tr></thead>
                <tbody>
                  {[...summary.enriched, ...watchlist.filter((w) => !holdings.some((h) => h.sym === w.sym)).map((w) => ({ ...w, earningsYield: w.pe > 0 ? 100 / w.pe : 0, paybackYears: w.yield > 0 ? 100 / w.yield : null }))].sort((a, b) => b.yield - a.yield).map((r) => {
                    const v = classifyPriceVsDividend(r.pe, r.yield);
                    return (
                      <tr key={r.sym} className="border-b" style={{ borderColor: "var(--border)" }}>
                        <td className="py-2 font-bold">{r.sym} ({r.exchange})</td>
                        <td className="text-right font-mono">{r.pe.toFixed(1)}x</td>
                        <td className="text-right font-mono">{r.earningsYield.toFixed(2)}%</td>
                        <td className="text-right font-mono font-bold">{r.yield.toFixed(2)}%</td>
                        <td className="text-right font-mono">{r.paybackYears ? `${r.paybackYears.toFixed(1)} ปี` : "-"}</td>
                        <td className="pl-3"><span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: `var(--${v.tone}-soft)`, color: `var(--${v.tone})` }}>{v.label}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* PILLAR 2A: AI 5-Angle Deep Analysis (Works immediately with starter reports!) */}
        {mainTab === "ai" && aiSub === "deep" && (
          <DeepAnalyzePanel
            holdings={holdings}
            userGeminiKey={userGeminiKey}
            ownerSecret={ownerSecret}
            initialTicker={selectedSym}
            onRequireConnect={promptConnect}
          />
        )}

        {/* PILLAR 2B: Macro & News Radar */}
        {mainTab === "ai" && aiSub === "radar" && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {events.map((ev) => (
              <div key={ev.id} onClick={() => setSelectedEventId(ev.id)} className="t2-card rounded-2xl p-4 cursor-pointer space-y-2" style={{ borderColor: ev.id === selectedEventId ? "var(--teal)" : "var(--border)" }}>
                <div className="flex justify-between text-xs"><span className="font-semibold">{ev.cat}</span><span className="font-mono font-bold">Impact {ev.impact > 0 ? "+" : ""}{ev.impact} ({ev.prob}%)</span></div>
                <h3 className="text-sm font-bold">{ev.title}</h3>
                <p className="text-xs" style={{ color: "var(--muted)" }}>{ev.summary}</p>
                <div className="p-2 rounded-xl text-xs" style={{ background: "var(--teal-soft)" }}><strong>AI Guidance:</strong> {ev.action}</div>
              </div>
            ))}
          </section>
        )}

        {/* PILLAR 3A: Stress Test */}
        {mainTab === "tools" && toolSub === "sim" && (
          <section className="space-y-4">
            {holdings.length === 0 && (
              <div className="p-3 rounded-xl text-xs" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                ยังไม่มีหุ้นในพอร์ต — กราฟด้านล่างจำลองจากชุดหุ้นน่าสนใจตัวอย่าง (300,000 บาท) เมื่อคุณเพิ่มหุ้นจริงระบบจะคำนวณจากพอร์ตคุณทันที
              </div>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { k: "fed", label: `Fed Rate (${sim.fed} bps)`, min: -100, max: 100, step: 25 },
                { k: "tech", label: `AI/Tech (${sim.tech}%)`, min: -25, max: 35, step: 1 },
                { k: "def", label: `Defensive (${sim.def}%)`, min: -15, max: 20, step: 1 },
                { k: "fx", label: `USD/THB (${sim.fx.toFixed(1)})`, min: 30, max: 38, step: 0.1 },
              ].map((s) => (
                <div key={s.k} className="t2-card rounded-2xl p-3 text-xs">
                  <div className="font-semibold mb-1">{s.label}</div>
                  <input type="range" min={s.min} max={s.max} step={s.step} value={sim[s.k as keyof typeof sim]} onChange={(e) => setSim({ ...sim, [s.k]: Number(e.target.value) })} className="w-full" />
                </div>
              ))}
            </div>
            <div className="t2-card rounded-2xl p-4">
              <div className="relative h-72"><canvas ref={simRef} /></div>
            </div>
          </section>
        )}

        {/* PILLAR 3B: Curated Global Screener & DCA */}
        {mainTab === "tools" && toolSub === "screener" && (
          <section className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <div className="flex gap-1.5 text-xs">
                {["ALL", "US", "TH", "ASIA", "EU"].map((r) => (
                  <button key={r} onClick={() => setRegionFilter(r)} className="px-2.5 py-1 rounded-lg border font-semibold" style={regionFilter === r ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "var(--border)" }}>
                    {r}
                  </button>
                ))}
              </div>
              <div className="text-xs flex items-center gap-2">
                <span>MoS {mos}%</span>
                <input type="range" min={0} max={25} value={mos} onChange={(e) => setMos(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {watchlist.filter((w) => regionFilter === "ALL" || w.market === regionFilter).map((w) => (
                <div key={w.sym} className="t2-card rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-sm"><span>{w.sym} ({w.exchange})</span><span>{formatNativePrice(w.price, w.ccy)}</span></div>
                  <div style={{ color: "var(--muted)" }}>{w.name} • P/E {w.pe.toFixed(1)}x • Yield {w.yield.toFixed(2)}%</div>
                  <div className="p-2 rounded-xl" style={{ background: "var(--surface-2)" }}>{w.catalyst}</div>
                  <div className="flex justify-between items-center pt-1">
                    <span>Buy Zone: <strong>{formatNativePrice(w.targetEntry * (1 - mos / 100), w.ccy)}</strong></span>
                    <button onClick={() => addFromWatchlist(w)} className="px-2.5 py-1 rounded-lg font-bold" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>+ เพิ่มเข้าพอร์ต</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="t2-card rounded-2xl p-4 text-xs flex flex-wrap gap-4 items-center justify-between">
              <div>
                <div className="font-bold text-sm">DCA Rebalance Allocator</div>
                <div style={{ color: "var(--muted)" }}>เป้าหมาย Growth {targetGrowth}% / Cash Flow {100 - targetGrowth}%</div>
              </div>
              <div className="flex items-center gap-3">
                <input type="number" value={dcaBudget} onChange={(e) => setDcaBudget(Number(e.target.value) || 0)} className="px-2.5 py-1.5 rounded-lg border w-28" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                <input type="range" min={20} max={80} step={5} value={targetGrowth} onChange={(e) => setTargetGrowth(Number(e.target.value))} />
              </div>
            </div>
          </section>
        )}

        {/* PILLAR 4: Native Personal Finance Hub (Zero 404!) */}
        {mainTab === "hub" && <PersonalHubPanel stockValueThb={summary.totalThb} />}

        {/* PILLAR 5: Guide */}
        {mainTab === "guide" && (
          <GuidePanel onOpenSettings={() => { setConnectReason(null); setShowSettings(true); }} />
        )}
      </main>

      {/* SIGNATURE KORNECTZ FLOATING PILL BOTTOM DOCK (Matches Original Mobile Screenshot!) */}
      <div
        className="md:hidden fixed left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-[360px]"
        style={{ bottom: "max(16px, env(safe-area-inset-bottom, 16px))" }}
      >
        {showMobileMore && (
          <div
            className="mb-3 rounded-[24px] p-3 shadow-[0_14px_40px_rgba(0,0,0,0.35)] border border-white/15 backdrop-blur-2xl grid grid-cols-2 gap-2 text-xs font-semibold text-white"
            style={{ background: "var(--bar-bg)" }}
          >
            <button onClick={() => { setMainTab("ai"); setAiSub("radar"); setShowMobileMore(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/10 active:scale-95 transition">
              <Globe className="w-4 h-4 opacity-90" strokeWidth={1.75} /> เรดาร์ข่าวโลก
            </button>
            <button onClick={() => { setMainTab("portfolio"); setPortSub("dividend"); setShowMobileMore(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/10 active:scale-95 transition">
              <Coins className="w-4 h-4 opacity-90" strokeWidth={1.75} /> ปันผล & คุ้มค่า
            </button>
            <button onClick={() => { setMainTab("tools"); setToolSub("screener"); setShowMobileMore(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/10 active:scale-95 transition">
              <Crosshair className="w-4 h-4 opacity-90" strokeWidth={1.75} /> หุ้นน่าสนใจ
            </button>
            <button onClick={() => { setMainTab("hub"); setShowMobileMore(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/10 active:scale-95 transition">
              <Home className="w-4 h-4 opacity-90" strokeWidth={1.75} /> ศูนย์การเงิน
            </button>
            <button onClick={() => { setMainTab("guide"); setShowMobileMore(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/10 active:scale-95 transition">
              <BookOpen className="w-4 h-4 opacity-90" strokeWidth={1.75} /> คู่มือใช้งาน
            </button>
            <button onClick={() => { setConnectReason(null); setShowSettings(true); setShowMobileMore(false); }} className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/10 active:scale-95 transition">
              <Settings className="w-4 h-4 opacity-90" strokeWidth={1.75} /> เชื่อมต่อ API
            </button>
          </div>
        )}

        <div
          className="flex items-center justify-between p-1.5 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.30)] border border-white/15 backdrop-blur-2xl"
          style={{ background: "var(--bar-bg)" }}
        >
          {[
            { id: "port", label: "ภาพรวม", active: mainTab === "portfolio" && portSub !== "ddm", Icon: PieChart, onClick: () => { setMainTab("portfolio"); setPortSub("holdings"); setShowMobileMore(false); } },
            { id: "ddm",  label: "DDM",    active: mainTab === "portfolio" && portSub === "ddm", Icon: Calculator, onClick: () => { setMainTab("portfolio"); setPortSub("ddm"); setShowMobileMore(false); } },
            { id: "ai",   label: "AI 5 มุม", active: mainTab === "ai", Icon: Brain, onClick: () => { setMainTab("ai"); setAiSub("deep"); setShowMobileMore(false); } },
            { id: "sim",  label: "จำลอง",   active: mainTab === "tools", Icon: Sliders, onClick: () => { setMainTab("tools"); setToolSub("sim"); setShowMobileMore(false); } },
          ].map(({ id, label, active, Icon, onClick }) => (
            <button
              key={id}
              type="button"
              onClick={onClick}
              className={`flex items-center justify-center gap-2 rounded-full transition-all duration-200 ${
                active
                  ? "bg-white text-slate-900 px-4 py-2.5 font-bold shadow-sm"
                  : "text-white/80 hover:text-white p-2.5"
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2 : 1.75} />
              {active && <span className="text-[13px] leading-none whitespace-nowrap">{label}</span>}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMobileMore((v) => !v)}
            className={`flex items-center justify-center rounded-full p-2.5 transition-all ${
              showMobileMore || mainTab === "hub" || mainTab === "guide" ? "bg-white/20 text-white" : "text-white/80"
            }`}
            aria-label="เมนูเพิ่มเติม"
          >
            <MoreHorizontal className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* BULLETPROOF THEME PICKER MODAL (Works 100% on iPhone/Android & Desktop) */}
      {showThemeModal && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3"
          onClick={() => setShowThemeModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-5 border shadow-2xl space-y-3"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">เลือกชุดสี KORNECTZ T2.1</h3>
                <p className="text-[11px]" style={{ color: "var(--muted)" }}>
                  {nightMode ? "ชุดสีกลางคืน (18:00–06:00)" : "ชุดสีกลางวัน (06:00–18:00)"}
                </p>
              </div>
              <button type="button" onClick={() => setShowThemeModal(false)} className="p-1.5 rounded-full" style={{ background: "var(--surface-2)" }}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {selectableThemes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { setThemeId(t.id); setShowThemeModal(false); }}
                  className="flex items-center gap-2.5 p-3 rounded-2xl border text-left transition active:scale-95"
                  style={
                    themeId === t.id
                      ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                      : { background: "var(--surface-2)", color: "var(--ink)", borderColor: "var(--border)" }
                  }
                >
                  <span className="w-4 h-4 rounded-full border border-white/70 shrink-0" style={{ background: t.sw }} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{t.name}</div>
                    <div className="text-[10px] opacity-75">{t.when}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Stock */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl p-5 border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold">{editingSym ? `แก้ไขหุ้น ${editingSym}` : "เพิ่มหุ้นใหม่ (รองรับหุ้นทั่วโลก)"}</h3>
              <button onClick={() => setShowModal(false)} className="p-1"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveForm} className="space-y-3 text-xs">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>Ticker (เช่น AAPL, PTT, 7203.T)</label>
                  <input required value={form.sym} onChange={(e) => setForm({ ...form, sym: e.target.value.toUpperCase() })} placeholder="AAPL หรือ PTT" className="w-full px-2.5 py-2 rounded-lg border uppercase" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
                <button type="button" onClick={handleLookupQuote} disabled={fetchingQuote} className="px-3 py-2 rounded-lg font-bold flex items-center gap-1" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                  <Search className="w-3.5 h-3.5" /> {fetchingQuote ? "..." : "ดึงราคาสด"}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ตลาด</label>
                  <select value={form.market} onChange={(e) => setForm({ ...form, market: e.target.value as MarketRegion, ccy: e.target.value === "TH" ? "THB" : "USD" })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                    <option value="US">US</option>
                    <option value="TH">ไทย (SET)</option>
                    <option value="ASIA">เอเชีย</option>
                    <option value="EU">ยุโรป</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>สกุลเงิน</label>
                  <select value={form.ccy} onChange={(e) => setForm({ ...form, ccy: e.target.value as CurrencyCode })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                    <option value="USD">USD ($)</option>
                    <option value="THB">THB (฿)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="HKD">HKD (HK$)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>กลยุทธ์</label>
                  <select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value as StrategyGroup })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                    <option value="Magnificent Growth">Growth</option>
                    <option value="Cash Flow Machine">Cash Flow</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>จำนวนหุ้น</label>
                  <input type="number" step="0.0001" min="0.0001" required value={form.shares} onChange={(e) => setForm({ ...form, shares: e.target.value })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ต้นทุนเฉลี่ย</label>
                  <input type="number" step="0.01" min="0.01" required value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ราคาล่าสุด</label>
                  <input type="number" step="0.01" min="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>P/E (เท่า)</label>
                  <input type="number" step="0.1" min="0" value={form.pe} onChange={(e) => setForm({ ...form, pe: e.target.value })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ปันผล Yield (%)</label>
                  <input type="number" step="0.01" min="0" value={form.yield} onChange={(e) => setForm({ ...form, yield: e.target.value })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 rounded-lg border" style={{ borderColor: "var(--border)" }}>ยกเลิก</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg font-bold" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>บันทึก</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Mandatory Connect & BYOK Settings */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl p-5 border space-y-3.5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between">
              <img src={isDarkTheme ? "/logo-h-dark.svg" : "/logo-h-light.svg"} alt="KORNECTZ" className="h-6 w-auto" />
              <button onClick={() => setShowSettings(false)} className="p-1"><X className="w-4 h-4" /></button>
            </div>

            {connectReason && (
              <div className="p-3 rounded-xl text-xs font-semibold flex items-start gap-2" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{connectReason}</span>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="block font-bold">1. Gemini API Key ส่วนตัว (สำหรับวิเคราะห์สดหุ้นทั่วโลก)</label>
              <p style={{ color: "var(--muted)" }}>
                ขอคีย์ฟรีที่ <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="underline font-bold" style={{ color: "var(--teal-ink)" }}>aistudio.google.com/apikey</a> — เก็บเฉพาะในเครื่องคุณ
              </p>
              <input
                type="password"
                value={userGeminiKey}
                onChange={(e) => setUserGeminiKey(e.target.value)}
                placeholder="วางคีย์ AQ.... หรือ AIza..."
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </div>

            <div className="space-y-1.5 text-xs pt-2 border-t" style={{ borderColor: "var(--border)" }}>
              <label className="block font-bold">2. Google Sheet Sync URL ส่วนตัว (บังคับเมื่อกดบันทึก Sheet)</label>
              <input
                type="url"
                value={userSheetUrl}
                onChange={(e) => setUserSheetUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
              <input
                type="password"
                value={userSheetSecret}
                onChange={(e) => setUserSheetSecret(e.target.value)}
                placeholder="Secret ของชีตคุณ (ถ้าตั้งไว้)"
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </div>

            <div className="space-y-1.5 text-xs pt-2 border-t" style={{ borderColor: "var(--border)" }}>
              <label className="block font-bold">สำหรับเจ้าของเว็บ: รหัสยืนยันเจ้าของ</label>
              <p style={{ color: "var(--muted)" }}>
                กรอก <code className="font-mono">WEALTH_API_SECRET</code> 1 ครั้ง เพื่อใช้คีย์และชีตจาก Vercel อัตโนมัติ
              </p>
              <input
                type="password"
                value={ownerSecret}
                onChange={(e) => setOwnerSecret(e.target.value)}
                placeholder="รหัสเจ้าของ (เฉพาะเจ้าของเว็บ)"
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t text-xs" style={{ borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => {
                  saveLocal([]);
                  setShowSettings(false);
                  setStatusMsg("ล้างพอร์ตกลับเป็นค่าว่างแล้ว");
                }}
                className="px-3 py-1.5 rounded-xl font-semibold"
                style={{ background: "var(--neg-soft)", color: "var(--neg)" }}
              >
                ล้างพอร์ตเป็นค่าว่าง
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem("korn_byok_gemini_key", userGeminiKey.trim());
                    localStorage.setItem("korn_byok_sheet_url", userSheetUrl.trim());
                    localStorage.setItem("korn_byok_sheet_secret", userSheetSecret.trim());
                    localStorage.setItem("korn_owner_secret", ownerSecret.trim());
                  } catch {}
                  setConnectReason(null);
                  setShowSettings(false);
                  setStatusMsg("บันทึกการเชื่อมต่อเรียบร้อย");
                }}
                className="px-4 py-1.5 rounded-xl font-bold"
                style={{ background: "var(--teal)", color: "var(--on-teal)" }}
              >
                บันทึกการเชื่อมต่อ
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="mx-auto max-w-7xl px-4 py-4 text-center text-[11px]" style={{ color: "var(--muted)" }}>
        ข้อมูลราคาตลาดและบทวิเคราะห์ AI มีไว้เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน
      </footer>
    </div>
  );
}