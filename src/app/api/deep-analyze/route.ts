import { NextRequest, NextResponse } from "next/server";
import { checkOwner, LOCKED_MESSAGE } from "@/lib/security";

interface NewsHeadline {
  title: string;
  pubDate: string;
  link: string;
}

async function fetchTickerNews(ticker: string): Promise<NewsHeadline[]> {
  const queries = [
    `${ticker} stock news`,
    `${ticker} CEO earnings controversy`,
  ];
  const results: NewsHeadline[] = [];
  const seen = new Set<string>();

  await Promise.all(
    queries.map(async (q) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:14d")}&hl=en-US&gl=US&ceid=US:en`;
        const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
        clearTimeout(timer);
        if (!res.ok) return;
        const xml = await res.text();
        const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
        for (const item of items.slice(0, 8)) {
          const title = (item.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "")
            .replace(/<!\[CDATA\[|\]\]>/g, "")
            .trim();
          const link = (item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "").trim();
          const pubDate = (item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || "").trim();
          if (title && !seen.has(title)) {
            seen.add(title);
            results.push({ title, pubDate, link });
          }
        }
      } catch {}
    })
  );

  return results.slice(0, 12);
}

function extractJson(raw: string) {
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1));
  }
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
  const ticker = String(body.ticker || "NVDA").trim().toUpperCase();
  const contextNote = String(body.context || "").trim();

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      {
        ok: false,
        requireConnect: true,
        error: "กรุณาเชื่อม Gemini API Key ฟรีของคุณเองในหน้า ตั้งค่า (BYOK) ก่อนใช้งาน AI เพื่อไม่ให้ใช้โควตาร่วมกับเจ้าของเว็บ",
      },
      { status: 401 }
    );
  }

  try {
    // 1. Fetch fresh real-time ticker-specific news from Google News RSS (past 14 days)
    const headlines = await fetchTickerNews(ticker);
    const todayStr = new Date().toISOString().slice(0, 10);
    const newsBlock = headlines.length > 0
      ? `ข่าวสดล่าสุดของ ${ticker} (ณ วันที่ ${todayStr}):\n${headlines.map((h, i) => `${i + 1}. [${h.pubDate}] ${h.title}`).join("\n")}`
      : `วันที่ปัจจุบันคือ ${todayStr} — ใช้ข้อมูลข่าวล่าสุดจาก Google Search ให้ครบถ้วน โดยเฉพาะข่าว CEO, งบการเงิน, คดีความ และความเสี่ยงล่าสุด`;

    const prompt = `คุณคือนักวิเคราะห์การลงทุนระดับสถาบัน วันที่ปัจจุบันคือ ${todayStr}
วิเคราะห์หุ้น ${ticker} ${contextNote ? `(ข้อมูลเบื้องต้น: ${contextNote})` : ""}
โดยต้องอ้างอิงข่าวสดล่าสุดด้านล่างและผลการค้นหาล่าสุด (ห้ามใช้ข้อมูลเก่าที่ล้าสมัย หากมีข่าวด่วนเรื่อง CEO, บอร์ด, งบการเงิน หรือวิกฤต ต้องระบุชัดเจน!)

${newsBlock}

ตอบกลับเป็น JSON ล้วนเท่านั้น (ห้ามมีคำอธิบายนอก JSON) ตามโครงสร้างนี้เป๊ะ:
{
  "ticker": "${ticker}",
  "companyName": "ชื่อบริษัทเต็ม",
  "verdictBadge": "สรุปมุมมองสั้นๆ เช่น เฝ้าระวังความเสี่ยงผู้นำ / ทยอยสะสมเมื่อย่อ",
  "summaryOneLine": "สรุปภาพรวม 1-2 ประโยคที่สะท้อนสถานการณ์ล่าสุดจริง",
  "financialHealth": {
    "score": 82,
    "revenueTrend": "สรุปแนวโน้มรายได้ล่าสุด",
    "profitMargin": "สรุปกำไรและมาร์จิ้นล่าสุด",
    "debtStatus": "สรุปหนี้สินและ D/E",
    "cashFlow": "สรุปกระแสเงินสดอิสระ",
    "plainSummary": "สรุปสุขภาพการเงินด้วยภาษาคนทั่วไป 2 ประโยค"
  },
  "newsImpact": {
    "shortTerm": "ผลกระทบข่าวด่วนระยะสั้น (วัน-สัปดาห์) ระบุเหตุการณ์จริงล่าสุด",
    "longTerm": "ผลกระทบเชิงโครงสร้างระยะยาว (ไตรมาส-ปี)",
    "catalystWatch": "ปัจจัยสำคัญที่ต้องจับตาในระยะถัดไป"
  },
  "peers": [
    { "sym": "TICKER1", "name": "ชื่อคู่แข่ง", "pe": "25x", "growth": "+18%", "margin": "30%", "position": "จุดเด่นเทียบกับ ${ticker}" }
  ],
  "bullCase": ["เหตุผลฝั่งมองขึ้นข้อ 1", "ข้อ 2", "ข้อ 3"],
  "bearCase": ["เหตุผลฝั่งมองลงข้อ 1 (รวมความเสี่ยงข่าวล่าสุด)", "ข้อ 2", "ข้อ 3"],
  "riskChecklist": [
    { "category": "1. ธุรกิจและอุตสาหกรรม", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "2. การเงินและหนี้สิน", "level": "ต่ำ", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "3. กฎระเบียบและธรรมาภิบาล/ผู้บริหาร", "level": "สูง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "4. คู่แข่งและ Disruption", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "5. มูลค่าหุ้น (Valuation)", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "6. ปัจจัยมหภาคและค่าเงิน", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" }
  ]
}
เงื่อนไข: peers ต้องมี 3 ตัว, level ใช้ได้เฉพาะ "ต่ำ", "ปานกลาง", "สูง"`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    // Try with live Google Search Grounding first; fallback cleanly to RSS-grounded JSON if search tool unsupported on key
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
      return NextResponse.json({ ok: false, error: `Gemini HTTP ${gRes.status}: ${errTxt.slice(0, 140)}` }, { status: 502 });
    }

    const gJson = await gRes.json();
    const parts = gJson?.candidates?.[0]?.content?.parts || [];
    const rawText: string = parts.map((p: { text?: string }) => p.text || "").join("\n") || "{}";
    const data = extractJson(rawText);

    return NextResponse.json({
      ok: true,
      source: userKey ? "gemini-byok" : "gemini-owner",
      model,
      updatedAt: new Date().toISOString(),
      headlinesCount: headlines.length,
      data,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
