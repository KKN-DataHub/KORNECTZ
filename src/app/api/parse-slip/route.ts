import { NextRequest, NextResponse } from "next/server";
import { checkOwner, LOCKED_MESSAGE } from "@/lib/security";

const OWNER_GEMINI_KEY = process.env.GEMINI_API_KEY || "";

export async function POST(req: NextRequest) {
  try {
    const userKey = req.headers.get("x-user-gemini-key")?.trim() || "";
    const owner = checkOwner(req);
    if (owner.locked) return NextResponse.json({ ok: false, error: LOCKED_MESSAGE }, { status: 429 });
    const isOwner = owner.isOwner;

    const apiKey = userKey || (isOwner ? OWNER_GEMINI_KEY : "");
    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          requireConnect: true,
          error: "กรุณาเชื่อม Gemini API Key ฟรีของคุณก่อนสแกนสลิปอัตโนมัติ (หรือกรอกรายการด้วยตัวเองได้ทันที)",
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const imageBase64: string = body?.imageBase64 || "";
    const mimeType: string = body?.mimeType || "image/jpeg";
    if (!imageBase64) {
      return NextResponse.json({ ok: false, error: "ไม่พบรูปภาพสลิป" }, { status: 400 });
    }

    const cleanB64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    const todayIso = new Date().toISOString().slice(0, 10);

    const prompt = `คุณคือผู้ช่วยอ่านสลิปโอนเงินและใบเสร็จของไทย (K PLUS, SCB EASY, Krungthai NEXT, Bangkok Bank, Make by KBank, TrueMoney, PromptPay, ใบเสร็จร้านค้า)
วิเคราะห์รูปภาพนี้แล้วตอบกลับเป็น JSON Object เดียวเท่านั้น ห้ามมีข้อความอื่นนอก JSON:
{
  "type": "expense" หรือ "income" (ค่าเริ่มต้นเป็น "expense" ยกเว้นสลิปแสดงชัดว่ารับโอนเข้า/เงินเดือน),
  "amount": ตัวเลขจำนวนเงิน (เช่น 185.50),
  "date": "YYYY-MM-DD" (แปลงปี พ.ศ. เป็น ค.ศ. เสมอ เช่น 21 พ.ย. 69 -> 2026-11-21 ถ้าไม่เห็นวันที่ให้ใช้ ${todayIso}),
  "title": "ชื่อผู้รับเงิน / ร้านค้า / รายการสั้นๆ ภาษาไทยหรืออังกฤษ",
  "bank": "ชื่อธนาคาร/แอป เช่น K PLUS, SCB, KTB, PromptPay, ใบเสร็จ",
  "category": เลือก 1 อย่างจาก ["อาหาร/เครื่องดื่ม","เดินทาง/น้ำมัน","ช้อปปิ้ง","บิล/ค่าบริการ","ลงทุน/ออม","สุขภาพ","เงินเดือน/รายได้","อื่นๆ"],
  "note": "หมายเหตุเพิ่มเติมสั้นๆ เช่น เลขอ้างอิงหรือเวลาโอน"
}`;

    const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
    let parsed: Record<string, unknown> | null = null;
    let usedModel = "";

    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    { inline_data: { mime_type: mimeType, data: cleanB64 } },
                  ],
                },
              ],
              generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
            }),
          }
        );
        if (!res.ok) continue;
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const m = text.match(/\{[\s\S]*\}/);
        if (m) {
          parsed = JSON.parse(m[0]);
          usedModel = model;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!parsed) {
      return NextResponse.json({ ok: false, error: "ไม่สามารถอ่านข้อมูลจากรูปสลิปนี้ได้ กรุณาลองรูปที่ชัดขึ้นหรือกรอกเอง" }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      model: usedModel,
      data: {
        type: parsed.type === "income" ? "income" : "expense",
        amount: Number(parsed.amount) || 0,
        date: typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : todayIso,
        title: String(parsed.title || "รายการจากสลิป"),
        bank: String(parsed.bank || "สลิปโอนเงิน"),
        category: String(parsed.category || "อื่นๆ"),
        note: String(parsed.note || ""),
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
