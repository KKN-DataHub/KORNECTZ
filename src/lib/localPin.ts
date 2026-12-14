// PIN ของผู้ใช้แต่ละคน เก็บในเครื่องนี้เท่านั้น (localStorage)
// - เก็บแฮช PBKDF2-SHA256 + salt สุ่ม ไม่เก็บตัวเลข PIN
// - กันคนที่หยิบเครื่องไปเปิดแอป ไม่ได้เข้ารหัสข้อมูลในเครื่อง (ความลับจริงคือ URL + secret ชีต)
// - ใส่ผิดหลายครั้งหน่วงเวลาเพิ่มขึ้น (ตัวนับอยู่ในเครื่องเดียวกัน)
import { DAY_THEME_KEY } from "@/lib/themes";

export const LOCAL_PIN_KEY = "korn_local_pin_v1";
export const LOCAL_PIN_GUARD_KEY = "korn_local_pin_guard_v1";
/** sessionStorage: ตั้งหลังกด "ลืม PIN" ให้หน้าแอปเปิดหน้าตั้งค่าเพื่อผูกชีตใหม่และดึงข้อมูลกลับ */
export const PIN_RESET_FLAG = "korn_pin_reset_restore";
const HOLDINGS_KEY = "korn_prod_holdings_v7";

const ITERATIONS = 600_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;
const FREE_TRIES = 3; // ผิดได้ 3 ครั้งก่อนเริ่มหน่วง
const BASE_DELAY_MS = 30_000;
const MAX_DELAY_MS = 15 * 60_000;

type PinRecord = { v: 1; alg: "PBKDF2-SHA256"; iter: number; salt: string; hash: string; setAt: string };
type Guard = { fails: number; until: number };

export class PinError extends Error {
  constructor(public code: "NO_CRYPTO" | "BAD_FORMAT" | "STORAGE") {
    super(code);
  }
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function b64ToBytes(s: string): Uint8Array<ArrayBuffer> | null {
  try {
    const bin = atob(s);
    const out = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function subtle(): SubtleCrypto {
  const s = typeof crypto !== "undefined" ? crypto.subtle : undefined;
  if (!s) throw new PinError("NO_CRYPTO"); // ต้องเปิดผ่าน https หรือ localhost
  return s;
}

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const s = subtle();
  const key = await s.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await s.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, HASH_BITS);
  return new Uint8Array(bits);
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** "none" = ยังไม่ตั้ง · "corrupt" = มีค่าแต่อ่านไม่ได้ (ถือว่าล็อก ปลดได้ทาง "ลืม PIN" เท่านั้น) */
export function readPinRecord(): PinRecord | "none" | "corrupt" {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(LOCAL_PIN_KEY);
  } catch {
    // เบราว์เซอร์บล็อก localStorage: ตั้ง PIN ไม่ได้อยู่แล้ว และไม่มีข้อมูลในเครื่องให้ป้องกัน → ถือว่าไม่มี PIN
    return "none";
  }
  if (raw === null) return "none";
  try {
    const r = JSON.parse(raw) as Partial<PinRecord>;
    const salt = typeof r.salt === "string" ? b64ToBytes(r.salt) : null;
    const hash = typeof r.hash === "string" ? b64ToBytes(r.hash) : null;
    const iterOk = Number.isInteger(r.iter) && (r.iter as number) >= 100_000 && (r.iter as number) <= 5_000_000;
    if (r.v !== 1 || r.alg !== "PBKDF2-SHA256" || !iterOk || !salt || salt.length < SALT_BYTES || !hash || hash.length !== HASH_BITS / 8) {
      return "corrupt";
    }
    return r as PinRecord;
  } catch {
    return "corrupt";
  }
}

export function hasLocalPin(): boolean {
  return readPinRecord() !== "none";
}

export async function setLocalPin(pin: string): Promise<void> {
  if (!isValidPinFormat(pin)) throw new PinError("BAD_FORMAT");
  const salt = new Uint8Array(new ArrayBuffer(SALT_BYTES));
  crypto.getRandomValues(salt);
  const hash = await derive(pin, salt, ITERATIONS);
  const rec: PinRecord = { v: 1, alg: "PBKDF2-SHA256", iter: ITERATIONS, salt: bytesToB64(salt), hash: bytesToB64(hash), setAt: new Date().toISOString() };
  try {
    localStorage.setItem(LOCAL_PIN_KEY, JSON.stringify(rec));
    localStorage.removeItem(LOCAL_PIN_GUARD_KEY);
  } catch {
    throw new PinError("STORAGE");
  }
}

/** true เมื่อ PIN ตรง · ไม่นับครั้งผิดเอง (ผู้เรียกใช้ recordPinFail/resetPinFails) */
export async function verifyLocalPin(pin: string): Promise<boolean> {
  const rec = readPinRecord();
  if (rec === "none" || rec === "corrupt") return false;
  if (!isValidPinFormat(pin)) return false;
  const salt = b64ToBytes(rec.salt);
  const expected = b64ToBytes(rec.hash);
  if (!salt || !expected) return false;
  const got = await derive(pin, salt, rec.iter);
  return sameBytes(got, expected);
}

export function clearLocalPin(): void {
  try {
    localStorage.removeItem(LOCAL_PIN_KEY);
    localStorage.removeItem(LOCAL_PIN_GUARD_KEY);
  } catch {}
}

// ---------- ตัวหน่วงเมื่อใส่ผิด ----------
function readGuard(): Guard {
  try {
    const g = JSON.parse(localStorage.getItem(LOCAL_PIN_GUARD_KEY) || "null") as Partial<Guard> | null;
    const fails = Number(g?.fails);
    const until = Number(g?.until);
    return { fails: Number.isFinite(fails) && fails > 0 ? Math.floor(fails) : 0, until: Number.isFinite(until) ? until : 0 };
  } catch {
    return { fails: 0, until: 0 };
  }
}

export function delayForFails(fails: number): number {
  if (fails < FREE_TRIES) return 0;
  return Math.min(BASE_DELAY_MS * 2 ** (fails - FREE_TRIES), MAX_DELAY_MS);
}

/** เวลาที่ต้องรอก่อนลองใหม่ (มิลลิวินาที) · ตัดไม่เกินค่าสูงสุด กันนาฬิกาเครื่องถูกตั้งย้อน */
export function pinWaitMs(): number {
  const { until } = readGuard();
  return Math.max(0, Math.min(until - Date.now(), MAX_DELAY_MS));
}

export function pinFailCount(): number {
  return readGuard().fails;
}

export function recordPinFail(): { fails: number; waitMs: number } {
  const g = readGuard();
  const fails = g.fails + 1;
  const waitMs = delayForFails(fails);
  try {
    localStorage.setItem(LOCAL_PIN_GUARD_KEY, JSON.stringify({ fails, until: Date.now() + waitMs }));
  } catch {}
  return { fails, waitMs };
}

export function resetPinFails(): void {
  try {
    localStorage.removeItem(LOCAL_PIN_GUARD_KEY);
  } catch {}
}

/**
 * "ลืม PIN": ล้างข้อมูลของแอปในเครื่องนี้ทั้งหมด (ข้อมูลการเงิน คีย์ URL/secret ชีต รหัสเจ้าของ PIN)
 * เก็บไว้แค่ธีมสี · ตั้งพอร์ตเป็นค่าว่าง (กันหุ้นตัวอย่างไปทับชีตถ้ากด "บันทึก Sheet" ก่อนดึงกลับ)
 */
export function wipeLocalAppData(): number {
  const keep = new Set([DAY_THEME_KEY]);
  const doomed: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("korn_") && !keep.has(k)) doomed.push(k);
  }
  doomed.forEach((k) => localStorage.removeItem(k));
  localStorage.setItem(HOLDINGS_KEY, "[]");
  try {
    sessionStorage.setItem(PIN_RESET_FLAG, "1");
  } catch {}
  return doomed.length;
}

// ---------- ล็อกอัตโนมัติ (ใช้เมื่อตั้ง PIN ในเครื่องไว้) ----------
export const LOCAL_PIN_AUTOLOCK_KEY = "korn_local_pin_autolock_v1";
/** "0" = ล็อกทันทีที่สลับออกจากแอป · ตัวเลขอื่น = นาทีที่ไม่ได้ใช้หรือสลับออกไป */
export const AUTOLOCK_OPTIONS = [
  { value: "0", label: "ทันทีที่สลับออกจากแอป" },
  { value: "1", label: "1 นาที" },
  { value: "5", label: "5 นาที" },
  { value: "15", label: "15 นาที" },
] as const;
export type AutoLockValue = (typeof AUTOLOCK_OPTIONS)[number]["value"];
const DEFAULT_AUTOLOCK: AutoLockValue = "5";
/** event ของ window: ปุ่ม "ล็อกตอนนี้" ในหน้าตั้งค่าสั่ง PinGate ล็อกทันที */
export const LOCK_NOW_EVENT = "korn-lock-now";

export function getAutoLock(): AutoLockValue {
  try {
    const v = localStorage.getItem(LOCAL_PIN_AUTOLOCK_KEY);
    if (AUTOLOCK_OPTIONS.some((o) => o.value === v)) return v as AutoLockValue;
  } catch {}
  return DEFAULT_AUTOLOCK;
}

export function setAutoLock(v: AutoLockValue): void {
  try {
    localStorage.setItem(LOCAL_PIN_AUTOLOCK_KEY, v);
  } catch {}
}

/** hiddenMs = สลับออกไปนานเท่านี้แล้วล็อก · idleMs = เปิดค้างไม่ได้แตะนานเท่านี้แล้วล็อก */
export function autoLockTimes(): { hiddenMs: number; idleMs: number } {
  const v = getAutoLock();
  if (v === "0") return { hiddenMs: 0, idleMs: 5 * 60_000 };
  const ms = Number(v) * 60_000;
  return { hiddenMs: ms, idleMs: ms };
}

export function formatWait(ms: number): string {
  const s = Math.ceil(ms / 1000);
  if (s < 60) return `${s} วินาที`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} นาที ${r} วินาที` : `${m} นาที`;
}
