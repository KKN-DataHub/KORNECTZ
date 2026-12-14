"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, Lock, RefreshCw } from "lucide-react";
import {
  AUTOLOCK_OPTIONS,
  AutoLockValue,
  getAutoLock,
  LOCK_NOW_EVENT,
  setAutoLock,
  clearLocalPin,
  formatWait,
  hasLocalPin,
  isValidPinFormat,
  PinError,
  pinWaitMs,
  recordPinFail,
  resetPinFails,
  setLocalPin,
  verifyLocalPin,
} from "@/lib/localPin";

type Mode = "idle" | "set" | "change" | "disable";

// ส่วน "PIN ของเครื่องนี้" ในหน้าตั้งค่า · ตั้งได้หลังผูกชีตแล้ว (ลืม PIN ต้องดึงข้อมูลกลับจากชีต)
export default function LocalPinSettings({
  sheetBound,
  notify,
}: {
  sheetBound: boolean;
  notify: (msg: string, tone?: "pos" | "amber" | "info") => void;
}) {
  const [hasPin, setHasPin] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [autoLock, setAutoLockState] = useState<AutoLockValue>("5");

  useEffect(() => {
    setHasPin(hasLocalPin());
    setAutoLockState(getAutoLock());
  }, []);

  function reset(nextMode: Mode = "idle") {
    setMode(nextMode);
    setOldPin("");
    setNewPin("");
    setConfirmPin("");
    setErr("");
  }

  function cryptoMsg(e: unknown) {
    if (e instanceof PinError && e.code === "NO_CRYPTO") return "เบราว์เซอร์นี้ใช้ PIN ไม่ได้ (ต้องเปิดผ่าน https)";
    if (e instanceof PinError && e.code === "STORAGE") return "บันทึกในเครื่องไม่ได้ (พื้นที่เต็มหรือโหมดส่วนตัว)";
    return "ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง";
  }

  // ตรวจ PIN เดิม ใช้ตัวหน่วงเดียวกับหน้าล็อก
  async function checkOld(): Promise<boolean> {
    const wait = pinWaitMs();
    if (wait > 0) {
      setErr(`ใส่ PIN ผิดหลายครั้ง · รอ ${formatWait(wait)} ก่อนลองใหม่`);
      return false;
    }
    if (await verifyLocalPin(oldPin)) {
      resetPinFails();
      return true;
    }
    const { fails, waitMs } = recordPinFail();
    setErr(`PIN เดิมไม่ถูกต้อง (ผิด ${fails} ครั้ง)${waitMs > 0 ? ` · รอ ${formatWait(waitMs)}` : ""}`);
    setOldPin("");
    return false;
  }

  function checkNew(): boolean {
    if (!isValidPinFormat(newPin)) {
      setErr("PIN ใหม่ต้องเป็นตัวเลข 4–6 หลัก");
      return false;
    }
    if (newPin !== confirmPin) {
      setErr("PIN ใหม่สองช่องไม่ตรงกัน");
      return false;
    }
    return true;
  }

  async function handleSubmit() {
    if (busy) return;
    setErr("");
    setBusy(true);
    try {
      if (mode === "set") {
        if (!checkNew()) return;
        await setLocalPin(newPin);
        setHasPin(true);
        reset();
        notify("ตั้ง PIN ของเครื่องนี้แล้ว · ถาม PIN ตอนเปิดแอป และล็อกเองตามเวลาที่ตั้ง (เริ่มต้น 5 นาที)", "pos");
      } else if (mode === "change") {
        if (!checkNew()) return;
        if (!(await checkOld())) return;
        await setLocalPin(newPin);
        reset();
        notify("เปลี่ยน PIN ของเครื่องนี้แล้ว", "pos");
      } else if (mode === "disable") {
        if (!(await checkOld())) return;
        clearLocalPin();
        setHasPin(false);
        reset();
        notify("ปิด PIN ของเครื่องนี้แล้ว · เปิดแอปได้โดยไม่ต้องใส่รหัส", "amber");
      }
    } catch (e) {
      setErr(cryptoMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const pinInput = (value: string, onChange: (v: string) => void, placeholder: string, autoFocus = false) => (
    <input
      type="password"
      inputMode="numeric"
      autoComplete="off"
      maxLength={6}
      autoFocus={autoFocus}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-xl border font-mono tracking-widest"
      style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
    />
  );

  const btn = "px-3 py-1.5 rounded-xl font-semibold border flex items-center gap-1.5";
  const btnStyle = { borderColor: "var(--border)", background: "var(--surface-2)" };

  return (
    <div className="space-y-1.5 text-xs pt-2 border-t" style={{ borderColor: "var(--border)" }}>
      <label className="block font-bold">3. PIN ล็อกแอปบนเครื่องนี้ (4–6 หลัก)</label>
      <p style={{ color: "var(--muted)" }}>
        เก็บเฉพาะในเครื่องนี้ในรูปแฮช (ไม่เก็บตัวเลข PIN) · ตั้งแยกทีละเครื่อง · กันคนที่หยิบเครื่องไปเปิดแอป แต่ไม่ได้เข้ารหัสข้อมูลในเครื่อง ·
        ถาม PIN ตอนเปิดหรือโหลดแอปใหม่ และล็อกเองตามเวลาที่เลือกด้านล่าง · ลืม PIN = ล้างข้อมูลในเครื่องแล้วผูกชีตเดิมเพื่อดึงข้อมูลกลับ ·
        <strong> อย่าใช้ PIN เดียวกับบัตร ATM หรือแอปธนาคาร</strong> · ก่อนตั้ง PIN ควรกด &quot;บันทึก Sheet&quot; ให้สำเร็จอย่างน้อย 1 ครั้ง
      </p>

      {hasPin ? (
        <div className="font-semibold flex items-center gap-1.5" style={{ color: "var(--pos)" }}>
          <Lock className="w-3.5 h-3.5" /> เปิดใช้ PIN บนเครื่องนี้อยู่
        </div>
      ) : !sheetBound ? (
        <div className="p-2.5 rounded-xl" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
          ผูก Google Sheet ของคุณก่อน (ใส่ URL และ Secret ในข้อ 2 แล้วกด &quot;ตรวจสอบ &amp; บันทึก&quot;) จึงตั้ง PIN ได้ · เพราะถ้าลืม PIN ต้องดึงข้อมูลกลับจากชีต
        </div>
      ) : null}

      {mode === "idle" && (
        <div className="flex flex-wrap gap-2">
          {!hasPin && (
            <button type="button" disabled={!sheetBound} onClick={() => reset("set")} className={`${btn} disabled:opacity-40`} style={btnStyle}>
              <KeyRound className="w-3.5 h-3.5" /> ตั้ง PIN
            </button>
          )}
          {hasPin && (
            <>
              <button type="button" onClick={() => reset("change")} className={btn} style={btnStyle}>
                <KeyRound className="w-3.5 h-3.5" /> เปลี่ยน PIN
              </button>
              <button type="button" onClick={() => reset("disable")} className={btn} style={{ ...btnStyle, color: "var(--neg)" }}>
                ปิด PIN
              </button>
              <button type="button" onClick={() => window.dispatchEvent(new Event(LOCK_NOW_EVENT))} className={btn} style={btnStyle}>
                <Lock className="w-3.5 h-3.5" /> ล็อกตอนนี้
              </button>
            </>
          )}
        </div>
      )}

      {hasPin && (
        <label className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">ล็อกอัตโนมัติเมื่อไม่ได้ใช้หรือสลับออกไป</span>
          <select
            value={autoLock}
            onChange={(e) => {
              const v = e.target.value as AutoLockValue;
              setAutoLock(v);
              setAutoLockState(v);
              notify(`ล็อกอัตโนมัติ: ${AUTOLOCK_OPTIONS.find((o) => o.value === v)?.label}`, "info");
            }}
            className="px-2 py-1.5 rounded-xl border"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          >
            {AUTOLOCK_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          {autoLock === "0" && <span style={{ color: "var(--muted)" }}>(เปิดค้างไม่ได้แตะ 5 นาทีก็ล็อก)</span>}
        </label>
      )}

      {mode !== "idle" && (
        <div className="space-y-2 p-2.5 rounded-xl border" style={{ borderColor: "var(--border)" }}>
          <div className="font-semibold">{mode === "set" ? "ตั้ง PIN ใหม่" : mode === "change" ? "เปลี่ยน PIN" : "ปิด PIN"}</div>
          {(mode === "change" || mode === "disable") && pinInput(oldPin, setOldPin, "PIN เดิม", true)}
          {(mode === "set" || mode === "change") && (
            <>
              {pinInput(newPin, setNewPin, "PIN ใหม่ 4–6 หลัก", mode === "set")}
              {pinInput(confirmPin, setConfirmPin, "ใส่ PIN ใหม่อีกครั้ง")}
            </>
          )}
          {err && <div className="font-semibold" style={{ color: "var(--neg)" }}>{err}</div>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => reset()} className={btn} style={btnStyle}>
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSubmit}
              className="px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5"
              style={mode === "disable" ? { background: "var(--neg-soft)", color: "var(--neg)" } : { background: "var(--teal)", color: "var(--on-teal)" }}
            >
              {busy && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {mode === "set" ? "บันทึก PIN" : mode === "change" ? "เปลี่ยน PIN" : "ปิด PIN"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
