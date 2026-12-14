import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";

// เทียบสตริงแบบเวลาคงที่ กันการเดาจากเวลาตอบ
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length || ab.length === 0) return false;
  return timingSafeEqual(ab, bb);
}

export function clientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for") || "";
  return xff.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

// นับครั้งที่ใส่รหัสผิดต่อ IP (นับในหน่วยความจำของแต่ละ instance)
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, { count: number; first: number; lockedUntil: number }>();

export function isLocked(ip: string): boolean {
  const f = fails.get(ip);
  return Boolean(f && f.lockedUntil > Date.now());
}

export function recordFail(ip: string): void {
  const now = Date.now();
  const f = fails.get(ip);
  if (!f || now - f.first > FAIL_WINDOW_MS) {
    fails.set(ip, { count: 1, first: now, lockedUntil: 0 });
    return;
  }
  f.count += 1;
  if (f.count >= MAX_FAILS) f.lockedUntil = now + FAIL_WINDOW_MS;
  if (fails.size > 5000) {
    for (const [k, v] of fails) if (now - v.first > FAIL_WINDOW_MS && v.lockedUntil < now) fails.delete(k);
  }
}

export function clearFails(ip: string): void {
  fails.delete(ip);
}

export type OwnerCheck = { isOwner: boolean; locked: boolean; provided: boolean };

// ตรวจรหัสเจ้าของจาก header หรือค่าที่ส่งมา · ใส่ผิดถูกนับ · ครบ 5 ครั้งใน 15 นาที ล็อก 15 นาที
export function checkOwner(req: NextRequest, providedRaw?: string | null): OwnerCheck {
  const provided = (providedRaw ?? req.headers.get("x-owner-secret") ?? "").trim();
  if (!provided) return { isOwner: false, locked: false, provided: false };
  const ip = clientIp(req);
  if (isLocked(ip)) return { isOwner: false, locked: true, provided: true };
  const expected = (process.env.WEALTH_API_SECRET || "").trim();
  const ok = Boolean(expected) && safeEqual(provided, expected);
  if (ok) clearFails(ip);
  else recordFail(ip);
  return { isOwner: ok, locked: false, provided: true };
}

export const LOCKED_MESSAGE = "ใส่รหัสผิดหลายครั้ง ระบบล็อกไว้ 15 นาที";

const SHEET_URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/;

export function isValidSheetUrl(url: string): boolean {
  return SHEET_URL_RE.test(url.trim());
}

// ค่าคุกกี้ปลดล็อก PIN · เดาไม่ได้ถ้าไม่รู้ PIN และ salt
export function pinToken(pin: string): string {
  const salt = (process.env.AUTH_SALT || process.env.WEALTH_API_SECRET || "kornectz-invest").trim();
  return createHmac("sha256", salt).update(`pin:${pin}`).digest("hex");
}
