import { NextRequest, NextResponse } from "next/server";

interface ChartCacheEntry {
  ts: number;
  data: unknown;
}

const CACHE = new Map<string, ChartCacheEntry>();
const TTL_MS = 10 * 60 * 1000; // 10 min

const RANGE_MAP: Record<string, { range: string; interval: string }> = {
  "1M": { range: "1mo", interval: "1d" },
  "3M": { range: "3mo", interval: "1d" },
  "6M": { range: "6mo", interval: "1d" },
  "1Y": { range: "1y", interval: "1wk" },
  "5Y": { range: "5y", interval: "1mo" },
};

export async function GET(req: NextRequest) {
  const symbol = (req.nextUrl.searchParams.get("symbol") || "AAPL").trim().toUpperCase();
  const rangeKey = (req.nextUrl.searchParams.get("range") || "6M").trim().toUpperCase();
  const cfg = RANGE_MAP[rangeKey] || RANGE_MAP["6M"];

  const cacheKey = `${symbol}_${rangeKey}`;
  const hit = CACHE.get(cacheKey);
  if (hit && Date.now() - hit.ts < TTL_MS) {
    return NextResponse.json(hit.data);
  }

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${cfg.range}&interval=${cfg.interval}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) throw new Error("No chart data");

    const timestamps: number[] = result.timestamp || [];
    const closes: Array<number | null> = result.indicators?.quote?.[0]?.close || [];
    const meta = result.meta || {};

    const points: Array<{ date: string; price: number }> = [];
    for (let i = 0; i < timestamps.length; i++) {
      const c = closes[i];
      if (typeof c === "number" && !isNaN(c) && c > 0) {
        const d = new Date(timestamps[i] * 1000);
        const label = rangeKey === "5Y"
          ? `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`
          : `${d.getDate()}/${d.getMonth() + 1}`;
        points.push({ date: label, price: Number(c.toFixed(2)) });
      }
    }

    const first = points[0]?.price || 0;
    const last = points[points.length - 1]?.price || Number(meta.regularMarketPrice) || 0;
    const changePct = first > 0 ? ((last - first) / first) * 100 : 0;

    const payload = {
      ok: true,
      symbol,
      range: rangeKey,
      currency: meta.currency || "USD",
      lastPrice: last,
      changePct: Number(changePct.toFixed(2)),
      high52: Number(meta.fiftyTwoWeekHigh) || last,
      low52: Number(meta.fiftyTwoWeekLow) || last,
      points,
    };

    CACHE.set(cacheKey, { ts: Date.now(), data: payload });
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json({ ok: false, symbol, range: rangeKey, error: String(err), points: [] }, { status: 200 });
  }
}
