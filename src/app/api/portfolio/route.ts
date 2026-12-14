import { NextRequest, NextResponse } from "next/server";
import { INITIAL_HOLDINGS, INITIAL_WATCHLIST } from "@/lib/defaultData";
import { checkOwner, isValidSheetUrl, LOCKED_MESSAGE } from "@/lib/security";

// ชนิดข้อมูลที่ซิงก์กับ Google Sheet (รองรับ Code.gs schema 2 เดิมอัตโนมัติ ไม่ต้องอัปเดตสคริปต์ใหม่)
const SYNC_KEYS = ["holdings", "watchlist", "ledger", "hub", "goods", "multiAssets", "goalsBills"] as const;

type Target = { url: string; secret: string; source: "user-sheet" | "owner-sheet" } | { error: string; status: number };

function resolveTarget(req: NextRequest): Target {
  const customUrl = (req.headers.get("x-user-sheet-url") || "").trim();
  const customSecret = (req.headers.get("x-user-sheet-secret") || "").trim();
  if (customUrl) {
    if (!isValidSheetUrl(customUrl)) {
      return { error: "URL ต้องเป็น https://script.google.com/macros/s/.../exec เท่านั้น", status: 400 };
    }
    return { url: customUrl, secret: customSecret, source: "user-sheet" };
  }
  const owner = checkOwner(req);
  if (owner.locked) return { error: LOCKED_MESSAGE, status: 429 };
  const ownerUrl = (process.env.WEALTH_SYNC_URL || "").trim();
  if (owner.isOwner && ownerUrl) {
    return { url: ownerUrl, secret: (process.env.WEALTH_API_SECRET || "").trim(), source: "owner-sheet" };
  }
  return { error: "กรุณาเชื่อม Google Sheet (Apps Script URL) ของคุณเองก่อน", status: 401 };
}

async function callSheet(url: string, body: Record<string, unknown>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "follow",
  });
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try { json = JSON.parse(text); } catch { json = null; }
  return { httpOk: res.ok, json };
}

export async function GET(req: NextRequest) {
  const t = resolveTarget(req);
  if ("error" in t) {
    return NextResponse.json({ ok: false, requireConnect: t.status === 401, error: t.error }, { status: t.status });
  }
  try {
    const { json } = await callSheet(t.url, { action: "get", secret: t.secret });
    if (!json || json.ok === false) {
      return NextResponse.json({ ok: false, source: t.source, error: String(json?.error || "ชีตตอบกลับไม่ถูกต้อง") }, { status: 502 });
    }
    const state = (json.state && typeof json.state === "object" ? json.state : json) as Record<string, unknown>;
    const out: Record<string, unknown> = { ok: true, source: t.source, updatedAt: state.updatedAt || null };
    for (const k of SYNC_KEYS) out[k] = state[k] ?? null;
    if (!Array.isArray(out.holdings)) out.holdings = INITIAL_HOLDINGS;
    if (!Array.isArray(out.watchlist) || (out.watchlist as unknown[]).length === 0) out.watchlist = INITIAL_WATCHLIST;
    return NextResponse.json(out);
  } catch {
    return NextResponse.json({ ok: false, source: t.source, error: "เชื่อมต่อชีตไม่สำเร็จ" }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  const t = resolveTarget(req);
  if ("error" in t) {
    return NextResponse.json({ ok: false, requireConnect: t.status === 401, error: t.error }, { status: t.status });
  }
  try {
    const payload = await req.json().catch(() => ({}));
    const state: Record<string, unknown> = { updatedAt: new Date().toISOString(), schema: 2 };
    for (const k of SYNC_KEYS) if (payload[k] !== undefined) state[k] = payload[k];
    // ส่ง holdings/watchlist ชั้นบนซ้ำด้วย เผื่อชีตยังเป็น Code.gs รุ่นเก่าที่อ่านแค่ชั้นบน (Code.gs ใหม่ใช้ state และไม่สนชั้นบน)
    const legacy: Record<string, unknown> = {};
    if (Array.isArray(payload.holdings)) legacy.holdings = payload.holdings;
    if (Array.isArray(payload.watchlist)) legacy.watchlist = payload.watchlist;
    const { json } = await callSheet(t.url, { action: "save", secret: t.secret, state, ...legacy, force: payload.force === true });
    if (!json) return NextResponse.json({ ok: false, error: "ชีตตอบกลับไม่ถูกต้อง" }, { status: 502 });
    return NextResponse.json({ ok: json.ok === true, error: json.error || null, savedAt: json.savedAt || null }, { status: json.ok === true ? 200 : 409 });
  } catch {
    return NextResponse.json({ ok: false, error: "เชื่อมต่อชีตไม่สำเร็จ" }, { status: 502 });
  }
}
