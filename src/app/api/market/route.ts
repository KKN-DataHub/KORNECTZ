import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_FX } from "@/lib/finance";

interface QuoteCacheEntry {
  ts: number;
  data: unknown;
}

const CACHE = new Map<string, QuoteCacheEntry>();
const TTL_MS = 5 * 60 * 1000; // 5 minutes

async function fetchYahooChart(symbol: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    next: { revalidate: 300 },
  });
  if (!res.ok) return null;
  const json = await res.json();
  const meta = json?.chart?.result?.[0]?.meta;
  if (!meta) return null;

  const price = Number(meta.regularMarketPrice) || 0;
  const prevClose = Number(meta.chartPreviousClose || meta.previousClose) || price;
  const dayChg = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;

  return {
    symbol,
    price,
    dayChg: Number(dayChg.toFixed(2)),
    high52: Number(meta.fiftyTwoWeekHigh) || price,
    low52: Number(meta.fiftyTwoWeekLow) || price,
    currency: meta.currency || "USD",
    exchange: meta.exchangeName || "",
  };
}

export async function GET(req: NextRequest) {
  const rawSymbols = req.nextUrl.searchParams.get("symbols") || "NVDA,MSFT,PTT.BK,ADVANC.BK,7203.T,0700.HK";
  const symbols = rawSymbols
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 30);

  const cacheKey = symbols.join(",");
  const hit = CACHE.get(cacheKey);
  if (hit && Date.now() - hit.ts < TTL_MS) {
    return NextResponse.json(hit.data);
  }

  try {
    // Fetch stock quotes + global FX pairs in parallel
    const fxPairs = ["USDTHB=X", "JPYTHB=X", "EURTHB=X", "HKDTHB=X"];
    const [stockResults, fxResults] = await Promise.all([
      Promise.all(symbols.map((s) => fetchYahooChart(s).catch(() => null))),
      Promise.all(fxPairs.map((p) => fetchYahooChart(p).catch(() => null))),
    ]);

    const quotes: Record<string, unknown> = {};
    stockResults.forEach((q) => {
      if (q) quotes[q.symbol] = q;
    });

    const fx = {
      USD: fxResults[0]?.price || DEFAULT_FX.USD,
      THB: 1.0,
      JPY: fxResults[1]?.price || DEFAULT_FX.JPY,
      EUR: fxResults[2]?.price || DEFAULT_FX.EUR,
      HKD: fxResults[3]?.price || DEFAULT_FX.HKD,
    };

    const payload = { ok: true, updatedAt: new Date().toISOString(), fx, quotes };
    CACHE.set(cacheKey, { ts: Date.now(), data: payload });
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err), fx: DEFAULT_FX, quotes: {} }, { status: 200 });
  }
}
