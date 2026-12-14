import { NextRequest, NextResponse } from "next/server";
import { clearFails, clientIp, isLocked, LOCKED_MESSAGE, pinToken, recordFail, safeEqual } from "@/lib/security";

const COOKIE_NAME = "korn_invest_auth";

export async function GET(req: NextRequest) {
  const expectedPin = (process.env.APP_PIN || "").trim();
  if (!expectedPin) {
    return NextResponse.json({ locked: false, pinConfigured: false });
  }
  const token = req.cookies.get(COOKIE_NAME)?.value || "";
  const unlocked = safeEqual(token, pinToken(expectedPin));
  return NextResponse.json({ locked: !unlocked, pinConfigured: true });
}

export async function POST(req: NextRequest) {
  const expectedPin = (process.env.APP_PIN || "").trim();
  if (!expectedPin) {
    return NextResponse.json({ ok: true, locked: false });
  }
  const ip = clientIp(req);
  if (isLocked(ip)) {
    return NextResponse.json({ ok: false, error: LOCKED_MESSAGE }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const pin = String(body.pin || "").trim();

  if (!safeEqual(pin, expectedPin)) {
    recordFail(ip);
    return NextResponse.json({ ok: false, error: "รหัส PIN ไม่ถูกต้อง" }, { status: 401 });
  }
  clearFails(ip);

  const res = NextResponse.json({ ok: true, locked: false });
  res.cookies.set(COOKIE_NAME, pinToken(expectedPin), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, locked: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
