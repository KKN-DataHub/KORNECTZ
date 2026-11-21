import { NextRequest, NextResponse } from "next/server";
import { INITIAL_MACRO_EVENTS } from "@/lib/defaultData";

export async function POST(req: NextRequest) {
  const userKey = (req.headers.get("x-user-gemini-key") || "").trim().replace(/^["']|["']$/g, "");
  const ownerSecretHeader = (req.headers.get("x-owner-secret") || "").trim();
  const expectedOwnerSecret = (process.env.WEALTH_API_SECRET || "").trim();
  const isOwner = Boolean(expectedOwnerSecret && ownerSecretHeader && ownerSecretHeader === expectedOwnerSecret);

  const serverKey = (process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  const allowPublicServer = process.env.ALLOW_PUBLIC_SERVER_KEY === "true";

  // Protect owner's quota: guests MUST provide their own BYOK key unless owner verified or explicitly allowed
  const apiKey = userKey || (isOwner || allowPublicServer ? serverKey : "");
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();

  const body = await req.json().catch(() => ({}));
  const tickers: string[] = Array.isArray(body.tickers) ? body.tickers : ["NVDA", "MSFT", "AVGO", "PTT", "ADVANC"];

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      {
        source: "byok-required",
        requireConnect: true,
        error: "กรุณาเชื่อม Gemini API Key ฟรีของคุณเองในหน้า ตั้งค่า (BYOK) ก่อนใช้งาน AI เพื่อไม่ให้ใช้โควตาร่วมกับเจ้าของเว็บ",
        macroEvents: INITIAL_MACRO_EVENTS,
        stockTheses: {},
      },
      { status: 401 }
    );
  }

  try {
    let titles: string[] = [];
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const rssRes = await fetch(
        "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en",
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (rssRes.ok) {
        const rssXml = await rssRes.text();
        titles = Array.from(rssXml.matchAll(/<title>(.*?)<\/title>/g))
          .slice(1, 12)
          .map((m) => m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim());
      }
    } catch {
      titles = [];
    }

    const newsBlock = titles.length > 0
      ? `พาดหัวข่าวธุรกิจโลกล่าสุด:\n${titles.map((t, i) => `${i + 1}. ${t}`).join("\n")}`
      : "วิเคราะห์จากบริบทเศรษฐกิจมหภาค ดอกเบี้ย Fed กลุ่ม AI/Tech และหุ้นปันผลล่าสุด";

    const prompt = `คุณคือนักวิเคราะห์การลงทุนระดับสถาบัน วิเคราะห์พอร์ตและหุ้นที่สนใจต่อไปนี้: ${tickers.join(", ")}
${newsBlock}

ตอบกลับเป็น JSON ล้วนเท่านั้น (ภาษาไทยผสมศัพท์การเงินอังกฤษ) ตามโครงสร้างนี้:
{
  "macroEvents": [
    {
      "id": "ev1",
      "title": "ชื่อเหตุการณ์สั้นกระชับ",
      "date": "ล่าสุด",
      "cat": "AI & Tech",
      "impact": -5.5,
      "prob": 80,
      "affected": ["NVDA", "MSFT"],
      "summary": "สรุปผลกระทบเชิงโครงสร้าง 1-2 ประโยค",
      "action": "คำแนะนำเชิงกลยุทธ์ที่ทำได้จริง",
      "sourceLabel": "Gemini + Global Business News",
      "sourceUrl": "https://news.google.com"
    }
  ],
  "stockTheses": {
    "NVDA": { "stance": "HOLD", "bull": "แรงหนุนหลัก", "bear": "ความเสี่ยงหลัก" }
  }
}
สร้าง macroEvents 3-5 เหตุการณ์ (cat ใช้ได้เฉพาะ "AI & Tech", "Macro / Fed", "Defensive") และ stockTheses สำหรับหุ้นหลักในรายการ`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const gRes = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    });

    if (!gRes.ok) {
      const errTxt = await gRes.text();
      throw new Error(`Gemini HTTP ${gRes.status}: ${errTxt.slice(0, 140)}`);
    }

    const gJson = await gRes.json();
    const rawText: string = gJson?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleanText = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    const parsed = JSON.parse(cleanText);

    return NextResponse.json({
      source: userKey ? "gemini-byok" : "gemini-owner",
      model,
      updatedAt: new Date().toISOString(),
      macroEvents: Array.isArray(parsed.macroEvents) && parsed.macroEvents.length > 0 ? parsed.macroEvents : INITIAL_MACRO_EVENTS,
      stockTheses: parsed.stockTheses || {},
    });
  } catch (err) {
    return NextResponse.json({
      source: "fallback-error",
      error: String(err),
      macroEvents: INITIAL_MACRO_EVENTS,
      stockTheses: {},
    });
  }
}
