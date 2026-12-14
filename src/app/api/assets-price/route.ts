import { NextResponse } from "next/server";

export interface QuoteItem {
  sym: string;
  label: string;
  price: number;
  changePct: number;
  unit?: string;
}

interface AssetPricesPayload {
  ok: boolean;
  updatedAt: string;
  usdThb: number;
  goldUsdOz: number;
  goldThbBaht: number; // ราคาทองคำแท่ง 96.5% ต่อ 1 บาททอง (15.244g -> ~0.4729 troy oz)
  btcUsd: number;
  btcThb: number;
  ethUsd: number;
  ethThb: number;
  solUsd: number;
  solThb: number;
  // Categorized global live market quotes
  indices: QuoteItem[];
  futures: QuoteItem[];
  currencies: QuoteItem[];
}

let CACHE: { ts: number; data: AssetPricesPayload } | null = null;
const TTL_MS = 5 * 60 * 1000; // 5 minutes

async function fetchYahooQuote(sym: string): Promise<{ price: number; changePct: number } | null> {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1d`,
      { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    const p = Number(meta?.regularMarketPrice || meta?.chartPreviousClose || 0);
    const prev = Number(meta?.chartPreviousClose || meta?.previousClose || p);
    const changePct = prev > 0 ? ((p - prev) / prev) * 100 : 0;
    return p > 0 ? { price: p, changePct: Number(changePct.toFixed(2)) } : null;
  } catch {
    return null;
  }
}

export async function GET() {
  if (CACHE && Date.now() - CACHE.ts < TTL_MS) {
    return NextResponse.json(CACHE.data);
  }

  const [
    usdThbQ,
    eurThbQ,
    gbpThbQ,
    jpyThbQ,
    goldQ,
    silverQ,
    oilQ,
    btcQ,
    ethQ,
    solQ,
    setQ,
    sp500Q,
    dowQ,
    nasdaqQ,
    nikkeiQ,
    hsiQ,
  ] = await Promise.all([
    fetchYahooQuote("THB=X"),
    fetchYahooQuote("EURTHB=X"),
    fetchYahooQuote("GBPTHB=X"),
    fetchYahooQuote("JPYTHB=X"),
    fetchYahooQuote("GC=F"),
    fetchYahooQuote("SI=F"),
    fetchYahooQuote("CL=F"),
    fetchYahooQuote("BTC-USD"),
    fetchYahooQuote("ETH-USD"),
    fetchYahooQuote("SOL-USD"),
    fetchYahooQuote("^SET.BK"),
    fetchYahooQuote("^GSPC"),
    fetchYahooQuote("^DJI"),
    fetchYahooQuote("^IXIC"),
    fetchYahooQuote("^N225"),
    fetchYahooQuote("^HSI"),
  ]);

  const usdThb = usdThbQ?.price || 34.2;
  const eurThb = eurThbQ?.price || usdThb * 1.08;
  const gbpThb = gbpThbQ?.price || usdThb * 1.27;
  const jpy100Thb = (jpyThbQ?.price || usdThb / 150) * 100;

  const goldUsdOz = goldQ?.price || 2650;
  const goldThbBaht = Math.round(goldUsdOz * 0.4729 * usdThb);
  const silverUsdOz = silverQ?.price || 31.2;
  const oilUsd = oilQ?.price || 70.5;

  const btcUsd = btcQ?.price || 95000;
  const ethUsd = ethQ?.price || 3300;
  const solUsd = solQ?.price || 210;

  const indices: QuoteItem[] = [
    { sym: "SET", label: "🇹🇭 SET ไทย", price: Number((setQ?.price || 1450).toFixed(2)), changePct: setQ?.changePct || 0 },
    { sym: "S&P 500", label: "🇺🇸 S&P 500", price: Number((sp500Q?.price || 6000).toFixed(2)), changePct: sp500Q?.changePct || 0 },
    { sym: "Dow Jones", label: "🇺🇸 Dow Jones", price: Number((dowQ?.price || 44500).toFixed(0)), changePct: dowQ?.changePct || 0 },
    { sym: "Nasdaq", label: "🇺🇸 Nasdaq", price: Number((nasdaqQ?.price || 19200).toFixed(0)), changePct: nasdaqQ?.changePct || 0 },
    { sym: "Nikkei 225", label: "🇯🇵 Nikkei 225", price: Number((nikkeiQ?.price || 38500).toFixed(0)), changePct: nikkeiQ?.changePct || 0 },
    { sym: "Hang Seng", label: "🇭🇰 Hang Seng", price: Number((hsiQ?.price || 19500).toFixed(0)), changePct: hsiQ?.changePct || 0 },
  ];

  const futures: QuoteItem[] = [
    { sym: "GOLD 96.5%", label: "🥇 ทองคำ 96.5%", price: goldThbBaht, changePct: goldQ?.changePct || 0, unit: "฿/บาท" },
    { sym: "GC=F", label: "🪙 Gold Spot", price: Number(goldUsdOz.toFixed(1)), changePct: goldQ?.changePct || 0, unit: "$/oz" },
    { sym: "SI=F", label: "🥈 Silver (เงิน)", price: Number(silverUsdOz.toFixed(2)), changePct: silverQ?.changePct || 0, unit: "$/oz" },
    { sym: "CL=F", label: "🛢️ น้ำมัน WTI", price: Number(oilUsd.toFixed(2)), changePct: oilQ?.changePct || 0, unit: "$/bbl" },
    { sym: "BTC", label: "₿ Bitcoin", price: Math.round(btcUsd), changePct: btcQ?.changePct || 0, unit: "$" },
    { sym: "ETH", label: "Ξ Ethereum", price: Math.round(ethUsd), changePct: ethQ?.changePct || 0, unit: "$" },
  ];

  const currencies: QuoteItem[] = [
    { sym: "USD/THB", label: "🇺🇸 ดอลลาร์ (USD)", price: Number(usdThb.toFixed(2)), changePct: usdThbQ?.changePct || 0, unit: "฿" },
    { sym: "EUR/THB", label: "🇪🇺 ยูโร (EUR)", price: Number(eurThb.toFixed(2)), changePct: eurThbQ?.changePct || 0, unit: "฿" },
    { sym: "GBP/THB", label: "🇬🇧 ปอนด์ (GBP)", price: Number(gbpThb.toFixed(2)), changePct: gbpThbQ?.changePct || 0, unit: "฿" },
    { sym: "100 JPY", label: "🇯🇵 100 เยน (JPY)", price: Number(jpy100Thb.toFixed(2)), changePct: jpyThbQ?.changePct || 0, unit: "฿" },
  ];

  const payload: AssetPricesPayload = {
    ok: true,
    updatedAt: new Date().toISOString(),
    usdThb: Number(usdThb.toFixed(2)),
    goldUsdOz: Number(goldUsdOz.toFixed(2)),
    goldThbBaht,
    btcUsd: Number(btcUsd.toFixed(2)),
    btcThb: Math.round(btcUsd * usdThb),
    ethUsd: Number(ethUsd.toFixed(2)),
    ethThb: Math.round(ethUsd * usdThb),
    solUsd: Number(solUsd.toFixed(2)),
    solThb: Math.round(solUsd * usdThb),
    indices,
    futures,
    currencies,
  };

  CACHE = { ts: Date.now(), data: payload };
  return NextResponse.json(payload);
}
