import { NextRequest, NextResponse } from "next/server";
import { INITIAL_HOLDINGS, INITIAL_WATCHLIST } from "@/lib/defaultData";

export async function GET(req: NextRequest) {
  const customSyncUrl = (req.headers.get("x-user-sheet-url") || "").trim();
  const ownerSecret = (req.headers.get("x-owner-secret") || "").trim();
  const expectedSecret = (process.env.WEALTH_API_SECRET || "").trim();
  const isOwner = Boolean(expectedSecret && ownerSecret && ownerSecret === expectedSecret);

  const syncUrl = customSyncUrl || (isOwner ? (process.env.WEALTH_SYNC_URL || "").trim() : "");
  if (!syncUrl) {
    return NextResponse.json({
      source: "local-default",
      holdings: INITIAL_HOLDINGS,
      watchlist: INITIAL_WATCHLIST,
      updatedAt: new Date().toISOString(),
    });
  }

  try {
    const res = await fetch(`${syncUrl}?action=getPortfolio`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return NextResponse.json({
      source: customSyncUrl ? "user-sheet" : "owner-sheet",
      holdings: Array.isArray(data.holdings) && data.holdings.length > 0 ? data.holdings : INITIAL_HOLDINGS,
      watchlist: Array.isArray(data.watchlist) && data.watchlist.length > 0 ? data.watchlist : INITIAL_WATCHLIST,
      updatedAt: data.updatedAt || new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({
      source: "fallback-error",
      error: String(err),
      holdings: INITIAL_HOLDINGS,
      watchlist: INITIAL_WATCHLIST,
    });
  }
}

export async function POST(req: NextRequest) {
  const customSyncUrl = (req.headers.get("x-user-sheet-url") || "").trim();
  const customSheetSecret = (req.headers.get("x-user-sheet-secret") || "").trim();
  const ownerSecretHeader = (req.headers.get("x-owner-secret") || "").trim();
  const expectedOwnerSecret = (process.env.WEALTH_API_SECRET || "").trim();
  const isOwner = Boolean(expectedOwnerSecret && ownerSecretHeader && ownerSecretHeader === expectedOwnerSecret);

  const targetUrl = customSyncUrl || (isOwner ? (process.env.WEALTH_SYNC_URL || "").trim() : "");
  const targetSecret = customSyncUrl ? customSheetSecret : expectedOwnerSecret;

  if (!targetUrl) {
    return NextResponse.json(
      {
        ok: false,
        requireConnect: true,
        error: "กรุณาเชื่อม Google Sheet (Apps Script URL) ของคุณเองก่อนบันทึกข้อมูลขึ้น Cloud",
      },
      { status: 401 }
    );
  }

  try {
    const payload = await req.json();
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, secret: targetSecret }),
    });
    const text = await res.text();
    return NextResponse.json({ ok: res.ok, response: text.slice(0, 300) });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
