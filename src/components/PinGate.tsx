"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Lock, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import {
  autoLockTimes,
  formatWait,
  LOCK_NOW_EVENT,
  hasLocalPin,
  PinError,
  pinFailCount,
  pinWaitMs,
  readPinRecord,
  recordPinFail,
  resetPinFails,
  verifyLocalPin,
  wipeLocalAppData,
} from "@/lib/localPin";
import CornNectMascot from "@/components/CornNectMascot";

// ลำดับด่าน: 1) PIN ของเจ้าของเว็บ (APP_PIN บน Vercel · ถ้าตั้งไว้) → 2) PIN ของผู้ใช้ในเครื่องนี้ (ถ้าตั้งไว้) → แอป
type Phase = "checking" | "server-error" | "server-pin" | "local-pin" | "forgot" | "open";
const WIPE_PENDING_FLAG = "korn_pin_wipe_pending"; // sessionStorage

export default function PinGate({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [waitMs, setWaitMs] = useState(0);
  const [understood, setUnderstood] = useState(false);
  const [appMounted, setAppMounted] = useState(false);

  const openApp = useCallback(() => {
    setAppMounted(true);
    setPhase("open");
  }, []);

  const afterServerGate = useCallback(() => {
    setPin("");
    setError("");
    if (hasLocalPin()) {
      setWaitMs(pinWaitMs());
      if (readPinRecord() === "corrupt") setError("ข้อมูล PIN ในเครื่องนี้เสียหาย ปลดล็อกได้ทาง \"ลืม PIN\" เท่านั้น");
      setPhase("local-pin");
    } else {
      openApp();
    }
  }, [openApp]);

  const checkingRef = useRef(false);

  const checkServer = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    setPhase("checking");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    try {
      const r = await fetch("/api/auth", { cache: "no-store", signal: ctrl.signal });
      const d = await r.json();
      // ตอบไม่ครบหรือผิดรูป = ไม่รู้สถานะ → ไม่เปิดให้เข้า
      if (!r.ok || typeof d?.locked !== "boolean") throw new Error(`HTTP ${r.status}`);
      if (d.locked) {
        setPin("");
        setError("");
        setPhase("server-pin");
      } else {
        afterServerGate();
      }
    } catch {
      setPhase("server-error");
    } finally {
      clearTimeout(timer);
      checkingRef.current = false;
    }
  }, [afterServerGate]);

  useEffect(() => {
    // "ลืม PIN" ที่ยืนยันแล้วจากหน้าก่อน: ล้างตอนนี้ ก่อนแอป mount (ไม่มีโค้ดของแอปเขียนทับได้)
    try {
      if (sessionStorage.getItem(WIPE_PENDING_FLAG) === "1") {
        sessionStorage.removeItem(WIPE_PENDING_FLAG);
        wipeLocalAppData();
      }
    } catch {}
    checkServer();
  }, [checkServer]);

  // นับถอยหลังเวลาหน่วง
  useEffect(() => {
    if (phase !== "local-pin" || waitMs <= 0) return;
    const t = setInterval(() => setWaitMs(pinWaitMs()), 1000);
    return () => clearInterval(t);
  }, [phase, waitMs > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submitServerPin(code: string) {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: code }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j?.ok === true) {
        afterServerGate();
      } else {
        setError(res.status === 429 ? String(j?.error || "ใส่ผิดหลายครั้ง ถูกล็อกชั่วคราว") : "รหัส PIN ไม่ถูกต้อง ลองใหม่อีกครั้ง");
        setPin("");
      }
    } catch {
      setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitLocalPin(code: string) {
    const wait = pinWaitMs();
    if (wait > 0) {
      setWaitMs(wait);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      if (await verifyLocalPin(code)) {
        resetPinFails();
        setPin("");
        openApp();
        return;
      }
      const { fails, waitMs: w } = recordPinFail();
      setWaitMs(w);
      // เวลารอแสดงในบรรทัดนับถอยหลังด้านล่าง
      setError(w > 0 ? "PIN ไม่ถูกต้อง" : `PIN ไม่ถูกต้อง (ผิด ${fails} ครั้ง)`);
      setPin("");
    } catch (e) {
      setError(
        e instanceof PinError && e.code === "NO_CRYPTO"
          ? "เบราว์เซอร์นี้ตรวจ PIN ไม่ได้ (ต้องเปิดผ่าน https)"
          : "ตรวจ PIN ไม่สำเร็จ ลองใหม่อีกครั้ง"
      );
      setPin("");
    } finally {
      setSubmitting(false);
    }
  }

  function submit() {
    if (pin.length < 4 || submitting) return;
    if (phase === "server-pin") submitServerPin(pin);
    else if (phase === "local-pin") submitLocalPin(pin);
  }

  const keypadActive = (phase === "server-pin" || phase === "local-pin") && !submitting && !(phase === "local-pin" && waitMs > 0);

  function handleKey(digit: string) {
    if (!keypadActive || pin.length >= 6) return;
    setError((prev) => (phase === "local-pin" && readPinRecord() === "corrupt" ? prev : ""));
    setPin((prev) => prev + digit);
  }

  // คีย์บอร์ดจริง (จอคอม): ตัวเลข · Backspace · Enter
  useEffect(() => {
    if (phase !== "server-pin" && phase !== "local-pin") return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) handleKey(e.key);
      else if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
      else if (e.key === "Enter") submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function confirmForgot() {
    // ไม่ล้างตอนนี้: แอปที่ยัง mount อยู่ (ถูกล็อกซ้ำ) อาจมี fetch ค้างแล้วเขียนพอร์ตเดิมกลับ
    // → ตั้ง flag แล้วโหลดหน้าใหม่ ล้างตอนเริ่มหน้าใหม่ก่อน mount แอป (ดู useEffect ด้านบน)
    try {
      sessionStorage.setItem(WIPE_PENDING_FLAG, "1");
    } catch {
      setError("ล้างข้อมูลไม่สำเร็จ (เบราว์เซอร์บล็อกที่เก็บข้อมูล)");
      setPhase("local-pin");
      return;
    }
    setAppMounted(false);
    window.location.reload();
  }

  // ---------- ล็อกอัตโนมัติ: เฉพาะตอนแอปเปิดอยู่และตั้ง PIN ในเครื่องไว้ ----------
  const lastActiveRef = useRef(Date.now());
  const hiddenAtRef = useRef<number | null>(null);

  const relock = useCallback(() => {
    if (!hasLocalPin()) return;
    // ปลดโฟกัสช่องในแอป กันปุ่มที่กดบนหน้าล็อกไปเข้าช่องที่ถูกซ่อน (เช่น ช่อง PIN เดิมของ "ปิด PIN")
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPin("");
    setError("");
    setUnderstood(false);
    setWaitMs(pinWaitMs());
    setPhase("local-pin");
  }, []);

  useEffect(() => {
    if (phase !== "open") return;
    lastActiveRef.current = Date.now();
    // ปลดล็อกแล้วรีบสลับออกระหว่างคำนวณ PIN: นับการซ่อนนั้นด้วย
    hiddenAtRef.current = document.hidden ? Date.now() : null;

    const markActive = () => { lastActiveRef.current = Date.now(); };
    const onHide = () => {
      if (hiddenAtRef.current === null) hiddenAtRef.current = Date.now();
      // ตัวเลือก "ทันที": ล็อกตอนสลับออกเลย (ภาพย่อในตัวสลับแอปเป็นหน้าล็อก)
      if (autoLockTimes().hiddenMs === 0) relock();
    };
    const onShow = () => {
      const at = hiddenAtRef.current;
      hiddenAtRef.current = null;
      const now = Date.now();
      const t = autoLockTimes();
      // ล็อกถ้าซ่อนนานพอ หรือรวมเวลาเปิดค้างไม่ได้แตะก่อนซ่อนแล้วเกินเวลา · การกลับมาไม่นับเป็นการใช้งาน
      if ((at !== null && now - at >= t.hiddenMs) || now - lastActiveRef.current >= t.idleMs) relock();
    };
    const onVis = () => (document.hidden ? onHide() : onShow());
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) onShow(); }; // กลับมาจาก bfcache
    const tick = () => {
      if (document.hidden) return;
      if (Date.now() - lastActiveRef.current >= autoLockTimes().idleMs) relock();
    };

    const activity = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    activity.forEach((ev) => window.addEventListener(ev, markActive, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener(LOCK_NOW_EVENT, relock);
    const timer = setInterval(tick, 15_000);
    return () => {
      activity.forEach((ev) => window.removeEventListener(ev, markActive, { capture: true }));
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener(LOCK_NOW_EVENT, relock);
      clearInterval(timer);
    };
  }, [phase, relock]);

  function renderGate(): React.ReactNode {
  const shell = (inner: React.ReactNode) => (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <div className="w-full max-w-xs rounded-2xl p-6 border text-center space-y-5 shadow-xl" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        {inner}
      </div>
    </div>
  );

  if (phase === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--bg)", color: "var(--ink)" }}>
        <div className="w-full max-w-xs rounded-3xl p-6 border text-center space-y-3 shadow-lg" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <img src="/logo-h-light.svg" alt="KORNECTZ Invest" className="h-6 w-auto mx-auto" />
          <CornNectMascot variant="cob" mood="working" size={84} className="mx-auto" />
          <div className="flex items-center justify-center gap-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ color: "var(--teal)" }} />
            <span>กำลังเชื่อมต่อระบบ KORNECTZ · น้องคอร์นนี่พร้อมดูแล...</span>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "server-error") {
    return shell(
      <>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold">ตรวจสิทธิ์เข้าใช้งานไม่ได้</h1>
          <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่</p>
        </div>
        <button
          type="button"
          onClick={checkServer}
          className="w-full h-11 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5"
          style={{ background: "var(--teal)", color: "var(--on-teal)" }}
        >
          <RefreshCw className="h-4 w-4" /> ลองใหม่
        </button>
      </>
    );
  }

  if (phase === "forgot") {
    return shell(
      <>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "var(--neg-soft)", color: "var(--neg)" }}>
          <Trash2 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold">ลืม PIN</h1>
          <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>ปลดล็อกได้ทางเดียวคือล้างข้อมูลของแอปในเครื่องนี้</p>
        </div>
        <div className="text-left text-xs space-y-2 p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
          <div className="font-bold" style={{ color: "var(--neg)" }}>สิ่งที่จะถูกลบจากเครื่องนี้</div>
          <ul className="list-disc pl-4 space-y-1" style={{ color: "var(--ink)" }}>
            <li>ข้อมูลการเงินทั้งหมด: พอร์ตหุ้น รายรับรายจ่าย ทรัพย์สิน/หนี้ ราคาของ</li>
            <li>Gemini API Key · URL และ Secret ของชีต · รหัสเจ้าของ</li>
            <li>PIN ของเครื่องนี้</li>
          </ul>
          <div style={{ color: "var(--muted)" }}>
            ข้อมูลใน Google Sheet ของคุณไม่ถูกลบ · หลังล้าง ให้ใส่ URL และ Secret ชีตเดิมในหน้าตั้งค่า แอปจะดึงข้อมูลกลับจากชีต แล้วตั้ง PIN ใหม่ได้
          </div>
          <div className="font-semibold" style={{ color: "var(--neg)" }}>ข้อมูลที่ยังไม่เคยกด &quot;บันทึก Sheet&quot; จะหายถาวร</div>
        </div>
        <label className="flex items-start gap-2 text-left text-xs cursor-pointer">
          <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5" />
          <span>เข้าใจแล้ว และจำ URL กับ Secret ของชีตได้</span>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setUnderstood(false); setError(""); setWaitMs(pinWaitMs()); setPhase("local-pin"); }}
            className="flex-1 h-11 rounded-xl border text-sm font-semibold"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={!understood}
            onClick={confirmForgot}
            className="flex-1 h-11 rounded-xl text-sm font-bold disabled:opacity-40"
            style={{ background: "var(--neg)", color: "#fff" }}
          >
            ล้างข้อมูลในเครื่อง
          </button>
        </div>
      </>
    );
  }

  const isLocal = phase === "local-pin";
  const waiting = isLocal && waitMs > 0;

  return shell(
    <>
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "var(--teal-soft)", color: "var(--teal)" }}>
        <Lock className="h-6 w-6" />
      </div>
      <div>
        <h1 className="text-lg font-bold">KORNECTZ Invest</h1>
        <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
          {isLocal ? "ใส่ PIN ของเครื่องนี้เพื่อเข้าใช้งาน" : "ใส่ PIN ของเว็บ (เจ้าของเว็บตั้งไว้)"}
        </p>
      </div>

      {/* PIN Dots */}
      <div className="flex justify-center gap-2.5 py-1" aria-label={`ใส่แล้ว ${pin.length} หลัก`}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-3 w-3 rounded-full transition-all"
            style={{
              background: i < pin.length ? "var(--teal)" : "var(--surface-2)",
              border: "1px solid var(--border)",
            }}
          />
        ))}
      </div>

      {error && <p className="text-xs font-semibold" style={{ color: "var(--neg)" }}>{error}</p>}
      {waiting && (
        <p className="text-xs font-semibold" style={{ color: "var(--amber)" }} aria-live="polite">
          ใส่ผิด {pinFailCount()} ครั้ง · ลองใหม่ได้ใน {formatWait(waitMs)}
        </p>
      )}

      {/* Touch Keypad */}
      <div className="grid grid-cols-3 gap-2.5 text-base font-bold">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
          <button
            key={n}
            type="button"
            disabled={!keypadActive}
            onClick={() => handleKey(n)}
            className="h-12 rounded-xl border transition active:scale-95 disabled:opacity-40"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPin((p) => p.slice(0, -1))}
          className="h-12 rounded-xl border text-xs font-semibold"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--muted)" }}
        >
          ลบ
        </button>
        <button
          type="button"
          disabled={!keypadActive}
          onClick={() => handleKey("0")}
          className="h-12 rounded-xl border transition active:scale-95 disabled:opacity-40"
          style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
        >
          0
        </button>
        <button
          type="button"
          disabled={!keypadActive || pin.length < 4}
          onClick={submit}
          className="h-12 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40"
          style={{ background: "var(--teal)", color: "var(--on-teal)" }}
        >
          {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} ตกลง
        </button>
      </div>

      {isLocal && (
        <button
          type="button"
          onClick={() => { setPin(""); setUnderstood(false); setPhase("forgot"); }}
          className="text-xs underline"
          style={{ color: "var(--muted)" }}
        >
          ลืม PIN
        </button>
      )}
    </>
  );
  }

  // แอปถูก mount ครั้งเดียวหลังปลดล็อกครั้งแรก · ล็อกซ้ำแล้วซ่อนไว้ ไม่ unmount (สิ่งที่พิมพ์ค้างไม่หาย)
  return (
    <>
      {phase !== "open" && renderGate()}
      <div style={{ display: phase === "open" ? "contents" : "none" }} aria-hidden={phase !== "open"}>
        {appMounted && children}
      </div>
    </>
  );
}
