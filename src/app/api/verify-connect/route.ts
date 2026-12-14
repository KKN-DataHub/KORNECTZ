import { NextRequest, NextResponse } from "next/server";
import { checkOwner, isValidSheetUrl, LOCKED_MESSAGE } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const ownerSecret = String(body.ownerSecret || "").trim();
    const userGeminiKey = String(body.userGeminiKey || "").trim();
    const userSheetUrl = String(body.userSheetUrl || "").trim();
    const userSheetSecret = String(body.userSheetSecret || "").trim();

    const serverGemini = (process.env.GEMINI_API_KEY || "").trim();
    const serverSheet = (process.env.WEALTH_SYNC_URL || "").trim();

    let ownerStatus: "none" | "valid" | "invalid" = "none";
    if (ownerSecret) {
      const owner = checkOwner(req, ownerSecret);
      if (owner.locked) return NextResponse.json({ ok: false, error: LOCKED_MESSAGE }, { status: 429 });
      ownerStatus = owner.isOwner ? "valid" : "invalid";
    }

    let geminiStatus: "none" | "valid" | "invalid" = "none";
    let geminiError = "";
    if (userGeminiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(userGeminiKey)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          geminiStatus = "valid";
        } else {
          geminiStatus = "invalid";
          geminiError = `HTTP ${res.status}`;
        }
      } catch (e) {
        geminiStatus = "invalid";
        geminiError = String(e);
      }
    }

    let sheetStatus: "none" | "valid" | "invalid" = "none";
    let sheetError = "";
    if (userSheetUrl) {
      if (!isValidSheetUrl(userSheetUrl)) {
        sheetStatus = "invalid";
        sheetError = "รูปแบบ URL ไม่ถูกต้อง (ต้องเป็น https://script.google.com/macros/s/.../exec)";
      } else {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        try {
          const sRes = await fetch(userSheetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "get", secret: userSheetSecret }),
            cache: "no-store",
            redirect: "follow",
            signal: ctrl.signal,
          });
          const text = await sRes.text();
          let sJson: Record<string, unknown> | null = null;
          try { sJson = JSON.parse(text); } catch { sJson = null; }
          if (sRes.ok && sJson && sJson.ok !== false) {
            sheetStatus = "valid";
          } else {
            sheetStatus = "invalid";
            sheetError = String(sJson?.error || `ชีตตอบกลับผิดพลาด (HTTP ${sRes.status}) — ตรวจสอบ API_SECRET และการ Deploy เป็น Anyone`);
          }
        } catch (e) {
          sheetStatus = "invalid";
          sheetError = e instanceof Error && e.name === "AbortError"
            ? "เชื่อมต่อ Google Sheet หมดเวลา (Timeout)"
            : "ไม่สามารถเชื่อมต่อ Google Sheet URL นี้ได้";
        } finally {
          clearTimeout(timer);
        }
      }
    }

    const aiConnected =
      geminiStatus === "valid" || (ownerStatus === "valid" && Boolean(serverGemini));
    const sheetConnected =
      sheetStatus === "valid" || (ownerStatus === "valid" && Boolean(serverSheet));

    return NextResponse.json({
      ok: true,
      ownerStatus,
      geminiStatus,
      geminiError,
      sheetStatus,
      sheetError,
      hasServerGemini: ownerStatus === "valid" ? Boolean(serverGemini) : false,
      hasServerSheet: ownerStatus === "valid" ? Boolean(serverSheet) : false,
      aiConnected,
      sheetConnected,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
