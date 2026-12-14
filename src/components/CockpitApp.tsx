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
  BookMarked,
  BookOpen,
  CheckCircle2,
  Brain,
  Calculator,
  ArrowLeftRight,
  ChevronDown,
  Coins,
  Cpu,
  Crosshair,
  Download,
  ExternalLink,
  LayoutDashboard,
  LineChart,
  Newspaper,
  MoreHorizontal,
  Pencil,
  PieChart,
  Plus,
  Radio,
  RotateCw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Sliders,
  Star,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { INITIAL_HOLDINGS, INITIAL_WATCHLIST } from "@/lib/defaultData";
import { safeHttpUrl } from "@/lib/safeUrl";
import {
  classifyPriceVsDividend,
  computePortfolioSummary,
  DEFAULT_FX,
  formatDisplayMoney,
  formatNativePrice,
} from "@/lib/finance";
import { applyThemePaint, DAY_THEME_KEY, getAutoTheme, getSelectableThemes, isNightHour, THEMES } from "@/lib/themes";
import { CurrencyCode, FxRates, MacroEvent, MarketRegion, StockHolding, StrategyGroup, WatchlistItem } from "@/lib/types";
import DdmPanel from "@/components/DdmPanel";
import DeepAnalyzePanel from "@/components/DeepAnalyzePanel";
import GlossaryPanel from "@/components/GlossaryPanel";
import GuidePanel from "@/components/GuidePanel";
import LocalPinSettings from "@/components/LocalPinSettings";
import { PIN_RESET_FLAG } from "@/lib/localPin";
import CornNectMascot from "@/components/CornNectMascot";
import PersonalHubPanel from "@/components/PersonalHubPanel";
import PortfolioAnalyticsStrip from "@/components/PortfolioAnalyticsStrip";
import OverviewPanel from "@/components/OverviewPanel";
import GoodsPricePanel from "@/components/GoodsPricePanel";
import StockChartCard from "@/components/StockChartCard";
import OptionsLabPanel from "@/components/OptionsLabPanel";
import MultiAssetPanel from "@/components/MultiAssetPanel";
import FxExchangeTracker from "@/components/FxExchangeTracker";
import { CornyQuickMenuOverlay } from "@/components/MotionShowcase";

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

type MainTab = "overview" | "finance" | "goods" | "portfolio" | "market_ai" | "news" | "guide";
type PortSub = "holdings" | "watchlist" | "assets" | "fx" | "ddm" | "dividend" | "options";
type MarketAiSub = "deep" | "screener" | "sim" | "gurus";
type GuideSub = "glossary" | "guide";

const REGION_TABS: Array<{ id: string; label: string }> = [
  { id: "ALL", label: "ทั้งหมด" },
  { id: "US", label: "🇺🇸 สหรัฐฯ" },
  { id: "TH", label: "🇹🇭 ไทย" },
  { id: "EU", label: "🇪🇺 ยุโรป" },
  { id: "JP", label: "🇯🇵 ญี่ปุ่น" },
  { id: "CN", label: "🇨🇳 จีน/HK" },
  { id: "IN", label: "🇮🇳 อินเดีย" },
];

const DEFAULT_CCY_BY_MARKET: Record<MarketRegion, CurrencyCode> = {
  US: "USD",
  TH: "THB",
  EU: "EUR",
  JP: "JPY",
  CN: "HKD",
  IN: "INR",
};

const GLOBAL_GURUS = [
  { name: "Warren Buffett", fund: "Berkshire Hathaway", focus: ["AAPL", "AXP", "BAC", "KO", "CVX"], url: "https://www.dataroma.com/m/holdings.php?m=BRK" },
  { name: "Bill Ackman", fund: "Pershing Square", focus: ["BN", "UBER", "HLT", "QSR", "GOOGL"], url: "https://www.dataroma.com/m/holdings.php?m=PSC" },
  { name: "David Tepper", fund: "Appaloosa Management", focus: ["BABA", "AMZN", "MSFT", "META", "NVDA"], url: "https://www.dataroma.com/m/holdings.php?m=AM" },
  { name: "Terry Smith", fund: "Fundsmith", focus: ["META", "MSFT", "SYK", "OR.PA", "V"], url: "https://www.dataroma.com/m/holdings.php?m=FS" },
  { name: "Michael Burry", fund: "Scion Asset Mgmt", focus: ["BABA", "JD", "BIDU"], url: "https://www.dataroma.com/m/holdings.php?m=SAM" },
  { name: "Chris Hohn", fund: "TCI Fund Management", focus: ["GE", "V", "MSFT", "MCO", "SPGI"], url: "https://www.dataroma.com/m/holdings.php?m=TCI" },
];

const LS_LEDGER = "korn_personal_ledger_v10";
const LS_HUB = "korn_hub_quick_v7";
const LS_GOODS = "korn_goods_price_v1";
const LS_AI_EVENTS = "korn_ai_events_v1"; // แคชบทวิเคราะห์ข่าว AI ล่าสุด { events, updatedAt }
const BACKUP_APP_ID = "kornectz-invest";
const PRICE_REFRESH_MS = 5 * 60 * 1000;

const EVENT_CATS: MacroEvent["cat"][] = ["AI & Tech", "Macro / Fed", "Defensive"];

// ตรวจรูปแบบการ์ดข่าว AI ก่อนแสดง/เก็บแคช · ลิงก์รับเฉพาะ http(s)
function sanitizeEvents(raw: unknown): MacroEvent[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e): e is Record<string, unknown> => Boolean(e) && typeof e === "object" && typeof (e as { title?: unknown }).title === "string")
    .slice(0, 8)
    .map((e, i) => ({
      id: typeof e.id === "string" && e.id ? e.id : `ev${i + 1}`,
      title: String(e.title),
      date: typeof e.date === "string" ? e.date : "",
      cat: EVENT_CATS.includes(e.cat as MacroEvent["cat"]) ? (e.cat as MacroEvent["cat"]) : "Macro / Fed",
      impact: Number.isFinite(Number(e.impact)) ? Number(e.impact) : 0,
      prob: Number.isFinite(Number(e.prob)) ? Number(e.prob) : 0,
      affected: Array.isArray(e.affected) ? e.affected.map(String).slice(0, 12) : [],
      summary: typeof e.summary === "string" ? e.summary : "",
      action: typeof e.action === "string" ? e.action : "",
      sourceLabel: typeof e.sourceLabel === "string" ? e.sourceLabel : "",
      sourceUrl: safeHttpUrl(e.sourceUrl),
    }));
}

function sanitizeHeadlines(raw: unknown): Array<{ title: string; link: string; pubDate: string }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((h): h is Record<string, unknown> => Boolean(h) && typeof h === "object" && typeof (h as { title?: unknown }).title === "string")
    .map((h) => ({ title: String(h.title), link: safeHttpUrl(h.link), pubDate: typeof h.pubDate === "string" ? h.pubDate : "" }));
}

// กรองรายการจากไฟล์สำรอง/ชีตก่อนเก็บ · รายการที่ขาด date หรือตัวเลข จะทำให้หน้าแสดงผลพัง
function isRec(x: unknown): x is Record<string, unknown> {
  return Boolean(x) && typeof x === "object" && !Array.isArray(x);
}
function validLedgerItems(arr: unknown): Array<{ id: string }> {
  return (Array.isArray(arr) ? arr : []).filter(
    (x) => isRec(x) && typeof x.id === "string" && typeof x.date === "string" && Number.isFinite(Number(x.amount)) &&
      (x.type === "income" || x.type === "expense") && typeof x.title === "string" && typeof x.category === "string"
  ) as Array<{ id: string }>;
}
function validGoodsItems(arr: unknown): Array<{ id: string }> {
  return (Array.isArray(arr) ? arr : []).filter(
    (x) => isRec(x) && typeof x.id === "string" && typeof x.itemName === "string" && typeof x.date === "string" &&
      Number.isFinite(Number(x.price)) && Number(x.price) > 0 && Number.isFinite(Number(x.qty)) && typeof x.unit === "string" && typeof x.store === "string"
  ) as Array<{ id: string }>;
}

function formatThaiTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function CockpitApp() {
  const [themeId, setThemeId] = useState<string>("sorayuzu");
  const [themeGroupTab, setThemeGroupTab] = useState<"day" | "night" | "special">("special");
  const [bgMode, setBgMode] = useState<"aurora" | "mesh" | "band" | "orb">("aurora");
  const [nightMode, setNightMode] = useState<boolean>(false);
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);
  const [showMobileMore, setShowMobileMore] = useState<boolean>(false);
  const [ccy, setCcy] = useState<"THB" | "USD">("THB");

  const [mainTab, setMainTab] = useState<MainTab>("overview");
  const [portSub, setPortSub] = useState<PortSub>("holdings");
  const [showPortTools, setShowPortTools] = useState(false);
  const [watchSort, setWatchSort] = useState<"default" | "yield" | "pe" | "entry">("default");
  const [watchSearch, setWatchSearch] = useState("");
  const [allocMode, setAllocMode] = useState<"market" | "style" | "stock">("market");
  const [marketAiSub, setMarketAiSub] = useState<MarketAiSub>("deep");
  const [guideSub, setGuideSub] = useState<GuideSub>("glossary");
  const [chartModalStock, setChartModalStock] = useState<{ sym: string; yahooSym?: string; cost?: number; name?: string } | null>(null);

  const [fx, setFx] = useState<FxRates>(DEFAULT_FX);
  const [holdings, setHoldings] = useState<StockHolding[]>(INITIAL_HOLDINGS);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(INITIAL_WATCHLIST);
  // บทวิเคราะห์ข่าว AI: เริ่มว่าง โหลดจากแคชพร้อมเวลา ไม่ใช้การ์ดที่ฝังในโค้ด
  const [events, setEvents] = useState<MacroEvent[]>([]);
  const [eventsUpdatedAt, setEventsUpdatedAt] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);
  const [priceInfo, setPriceInfo] = useState<{ fetchedAt: string; ok: boolean; count: number; total: number; error?: string } | null>(null);
  const [priceLoading, setPriceLoading] = useState(false);
  const [selectedSym, setSelectedSym] = useState<string>("AAPL");
  const [selectedEventId, setSelectedEventId] = useState<string>("ev1");
  const [regionFilter, setRegionFilter] = useState<string>("ALL");
  const [mos, setMos] = useState<number>(10);
  const [dcaBudget, setDcaBudget] = useState<number>(15000);
  const [targetGrowth, setTargetGrowth] = useState<number>(55);
  const [sim, setSim] = useState({ fed: 0, tech: 10, def: 6, fx: 33.9 });
  const [syncing, setSyncing] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("พร้อมใช้งาน");
  const [toast, setToast] = useState<{ text: string; tone: "pos" | "amber" | "info" } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function notify(msg: string, tone: "pos" | "amber" | "info" = "info") {
    setStatusMsg(msg);
    setToast({ text: msg, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }

  // Modals & Credentials
  const [showModal, setShowModal] = useState(false);
  const [cornyRadialOpen, setCornyRadialOpen] = useState(false);
  const [expandedWatchSym, setExpandedWatchSym] = useState<string | null>(null);
  const [newsFilter, setNewsFilter] = useState<"all" | "pos" | "neg" | "tech" | "macro">("all");
  const [editingSym, setEditingSym] = useState<string | null>(null);
  const [fetchingQuote, setFetchingQuote] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [connectReason, setConnectReason] = useState<string | null>(null);
  const [userGeminiKey, setUserGeminiKey] = useState("");
  const [userSheetUrl, setUserSheetUrl] = useState("");
  const [userSheetSecret, setUserSheetSecret] = useState("");
  const [ownerSecret, setOwnerSecret] = useState("");
  // ค่าชีตที่บันทึกในเครื่องแล้ว (ไม่ใช่ค่าที่กำลังพิมพ์) · ใช้ตัดสินว่าตั้ง PIN ได้หรือยัง
  const [savedSheet, setSavedSheet] = useState({ url: false, secret: false });
  // หลังกด "ลืม PIN": ผูกชีตใหม่สำเร็จแล้วดึงข้อมูลกลับให้อัตโนมัติ
  const [pendingRestore, setPendingRestore] = useState(false);
  const [liveHeadlines, setLiveHeadlines] = useState<Array<{ title: string; link: string; pubDate: string }>>([]);
  const [newsUpdatedAt, setNewsUpdatedAt] = useState<string>("");
  const [verifying, setVerifying] = useState<boolean>(false);
  const [verifyInfo, setVerifyInfo] = useState<{
    ownerStatus: "none" | "valid" | "invalid";
    geminiStatus: "none" | "valid" | "invalid";
    sheetStatus: "none" | "valid" | "invalid";
    aiConnected: boolean;
    sheetConnected: boolean;
    hasServerGemini: boolean;
    hasServerSheet: boolean;
    geminiError?: string;
  } | null>(null);

  const [form, setForm] = useState({
    sym: "", yahooSym: "", name: "", market: "US" as MarketRegion, ccy: "USD" as CurrencyCode,
    group: "เติบโต (Growth)" as StrategyGroup, shares: "1", cost: "", price: "", pe: "20", yield: "1.5",
  });

  const allocRef = useRef<HTMLCanvasElement | null>(null);
  const valDivRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<HTMLCanvasElement | null>(null);
  const chartInst = useRef<Record<string, Chart | null>>({});
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const initial = getAutoTheme();
    setNightMode(isNightHour());
    setThemeId(initial);
    applyThemePaint(initial);
    try {
      const savedBg = localStorage.getItem("korn_invest_bg_mode_v1");
      if (savedBg === "aurora" || savedBg === "mesh" || savedBg === "band" || savedBg === "orb") {
        setBgMode(savedBg);
        document.documentElement.setAttribute("data-bg", savedBg);
      } else {
        document.documentElement.setAttribute("data-bg", "aurora");
      }
    } catch {}

    try {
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
      setSavedSheet({ url: Boolean(su), secret: Boolean(ss) });
      let afterPinReset = false;
      try {
        afterPinReset = sessionStorage.getItem(PIN_RESET_FLAG) === "1";
        if (afterPinReset) sessionStorage.removeItem(PIN_RESET_FLAG);
      } catch {}
      if (afterPinReset) {
        setPendingRestore(true);
        setConnectReason(
          "ล้างข้อมูลในเครื่องนี้แล้ว · ใส่ URL และ Secret ของชีตเดิม (หรือรหัสเจ้าของ) แล้วกด \"ตรวจสอบ & บันทึก\" แอปจะดึงข้อมูลกลับจากชีตให้ · จากนั้นเปิดหน้านี้อีกครั้งเพื่อตั้ง PIN ใหม่"
        );
        setShowSettings(true);
      }
      const cachedEvents = readLocalJson<{ events?: unknown; updatedAt?: unknown }>(LS_AI_EVENTS);
      if (cachedEvents && typeof cachedEvents.updatedAt === "string") {
        const evs = sanitizeEvents(cachedEvents.events);
        if (evs.length > 0) {
          setEvents(evs);
          setEventsUpdatedAt(cachedEvents.updatedAt);
        }
      }

      // Verify saved credentials silently on load
      if (k || su || os) {
        fetch("/api/verify-connect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userGeminiKey: k || "", userSheetUrl: su || "", userSheetSecret: ss || "", ownerSecret: os || "" }),
        })
          .then((r) => r.json())
          .then((v) => {
            if (!v.ok) return;
            setVerifyInfo(v);
            // รหัสเจ้าของที่เก็บไว้ผิด (เช่น เพิ่งเปลี่ยนรหัสบน Vercel): เลิกใช้ค่าเก่า กันเปิดแอปซ้ำแล้วนับผิดจนถูกล็อก
            if (v.ownerStatus === "invalid") {
              try { localStorage.removeItem("korn_owner_secret"); } catch {}
              setOwnerSecret("");
              setStatusMsg("รหัสเจ้าของที่เก็บไว้ไม่ถูกต้องแล้ว · เอาออกจากเครื่องนี้แล้ว กรุณาใส่รหัสใหม่ในหน้าตั้งค่า");
            }
          })
          .catch(() => {});
      }
    } catch {}
    setHydrated(true);

    const onCustomToast = (ev: Event) => {
      const detail = (ev as CustomEvent<{ text?: string; tone?: "pos" | "amber" | "info" }>).detail;
      if (detail?.text) notify(detail.text, detail.tone || "pos");
    };
    window.addEventListener("korn-toast", onCustomToast);
    return () => {
      window.removeEventListener("korn-toast", onCustomToast);
    };
  }, []);

  // ---------- ราคาสดและพาดหัวข่าว RSS (ไม่เรียก AI) ----------
  const holdingsRef = useRef<StockHolding[]>(holdings);
  holdingsRef.current = holdings;
  const watchlistRef = useRef<WatchlistItem[]>(watchlist);
  watchlistRef.current = watchlist;
  const quoteInflightRef = useRef<Promise<boolean> | null>(null);
  const lastQuoteAtRef = useRef(0);
  const lastNewsAtRef = useRef(0);

  // ดึงราคาหุ้นในพอร์ตและหุ้นแนะนำ + ค่าเงิน · คืน true ถ้าได้ราคาอย่างน้อย 1 ตัวหรือได้ค่าเงิน
  function refreshQuotes(): Promise<boolean> {
    if (quoteInflightRef.current) return quoteInflightRef.current;
    const run = (async () => {
      setPriceLoading(true);
      const syms = Array.from(
        new Set(
          [...holdingsRef.current.map((h) => h.yahooSym || h.sym), ...watchlistRef.current.map((w) => w.yahooSym || w.sym)]
            .filter(Boolean)
            .map((s) => String(s).trim().toUpperCase())
        )
      );
      const chunks: string[][] = [];
      for (let i = 0; i < syms.length; i += 25) chunks.push(syms.slice(i, i + 25));
      if (chunks.length === 0) chunks.push([]);
      try {
        const results = await Promise.all(
          chunks.map((c) =>
            fetch(`/api/market?symbols=${encodeURIComponent(c.join(","))}`, { cache: "no-store" })
              .then((r) => r.json())
              .catch(() => null)
          )
        );
        type Q = { price: number; dayChg: number; high52: number; low52: number };
        const quotes: Record<string, Q> = {};
        let fxOk = false;
        let serverTime = "";
        for (const j of results) {
          if (!j || j.ok === false) continue;
          if (!fxOk && j.fxLive === true && j.fx && Number(j.fx.USD) > 0) {
            setFx(j.fx);
            fxOk = true;
          }
          if (typeof j.updatedAt === "string" && (!serverTime || j.updatedAt < serverTime)) serverTime = j.updatedAt;
          Object.assign(quotes, j.quotes || {});
        }
        const applyQ = <T extends { sym: string; yahooSym?: string; price: number; dayChg: number; high52: number; low52: number }>(x: T): T => {
          const q = quotes[String(x.yahooSym || x.sym).trim().toUpperCase()];
          return q && Number(q.price) > 0 ? { ...x, price: q.price, dayChg: q.dayChg, high52: q.high52, low52: q.low52 } : x;
        };
        const count = syms.filter((s) => quotes[s] && Number(quotes[s].price) > 0).length;
        if (count > 0) {
          setHoldings((prev) => {
            const next = prev.map(applyQ);
            try { localStorage.setItem("korn_prod_holdings_v7", JSON.stringify(next)); } catch {}
            return next;
          });
          setWatchlist((prev) => prev.map(applyQ));
        }
        const ok = count > 0 || (syms.length === 0 && fxOk);
        lastQuoteAtRef.current = Date.now();
        setPriceInfo((prev) =>
          ok
            ? { fetchedAt: serverTime || new Date().toISOString(), ok: true, count, total: syms.length, error: fxOk ? undefined : "ค่าเงินดึงสดไม่ได้ ใช้ค่าเดิม" }
            : { fetchedAt: prev?.fetchedAt || "", ok: false, count: 0, total: syms.length, error: "ดึงราคาสดไม่สำเร็จ" }
        );
        return ok;
      } catch (err) {
        setPriceInfo((prev) => ({ fetchedAt: prev?.fetchedAt || "", ok: false, count: 0, total: syms.length, error: String(err) }));
        return false;
      } finally {
        setPriceLoading(false);
        quoteInflightRef.current = null;
      }
    })();
    quoteInflightRef.current = run;
    return run;
  }

  async function refreshHeadlines(): Promise<void> {
    try {
      const tickers = Array.from(new Set(holdingsRef.current.map((h) => h.sym))).slice(0, 4);
      const q = (tickers.length > 0 ? tickers : ["AAPL", "NVDA", "MSFT", "DELTA"]).join(",");
      const r = await fetch(`/api/analyze?tickers=${encodeURIComponent(q)}`, { cache: "no-store" });
      const j = await r.json();
      lastNewsAtRef.current = Date.now();
      if (Array.isArray(j.headlines)) setLiveHeadlines(sanitizeHeadlines(j.headlines));
      if (j.updatedAt) setNewsUpdatedAt(j.updatedAt);
    } catch {}
  }

  // หลังโหลดข้อมูลในเครื่องแล้ว: ดึงราคาทันที และทุก 5 นาที (ข้ามตอนแท็บถูกซ่อน กลับมาเปิดแล้วดึงทันทีถ้าเกิน 5 นาที) · RSS ทุก 15 นาที
  useEffect(() => {
    if (!hydrated) return;
    refreshQuotes();
    refreshHeadlines();
    const tick = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastQuoteAtRef.current >= PRICE_REFRESH_MS - 5000) refreshQuotes();
      if (now - lastNewsAtRef.current >= 3 * PRICE_REFRESH_MS - 5000) refreshHeadlines();
    };
    const timer = setInterval(tick, PRICE_REFRESH_MS);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  async function handleVerifyAndSaveSettings() {
    setVerifying(true);
    try {
      const res = await fetch("/api/verify-connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userGeminiKey: userGeminiKey.trim(),
          userSheetUrl: userSheetUrl.trim(),
          userSheetSecret: userSheetSecret.trim(),
          ownerSecret: ownerSecret.trim(),
        }),
      });
      const v = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
      if (!v.ok) {
        // ถูกล็อก (429) หรือเซิร์ฟเวอร์ผิดพลาด: ไม่บันทึก ไม่ปิดหน้าต่าง
        setConnectReason(`ตรวจสอบไม่สำเร็จ: ${v.error || `HTTP ${res.status}`} · ยังไม่ได้บันทึกค่า`);
        return;
      }
      {
        setVerifyInfo(v);
        if (v.ownerStatus === "invalid") {
          setConnectReason("รหัสเจ้าของไม่ถูกต้อง (ไม่ตรงกับ WEALTH_API_SECRET บน Vercel) กรุณาตรวจสอบอีกครั้ง");
          return;
        }
        if (v.geminiStatus === "invalid") {
          setConnectReason(`Gemini API Key ไม่ถูกต้อง (${v.geminiError || "ตรวจสอบคีย์อีกครั้ง"})`);
          return;
        }
        if (v.sheetStatus === "invalid") {
          setConnectReason(v.sheetError || "รูปแบบ Google Sheet Apps Script URL ไม่ถูกต้อง (ต้องขึ้นต้นด้วย https://script.google.com/macros/s/.../exec)");
          return;
        }
      }
      try {
        localStorage.setItem("korn_byok_gemini_key", userGeminiKey.trim());
        localStorage.setItem("korn_byok_sheet_url", userSheetUrl.trim());
        localStorage.setItem("korn_byok_sheet_secret", userSheetSecret.trim());
        localStorage.setItem("korn_owner_secret", ownerSecret.trim());
      } catch {}
      setSavedSheet({ url: Boolean(userSheetUrl.trim()), secret: Boolean(userSheetSecret.trim()) });
      setConnectReason(null);
      setShowSettings(false);
      setStatusMsg(
        v?.ownerStatus === "valid"
          ? `ยืนยันตัวตนเจ้าของสำเร็จ · AI ${v.aiConnected ? "เชื่อมแล้ว" : "ยังไม่เชื่อม"} · Sheet ${v.sheetConnected ? "เชื่อมแล้ว" : "ยังไม่เชื่อม"}`
          : "บันทึกและตรวจสอบการเชื่อมต่อเรียบร้อย"
      );
      if (pendingRestore && (userSheetUrl.trim() || (v.ownerStatus === "valid" && v.sheetConnected))) {
        setPendingRestore(false);
        const restored = await handleLoadFromSheet();
        if (!restored) {
          // ดึงกลับไม่สำเร็จ: เปิดหน้าตั้งค่าค้างไว้พร้อมเหตุ ให้แก้ URL/Secret แล้วลองใหม่
          setPendingRestore(true);
          setConnectReason("ดึงข้อมูลกลับจากชีตไม่สำเร็จ · ตรวจ URL และ Secret ให้ตรงกับ API_SECRET ในสคริปต์ แล้วกด \"ตรวจสอบ & บันทึก\" อีกครั้ง");
          setShowSettings(true);
        }
      }
    } catch (err) {
      setConnectReason(`ตรวจสอบการเชื่อมต่อไม่สำเร็จ: ${String(err)}`);
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    const t = applyThemePaint(themeId);
    setNightMode(!!t.dark);
    setThemeGroupTab(t.group);
    try { localStorage.setItem(DAY_THEME_KEY, t.id); } catch {}
  }, [themeId]);

  useEffect(() => {
    document.documentElement.setAttribute("data-bg", bgMode);
    try { localStorage.setItem("korn_invest_bg_mode_v1", bgMode); } catch {}
  }, [bgMode]);

  const selectableThemes = useMemo(() => getSelectableThemes(), []);
  const activeThemeObj = useMemo(() => THEMES.find((t) => t.id === themeId) || THEMES[0], [themeId]);
  const isDarkTheme = !!activeThemeObj.dark;
  const isAiConnected = Boolean(userGeminiKey.trim() || ownerSecret.trim());
  const isSheetConnected = Boolean(userSheetUrl.trim() || ownerSecret.trim());

  const filteredWatchlist = useMemo(
    () => watchlist.filter((w) => regionFilter === "ALL" || w.market === regionFilter),
    [watchlist, regionFilter]
  );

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
    notify(`เพิ่ม ${w.sym} เข้าพอร์ตแล้ว`, "pos");
  }

  function openAddModal() {
    setEditingSym(null);
    setForm({
      sym: "", yahooSym: "", name: "", market: "US", ccy: "USD",
      group: "เติบโต (Growth)", shares: "1", cost: "", price: "", pe: "20", yield: "1.5",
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
    const cur = holdings.find((h) => h.sym === sym);
    if (cur && cur.shares + delta <= 0 && !window.confirm(`จำนวนหุ้น ${sym} จะเหลือ 0 และถูกนำออกจากพอร์ต ใช่ไหม?`)) return;
    const next = holdings
      .map((h) => (h.sym === sym ? { ...h, shares: Math.max(0, Number((h.shares + delta).toFixed(4))) } : h))
      .filter((h) => h.shares > 0);
    saveLocal(next);
    notify(`ปรับจำนวนหุ้น ${sym} แล้ว`, "info");
  }

  function deleteHolding(sym: string) {
    const h = holdings.find((x) => x.sym === sym);
    if (!h) return;
    if (!window.confirm(`ลบ ${sym} (${h.shares.toLocaleString()} หุ้น) ออกจากพอร์ตใช่ไหม?\nลบแล้วกู้คืนในเครื่องไม่ได้ (ถ้าเคยบันทึก Sheet ไว้ ข้อมูลรุ่นนั้นยังอยู่ในชีต)`)) return;
    const next = holdings.filter((x) => x.sym !== sym);
    saveLocal(next);
    if (selectedSym === sym) setSelectedSym(next[0]?.sym || "AAPL");
    notify(`ลบ ${sym} ออกจากพอร์ตแล้ว`, "amber");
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
          ccy: (["USD", "THB", "JPY", "HKD", "EUR", "INR"].includes(q.currency) ? q.currency : prev.ccy) as CurrencyCode,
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
    const exchMap: Record<MarketRegion, string> = {
      US: "NYSE/NASDAQ",
      TH: "SET (BKK)",
      EU: "EUROPE",
      JP: "TSE (Tokyo)",
      CN: "HKEX / China",
      IN: "NSE India",
    };

    if (editingSym) {
      const next = holdings.map((h) =>
        h.sym === editingSym
          ? { ...h, sym, yahooSym, name: form.name || h.name, market: form.market, ccy: form.ccy, group: form.group, shares, cost, price, pe, yield: yld }
          : h
      );
      saveLocal(next);
      setSelectedSym(sym);
      notify(`แก้ไขข้อมูล ${sym} แล้ว`, "pos");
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
      notify(`เพิ่ม ${sym} เข้าพอร์ตแล้ว`, "pos");
    }
    setShowModal(false);
  }

  function readLocalJson<T>(key: string): T | undefined {
    try {
      const v = localStorage.getItem(key);
      return v ? (JSON.parse(v) as T) : undefined;
    } catch {
      return undefined;
    }
  }

  // ส่งเฉพาะชนิดที่มีข้อมูลในเครื่อง กันค่าว่างไปทับข้อมูลในชีต
  function collectSyncPayload() {
    const payload: Record<string, unknown> = { watchlist };
    if (holdings.length > 0) payload.holdings = holdings;
    const ledger = readLocalJson<unknown[]>(LS_LEDGER);
    if (Array.isArray(ledger) && ledger.length > 0) payload.ledger = ledger;
    const goods = readLocalJson<unknown[]>(LS_GOODS);
    if (Array.isArray(goods) && goods.length > 0) payload.goods = goods;
    const hub = readLocalJson<Record<string, unknown>>(LS_HUB);
    if (hub && typeof hub === "object") payload.hub = hub;
    const multiAssets = readLocalJson<unknown[]>("korn_multi_assets_v1");
    if (Array.isArray(multiAssets) && multiAssets.length > 0) payload.multiAssets = multiAssets;
    const goalsBills = readLocalJson<Record<string, unknown>>("korn_goals_bills_v1");
    if (goalsBills && typeof goalsBills === "object") payload.goalsBills = goalsBills;
    return payload;
  }

  // รวมข้อมูลจากชีตเข้ากับในเครื่องตาม id (ไม่ทิ้งรายการที่ยังไม่ได้ซิงก์)
  function mergeById(local: unknown, cloud: unknown): Array<{ id: string }> {
    const out = new Map<string, { id: string }>();
    const add = (arr: unknown) => {
      if (!Array.isArray(arr)) return;
      for (const x of arr) if (x && typeof x === "object" && typeof (x as { id?: unknown }).id === "string") out.set((x as { id: string }).id, x as { id: string });
    };
    add(cloud);
    add(local);
    return Array.from(out.values());
  }

  // รายการเงินแสดงตามลำดับที่เก็บ → เรียงใหม่สุดก่อน (วันที่ แล้วตาม id ที่มีเวลา)
  function sortNewestFirst(arr: Array<{ id: string }>): Array<{ id: string }> {
    return [...arr].sort((a, b) => {
      const da = String((a as { date?: unknown }).date || "");
      const db = String((b as { date?: unknown }).date || "");
      return db.localeCompare(da) || String(b.id).localeCompare(String(a.id));
    });
  }

  function applyCloudState(json: Record<string, unknown>) {
    const counts = { holdings: Array.isArray(json.holdings) ? json.holdings.length : 0, ledger: 0, goods: 0 };
    try {
      if (Array.isArray(json.ledger)) {
        const merged = sortNewestFirst(mergeById(readLocalJson(LS_LEDGER), validLedgerItems(json.ledger)));
        localStorage.setItem(LS_LEDGER, JSON.stringify(merged));
        counts.ledger = merged.length;
      }
      if (Array.isArray(json.goods)) {
        const merged = mergeById(readLocalJson(LS_GOODS), validGoodsItems(json.goods));
        localStorage.setItem(LS_GOODS, JSON.stringify(merged));
        counts.goods = merged.length;
      }
      if (json.hub && typeof json.hub === "object") {
        localStorage.setItem(LS_HUB, JSON.stringify(json.hub));
      }
      if (Array.isArray(json.multiAssets)) {
        const mergedMa = mergeById(readLocalJson("korn_multi_assets_v1"), json.multiAssets);
        localStorage.setItem("korn_multi_assets_v1", JSON.stringify(mergedMa));
      }
      if (json.goalsBills && typeof json.goalsBills === "object") {
        localStorage.setItem("korn_goals_bills_v1", JSON.stringify(json.goalsBills));
      }
      window.dispatchEvent(new Event("korn-data-updated"));
    } catch {}
    return counts;
  }

  // ไฟล์สำรอง JSON: หุ้น รายการเงิน ทรัพย์สิน ราคาของ · ไม่ใส่คีย์ รหัส หรือ URL ชีต
  function handleExportBackup() {
    try {
      const ledger = readLocalJson<unknown[]>(LS_LEDGER);
      const goods = readLocalJson<unknown[]>(LS_GOODS);
      const hub = readLocalJson<Record<string, unknown>>(LS_HUB);
      const data = {
        holdings,
        ledger: Array.isArray(ledger) ? ledger : [],
        hub: hub && typeof hub === "object" && !Array.isArray(hub) ? hub : null,
        goods: Array.isArray(goods) ? goods : [],
      };
      const file = { app: BACKUP_APP_ID, kind: "backup", schema: 2, exportedAt: new Date().toISOString(), data };
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const d = new Date();
      const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const a = document.createElement("a");
      a.href = url;
      a.download = `kornectz-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      notify(`ส่งออกไฟล์สำรองแล้ว: หุ้น ${data.holdings.length} · รายการเงิน ${data.ledger.length} · ราคาของ ${data.goods.length}`, "pos");
    } catch (err) {
      notify(`ส่งออกไฟล์สำรองไม่สำเร็จ: ${String(err)}`, "amber");
    }
  }

  async function handleImportBackupFile(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      notify("ไฟล์ใหญ่เกิน 5 MB ไม่ใช่ไฟล์สำรองของแอปนี้", "amber");
      return;
    }
    let root: Record<string, unknown> | null = null;
    try {
      const parsed = JSON.parse(await file.text());
      root = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
    } catch {
      root = null;
    }
    if (!root || root.app !== BACKUP_APP_ID || !root.data || typeof root.data !== "object") {
      notify("อ่านไฟล์ไม่ได้: ไม่ใช่ไฟล์สำรองของ KORNECTZ Invest", "amber");
      return;
    }
    const d = root.data as Record<string, unknown>;
    const isObj = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && !Array.isArray(x);
    const fileHoldings = (Array.isArray(d.holdings) ? d.holdings : []).filter(
      (h): h is StockHolding =>
        isObj(h) && typeof h.sym === "string" && h.sym.trim() !== "" &&
        typeof h.ccy === "string" && typeof h.market === "string" &&
        Number.isFinite(Number(h.shares)) && Number(h.shares) > 0 &&
        Number.isFinite(Number(h.price)) && Number.isFinite(Number(h.cost))
    );
    const fileLedger = validLedgerItems(d.ledger);
    const fileGoods = validGoodsItems(d.goods);
    const fileHub = isObj(d.hub) ? d.hub : null;

    if (fileHoldings.length === 0 && fileLedger.length === 0 && fileGoods.length === 0 && !fileHub) {
      notify("ไฟล์สำรองนี้ไม่มีข้อมูล", "amber");
      return;
    }
    const exportedAt = typeof root.exportedAt === "string" ? new Date(root.exportedAt).toLocaleString("th-TH") : "ไม่ทราบเวลา";
    const ok = window.confirm(
      `นำเข้าไฟล์สำรอง (ส่งออกเมื่อ ${exportedAt})\n` +
        `หุ้น ${fileHoldings.length} · รายการเงิน ${fileLedger.length} · ราคาของ ${fileGoods.length}${fileHub ? " · ทรัพย์สิน/หนี้" : ""}\n\n` +
        `วิธีรวม: รายการที่มีอยู่แล้วในเครื่องจะไม่ถูกทับ เพิ่มเฉพาะรายการที่ยังไม่มี` +
        (fileHub ? `\nทรัพย์สิน/หนี้ใช้ค่าจากไฟล์เฉพาะเมื่อในเครื่องยังไม่ได้กรอก` : "")
    );
    if (!ok) return;

    try {
      // หุ้น: รวมตามสัญลักษณ์ ของในเครื่องชนะ
      const bySym = new Map<string, StockHolding>();
      fileHoldings.forEach((h) => bySym.set(h.sym, h));
      holdings.forEach((h) => bySym.set(h.sym, h));
      const mergedHoldings = Array.from(bySym.values());
      saveLocal(mergedHoldings);
      if (mergedHoldings.length > 0 && !mergedHoldings.some((h) => h.sym === selectedSym)) setSelectedSym(mergedHoldings[0].sym);

      const mergedLedger = sortNewestFirst(mergeById(readLocalJson(LS_LEDGER), fileLedger));
      localStorage.setItem(LS_LEDGER, JSON.stringify(mergedLedger));
      const mergedGoods = mergeById(readLocalJson(LS_GOODS), fileGoods);
      localStorage.setItem(LS_GOODS, JSON.stringify(mergedGoods));

      let hubApplied = false;
      if (fileHub) {
        const localHub = readLocalJson<Record<string, unknown>>(LS_HUB);
        const localHasValues = isObj(localHub) && ["cash", "otherAssets", "debt"].some((k) => Number(localHub[k]) > 0);
        if (!localHasValues) {
          localStorage.setItem(LS_HUB, JSON.stringify(fileHub));
          hubApplied = true;
        }
      }
      window.dispatchEvent(new Event("korn-data-updated"));
      notify(
        `นำเข้าแล้ว: หุ้น ${mergedHoldings.length} · รายการเงิน ${mergedLedger.length} · ราคาของ ${mergedGoods.length}` +
          (fileHub ? (hubApplied ? " · ใช้ทรัพย์สินจากไฟล์" : " · คงทรัพย์สินในเครื่องไว้") : ""),
        "pos"
      );
    } catch (err) {
      notify(`นำเข้าไม่สำเร็จ: ${String(err)}`, "amber");
    }
  }

  async function handleSaveToWealthSheet() {
    if (!isSheetConnected) {
      promptConnect("กรุณาเชื่อม Google Sheet (Apps Script URL) ของคุณเองก่อนบันทึกข้อมูลขึ้น Cloud เพื่อไม่ให้ข้อมูลไปปนกับผู้อื่น");
      return;
    }
    setSavingSheet(true);
    setStatusMsg("กำลังบันทึกพอร์ตลง Google Sheet...");
    const payload = collectSyncPayload();
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userSheetUrl.trim() ? { "x-user-sheet-url": userSheetUrl.trim() } : {}),
          ...(userSheetSecret.trim() ? { "x-user-sheet-secret": userSheetSecret.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.requireConnect) {
        promptConnect(json.error || "กรุณาเชื่อม Google Sheet ของคุณก่อนบันทึก");
      } else if (json.ok) {
        const names: Record<string, string> = { holdings: "หุ้น", watchlist: "หุ้นแนะนำ", ledger: "รายรับรายจ่าย", hub: "ทรัพย์สิน", goods: "ราคาของ", multiAssets: "ทอง/BTC/กบข./ตราสาร", goalsBills: "เป้าหมาย/บิล" };
        notify(`บันทึกลง Google Sheet แล้ว: ${Object.keys(payload).map((k) => names[k] || k).join(" · ")}`, "pos");
        try { window.dispatchEvent(new CustomEvent("korn-mascot-react", { detail: { type: "celebrate", message: "บันทึกขึ้น Google Sheet สำเร็จ!" } })); } catch {}
      } else if (json.error === "EMPTY_OVERWRITE") {
        notify("ไม่บันทึก: ข้อมูลในเครื่องว่าง แต่ในชีตมีข้อมูลอยู่ · กดดึงจากชีตก่อน", "amber");
      } else {
        setStatusMsg(`บันทึกไม่สำเร็จ: ${json.error || "ตรวจสอบ URL และ Secret"}`);
      }
    } catch (err) {
      setStatusMsg(`บันทึกไม่สำเร็จ: ${String(err)}`);
    } finally {
      setSavingSheet(false);
    }
  }

  // คืน true เมื่อดึงจากชีตสำเร็จ (ใช้ตอนดึงกลับอัตโนมัติหลังลืม PIN)
  async function handleLoadFromSheet(): Promise<boolean> {
    if (!isSheetConnected) {
      promptConnect("กรุณาเชื่อม Google Sheet หรือใส่รหัสเจ้าของก่อนดึงพอร์ตจาก Cloud");
      return false;
    }
    setSyncing(true);
    setStatusMsg("กำลังดึงพอร์ตจาก Google Sheet...");
    try {
      const res = await fetch("/api/portfolio", {
        headers: {
          ...(userSheetUrl.trim() ? { "x-user-sheet-url": userSheetUrl.trim() } : {}),
          ...(userSheetSecret.trim() ? { "x-user-sheet-secret": userSheetSecret.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
      });
      const json = await res.json();
      if (!json.ok) {
        if (json.requireConnect) promptConnect(json.error || "กรุณาเชื่อม Google Sheet ก่อน");
        setStatusMsg(`ดึงข้อมูลไม่สำเร็จ: ${json.error || "ตรวจสอบ URL และ Secret"}`);
        return false;
      }
      const counts = applyCloudState(json);
      if (Array.isArray(json.holdings) && json.holdings.length > 0) {
        saveLocal(json.holdings);
        setSelectedSym(json.holdings[0].sym);
      }
      notify(`ดึงจากชีตแล้ว: หุ้น ${counts.holdings} · รายการเงิน ${counts.ledger} · ราคาของ ${counts.goods}`, "pos");
      return true;
    } catch (e) {
      setStatusMsg(`ดึงพอร์ตไม่สำเร็จ: ${String(e)}`);
      return false;
    } finally {
      setSyncing(false);
    }
  }

  async function handleFullSync() {
    setSyncing(true);
    setStatusMsg("กำลังอัปเดตราคาตลาดโลก...");
    try {
      const priceOk = await refreshQuotes();
      const priceText = priceOk ? "อัปเดตราคาสดแล้ว" : "ดึงราคาสดไม่สำเร็จ";

      if (!isAiConnected) {
        await refreshHeadlines();
        setStatusMsg(`${priceText} · พาดหัวข่าว RSS อัปเดตแล้ว (เชื่อมคีย์ AI เพื่อวิเคราะห์ข่าว)`);
        return;
      }

      setStatusMsg(`${priceText} · กำลังให้ AI วิเคราะห์ข่าว...`);
      const tickers = [...holdingsRef.current.map((h) => h.sym), ...watchlistRef.current.map((w) => w.sym)].slice(0, 12);
      const aiRes = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userGeminiKey.trim() ? { "x-user-gemini-key": userGeminiKey.trim() } : {}),
          ...(ownerSecret.trim() ? { "x-owner-secret": ownerSecret.trim() } : {}),
        },
        body: JSON.stringify({ tickers }),
      });
      const aiJson = await aiRes.json();
      if (Array.isArray(aiJson.headlines)) {
        setLiveHeadlines(sanitizeHeadlines(aiJson.headlines));
        setNewsUpdatedAt(typeof aiJson.updatedAt === "string" ? aiJson.updatedAt : new Date().toISOString());
        lastNewsAtRef.current = Date.now();
      }

      const aiOk = aiJson.source === "gemini-byok" || aiJson.source === "gemini-owner";
      const evs = aiOk ? sanitizeEvents(aiJson.macroEvents) : [];
      if (evs.length > 0) {
        const at = typeof aiJson.updatedAt === "string" ? aiJson.updatedAt : new Date().toISOString();
        setEvents(evs);
        setEventsUpdatedAt(at);
        try { localStorage.setItem(LS_AI_EVENTS, JSON.stringify({ events: evs, updatedAt: at })); } catch {}
      }
      if (aiOk && aiJson.stockTheses && typeof aiJson.stockTheses === "object") {
        const theses = aiJson.stockTheses as Record<string, { stance?: unknown; bull?: unknown; bear?: unknown }>;
        setHoldings((prev) => {
          const next = prev.map((h) => {
            const th = theses[h.sym];
            if (!th || typeof th !== "object") return h;
            return {
              ...h,
              stance: typeof th.stance === "string" && th.stance ? th.stance : h.stance,
              bull: typeof th.bull === "string" && th.bull ? th.bull : h.bull,
              bear: typeof th.bear === "string" && th.bear ? th.bear : h.bear,
            };
          });
          try { localStorage.setItem("korn_prod_holdings_v7", JSON.stringify(next)); } catch {}
          return next;
        });
      }
      setStatusMsg(
        evs.length > 0
          ? `${priceText} · วิเคราะห์ข่าว Gemini สำเร็จ`
          : aiJson.requireConnect
          ? `${priceText} · AI ยังไม่เชื่อม (${aiJson.error || "ตรวจคีย์"})`
          : `${priceText} · วิเคราะห์ข่าว AI ไม่สำเร็จ${aiJson.error ? `: ${String(aiJson.error).slice(0, 80)}` : ""}`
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
      let labels: string[] = [];
      let values: number[] = [];
      const palette = [teal, amber, pos, "#6366f1", "#ec4899", "#06b6d4"];
      if (allocMode === "market") {
        const mktNames: Record<string, string> = { US: "🇺🇸 สหรัฐฯ", TH: "🇹🇭 ไทย", EU: "🇪🇺 ยุโรป", JP: "🇯🇵 ญี่ปุ่น", CN: "🇨🇳 จีน/HK", IN: "🇮🇳 อินเดีย" };
        const entries = Object.entries(summary.marketBuckets).filter(([, v]) => v > 0);
        labels = entries.map(([k]) => mktNames[k] || k);
        values = entries.map(([, v]) => v);
      } else if (allocMode === "stock") {
        const sorted = [...summary.enriched].sort((a, b) => b.valThb - a.valThb).slice(0, 6);
        labels = sorted.map((h) => h.sym);
        values = sorted.map((h) => h.valThb);
      } else {
        const pairs: Array<[string, number]> = [
          ["เติบโต (Growth)", summary.growthThb],
          ["ปันผล / สมดุล", summary.cfThb],
        ].filter(([, v]) => Number(v) > 0) as Array<[string, number]>;
        labels = pairs.map(([k]) => k);
        values = pairs.map(([, v]) => v);
      }
      chartInst.current.alloc = new Chart(allocRef.current, {
        type: "doughnut",
        data: {
          labels,
          datasets: [{ data: values, backgroundColor: labels.map((_, i) => palette[i % palette.length]), borderWidth: 0 }],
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

    if (mainTab === "market_ai" && marketAiSub === "sim" && simRef.current) {
      chartInst.current.sim?.destroy();
      const baseItems = summary.enriched.length > 0
        ? summary.enriched
        : watchlist.slice(0, 6).map((w) => ({ ...w, valThb: 50000, rateSens: -0.5 }));
      const baseTotal = baseItems.reduce((s, h) => s + h.valThb, 0);
      const fxRatio = sim.fx / fx.USD;
      let baseEnd = 0, bearEnd = 0, bullEnd = 0;
      baseItems.forEach((h) => {
        const ret = ((h.group === "เติบโต (Growth)" || h.group === "Magnificent Growth") ? sim.tech : sim.def) + (sim.fed / 25) * h.rateSens * 1.4 + h.yield;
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
  }, [mainTab, portSub, marketAiSub, allocMode, themeId, ccy, summary, holdings, watchlist, sim, fx]);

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

  function renderRegionPills() {
    return (
      <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
        {REGION_TABS.map((r) => {
          const count = r.id === "ALL" ? watchlist.length : watchlist.filter((w) => w.market === r.id).length;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setRegionFilter(r.id)}
              className="px-2.5 py-1 rounded-full border font-semibold shrink-0 transition"
              style={
                regionFilter === r.id
                  ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                  : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }
              }
            >
              {r.label} <span className="opacity-75 text-[10px]">({count})</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip pb-32 md:pb-10">
      {/* ULTRA-SLIM 1-ROW HEADER WITH iOS SAFE-AREA CLEARANCE */}
      <div
        className="w-full mx-auto px-3 sm:px-5"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 10px)" }}
      >
        <header
          className="rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 shadow-md"
          style={{ background: "linear-gradient(120deg, var(--navy) 0%, var(--hero2) 62%, var(--hero3) 100%)" }}
        >
          <div className="flex items-center justify-between gap-2 flex-nowrap">
            <div className="flex items-center gap-2 min-w-0">
              <img src="/logo-h-dark.svg" alt="KORNECTZ" className="h-6 sm:h-7 w-auto shrink-0" />
              <span className="hidden lg:inline-block text-[11px] px-2 py-0.5 rounded-full border border-white/20 truncate max-w-[240px]" style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}>
                {statusMsg}
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 text-xs font-semibold shrink-0">
              <button
                type="button"
                onClick={openAddModal}
                title="เพิ่มหุ้น"
                className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl border border-white/20 flex items-center gap-1"
                style={{ background: "rgba(255,255,255,.14)", color: "var(--navver)" }}
              >
                <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">เพิ่มหุ้น</span>
              </button>
              <button
                type="button"
                onClick={handleFullSync}
                disabled={syncing}
                title="อัปเดตราคาสด"
                className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl font-bold flex items-center gap-1 shadow-sm"
                style={{ background: "var(--teal)", color: "var(--on-teal)" }}
              >
                {syncing ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Radio className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">อัปเดตสด</span>
              </button>
              <button
                type="button"
                onClick={handleSaveToWealthSheet}
                disabled={savingSheet}
                title="บันทึกพอร์ตลง Google Sheet"
                className="hidden sm:flex sm:px-2.5 sm:py-1.5 rounded-xl border border-white/20 items-center gap-1"
                style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}
              >
                <Save className="w-3.5 h-3.5" /> <span className="hidden md:inline">บันทึก Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => setCcy(ccy === "THB" ? "USD" : "THB")}
                title="สลับสกุลเงิน"
                className="hidden sm:flex sm:px-2 sm:py-1.5 rounded-xl border border-white/20 font-mono items-center justify-center"
                style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}
              >
                {ccy === "THB" ? "฿" : "$"}
              </button>
              <button
                type="button"
                onClick={() => { setConnectReason(null); setShowSettings(true); }}
                title="เชื่อมต่อ API & Sheet"
                className="hidden sm:flex p-1.5 rounded-xl border border-white/20 items-center justify-center"
                style={{ background: "rgba(255,255,255,.12)", color: "var(--navver)" }}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowThemeModal(true)}
                title={`เปลี่ยนชุดสี (${activeThemeObj.name})`}
                className="w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1.5 rounded-full border border-white/30 flex items-center justify-center gap-1.5"
                style={{ background: "rgba(255,255,255,.16)", color: "var(--navver)" }}
              >
                <span className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 rounded-full border border-white/80 shrink-0" style={{ background: activeThemeObj.sw }} />
                <span className="hidden sm:inline text-[11px] max-w-[82px] truncate">{activeThemeObj.name}</span>
                <ChevronDown className="hidden sm:inline w-3 h-3 opacity-80" />
              </button>
            </div>
          </div>
        </header>

        {/* Sticky Glass Segmented Navigation Bar (Desktop 7 Tabs) */}
        <nav className="hidden md:flex sticky top-2.5 z-30 mt-3 t2-nav-glass rounded-2xl p-1.5 items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex flex-nowrap gap-1 text-xs font-bold shrink-0">
            {[
              { id: "overview",  label: "ภาพรวม", Icon: LayoutDashboard },
              { id: "finance",   label: "การเงิน", Icon: Wallet },
              { id: "goods",     label: "ของเครื่องใช้", Icon: ShoppingBag },
              { id: "portfolio", label: "พอร์ตหุ้น", Icon: PieChart },
              { id: "market_ai", label: "ตลาด & บทวิเคราะห์ AI", Icon: Brain },
              { id: "news",      label: "ขยายข่าว", Icon: Newspaper },
              { id: "guide",     label: "คำศัพท์และคู่มือ", Icon: BookMarked },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setMainTab(id as MainTab)}
                className="px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all duration-200 active:scale-95"
                style={
                  mainTab === id
                    ? { background: "var(--teal)", color: "var(--on-teal)", boxShadow: "0 4px 12px -2px rgba(0,0,0,0.18)" }
                    : { background: "transparent", color: "var(--ink)" }
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
              </button>
            ))}
          </div>

          {mainTab === "portfolio" && (
            <div className="relative flex items-center gap-1 text-xs font-semibold">
              {[
                { id: "holdings",  label: "พอร์ต", Icon: LineChart },
                { id: "watchlist", label: "น่าสนใจ", Icon: Star },
                { id: "assets",    label: "สินทรัพย์", Icon: Coins },
                { id: "fx",        label: "FX", Icon: ArrowLeftRight },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => { setPortSub(id as PortSub); setShowPortTools(false); }}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border shrink-0 transition"
                  style={portSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "transparent", color: "var(--muted)" }}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
              {/* Compact Tools Dropdown (DDM · ปันผล · Options) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowPortTools((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border shrink-0 transition"
                  style={
                    portSub === "ddm" || portSub === "dividend" || portSub === "options"
                      ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" }
                      : { borderColor: "var(--border)", color: "var(--ink)" }
                  }
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>{portSub === "ddm" ? "DDM" : portSub === "dividend" ? "ปันผล" : portSub === "options" ? "Options" : "เครื่องมือ"}</span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
                {showPortTools && (
                  <div
                    className="absolute right-0 mt-1.5 w-44 rounded-2xl p-1.5 border shadow-xl z-50 backdrop-blur-xl space-y-0.5"
                    style={{ background: "color-mix(in srgb, var(--surface) 95%, transparent)", borderColor: "var(--border)" }}
                  >
                    {[
                      { id: "ddm", label: "ประเมินปันผล DDM", Icon: Calculator },
                      { id: "dividend", label: "แผนที่ปันผล (Yield)", Icon: PieChart },
                      { id: "options", label: "Options Lab", Icon: Cpu },
                    ].map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => { setPortSub(id as PortSub); setShowPortTools(false); }}
                        className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2 text-left text-xs font-semibold transition"
                        style={portSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)" } : { color: "var(--ink)" }}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {mainTab === "market_ai" && (
            <div className="flex gap-1 text-xs font-semibold">
              {[
                { id: "deep",     label: "วิเคราะห์ 5 มุม AI", Icon: Cpu },
                { id: "screener", label: "Top 5 โลก", Icon: Crosshair },
                { id: "sim",      label: "Stress Test", Icon: Sliders },
                { id: "gurus",    label: "กูรู 13F", Icon: Users },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setMarketAiSub(id as MarketAiSub)}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border"
                  style={marketAiSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "transparent", color: "var(--muted)" }}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>
          )}
          {mainTab === "guide" && (
            <div className="flex gap-1 text-xs font-semibold">
              {[
                { id: "glossary", label: "คำศัพท์", Icon: BookMarked },
                { id: "guide",    label: "คู่มือ", Icon: BookOpen },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setGuideSub(id as GuideSub)}
                  className="px-2.5 py-1.5 rounded-lg flex items-center gap-1 border"
                  style={guideSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)", borderColor: "var(--teal)" } : { borderColor: "transparent", color: "var(--muted)" }}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>
          )}
        </nav>

        {/* Mobile Contextual Sub-Pills (Fits cleanly in 1 single row — ZERO clipping!) */}
        {(mainTab === "portfolio" || mainTab === "market_ai" || mainTab === "guide") && (
          <div className="relative md:hidden pt-2.5">
            {mainTab === "portfolio" && (
              <div className="grid grid-cols-5 gap-1 text-[11px] font-semibold">
                {[
                  { id: "holdings", label: "พอร์ต", Icon: LineChart },
                  { id: "watchlist", label: "ดูหุ้น", Icon: Star },
                  { id: "assets", label: "อื่นๆ", Icon: Coins },
                  { id: "fx", label: "FX", Icon: ArrowLeftRight },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setPortSub(id as PortSub); setShowPortTools(false); }}
                    className="py-1.5 px-1 rounded-full border flex items-center justify-center gap-0.5 transition whitespace-nowrap"
                    style={portSub === id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}
                  >
                    <Icon className="w-3 h-3 shrink-0" /> <span>{label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowPortTools((v) => !v)}
                  className="py-1.5 px-1 rounded-full border flex items-center justify-center gap-0.5 transition whitespace-nowrap"
                  style={
                    portSub === "ddm" || portSub === "dividend" || portSub === "options"
                      ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                      : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }
                  }
                >
                  <span>{portSub === "ddm" ? "DDM" : portSub === "dividend" ? "ปันผล" : portSub === "options" ? "Opt" : "เพิ่ม"}</span>
                  <ChevronDown className="w-3 h-3 shrink-0" />
                </button>
              </div>
            )}

            {mainTab === "portfolio" && showPortTools && (
              <div
                className="absolute right-0 mt-1.5 w-48 rounded-2xl p-1.5 border shadow-xl z-50 backdrop-blur-xl space-y-0.5"
                style={{ background: "color-mix(in srgb, var(--surface) 96%, transparent)", borderColor: "var(--border)" }}
              >
                {[
                  { id: "ddm", label: "ประเมินปันผล DDM", Icon: Calculator },
                  { id: "dividend", label: "แผนที่ปันผล (Yield)", Icon: PieChart },
                  { id: "options", label: "Options Lab", Icon: Cpu },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setPortSub(id as PortSub); setShowPortTools(false); }}
                    className="w-full px-3 py-2 rounded-xl flex items-center gap-2 text-left text-xs font-semibold transition"
                    style={portSub === id ? { background: "var(--teal-soft)", color: "var(--teal-ink)" } : { color: "var(--ink)" }}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
                  </button>
                ))}
              </div>
            )}

            {mainTab === "market_ai" && (
              <div className="flex gap-1.5 overflow-x-auto text-xs font-semibold no-scrollbar">
                {[
                  { id: "deep", label: "วิเคราะห์ 5 มุม AI", Icon: Cpu },
                  { id: "screener", label: "Top 5 โลก", Icon: Crosshair },
                  { id: "sim", label: "Stress Test", Icon: Sliders },
                  { id: "gurus", label: "กูรู 13F", Icon: Users },
                ].map(({ id, label, Icon }) => (
                  <button key={id} onClick={() => setMarketAiSub(id as MarketAiSub)} className="px-3 py-1 rounded-full border shrink-0 flex items-center gap-1" style={marketAiSub === id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}>
                    <Icon className="w-3 h-3" /> {label}
                  </button>
                ))}
              </div>
            )}

            {mainTab === "guide" && (
              <div className="flex gap-1.5 text-xs font-semibold">
                {[
                  { id: "glossary", label: "คำศัพท์", Icon: BookMarked },
                  { id: "guide", label: "คู่มือ", Icon: BookOpen },
                ].map(({ id, label, Icon }) => (
                  <button key={id} onClick={() => setGuideSub(id as GuideSub)} className="px-3 py-1 rounded-full border shrink-0 flex items-center gap-1" style={guideSub === id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }}>
                    <Icon className="w-3 h-3" /> {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <main key={mainTab} className="w-full mx-auto px-3 sm:px-5 py-5 space-y-5 t2-tab-enter">
        {/* เวลาของราคาหุ้น/ค่าเงิน · ดึงเองทุก 5 นาที (ซ่อนบนมือถือหน้าแรก และซ่อนตอนพอร์ตยังว่างเพื่อความโล่งตา) */}
        {(mainTab === "overview" || (mainTab === "portfolio" && (holdings.length > 0 || portSub !== "holdings")) || mainTab === "market_ai") && (
          <div
            className={`${mainTab === "overview" ? "hidden sm:flex" : "flex"} flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl text-[11px] sm:text-xs border`}
            style={{
              background: priceInfo && !priceInfo.ok ? "var(--amber-soft)" : "var(--surface)",
              color: priceInfo && !priceInfo.ok ? "var(--amber)" : "var(--muted)",
              borderColor: "var(--border)",
            }}
          >
            <span className="flex items-start sm:items-center gap-1.5 min-w-0">
              <RotateCw className={`w-3.5 h-3.5 shrink-0 mt-0.5 sm:mt-0 ${priceLoading ? "animate-spin" : ""}`} />
              <span className="leading-snug sm:truncate">
                {!priceInfo
                  ? "กำลังดึงราคาสด... ราคาที่เห็นตอนนี้เป็นค่าเดิมในเครื่อง/ตัวอย่างในแอป"
                  : priceInfo.ok
                  ? `${priceInfo.error ? "ราคาหุ้น" : "ราคาหุ้นและค่าเงิน"} ณ ${formatThaiTime(priceInfo.fetchedAt)} น. (${priceInfo.count}/${priceInfo.total} ตัว) · ดึงเองทุก 5 นาที${priceInfo.error ? ` · ${priceInfo.error}` : ""}`
                  : `ดึงราคาสดไม่สำเร็จ${priceInfo.fetchedAt ? ` · ราคาที่เห็นเป็นของ ${formatThaiTime(priceInfo.fetchedAt)} น.` : " · ราคาที่เห็นอาจไม่ใช่ราคาปัจจุบัน"}`}
              </span>
            </span>
            <span className="hidden sm:inline shrink-0">ราคาจาก Yahoo Finance อาจช้ากว่าตลาด · ตลาดปิดเป็นราคาปิดล่าสุด</span>
          </div>
        )}
        {/* Compact Minimal KPI Strip (Only on holdings/ddm/dividend/market_ai when portfolio has holdings) */}
        {((mainTab === "portfolio" && (portSub === "holdings" || portSub === "ddm" || portSub === "dividend")) || mainTab === "market_ai") && holdings.length > 0 && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { title: "มูลค่าพอร์ตหุ้น", val: formatDisplayMoney(summary.totalThb, ccy, fx), sub: `ทุน ${formatDisplayMoney(summary.totalCostThb, ccy, fx)}` },
              { title: "กำไร/ขาดทุน", val: formatDisplayMoney(summary.totalPLThb, ccy, fx), sub: `${summary.totalPLPct >= 0 ? "+" : ""}${summary.totalPLPct.toFixed(2)}%`, tone: summary.totalPLThb >= 0 ? "var(--pos)" : "var(--neg)" },
              { title: "ปันผล/ปี · YoC", val: formatDisplayMoney(summary.annualDivThb, ccy, fx), sub: `Yield ${summary.portYield.toFixed(2)}% · YoC ${summary.portYoC.toFixed(2)}%` },
              { title: "เติบโต / ปันผล", val: `${summary.growthPct.toFixed(0)}% / ${summary.cfPct.toFixed(0)}%`, sub: `USD/THB ${fx.USD.toFixed(2)}` },
            ].map((k) => (
              <div key={k.title} className="t2-card rounded-2xl p-2.5 sm:p-3 border" style={{ borderColor: "var(--border)" }}>
                <div className="text-[10.5px]" style={{ color: "var(--muted)" }}>{k.title}</div>
                <div className="mt-0.5 text-sm sm:text-base font-bold font-mono tabular-nums truncate" style={{ color: k.tone || "var(--strong)" }}>{k.val}</div>
                <div className="text-[10px] font-mono tabular-nums truncate" style={{ color: "var(--muted)" }}>{k.sub}</div>
              </div>
            ))}
          </section>
        )}

        {/* TAB 1: OVERVIEW DASHBOARD (ภาพรวมทุกฟีเจอร์) */}
        {mainTab === "overview" && (
          <OverviewPanel
            totalStockThb={summary.totalThb}
            totalPLThb={summary.totalPLThb}
            totalPLPct={summary.totalPLPct}
            portYield={summary.portYield}
            holdingsCount={holdings.length}
            ccy={ccy}
            fx={fx}
            events={events}
            eventsUpdatedAt={eventsUpdatedAt}
            newsUpdatedAt={newsUpdatedAt}
            liveHeadlines={liveHeadlines}
            watchlist={watchlist}
            userGeminiKey={userGeminiKey}
            ownerSecret={ownerSecret}
            onSelectStock={(sym, yahooSym, name) => setChartModalStock({ sym, yahooSym, name })}
            onNavigate={(t) => setMainTab(t)}
            onOpenAddStock={openAddModal}
            onRequireConnect={promptConnect}
          />
        )}

        {/* TAB 3: GOODS PRICE TRACKER (ของเครื่องใช้) */}
        {mainTab === "goods" && (
          <GoodsPricePanel
            userGeminiKey={userGeminiKey}
            ownerSecret={ownerSecret}
            onRequireConnect={promptConnect}
          />
        )}

        {/* PILLAR 1A: MY PORTFOLIO ONLY (พอร์ตของฉัน — แยกชัดเจนจากหุ้นน่าสนใจ!) */}
        {mainTab === "portfolio" && portSub === "holdings" && (
          holdings.length === 0 ? (
            <section className="space-y-3">
              <div className="t2-card rounded-2xl p-6 text-center space-y-3.5 border" style={{ borderColor: "var(--border)" }}>
                <img
                  src={isDarkTheme ? "/logo-v-dark.svg" : "/logo-v-light.svg"}
                  alt="KORNECTZ"
                  className="h-16 w-auto mx-auto"
                />
                <div className="space-y-1">
                  <h2 className="text-base font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
                    เริ่มสร้างพอร์ตหุ้นของคุณ
                  </h2>
                  <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: "var(--muted)" }}>
                    รองรับหุ้นไทย อเมริกา ญี่ปุ่น ฮ่องกง จีน เวียดนาม คำนวณกำไรและปันผลให้อัตโนมัติ
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row justify-center items-center gap-2 text-xs max-w-xs mx-auto">
                  <button onClick={openAddModal} className="w-full sm:w-auto px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                    <Plus className="w-4 h-4" /> เพิ่มหุ้นตัวแรก
                  </button>
                  <button onClick={() => setPortSub("watchlist")} className="w-full sm:w-auto px-4 py-2.5 rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition active:scale-95" style={{ borderColor: "var(--border)", background: "var(--surface-2)", color: "var(--ink)" }}>
                    <Star className="w-3.5 h-3.5" style={{ color: "var(--amber)" }} /> ดูหุ้นน่าสนใจ (34 ตัว)
                  </button>
                </div>
                <button onClick={handleLoadFromSheet} className="text-[11px] font-semibold underline opacity-75 hover:opacity-100" style={{ color: "var(--muted)" }}>
                  หรือดึงข้อมูลเดิมจาก Google Sheet
                </button>
              </div>
            </section>
          ) : (
            <section className="space-y-3.5">
              {/* Interactive Portfolio Weight Stacked Bar (Tap any slice to select stock!) */}
              {summary.enriched.length > 0 && (
                <div className="t2-card rounded-2xl p-3 border space-y-2" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold" style={{ color: "var(--strong)" }}>น้ำหนักหุ้นในพอร์ต (แตะแถบเพื่อดูกราฟ)</span>
                    <button onClick={() => setPortSub("watchlist")} className="font-semibold hover:underline" style={{ color: "var(--teal-ink)" }}>
                      + ค้นหาหุ้นน่าสนใจ →
                    </button>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5" style={{ background: "var(--surface-2)" }}>
                    {summary.enriched.map((h, idx) => {
                      const pct = summary.totalThb > 0 ? Math.max(2, (h.valThb / summary.totalThb) * 100) : 0;
                      const colors = ["var(--teal)", "#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];
                      return (
                        <button
                          key={h.sym}
                          type="button"
                          onClick={() => setSelectedSym(h.sym)}
                          title={`${h.sym} (${pct.toFixed(1)}%)`}
                          style={{
                            width: `${pct}%`,
                            background: colors[idx % colors.length],
                            opacity: selectedSym === h.sym ? 1 : 0.72,
                          }}
                          className="h-full transition-all hover:opacity-100"
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div className="lg:col-span-4 t2-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">สัดส่วนพอร์ต</h2>
                  <div className="flex gap-1 text-[10px] font-bold">
                    {[
                      { id: "market", label: "ตามตลาด" },
                      { id: "style", label: "ตามสไตล์" },
                      { id: "stock", label: "รายตัว" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setAllocMode(m.id as "market" | "style" | "stock")}
                        className="px-2 py-0.5 rounded-full border"
                        style={allocMode === m.id ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" } : { borderColor: "var(--border)", color: "var(--muted)" }}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative h-52"><canvas ref={allocRef} /></div>
                {selectedHolding && (
                  <div className="pt-2 border-t text-xs space-y-2.5" style={{ borderColor: "var(--border)" }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm">{selectedHolding.sym}</span>
                      <div className="flex gap-1">
                        <button onClick={() => { setMainTab("market_ai"); setMarketAiSub("deep"); }} className="px-2 py-0.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                          <Cpu className="w-3 h-3" /> AI
                        </button>
                        {selectedHolding.yield > 0 && (
                          <button onClick={() => setPortSub("ddm")} className="px-2 py-0.5 rounded-lg font-bold text-[11px] border inline-flex items-center gap-1" style={{ borderColor: "var(--teal)", color: "var(--teal-ink)" }}>
                            <Calculator className="w-3 h-3" /> DDM
                          </button>
                        )}
                      </div>
                    </div>
                    <StockChartCard
                      symbol={selectedHolding.sym}
                      yahooSym={selectedHolding.yahooSym}
                      costLine={selectedHolding.cost}
                      compact
                    />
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
                              <button onClick={() => setChartModalStock({ sym: h.sym, yahooSym: h.yahooSym, cost: h.cost, name: h.name })} title="กราฟราคา" className="p-1 rounded hover:opacity-80" style={{ color: "var(--teal-ink)" }}><LineChart className="w-3.5 h-3.5" /></button>
                              <button onClick={() => openEditModal(h)} title="แก้ไข" className="p-1 rounded hover:opacity-80" style={{ color: "var(--muted)" }}><Pencil className="w-3.5 h-3.5" /></button>
                              <button onClick={() => deleteHolding(h.sym)} title="ลบ" className="p-1 rounded hover:opacity-80" style={{ color: "var(--neg)" }}><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <PortfolioAnalyticsStrip
              summary={summary}
              ccy={ccy}
              fx={fx}
              onOpenDdm={() => setPortSub("ddm")}
            />
          </section>
          )
        )}

        {/* PILLAR 1W: WATCHLIST EXPLORER (หุ้นน่าสนใจ — แยกจากพอร์ตเราชัดเจน + Interactive Sort & Search) */}
        {mainTab === "portfolio" && portSub === "watchlist" && (() => {
          const q = watchSearch.trim().toLowerCase();
          const list = filteredWatchlist
            .filter((w) => !q || w.sym.toLowerCase().includes(q) || w.name.toLowerCase().includes(q))
            .slice()
            .sort((a, b) => {
              if (watchSort === "yield") return b.yield - a.yield;
              if (watchSort === "pe") return (a.pe || 999) - (b.pe || 999);
              if (watchSort === "entry") {
                const da = a.targetEntry > 0 ? (a.price - a.targetEntry) / a.targetEntry : 99;
                const db = b.targetEntry > 0 ? (b.price - b.targetEntry) / b.targetEntry : 99;
                return da - db;
              }
              return 0;
            });
          return (
            <section className="space-y-3">
              <div className="t2-card rounded-2xl p-3.5 sm:p-4 border space-y-2.5" style={{ borderColor: "var(--border)" }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold tracking-tight flex items-center gap-1.5" style={{ color: "var(--strong)" }}>
                      <Star className="w-4 h-4" style={{ color: "var(--amber)" }} /> หุ้นน่าสนใจทั่วโลก ({list.length})
                    </h2>
                    <p className="text-[11px]" style={{ color: "var(--muted)" }}>
                      แตะเรียงตามปันผล / P/E / ใกล้จุดรับ หรือค้นหาชื่อหุ้นเพื่อดูกราฟและเพิ่มเข้าพอร์ต
                    </p>
                  </div>
                  <div className="relative w-full sm:w-48">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      value={watchSearch}
                      onChange={(e) => setWatchSearch(e.target.value)}
                      placeholder="ค้นหา AAPL, PTT..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-xl border text-xs"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                    />
                  </div>
                </div>

                {renderRegionPills()}

                {/* Interactive Sort Bar */}
                <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                  <span style={{ color: "var(--muted)" }}>เรียงตาม:</span>
                  {[
                    { id: "default", label: "แนะนำ" },
                    { id: "entry", label: "ใกล้จุดรับ" },
                    { id: "yield", label: "ปันผลสูง" },
                    { id: "pe", label: "P/E ต่ำ" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setWatchSort(s.id as "default" | "yield" | "pe" | "entry")}
                      className="px-2.5 py-0.5 rounded-full border font-semibold transition active:scale-95"
                      style={
                        watchSort === s.id
                          ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                          : { background: "var(--surface-2)", color: "var(--muted)", borderColor: "var(--border)" }
                      }
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Revolut-Style Scannable Glass Rows with Mini Sparklines — Tap any stock to expand 52W & Actions! */}
              <div
                className="t2-card rounded-2xl border backdrop-blur-xl overflow-hidden divide-y text-xs"
                style={{
                  borderColor: "var(--border)",
                  background: "color-mix(in srgb, var(--surface) 88%, transparent)",
                }}
              >
                {list.map((w, idx) => {
                  const range = Math.max(0.01, w.high52 - w.low52);
                  const pos52 = Math.min(100, Math.max(4, ((w.price - w.low52) / range) * 100));
                  const nearEntry = w.targetEntry > 0 && w.price <= w.targetEntry * 1.05;
                  const isOpen = expandedWatchSym === w.sym;
                  const sparkUp = pos52 >= 45;
                  const sparkPath = sparkUp
                    ? idx % 2 === 0
                      ? "M2 16 L12 12 L22 14 L32 6 L40 3"
                      : "M2 14 L14 13 L24 9 L34 10 L40 5"
                    : "M2 5 L12 8 L22 6 L32 13 L40 16";
                  return (
                    <div key={w.sym}>
                      <button
                        type="button"
                        onClick={() => setExpandedWatchSym(isOpen ? null : w.sym)}
                        className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-2.5 transition hover:opacity-85 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-sm truncate" style={{ color: "var(--strong)" }}>
                              {w.sym}
                            </span>
                            <span className="text-[10px] font-semibold" style={{ color: "var(--muted)" }}>
                              {w.exchange}
                            </span>
                            {nearEntry && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                                ใกล้จุดรับ
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] truncate mt-0.5" style={{ color: "var(--muted)" }}>
                            {w.name} · P/E {w.pe.toFixed(1)}x · ปันผล {w.yield.toFixed(1)}%
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <svg width="38" height="18" viewBox="0 0 42 20" className="shrink-0 opacity-90">
                            <path
                              d={sparkPath}
                              fill="none"
                              stroke={sparkUp ? "var(--pos)" : "var(--neg)"}
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <div className="text-right">
                            <div className="font-mono font-extrabold text-sm tabular-nums" style={{ color: "var(--strong)" }}>
                              {formatNativePrice(w.price, w.ccy)}
                            </div>
                            <div className="text-[10px] font-semibold" style={{ color: isOpen ? "var(--teal-ink)" : "var(--muted)" }}>
                              {isOpen ? "ซ่อน ▴" : "แตะดู ▾"}
                            </div>
                          </div>
                        </div>
                      </button>

                      {isOpen && (
                        <div
                          className="px-3.5 pb-3.5 pt-2.5 space-y-2.5 border-t"
                          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                        >
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10.5px] font-mono" style={{ color: "var(--muted)" }}>
                              <span>52W ต่ำสุด {w.low52}</span>
                              <span>สูงสุด {w.high52}</span>
                            </div>
                            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface)" }}>
                              <div className="h-full rounded-full" style={{ width: `${pos52}%`, background: "var(--teal)" }} />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setChartModalStock({ sym: w.sym, yahooSym: w.yahooSym, name: w.name })}
                              className="py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition hover:border-[var(--teal)]"
                              style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--strong)" }}
                            >
                              <LineChart className="w-3.5 h-3.5" style={{ color: "var(--teal-ink)" }} /> กราฟ
                            </button>
                            <button
                              type="button"
                              onClick={() => { setSelectedSym(w.sym); setMainTab("market_ai"); setMarketAiSub("deep"); }}
                              className="py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition hover:border-[var(--teal)]"
                              style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--strong)" }}
                            >
                              <Cpu className="w-3.5 h-3.5" /> AI 5 มุม
                            </button>
                            <button
                              type="button"
                              onClick={() => addFromWatchlist(w)}
                              className="py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
                              style={{ background: "var(--teal)", color: "var(--on-teal)" }}
                            >
                              <Plus className="w-3.5 h-3.5" /> เข้าพอร์ต
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* PILLAR 1E: MULTI-ASSET (ทองคำ · BTC · กบข. · สหกรณ์ · สลาก — ย้ายมาอยู่กับพอร์ตแล้ว!) */}
        {mainTab === "portfolio" && portSub === "assets" && (
          <MultiAssetPanel />
        )}

        {/* PILLAR 1F: FX EXCHANGE TRACKER (กำไร/ขาดทุนอัตราแลกเปลี่ยน THB ↔ USD — ย้ายมาอยู่กับพอร์ตแล้ว!) */}
        {mainTab === "portfolio" && portSub === "fx" && (
          <FxExchangeTracker liveUsdThb={fx.USD || 34.2} />
        )}

        {/* PILLAR 1B: DDM Valuation */}
        {mainTab === "portfolio" && portSub === "ddm" && (
          <DdmPanel holdings={holdings} watchlist={watchlist} initialSym={selectedSym} />
        )}

        {/* PILLAR 1D: Options Strategy & Payoff Lab */}
        {mainTab === "portfolio" && portSub === "options" && (
          <OptionsLabPanel holdings={holdings} watchlist={watchlist} />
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
                      <tr key={r.sym} onClick={() => setChartModalStock({ sym: r.sym, yahooSym: r.yahooSym, name: r.name })} className="border-b cursor-pointer hover:opacity-85" style={{ borderColor: "var(--border)" }}>
                        <td className="py-2 font-bold inline-flex items-center gap-1.5"><LineChart className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--teal-ink)" }} /> {r.sym} <span className="text-[10px] font-normal opacity-70">({r.exchange})</span></td>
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

        {/* PILLAR 2A: AI 5-Angle Deep Analysis (Synced with Watchlist + User Holdings!) */}
        {mainTab === "market_ai" && marketAiSub === "deep" && (
          <DeepAnalyzePanel
            holdings={holdings}
            watchlist={watchlist}
            userGeminiKey={userGeminiKey}
            ownerSecret={ownerSecret}
            initialTicker={selectedSym}
            onRequireConnect={promptConnect}
          />
        )}

        {/* PILLAR 2B: Macro & News Radar (Real-time RSS + AI Synthesis — Upgraded Editorial + Curved Filter Arc) */}
        {mainTab === "news" && (() => {
          const filteredEvents = events.filter((ev) => {
            if (newsFilter === "pos") return ev.impact > 0;
            if (newsFilter === "neg") return ev.impact < 0;
            if (newsFilter === "tech") return ev.cat === "AI & Tech";
            if (newsFilter === "macro") return ev.cat === "Macro / Fed";
            return true;
          });
          const parseHeadline = (raw: string) => {
            const idx = raw.lastIndexOf(" - ");
            if (idx > 8) return { title: raw.slice(0, idx), source: raw.slice(idx + 3).trim() };
            return { title: raw, source: "Global News" };
          };
          const sourceBadgeStyle = (src: string) => {
            const s = src.toLowerCase();
            if (s.includes("financial times") || s.includes("ft")) return { bg: "rgba(37,99,235,0.14)", color: "#1d4ed8" };
            if (s.includes("bbc")) return { bg: "rgba(124,58,237,0.14)", color: "#6d28d9" };
            if (s.includes("reuters") || s.includes("bloomberg")) return { bg: "rgba(217,119,6,0.14)", color: "#b45309" };
            if (s.includes("cnbc") || s.includes("wsj")) return { bg: "rgba(15,118,110,0.14)", color: "#0f766e" };
            return { bg: "var(--teal-soft)", color: "var(--teal-ink)" };
          };
          return (
          <section className="space-y-3">
            {/* Theme-Native Minimal News Radar Header */}
            <div
              className="t2-card rounded-2xl p-3.5 sm:p-4 border flex flex-wrap items-center justify-between gap-2.5"
              style={{ background: "var(--surface)", borderColor: "var(--border)", boxShadow: "var(--card-shadow)" }}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wide uppercase" style={{ color: "var(--teal-ink)" }}>
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--pos)" }} />
                  LIVE WORLD NEWS · {liveHeadlines.length} พาดหัวสด
                </div>
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight" style={{ color: "var(--strong)" }}>
                  เรดาร์ข่าวเศรษฐกิจ &amp; ตลาดหุ้นโลก
                </h2>
                <p className="text-[11px]" style={{ color: "var(--muted)" }}>
                  {newsUpdatedAt ? `RSS ${formatThaiTime(newsUpdatedAt)} น.` : "กำลังดึงข่าวสด..."}
                  {" · "}
                  {eventsUpdatedAt ? `สรุป AI ${formatThaiTime(eventsUpdatedAt)} น.` : "ยังไม่มีบทสรุป AI"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleFullSync}
                disabled={syncing}
                className="px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition active:scale-95"
                style={{ background: "var(--teal)", color: "var(--on-teal)" }}
              >
                <RotateCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "กำลังอัปเดต..." : isAiConnected ? "อัปเดตข่าว + สรุป AI" : "อัปเดตข่าวสด"}
              </button>
            </div>

            {/* Minimal Category Filter Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-semibold">
              {[
                { id: "all", label: "ทั้งหมด" },
                { id: "pos", label: "ข่าวบวก" },
                { id: "neg", label: "เฝ้าระวัง" },
                { id: "tech", label: "AI & Tech" },
                { id: "macro", label: "เศรษฐกิจ / Fed" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNewsFilter(f.id as "all" | "pos" | "neg" | "tech" | "macro")}
                  className="px-3 py-1 rounded-full border shrink-0 transition active:scale-95"
                  style={
                    newsFilter === f.id
                      ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                      : { background: "var(--surface)", color: "var(--muted)", borderColor: "var(--border)" }
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            {events.length === 0 ? (
              <div className="t2-card rounded-2xl p-4 text-xs space-y-1" style={{ color: "var(--muted)" }}>
                <div className="font-bold" style={{ color: "var(--ink)" }}>ยังไม่มีบทวิเคราะห์ข่าวจาก AI</div>
                <div>
                  {isAiConnected
                    ? "กดปุ่มอัปเดตด้านบนเพื่อให้ AI สรุปผลกระทบจากข่าวล่าสุด"
                    : "เชื่อม Gemini API Key (หรือรหัสเจ้าของ) ในหน้าตั้งค่าก่อน ระหว่างนี้ดูพาดหัวข่าวสดด้านล่างได้"}
                </div>
              </div>
            ) : (
              eventsUpdatedAt && Date.now() - new Date(eventsUpdatedAt).getTime() > 24 * 60 * 60 * 1000 && (
                <div className="p-3 rounded-xl text-xs font-semibold" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                  บทวิเคราะห์ AI ชุดนี้ทำเมื่อ {formatThaiTime(eventsUpdatedAt)} น. เก่ากว่า 1 วันแล้ว อาจไม่ตรงกับข่าวปัจจุบัน · กดอัปเดตเพื่อทำใหม่
                </div>
              )
            )}

            {filteredEvents.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredEvents.map((ev, idx) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    className="t2-card rounded-2xl p-3.5 cursor-pointer flex flex-col justify-between gap-2.5 border transition hover:border-[var(--teal)]"
                    style={{
                      background: "var(--surface)",
                      borderColor: ev.id === selectedEventId ? "var(--teal)" : "var(--border)",
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full font-extrabold" style={{ background: "var(--surface-2)", color: "var(--ink)" }}>
                          [{idx + 1}] {ev.cat}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full font-mono font-extrabold"
                          style={{
                            background: ev.impact > 0 ? "var(--pos-soft)" : ev.impact < 0 ? "var(--neg-soft)" : "var(--amber-soft)",
                            color: ev.impact > 0 ? "var(--pos)" : ev.impact < 0 ? "var(--neg)" : "var(--amber)",
                          }}
                        >
                          {ev.impact > 0 ? "+" : ""}{ev.impact} ({ev.prob}%)
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold leading-snug" style={{ color: "var(--strong)" }}>{ev.title}</h3>
                      <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>{ev.summary}</p>
                      <div className="p-2.5 rounded-2xl text-xs leading-relaxed" style={{ background: "var(--teal-soft)", color: "var(--ink)" }}>
                        <strong style={{ color: "var(--teal-ink)" }}>✨ AI แนะนำ:</strong> {ev.action}
                      </div>
                    </div>
                    {ev.sourceUrl && (
                      <div className="pt-2 border-t flex items-center justify-between text-[11px]" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                        <span>{ev.date}</span>
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-extrabold underline hover:opacity-80"
                          style={{ color: "var(--teal-ink)" }}
                        >
                          {ev.sourceLabel || "อ่านต้นฉบับ"} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {liveHeadlines.length > 0 && (
              <div className="t2-card rounded-2xl p-3.5 sm:p-4 space-y-2.5 text-xs border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm tracking-tight" style={{ color: "var(--strong)" }}>
                    พาดหัวข่าวสดล่าสุด
                  </h3>
                  <span className="text-[11px] font-bold" style={{ color: "var(--muted)" }}>
                    {liveHeadlines.length} หัวข้อ
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {liveHeadlines.slice(0, 12).map((h, idx) => {
                    const parsed = parseHeadline(h.title);
                    const badge = sourceBadgeStyle(parsed.source);
                    return (
                      <a
                        key={idx}
                        href={h.link || "https://news.google.com"}
                        target="_blank"
                        rel="noreferrer"
                        className="p-3 rounded-2xl border hover:scale-[1.01] transition flex flex-col justify-between gap-2"
                        style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10.5px]">
                          <span className="px-2.5 py-0.5 rounded-full font-extrabold truncate max-w-[180px]" style={{ background: badge.bg, color: badge.color }}>
                            {parsed.source}
                          </span>
                          {h.pubDate && (
                            <span className="shrink-0" style={{ color: "var(--muted)" }}>
                              {new Date(h.pubDate).toLocaleDateString("th-TH", { day: "numeric", month: "short" })}
                            </span>
                          )}
                        </div>
                        <div className="font-extrabold text-xs sm:text-[13px] leading-snug" style={{ color: "var(--strong)" }}>
                          {parsed.title}
                        </div>
                        <div className="inline-flex items-center gap-1 text-[10.5px] font-bold" style={{ color: "var(--teal-ink)" }}>
                          อ่านข่าวต้นฉบับ <ExternalLink className="w-3 h-3" />
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
          );
        })()}

        {/* PILLAR 3A: Stress Test */}
        {mainTab === "market_ai" && marketAiSub === "sim" && (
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
        {mainTab === "market_ai" && marketAiSub === "screener" && (
          <section className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              {renderRegionPills()}
              <div className="text-xs flex items-center gap-2">
                <span>MoS {mos}%</span>
                <input type="range" min={0} max={25} value={mos} onChange={(e) => setMos(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {filteredWatchlist.map((w) => (
                <div key={w.sym} className="t2-card rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-sm"><span>{w.sym} ({w.exchange})</span><span>{formatNativePrice(w.price, w.ccy)}</span></div>
                  <div style={{ color: "var(--muted)" }}>{w.name} • P/E {w.pe.toFixed(1)}x • Yield {w.yield.toFixed(2)}%</div>
                  <div className="p-2 rounded-xl" style={{ background: "var(--surface-2)" }}>{w.catalyst}</div>
                  <div className="flex justify-between items-center pt-1 gap-2">
                    <span>Buy Zone: <strong>{formatNativePrice(w.targetEntry * (1 - mos / 100), w.ccy)}</strong></span>
                    <div className="flex gap-1">
                      <button onClick={() => setChartModalStock({ sym: w.sym, yahooSym: w.yahooSym, name: w.name })} title="กราฟราคา" className="p-1.5 rounded-lg border" style={{ borderColor: "var(--border)", background: "var(--surface-2)", color: "var(--teal-ink)" }}><LineChart className="w-3.5 h-3.5" /></button>
                      <button onClick={() => { setSelectedSym(w.sym); setMainTab("market_ai"); setMarketAiSub("deep"); }} title="AI 5 มุม" className="px-2 py-1 rounded-lg border font-semibold inline-flex items-center gap-1" style={{ borderColor: "var(--border)" }}><Cpu className="w-3 h-3" /> AI</button>
                      <button onClick={() => addFromWatchlist(w)} className="px-2 py-1 rounded-lg font-bold inline-flex items-center gap-0.5" style={{ background: "var(--teal)", color: "var(--on-teal)" }}><Plus className="w-3 h-3" /> พอร์ต</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {(() => {
              const budget = Math.max(0, dcaBudget);
              const nextTotal = summary.totalThb + budget;
              let allocGrowth = budget * (targetGrowth / 100);
              let allocDiv = budget - allocGrowth;

              if (summary.totalThb > 0 && budget > 0) {
                const targetGrowthThb = nextTotal * (targetGrowth / 100);
                const needGrowth = Math.max(0, targetGrowthThb - summary.growthThb);
                allocGrowth = Math.min(budget, needGrowth);
                allocDiv = Math.max(0, budget - allocGrowth);
              }

              const afterGrowthPct = nextTotal > 0 ? ((summary.growthThb + allocGrowth) / nextTotal) * 100 : targetGrowth;
              const afterDivPct = nextTotal > 0 ? 100 - afterGrowthPct : 100 - targetGrowth;

              return (
                <div className="t2-card rounded-2xl p-4 text-xs space-y-3">
                  <div className="flex flex-wrap gap-4 items-center justify-between">
                    <div>
                      <div className="font-bold text-sm">DCA Rebalance Allocator</div>
                      <div style={{ color: "var(--muted)" }}>
                        เป้าหมาย: Growth {targetGrowth}% / ปันผล {100 - targetGrowth}%
                        {summary.totalThb > 0 && ` • ปัจจุบัน: ${summary.growthPct.toFixed(0)}% / ${summary.cfPct.toFixed(0)}%`}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5">
                        <span style={{ color: "var(--muted)" }}>งบ DCA (฿)</span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={dcaBudget}
                          onChange={(e) => setDcaBudget(Number(e.target.value) || 0)}
                          className="px-2.5 py-1.5 rounded-lg border w-28 font-mono font-bold"
                          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                        />
                      </label>
                      <input
                        type="range"
                        min={20}
                        max={80}
                        step={5}
                        value={targetGrowth}
                        onChange={(e) => setTargetGrowth(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                    <div className="p-2.5 rounded-xl" style={{ background: "var(--teal-soft)" }}>
                      <div style={{ color: "var(--muted)" }}>แบ่งซื้อหุ้นเติบโต (Growth)</div>
                      <div className="text-base font-bold font-mono" style={{ color: "var(--teal-ink)" }}>
                        ฿{Math.round(allocGrowth).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
                      <div style={{ color: "var(--muted)" }}>แบ่งซื้อหุ้นปันผล / สมดุล</div>
                      <div className="text-base font-bold font-mono" style={{ color: "var(--strong)" }}>
                        ฿{Math.round(allocDiv).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl" style={{ background: "var(--surface-2)" }}>
                      <div style={{ color: "var(--muted)" }}>สัดส่วนหลังเติมงบรอบนี้</div>
                      <div className="text-base font-bold font-mono">
                        {afterGrowthPct.toFixed(1)}% / {afterDivPct.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>
        )}

        {/* PILLAR 3C: Global Gurus 13F (Moved cleanly out of Personal Hub!) */}
        {mainTab === "market_ai" && marketAiSub === "gurus" && (
          <section className="t2-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <Users className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> ติดตามพอร์ตกูรูระดับโลก (13F Dataroma)
              </h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                ดูสัดส่วนการถือหุ้นล่าสุดจากรายงาน 13F ของผู้จัดการกองทุนระดับโลก หรือคลิกหุ้นเพื่อวิเคราะห์ AI 5 มุมได้ทันที
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {GLOBAL_GURUS.map((g) => (
                <div key={g.name} className="p-3.5 rounded-xl border flex flex-col justify-between gap-2.5" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <strong className="text-sm">{g.name}</strong>
                      <a href={g.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold underline" style={{ color: "var(--teal-ink)" }}>
                        ดู 13F <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div style={{ color: "var(--muted)" }}>{g.fund}</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {g.focus.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => { setSelectedSym(sym); setMainTab("market_ai"); setMarketAiSub("deep"); }}
                        className="px-2 py-0.5 rounded-lg border font-mono text-[11px] font-semibold hover:opacity-80"
                        style={{ borderColor: "var(--border)", background: "var(--surface)", color: "var(--teal-ink)" }}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PILLAR 4: Full Native Personal Finance Hub (Slip OCR + Ledger + Net Worth) */}
        {mainTab === "finance" && (
          <PersonalHubPanel
            stockValueThb={summary.totalThb}
            liveUsdThb={fx.USD || 34.2}
            userGeminiKey={userGeminiKey}
            ownerSecret={ownerSecret}
            onRequireConnect={promptConnect}
          />
        )}

        {/* PILLAR 5: Glossary & Guide */}
        {mainTab === "guide" && guideSub === "glossary" && (
          <GlossaryPanel />
        )}
        {mainTab === "guide" && guideSub === "guide" && (
          <GuidePanel onOpenSettings={() => { setConnectReason(null); setShowSettings(true); }} />
        )}
      </main>

      {/* SIGNATURE KORNECTZ LIQUID SLIDING GLASS DOCK + 4-ORB THUMB ARC FAN ABOVE 3D CORNY */}
      {showMobileMore && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/25 backdrop-blur-[2px] transition-opacity"
          onClick={() => setShowMobileMore(false)}
          aria-hidden="true"
        />
      )}

      <div
        className="md:hidden fixed left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-[410px]"
        style={{ bottom: "max(14px, env(safe-area-inset-bottom, 14px))" }}
      >
        {/* 4-Orb Thumb Arc Fan Switcher (Fans out ergonomically above 3D Corny!) */}
        <div
          className={`pointer-events-none relative mx-auto w-full h-0 transition-all duration-300 ${
            showMobileMore ? "opacity-100" : "opacity-0"
          }`}
        >
          {[
            {
              id: "ai",
              label: "AI 5 มุม",
              Icon: Cpu,
              x: "-126px",
              y: "-66px",
              active: mainTab === "market_ai",
              onClick: () => { setMainTab("market_ai"); setMarketAiSub("deep"); setShowMobileMore(false); },
            },
            {
              id: "news",
              label: "ข่าวโลก",
              Icon: Newspaper,
              x: "-46px",
              y: "-104px",
              active: mainTab === "news",
              onClick: () => { setMainTab("news"); setShowMobileMore(false); },
            },
            {
              id: "guide",
              label: "คู่มือ",
              Icon: BookOpen,
              x: "46px",
              y: "-104px",
              active: mainTab === "guide",
              onClick: () => { setMainTab("guide"); setGuideSub("guide"); setShowMobileMore(false); },
            },
            {
              id: "settings",
              label: "ตั้งค่า",
              Icon: Settings,
              x: "126px",
              y: "-66px",
              active: showSettings,
              onClick: () => { setConnectReason(null); setShowSettings(true); setShowMobileMore(false); },
            },
          ].map(({ id, label, Icon, x, y, active, onClick }, idx) => (
            <button
              key={id}
              type="button"
              onClick={onClick}
              style={{
                transform: showMobileMore
                  ? `translate(calc(-50% + ${x}), ${y}) scale(1)`
                  : "translate(-50%, 10px) scale(0.45)",
                transitionDelay: showMobileMore ? `${idx * 35}ms` : "0ms",
                background: active
                  ? "var(--teal)"
                  : "color-mix(in srgb, var(--surface) 88%, transparent)",
                borderColor: active
                  ? "var(--teal)"
                  : "color-mix(in srgb, var(--teal) 35%, var(--border))",
                color: active ? "var(--on-teal)" : "var(--strong)",
                boxShadow:
                  "0 12px 28px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
              className={`${
                showMobileMore ? "pointer-events-auto" : "pointer-events-none"
              } absolute left-1/2 top-0 w-[64px] h-[64px] rounded-full border backdrop-blur-2xl flex flex-col items-center justify-center gap-0.5 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={2.1} />
              <span className="text-[10px] font-extrabold leading-none whitespace-nowrap">{label}</span>
            </button>
          ))}
        </div>

        {/* Liquid Sliding Glass Dock Bar */}
        {(() => {
          const activeSlot =
            mainTab === "overview"
              ? 0
              : mainTab === "finance"
              ? 1
              : mainTab === "portfolio"
              ? 3
              : mainTab === "goods"
              ? 4
              : -1;
          return (
            <div
              className="relative grid grid-cols-5 items-center px-1.5 py-1.5 rounded-[28px] border backdrop-blur-2xl"
              style={{
                background: "color-mix(in srgb, var(--surface) 86%, transparent)",
                borderColor: "color-mix(in srgb, var(--teal) 24%, var(--border))",
                boxShadow:
                  "0 16px 40px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              {/* Liquid Sliding Active Glass Pill */}
              {activeSlot >= 0 && (
                <div
                  aria-hidden="true"
                  className="absolute top-1.5 bottom-1.5 left-1.5 rounded-2xl pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  style={{
                    width: "calc((100% - 12px) / 5)",
                    transform: `translateX(${activeSlot * 100}%)`,
                    background: "var(--teal-soft)",
                    boxShadow:
                      "0 4px 14px color-mix(in srgb, var(--teal) 25%, transparent), inset 0 1px 0 rgba(255,255,255,0.4)",
                  }}
                />
              )}

              {/* Left 2 Tabs: ภาพรวม + การเงิน */}
              {[
                { id: "overview", label: "ภาพรวม", active: mainTab === "overview", Icon: LayoutDashboard, onClick: () => { setMainTab("overview"); setShowMobileMore(false); } },
                { id: "finance",  label: "การเงิน", active: mainTab === "finance", Icon: Wallet, onClick: () => { setMainTab("finance"); setShowMobileMore(false); } },
              ].map(({ id, label, active, Icon, onClick }) => (
                <button
                  key={id}
                  type="button"
                  onClick={onClick}
                  aria-label={label}
                  className="relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 px-1 transition-all duration-200 active:scale-95"
                  style={active ? { color: "var(--teal-ink)", fontWeight: 800 } : { color: "var(--muted)" }}
                >
                  <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.3 : 1.75} />
                  <span className="text-[10.5px] leading-tight whitespace-nowrap">{label}</span>
                </button>
              ))}

              {/* Center Stage: Flush Glowing 3D Corny Orb (Never stabs cards above!) -> Toggles 4-Orb Thumb Arc Fan */}
              <div className="relative z-20 flex items-center justify-center h-12">
                <button
                  type="button"
                  onClick={() => setShowMobileMore((v) => !v)}
                  aria-label="น้องคอร์นนี่ เปิดวงแหวนทางลัด"
                  className={`w-12 h-12 rounded-full border-2 flex items-center justify-center overflow-hidden transition-transform duration-300 ${
                    showMobileMore ? "scale-110 rotate-6" : "active:scale-90"
                  }`}
                  style={{
                    borderColor: "var(--teal)",
                    background: "radial-gradient(circle at 35% 30%, #fef08a, #f59e0b)",
                    boxShadow: showMobileMore
                      ? "0 0 22px color-mix(in srgb, var(--teal) 70%, transparent)"
                      : "0 0 14px rgba(245, 158, 11, 0.45), inset 0 1px 2px rgba(255,255,255,0.7)",
                  }}
                >
                  <img
                    src="/mascot/cornnect-captain-solo.png"
                    alt="น้องคอร์นนี่"
                    className="w-10 h-10 object-contain drop-shadow-sm"
                  />
                </button>
              </div>

              {/* Right 2 Tabs: พอร์ต + ของใช้ */}
              <button
                type="button"
                onClick={() => { setMainTab("portfolio"); setShowMobileMore(false); }}
                aria-label="พอร์ต"
                className="relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 px-1 transition-all duration-200 active:scale-95"
                style={mainTab === "portfolio" ? { color: "var(--teal-ink)", fontWeight: 800 } : { color: "var(--muted)" }}
              >
                <PieChart className="w-5 h-5 shrink-0" strokeWidth={mainTab === "portfolio" ? 2.3 : 1.75} />
                <span className="text-[10.5px] leading-tight whitespace-nowrap">พอร์ต</span>
              </button>

              <button
                type="button"
                onClick={() => { setMainTab("goods"); setShowMobileMore(false); }}
                aria-label="ของใช้"
                className="relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 px-1 transition-all duration-200 active:scale-95"
                style={mainTab === "goods" ? { color: "var(--teal-ink)", fontWeight: 800 } : { color: "var(--muted)" }}
              >
                <ShoppingBag className="w-5 h-5 shrink-0" strokeWidth={mainTab === "goods" ? 2.3 : 1.75} />
                <span className="text-[10.5px] leading-tight whitespace-nowrap">ของใช้</span>
              </button>
            </div>
          );
        })()}
      </div>

      {/* Global In-Place Radial 3D Corny Gesture Overlay (Triggered from Bottom Dock / Mascot) */}
      <CornyQuickMenuOverlay
        open={cornyRadialOpen}
        onClose={() => setCornyRadialOpen(false)}
        onNavigate={(t) => { setMainTab(t); setShowMobileMore(false); }}
        onOpenAddStock={openAddModal}
      />

      {/* DESKTOP FLOATING 3D CAPTAIN COMPANION + EXPANDING REACTION/ACTION CAPSULE (@guanmo_ai #24) */}
      <div className="hidden md:flex fixed right-5 bottom-5 z-40 items-center gap-2 group">
        {/* Expanding Horizontal Capsule Tray */}
        <div
          className="opacity-0 translate-x-4 scale-90 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:scale-100 group-hover:pointer-events-auto transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center gap-1.5 p-1.5 rounded-full border shadow-xl backdrop-blur-xl"
          style={{ background: "color-mix(in srgb, var(--surface) 92%, transparent)", borderColor: "var(--border)" }}
        >
          <span className="px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap" style={{ color: "var(--strong)" }}>
            🌽 น้องคอร์นนี่
          </span>
          {[
            { label: "ภาพรวม", Icon: LayoutDashboard, act: () => setMainTab("overview") },
            { label: "สแกนสลิป", Icon: Wallet, act: () => setMainTab("finance") },
            { label: "ของใช้", Icon: ShoppingBag, act: () => setMainTab("goods") },
            { label: "เพิ่มหุ้น", Icon: Plus, act: () => openAddModal() },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.act}
              className="t2-spring-btn px-2.5 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }}
            >
              <btn.Icon className="w-3.5 h-3.5" style={{ color: "var(--teal-ink)" }} /> {btn.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMainTab("overview")}
          aria-label="น้องคอร์นนี่ กลับหน้าภาพรวม"
          className="t2-spring-btn shrink-0"
        >
          <CornNectMascot variant="dock" mood="idle" size={82} />
        </button>
      </div>

      {/* INTERACTIVE STOCK CHART MODAL */}
      {chartModalStock && (
        <div
          className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-3"
          onClick={() => setChartModalStock(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl p-4 border shadow-2xl space-y-3"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{chartModalStock.sym} {chartModalStock.name ? `— ${chartModalStock.name}` : ""}</h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => { setSelectedSym(chartModalStock.sym); setChartModalStock(null); setMainTab("market_ai"); setMarketAiSub("deep"); }}
                  className="px-2.5 py-1 rounded-xl text-[11px] font-bold inline-flex items-center gap-1"
                  style={{ background: "var(--teal)", color: "var(--on-teal)" }}
                >
                  <Cpu className="w-3 h-3" /> AI 5 มุม
                </button>
                <button type="button" onClick={() => setChartModalStock(null)} aria-label="ปิดหน้าต่างกราฟ" className="p-1.5 rounded-full" style={{ background: "var(--surface-2)" }}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <StockChartCard
              symbol={chartModalStock.sym}
              yahooSym={chartModalStock.yahooSym}
              costLine={chartModalStock.cost}
            />
          </div>
        </div>
      )}

      {/* BULLETPROOF THEME PICKER MODAL */}
      {/* 4-Band Living Japanese Aurora Ambient Background (Driven by active 24-Theme orbs!) */}
      <div className="korn-jp-aurora" aria-hidden="true">
        <i /><i /><i />
      </div>

      {/* Modal: Compact 24-Theme Picker (3-Tab Segmented — Only 8 Swatches at a Time!) */}
      {showThemeModal && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-3"
          onClick={() => setShowThemeModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-4 border shadow-2xl space-y-3 backdrop-blur-2xl"
            style={{ background: "var(--card-art)", borderColor: "var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold truncate" style={{ color: "var(--strong)" }}>
                  ธีมสี ({activeThemeObj.name})
                </h3>
              </div>
              <button type="button" onClick={() => setShowThemeModal(false)} aria-label="ปิดหน้าต่างเลือกชุดสี" className="p-1.5 rounded-full shrink-0" style={{ background: "var(--surface-2)" }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Tab Group Switcher */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl border text-[11px] font-extrabold" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
              {(
                [
                  { key: "day", label: "กลางวัน (8)" },
                  { key: "night", label: "กลางคืน (8)" },
                  { key: "special", label: "พิเศษ (8)" },
                ] as const
              ).map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setThemeGroupTab(g.key)}
                  className="py-1.5 rounded-xl transition whitespace-nowrap"
                  style={
                    themeGroupTab === g.key
                      ? { background: "var(--teal)", color: "var(--on-teal)" }
                      : { color: "var(--muted)" }
                  }
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Only 8 Swatches (2 Compact Rows of 4) */}
            <div className="grid grid-cols-4 gap-2">
              {selectableThemes
                .filter((t) => t.group === themeGroupTab)
                .map((t) => {
                  const isSel = themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { setThemeId(t.id); setShowThemeModal(false); }}
                      className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl border text-center transition active:scale-95"
                      style={
                        isSel
                          ? { background: "var(--teal-soft)", borderColor: "var(--teal)", color: "var(--strong)" }
                          : { background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }
                      }
                    >
                      <span
                        className="w-6 h-6 rounded-full shrink-0 shadow-sm border border-white/60"
                        style={{
                          background: `radial-gradient(circle at 32% 28%, #ffffffcc 0%, ${t.sw} 55%, color-mix(in srgb, ${t.sw} 70%, #000) 100%)`,
                        }}
                      />
                      <span className="text-[10px] font-bold leading-tight line-clamp-1">{t.name}</span>
                    </button>
                  );
                })}
            </div>

            {/* Compact 1-Row Ambient Background Mode Switcher */}
            <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: "var(--border)" }}>
              <span className="text-[10.5px] font-bold shrink-0" style={{ color: "var(--muted)" }}>พื้นหลัง</span>
              <div className="grid grid-cols-4 gap-1 flex-1">
                {(
                  [
                    { id: "aurora", label: "Aurora" },
                    { id: "mesh", label: "Mesh" },
                    { id: "band", label: "Band" },
                    { id: "orb", label: "Orb" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBgMode(m.id)}
                    className="py-1 rounded-lg border text-[10px] font-bold transition active:scale-95"
                    style={
                      bgMode === m.id
                        ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                        : { background: "var(--surface-2)", color: "var(--ink)", borderColor: "var(--border)" }
                    }
                  >
                    {m.label}
                  </button>
                ))}
              </div>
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
              <button type="button" onClick={() => setShowModal(false)} aria-label="ปิดหน้าต่างเพิ่มหุ้น" className="p-1"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveForm} className="space-y-3 text-xs">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>Ticker (เช่น AAPL, PTT, 9983.T, RELIANCE.NS)</label>
                  <input required value={form.sym} onChange={(e) => setForm({ ...form, sym: e.target.value.toUpperCase() })} placeholder="AAPL หรือ PTT" className="w-full px-2.5 py-2 rounded-lg border uppercase" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }} />
                </div>
                <button type="button" onClick={handleLookupQuote} disabled={fetchingQuote} className="px-3 py-2 rounded-lg font-bold flex items-center gap-1" style={{ background: "var(--teal)", color: "var(--on-teal)" }}>
                  <Search className="w-3.5 h-3.5" /> {fetchingQuote ? "..." : "ดึงราคาสด"}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>ตลาด</label>
                  <select
                    value={form.market}
                    onChange={(e) => {
                      const nextMkt = e.target.value as MarketRegion;
                      setForm({ ...form, market: nextMkt, ccy: DEFAULT_CCY_BY_MARKET[nextMkt] });
                    }}
                    className="w-full px-2 py-2 rounded-lg border"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
                  >
                    <option value="US">🇺🇸 สหรัฐฯ</option>
                    <option value="TH">🇹🇭 ไทย (SET)</option>
                    <option value="EU">🇪🇺 ยุโรป</option>
                    <option value="JP">🇯🇵 ญี่ปุ่น</option>
                    <option value="CN">🇨🇳 จีน/HK</option>
                    <option value="IN">🇮🇳 อินเดีย</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>สกุลเงิน</label>
                  <select value={form.ccy} onChange={(e) => setForm({ ...form, ccy: e.target.value as CurrencyCode })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                    <option value="USD">USD ($)</option>
                    <option value="THB">THB (฿)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="HKD">HKD (HK$)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1" style={{ color: "var(--muted)" }}>กลยุทธ์</label>
                  <select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value as StrategyGroup })} className="w-full px-2 py-2 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
                    <option value="เติบโต (Growth)">เติบโต (Growth)</option>
                    <option value="ปันผล (Dividend)">ปันผล (Dividend)</option>
                    <option value="สมดุล/อื่นๆ (Core)">สมดุล/อื่นๆ (Core)</option>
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
              <button type="button" onClick={() => setShowSettings(false)} aria-label="ปิดหน้าต่างตั้งค่า" className="p-1"><X className="w-4 h-4" /></button>
            </div>

            {verifyInfo && (
              <div
                className="p-3 rounded-xl text-xs space-y-1 border"
                style={{
                  background: verifyInfo.ownerStatus === "invalid" || verifyInfo.geminiStatus === "invalid" || verifyInfo.sheetStatus === "invalid" ? "var(--neg-soft)" : "var(--pos-soft)",
                  color: verifyInfo.ownerStatus === "invalid" || verifyInfo.geminiStatus === "invalid" || verifyInfo.sheetStatus === "invalid" ? "var(--neg)" : "var(--pos)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {verifyInfo.ownerStatus === "valid"
                    ? "ยืนยันตัวตนเจ้าของเว็บถูกต้อง (เชื่อม Vercel แล้ว)"
                    : verifyInfo.ownerStatus === "invalid"
                    ? "รหัสเจ้าของไม่ถูกต้อง (ไม่ตรงกับ WEALTH_API_SECRET)"
                    : "สถานะการเชื่อมต่อส่วนตัว (BYOK)"}
                </div>
                <div className="text-[11px] flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>AI: {verifyInfo.aiConnected ? "✓ เชื่อมต่อแล้ว" : "✕ ยังไม่เชื่อม"}</span>
                  <span>Google Sheet: {verifyInfo.sheetConnected ? "✓ เชื่อมต่อแล้ว" : "✕ ยังไม่เชื่อม"}</span>
                </div>
              </div>
            )}

            {connectReason && (
              <div className="p-3 rounded-xl text-xs font-semibold flex items-start gap-2" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{connectReason}</span>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="block font-bold">1. Gemini API Key ส่วนตัว (วิเคราะห์หุ้น &amp; สแกนสลิป AI)</label>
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
                placeholder="Secret ของชีตคุณ (ค่าเดียวกับ API_SECRET ใน Apps Script)"
                className="w-full px-3 py-2 rounded-xl border font-mono"
                style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              />
              <p style={{ color: "var(--muted)" }}>วิธีติดตั้งสคริปต์บนชีตของคุณ ดูที่ &quot;คำศัพท์และคู่มือ&quot; → คู่มือ หัวข้อ 3</p>
            </div>

            <LocalPinSettings
              sheetBound={(savedSheet.url && savedSheet.secret) || (verifyInfo?.ownerStatus === "valid" && verifyInfo.sheetConnected)}
              notify={notify}
            />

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

            <div className="space-y-1.5 text-xs pt-2 border-t" style={{ borderColor: "var(--border)" }}>
              <label className="block font-bold">สำรองข้อมูลเป็นไฟล์ (หุ้น · รายรับรายจ่าย · ทรัพย์สิน · ราคาของ)</label>
              <p style={{ color: "var(--muted)" }}>
                ไฟล์ไม่มีคีย์ รหัส หรือ URL ชีต · นำเข้าแล้วรวมกับข้อมูลในเครื่อง ไม่ทับรายการที่มีอยู่
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-3 py-1.5 rounded-xl font-semibold border flex items-center gap-1.5"
                  style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
                >
                  <Download className="w-3.5 h-3.5" /> ส่งออกไฟล์สำรอง
                </button>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl font-semibold border flex items-center gap-1.5"
                  style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
                >
                  <Upload className="w-3.5 h-3.5" /> นำเข้าไฟล์สำรอง
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) handleImportBackupFile(f);
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t text-xs" style={{ borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => {
                  if (holdings.length === 0) {
                    notify("พอร์ตว่างอยู่แล้ว", "info");
                    return;
                  }
                  if (!window.confirm(`ล้างหุ้นทั้ง ${holdings.length} ตัวออกจากพอร์ตในเครื่องนี้ใช่ไหม?\nแนะนำกด "ส่งออกไฟล์สำรอง" ก่อน · ข้อมูลใน Google Sheet ไม่ถูกลบ`)) return;
                  saveLocal([]);
                  setShowSettings(false);
                  notify("ล้างพอร์ตในเครื่องเป็นค่าว่างแล้ว (ข้อมูลในชีตยังอยู่)", "amber");
                }}
                className="px-3 py-1.5 rounded-xl font-semibold"
                style={{ background: "var(--neg-soft)", color: "var(--neg)" }}
              >
                ล้างพอร์ตเป็นค่าว่าง
              </button>
              <button
                type="button"
                disabled={verifying}
                onClick={handleVerifyAndSaveSettings}
                className="px-4 py-1.5 rounded-xl font-bold flex items-center gap-1.5"
                style={{ background: "var(--teal)", color: "var(--on-teal)" }}
              >
                {verifying ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                {verifying ? "กำลังตรวจสอบ..." : "ตรวจสอบ & บันทึก"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING TOAST NOTIFICATION */}
      {toast && (
        <div
          className="t2-toast fixed right-4 bottom-24 md:bottom-6 z-[80] max-w-sm px-4 py-3 rounded-2xl border shadow-2xl flex items-center gap-2.5 text-xs font-bold"
          style={{
            background: toast.tone === "pos" ? "var(--pos-soft)" : toast.tone === "amber" ? "var(--amber-soft)" : "var(--surface)",
            color: toast.tone === "pos" ? "var(--pos)" : toast.tone === "amber" ? "var(--amber)" : "var(--ink)",
            borderColor: toast.tone === "pos" ? "var(--pos)" : toast.tone === "amber" ? "var(--amber)" : "var(--teal)",
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="leading-snug">{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="ปิดการแจ้งเตือน" className="ml-1 opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <footer className="w-full mx-auto px-5 py-4 text-center text-[11px]" style={{ color: "var(--muted)" }}>
        ข้อมูลราคาตลาดและบทวิเคราะห์ AI มีไว้เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน
      </footer>
    </div>
  );
}