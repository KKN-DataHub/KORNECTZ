"use client";

import React, { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";

export default function PinGate({ children }: { children: React.ReactNode }) {
  const [checking, setChecking] = useState(true);
  const [locked, setLocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d) => setLocked(Boolean(d.locked)))
      .catch(() => setLocked(false))
      .finally(() => setChecking(false));
  }, []);

  async function submitPin(code: string) {
    if (!code) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: code }),
      });
      if (res.ok) {
        setLocked(false);
        setPin("");
      } else {
        setError("รหัส PIN ไม่ถูกต้อง ลองใหม่อีกครั้ง");
        setPin("");
      }
    } catch {
      setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setSubmitting(false);
    }
  }

  function handleKey(digit: string) {
    if (submitting || pin.length >= 6) return;
    setError("");
    setPin((prev) => prev + digit);
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: "var(--bg)", color: "var(--muted)" }}>
        กำลังตรวจสอบสิทธิ์เข้าใช้งาน...
      </div>
    );
  }

  if (!locked) return <>{children}</>;

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <div className="w-full max-w-xs rounded-2xl p-6 border text-center space-y-5 shadow-xl" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "var(--teal-soft)", color: "var(--teal)" }}>
          <Lock className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold">KORN Invest Cockpit</h1>
          <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>กรุณาใส่รหัส PIN ส่วนตัวเพื่อเข้าดูพอร์ต</p>
        </div>

        {/* PIN Dots */}
        <div className="flex justify-center gap-2.5 py-1">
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

        {/* Touch Keypad */}
        <div className="grid grid-cols-3 gap-2.5 text-base font-bold">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleKey(n)}
              className="h-12 rounded-xl border transition active:scale-95"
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
            onClick={() => handleKey("0")}
            className="h-12 rounded-xl border transition active:scale-95"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
          >
            0
          </button>
          <button
            type="button"
            disabled={submitting || pin.length < 4}
            onClick={() => submitPin(pin)}
            className="h-12 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40"
            style={{ background: "var(--teal)", color: "var(--on-teal)" }}
          >
            <ShieldCheck className="h-4 w-4" /> ตกลง
          </button>
        </div>
      </div>
    </div>
  );
}
