import { NextRequest, NextResponse } from "next/server";
import { checkOwner, LOCKED_MESSAGE } from "@/lib/security";

// ไม่ส่งการ์ดข่าวที่ฝังในโค้ดกลับไปแทนข่าวจริง · ถ้า AI ใช้ไม่ได้ macroEvents = [] แล้วหน้าเว็บแสดงเฉพาะ RSS สด

export interface LiveHeadlineItem {
  title: string;
  link: string;
  pubDate: string;
}

async function fetchLiveHeadlines(tickers: string[]): Promise<LiveHeadlineItem[]> {
  const urls = [
    "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en",
    "https://news.google.com/rss/search?q=SET+stock+Thailand+economy+when:7d&hl=th&gl=TH&ceid=TH:th",
    ...tickers.slice(0, 4).map(
      (t) => `https://news.google.com/rss/search?q=${encodeURIComponent(t + " stock OR CEO when:7d")}&hl=en-US&gl=US&ceid=US:en`
    ),
  ];
  const itemsOut: LiveHeadlineItem[] = [];
  const seen = new Set<string>();

  await Promise.all(
    urls.map(async (u) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const res = await fetch(u, { signal: controller.signal, cache: "no-store" });
        clearTimeout(timer);
        if (!res.ok) return;
        const xml = await res.text();
        const itemBlocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
        for (const block of itemBlocks.slice(0, 5)) {
          const title = (block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "")
            .replace(/<!\[CDATA\[|\]\]>/g, "")
            .trim();
          const link = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "").trim();
          const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || "").trim();
          if (title && !seen.has(title)) {
            seen.add(title);
            itemsOut.push({ title, link, pubDate });
          }
        }
      } catch {}
    })
  );
  return itemsOut.slice(0, 18);
}

// GET: Always returns free real-time Google News RSS headlines (even before AI key is connected)
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("tickers") || "AAPL,NVDA,MSFT,DELTA,ASML,TM";
  const tickers = raw.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  const headlines = await fetchLiveHeadlines(tickers);
  return NextResponse.json({
    ok: true,
    updatedAt: new Date().toISOString(),
    headlines,
  });
}

function extractJson(raw: string) {
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
  return JSON.parse(cleaned);
}

export async function POST(req: NextRequest) {
  const userKey = (req.headers.get("x-user-gemini-key") || "").trim().replace(/^["']|["']$/g, "");
  const owner = checkOwner(req);
  if (owner.locked) return NextResponse.json({ ok: false, error: LOCKED_MESSAGE }, { status: 429 });
  const isOwner = owner.isOwner;

  const serverKey = (process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  const allowPublicServer = process.env.ALLOW_PUBLIC_SERVER_KEY === "true";

  const apiKey = userKey || (isOwner || allowPublicServer ? serverKey : "");
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();

  const body = await req.json().catch(() => ({}));
  const tickers: string[] = Array.isArray(body.tickers) ? body.tickers : ["AAPL", "NVDA", "MSFT", "DELTA", "ASML"];

  const headlines = await fetchLiveHeadlines(tickers);

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      {
        source: "byok-required",
        requireConnect: true,
        error: "กรุณาเชื่อม Gemini API Key ฟรีของคุณเองในหน้า ตั้งค่า (BYOK) ก่อนใช้งาน AI",
        macroEvents: [],
        headlines,
        stockTheses: {},
      },
      { status: 401 }
    );
  }

  try {
    const todayStr = new Date().toISOString().slice(0, 10);
    const newsBlock = headlines.length > 0
      ? `พาดหัวข่าวสดล่าสุด (ณ ${todayStr}):\n${headlines.map((h, i) => `${i + 1}. [${h.pubDate}] ${h.title}`).join("\n")}`
      : `วันที่ปัจจุบัน ${todayStr} — ค้นหาข่าวล่าสุดผ่าน Google Search`;

    const prompt = `คุณคือนักวิเคราะห์การลงทุนระดับสถาบัน วันที่ปัจจุบันคือ ${todayStr}
วิเคราะห์ข่าวสดที่มีผลต่อหุ้นเหล่านี้: ${tickers.join(", ")}
${newsBlock}

ตอบกลับเป็น JSON ล้วนเท่านั้น (ภาษาไทยผสมศัพท์การเงินอังกฤษ) ตามโครงสร้างนี้:
{
  "macroEvents": [
    {
      "id": "ev1",
      "title": "ชื่อเหตุการณ์จริงล่าสุดสั้นกระชับ",
      "date": "${todayStr}",
      "cat": "AI & Tech",
      "impact": -7.5,
      "prob": 90,
      "affected": ["NVDA", "AVGO"],
      "summary": "สรุปผลกระทบเชิงโครงสร้าง 1-2 ประโยคจากข่าวจริง",
      "action": "คำแนะนำเชิงกลยุทธ์ที่ทำได้จริง",
      "sourceLabel": "Live News + Gemini Search",
      "sourceUrl": "https://news.google.com"
    }
  ],
  "stockTheses": {
    "NVDA": { "stance": "MONITOR", "bull": "แรงหนุนหลักล่าสุด", "bear": "ความเสี่ยงหลักล่าสุด" }
  }
}
สร้าง macroEvents 3-5 เหตุการณ์ (cat ใช้ได้เฉพาะ "AI & Tech", "Macro / Fed", "Defensive") และ stockTheses สำหรับหุ้นหลักในรายการ`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    let gRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.2 },
      }),
    });

    if (!gRes.ok) {
      gRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
      });
    }

    if (!gRes.ok) {
      const errTxt = await gRes.text();
      throw new Error(`Gemini HTTP ${gRes.status}: ${errTxt.slice(0, 140)}`);
    }

    const gJson = await gRes.json();
    const parts = gJson?.candidates?.[0]?.content?.parts || [];
    const rawText: string = parts.map((p: { text?: string }) => p.text || "").join("\n") || "{}";
    const parsed = extractJson(rawText);

    return NextResponse.json({
      source: userKey ? "gemini-byok" : "gemini-owner",
      model,
      updatedAt: new Date().toISOString(),
      headlines,
      macroEvents: Array.isArray(parsed.macroEvents) && parsed.macroEvents.length > 0 ? parsed.macroEvents : [],
      stockTheses: parsed.stockTheses || {},
    });
  } catch (err) {
    return NextResponse.json({
      source: "fallback-error",
      error: String(err),
      headlines,
      macroEvents: [],
      stockTheses: {},
    });
  }
}
