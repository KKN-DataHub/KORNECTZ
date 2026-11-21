import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "korn_invest_auth";

export async function GET(req: NextRequest) {
  const expectedPin = (process.env.APP_PIN || "").trim();
  if (!expectedPin) {
    return NextResponse.json({ locked: false, pinConfigured: false });
  }
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const unlocked = token === `ok_${expectedPin.length}`;
  return NextResponse.json({ locked: !unlocked, pinConfigured: true });
}

export async function POST(req: NextRequest) {
  const expectedPin = (process.env.APP_PIN || "").trim();
  if (!expectedPin) {
    return NextResponse.json({ ok: true, locked: false });
  }
  const body = await req.json().catch(() => ({}));
  const pin = String(body.pin || "").trim();

  if (pin !== expectedPin) {
    return NextResponse.json({ ok: false, error: "รหัส PIN ไม่ถูกต้อง" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, locked: false });
  res.cookies.set(COOKIE_NAME, `ok_${expectedPin.length}`, {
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
