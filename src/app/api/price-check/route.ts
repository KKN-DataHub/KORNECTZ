import { NextRequest, NextResponse } from "next/server";
import { checkOwner, LOCKED_MESSAGE } from "@/lib/security";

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

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      {
        ok: false,
        requireConnect: true,
        error: "กรุณาเชื่อม Gemini API Key ฟรีของคุณเองในหน้า ตั้งค่า (BYOK) ก่อนใช้ AI เช็กราคาตลาด",
      },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const itemName = String(body.itemName || "").trim();
    const sizeUnit = String(body.sizeUnit || "").trim();
    const unit = String(body.unit || "").trim().slice(0, 20);
    const userLastPrice = Number(body.userLastPrice) || 0; // ราคารวมของขนาด sizeUnit
    const userLastUnitPrice = Number(body.userLastUnitPrice) || 0; // ต่อ unit
    const userAvgUnitPrice = Number(body.userAvgUnitPrice) || 0; // เฉลี่ยครั้งก่อนๆ ต่อ unit
    const userMinUnitPrice = Number(body.userMinUnitPrice) || 0; // ต่ำสุดครั้งก่อนๆ ต่อ unit

    if (!itemName) {
      return NextResponse.json({ ok: false, error: "กรุณาระบุชื่อสินค้า" }, { status: 400 });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const fmt = (v: number) => (v < 0.1 ? v.toFixed(4) : v.toFixed(2));
    const historyParts: string[] = [];
    if (userLastPrice > 0) {
      historyParts.push(`ราคาล่าสุดที่ผู้ใช้จ่าย ${userLastPrice} บาท สำหรับขนาด ${sizeUnit || "ไม่ระบุ"}`);
      if (unit && userLastUnitPrice > 0) historyParts.push(`คิดเป็น ${fmt(userLastUnitPrice)} บาท/${unit}`);
      if (unit && userAvgUnitPrice > 0) historyParts.push(`เฉลี่ยครั้งก่อนๆ ${fmt(userAvgUnitPrice)} บาท/${unit}`);
      if (unit && userMinUnitPrice > 0) historyParts.push(`ต่ำสุดครั้งก่อนๆ ${fmt(userMinUnitPrice)} บาท/${unit}`);
    }
    const historyNote = historyParts.length > 0
      ? `ประวัติที่ผู้ใช้เคยบันทึกไว้: ${historyParts.join(", ")}\nให้เทียบด้วยราคาต่อหน่วย (บาท/${unit || "หน่วย"}) เพราะขนาดแพ็กแต่ละร้านอาจไม่เท่ากัน`
      : "ผู้ใช้ยังไม่มีประวัติราคาเดิม";

    const prompt = `คุณคือผู้เชี่ยวชาญเช็กราคาสินค้าอุปโภคบริโภคในประเทศไทย (วันนี้คือ ${todayStr})
ค้นหาราคาตลาดปัจจุบันในไทยของสินค้า: "${itemName}" ${sizeUnit ? `ขนาด/ปริมาณ: ${sizeUnit}` : ""}
${historyNote}

ให้ค้นหาราคาประกาศทั่วไปจากร้านค้าในไทย เช่น 7-Eleven (All Online), Lotus's, Big C, Makro, Tops, Shopee/Lazada หรือร้านค้าปลีกทั่วไป แล้วตอบกลับเป็น JSON ล้วนเท่านั้น ตามโครงสร้างนี้:
{
  "itemName": "${itemName}",
  "marketAvgPrice": ตัวเลขราคาเฉลี่ยตลาดวันนี้ (บาท) ของขนาด ${sizeUnit || "เดียวกับที่ผู้ใช้ซื้อ"},
  "verdict": "คุ้มมากควรซื้อเลย" | "ราคาปกติ" | "แพงกว่าตลาด / ลดหลอก" | "รอโปรปลายเดือน",
  "stores": [
    { "store": "ชื่อร้าน เช่น 7-Eleven / Lotus's / Big C / ร้านปลีกทั่วไป", "price": ตัวเลขราคา (บาท) ของขนาด ${sizeUnit || "เดียวกัน"} ถ้าร้านขายขนาดอื่นให้แปลงตามสัดส่วนแล้วบอกขนาดจริงใน promoNote, "promoNote": "หมายเหตุโปรโมชันหรือขนาด", "url": "ลิงก์แหล่งอ้างอิงถ้ามี หรือ https://www.google.com/search?q=..." }
  ],
  "bulkAdvice": "วิเคราะห์สั้นๆ 1-2 ประโยคว่าสินค้านี้ซื้อแพ็กใหญ่/ซื้อเยอะถูกกว่าจริงไหม หรือควรระวังอะไร",
  "timingAdvice": "คำแนะนำจังหวะซื้อที่ชัดเจน เช่น แนะนำดูร้านปลีกทั่วไปที่ ~199 บาท หรือถ้าไม่รีบให้รอโปรสิ้นเดือน/Payday/Double Day ที่ราคามักลงมาถึง ..."
}
ให้มีข้อมูลใน stores อย่างน้อย 3-4 แหล่ง (ใส่ราคาจริงหรือราคาประมาณการตลาดไทยที่สมเหตุสมผลที่สุด)`;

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
      ok: true,
      updatedAt: new Date().toISOString(),
      data: parsed,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
