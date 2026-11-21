import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const userKey = (req.headers.get("x-user-gemini-key") || "").trim().replace(/^["']|["']$/g, "");
  const ownerSecretHeader = (req.headers.get("x-owner-secret") || "").trim();
  const expectedOwnerSecret = (process.env.WEALTH_API_SECRET || "").trim();
  const isOwner = Boolean(expectedOwnerSecret && ownerSecretHeader && ownerSecretHeader === expectedOwnerSecret);

  const serverKey = (process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  const allowPublicServer = process.env.ALLOW_PUBLIC_SERVER_KEY === "true";

  // Protect owner's quota: guests MUST provide their own BYOK key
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
    const prompt = `คุณคือนักวิเคราะห์การลงทุนระดับสถาบัน วิเคราะห์หุ้น ${ticker} ${contextNote ? `(ข้อมูลเบื้องต้น: ${contextNote})` : ""}
ต้องวิเคราะห์ให้ครบทั้ง 5 มุมตามกรอบการวิเคราะห์หุ้นมาตรฐาน ภาษาไทยที่เข้าใจง่ายแต่ได้สาระ (เก็บศัพท์การเงินอังกฤษที่จำเป็น)

ตอบกลับเป็น JSON ล้วนเท่านั้น ตามโครงสร้างนี้เป๊ะ:
{
  "ticker": "${ticker}",
  "companyName": "ชื่อบริษัทเต็ม",
  "verdictBadge": "สรุปมุมมองสั้นๆ เช่น ทยอยสะสมเมื่อย่อ / ถือรับปันผล / รอจังหวะ",
  "summaryOneLine": "สรุปภาพรวม 1-2 ประโยคที่เข้าใจง่าย",
  "financialHealth": {
    "score": 82,
    "revenueTrend": "สรุปแนวโน้มรายได้",
    "profitMargin": "สรุปกำไรและมาร์จิ้น",
    "debtStatus": "สรุปหนี้สินและ D/E",
    "cashFlow": "สรุปกระแสเงินสดอิสระ",
    "plainSummary": "สรุปสุขภาพการเงินด้วยภาษาคนทั่วไป 2 ประโยค"
  },
  "newsImpact": {
    "shortTerm": "ผลกระทบข่าวระยะสั้น (วัน-สัปดาห์)",
    "longTerm": "ผลกระทบเชิงโครงสร้างระยะยาว (ไตรมาส-ปี)",
    "catalystWatch": "ปัจจัยที่ต้องจับตาในไตรมาสถัดไป"
  },
  "peers": [
    { "sym": "TICKER1", "name": "ชื่อคู่แข่ง", "pe": "25x", "growth": "+18%", "margin": "30%", "position": "จุดเด่นเทียบกับ ${ticker}" }
  ],
  "bullCase": ["เหตุผลฝั่งมองขึ้นข้อ 1", "ข้อ 2", "ข้อ 3"],
  "bearCase": ["เหตุผลฝั่งมองลงข้อ 1", "ข้อ 2", "ข้อ 3"],
  "riskChecklist": [
    { "category": "1. ธุรกิจและอุตสาหกรรม", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "2. การเงินและหนี้สิน", "level": "ต่ำ", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "3. กฎระเบียบและนโยบาย", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "4. คู่แข่งและ Disruption", "level": "สูง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "5. มูลค่าหุ้น (Valuation)", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" },
    { "category": "6. ปัจจัยมหภาคและค่าเงิน", "level": "ปานกลาง", "detail": "คำอธิบายสั้นกระชับ" }
  ]
}
เงื่อนไข: peers ต้องมี 3 ตัว (รวมคู่แข่งหลัก 2-4 ตัว), level ใช้ได้เฉพาะ "ต่ำ", "ปานกลาง", "สูง"`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const gRes = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.25 },
      }),
    });

    if (!gRes.ok) {
      const errTxt = await gRes.text();
      return NextResponse.json({ ok: false, error: `Gemini HTTP ${gRes.status}: ${errTxt.slice(0, 140)}` }, { status: 502 });
    }

    const gJson = await gRes.json();
    const rawText: string = gJson?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleanText = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    const data = JSON.parse(cleanText);

    return NextResponse.json({
      ok: true,
      source: userKey ? "gemini-byok" : "gemini-owner",
      model,
      updatedAt: new Date().toISOString(),
      data,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
