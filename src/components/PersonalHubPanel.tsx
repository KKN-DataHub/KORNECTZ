"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, FileUp, ShieldCheck, Users, Wallet } from "lucide-react";

const GURUS = [
  { name: "Warren Buffett", fund: "Berkshire Hathaway", focus: "AAPL, AXP, BAC, KO, CVX", url: "https://www.dataroma.com/m/holdings.php?m=BRK" },
  { name: "Bill Ackman", fund: "Pershing Square", focus: "BN, UBER, HLT, QSR, GOOG", url: "https://www.dataroma.com/m/holdings.php?m=PSC" },
  { name: "David Tepper", fund: "Appaloosa Management", focus: "BABA, AMZN, MSFT, META, NVDA", url: "https://www.dataroma.com/m/holdings.php?m=AM" },
  { name: "Terry Smith", fund: "Fundsmith", focus: "META, MSFT, SYK, L'Oreal, V", url: "https://www.dataroma.com/m/holdings.php?m=FS" },
  { name: "Michael Burry", fund: "Scion Asset Mgmt", focus: "Contrarian / Deep Value", url: "https://www.dataroma.com/m/holdings.php?m=SAM" },
  { name: "Chris Hohn", fund: "TCI Fund Management", focus: "GE, V, MSFT, MCO, SPGI", url: "https://www.dataroma.com/m/holdings.php?m=TCI" },
];

export default function PersonalHubPanel({ stockValueThb }: { stockValueThb: number }) {
  const [cash, setCash] = useState(0);
  const [otherAssets, setOtherAssets] = useState(0);
  const [debt, setDebt] = useState(0);
  const [monthlyExp, setMonthlyExp] = useState(25000);
  const [localHtmlUrl, setLocalHtmlUrl] = useState<string | null>(null);
  const [hasServerHub, setHasServerHub] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("korn_hub_quick_v7");
      if (saved) {
        const p = JSON.parse(saved);
        if (typeof p.cash === "number") setCash(p.cash);
        if (typeof p.otherAssets === "number") setOtherAssets(p.otherAssets);
        if (typeof p.debt === "number") setDebt(p.debt);
        if (typeof p.monthlyExp === "number") setMonthlyExp(p.monthlyExp);
      }
    } catch {}
    // Check safely if /hub.html actually exists and is NOT a placeholder or 404
    fetch("/hub.html", { method: "HEAD" })
      .then((r) => { if (r.ok) setHasServerHub(true); })
      .catch(() => {});
  }, []);

  function updateField(next: { cash?: number; otherAssets?: number; debt?: number; monthlyExp?: number }) {
    const c = next.cash ?? cash;
    const o = next.otherAssets ?? otherAssets;
    const d = next.debt ?? debt;
    const m = next.monthlyExp ?? monthlyExp;
    setCash(c); setOtherAssets(o); setDebt(d); setMonthlyExp(m);
    try { localStorage.setItem("korn_hub_quick_v7", JSON.stringify({ cash: c, otherAssets: o, debt: d, monthlyExp: m })); } catch {}
  }

  function handleOpenLocalHtml(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLocalHtmlUrl(url);
  }

  const totalAssets = cash + stockValueThb + otherAssets;
  const netWorth = totalAssets - debt;
  const emergencyMonths = monthlyExp > 0 ? cash / monthlyExp : 0;
  const debtRatio = totalAssets > 0 ? (debt / totalAssets) * 100 : 0;
  const healthScore = Math.min(100, Math.round(
    Math.min(40, (emergencyMonths / 6) * 40) +
    Math.min(35, Math.max(0, (1 - debtRatio / 80) * 35)) +
    (stockValueThb > 0 ? 25 : 10)
  ));

  return (
    <section className="space-y-4">
      {/* Option to open local index.html cleanly (NEVER 404) */}
      {localHtmlUrl ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold">กำลังแสดงไฟล์ศูนย์การเงินเดิมของคุณ</span>
            <button onClick={() => setLocalHtmlUrl(null)} className="px-3 py-1 rounded-lg border font-semibold" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
              กลับหน้าศูนย์การเงินในแอป
            </button>
          </div>
          <div className="rounded-2xl overflow-hidden border" style={{ borderColor: "var(--border)", height: "75vh" }}>
            <iframe src={localHtmlUrl} title="Local Personal Hub" className="w-full h-full border-0" />
          </div>
        </div>
      ) : (
        <>
          {/* Quick Net Worth & Financial Health (100% Native, Zero 404) */}
          <div className="t2-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
                  <Wallet className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> ศูนย์การเงินส่วนบุคคล & สุขภาพการเงิน
                </h2>
                <p className="text-xs" style={{ color: "var(--muted)" }}>คำนวณความมั่งคั่งสุทธิรวมพอร์ตหุ้นอัตโนมัติ (เก็บเฉพาะในเครื่องของคุณ)</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <label className="px-3 py-1.5 rounded-xl font-bold cursor-pointer inline-flex items-center gap-1.5 border" style={{ borderColor: "var(--teal)", color: "var(--teal-ink)", background: "var(--teal-soft)" }}>
                  <FileUp className="w-3.5 h-3.5" /> เปิดไฟล์ index.html เดิม
                  <input type="file" accept=".html,.htm" onChange={handleOpenLocalHtml} className="hidden" />
                </label>
                {hasServerHub && (
                  <a href="/hub.html" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-xl font-semibold border inline-flex items-center gap-1" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                    เปิด /hub.html <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <label className="block mb-1" style={{ color: "var(--muted)" }}>เงินสด / เงินฉุกเฉิน (฿)</label>
                <input type="number" min={0} step={1000} value={cash} onChange={(e) => updateField({ cash: Number(e.target.value) || 0 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
              </div>
              <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <div className="mb-1" style={{ color: "var(--muted)" }}>พอร์ตหุ้น (ดึงอัตโนมัติ)</div>
                <div className="font-mono font-bold text-base">฿{Math.round(stockValueThb).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <label className="block mb-1" style={{ color: "var(--muted)" }}>กบข. / กองทุน / ทอง / อื่นๆ (฿)</label>
                <input type="number" min={0} step={1000} value={otherAssets} onChange={(e) => updateField({ otherAssets: Number(e.target.value) || 0 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
              </div>
              <div className="p-3 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <label className="block mb-1" style={{ color: "var(--muted)" }}>หนี้สินรวม (฿)</label>
                <input type="number" min={0} step={1000} value={debt} onChange={(e) => updateField({ debt: Number(e.target.value) || 0 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
              <div className="p-3 rounded-xl" style={{ background: "var(--teal-soft)" }}>
                <div style={{ color: "var(--muted)" }}>ความมั่งคั่งสุทธิ (Net Worth)</div>
                <div className="text-lg font-bold font-mono" style={{ color: "var(--teal-ink)" }}>฿{Math.round(netWorth).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl" style={{ background: "var(--surface-2)" }}>
                <div style={{ color: "var(--muted)" }}>คะแนนสุขภาพการเงิน</div>
                <div className="text-lg font-bold font-mono" style={{ color: healthScore >= 70 ? "var(--pos)" : "var(--amber)" }}>{healthScore} / 100</div>
              </div>
              <div className="p-3 rounded-xl" style={{ background: "var(--surface-2)" }}>
                <div style={{ color: "var(--muted)" }}>เงินฉุกเฉินครอบคลุม</div>
                <div className="text-lg font-bold font-mono">{emergencyMonths.toFixed(1)} เดือน</div>
              </div>
              <div className="p-3 rounded-xl" style={{ background: "var(--surface-2)" }}>
                <label className="block" style={{ color: "var(--muted)" }}>รายจ่ายเฉลี่ย/เดือน (฿)</label>
                <input type="number" min={1000} step={1000} value={monthlyExp} onChange={(e) => updateField({ monthlyExp: Number(e.target.value) || 1000 })} className="w-full bg-transparent font-mono font-bold text-base border-b border-dashed outline-none" style={{ borderColor: "var(--muted)" }} />
              </div>
            </div>
          </div>

          {/* Global Gurus 13F Directory */}
          <div className="t2-card rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Users className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> ติดตามพอร์ตกูรูระดับโลก (13F Dataroma)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {GURUS.map((g) => (
                <a key={g.name} href={g.url} target="_blank" rel="noreferrer" className="p-3 rounded-xl border hover:opacity-85 transition flex flex-col justify-between gap-1" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                  <div className="flex justify-between items-center">
                    <strong className="text-sm">{g.name}</strong>
                    <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                  </div>
                  <div style={{ color: "var(--muted)" }}>{g.fund}</div>
                  <div className="font-mono text-[11px] pt-1" style={{ color: "var(--teal-ink)" }}>{g.focus}</div>
                </a>
              ))}
            </div>
            <p className="text-[11px] flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> ค่าเริ่มต้นเป็น 0 บาท ไม่มีข้อมูลส่วนตัวของผู้อื่น — กดปุ่ม &ldquo;เปิดไฟล์ index.html เดิม&rdquo; ด้านบนเพื่อเปิดศูนย์การเงิน 8 แท็บเต็มรูปแบบจากเครื่องของคุณได้ทันที
            </p>
          </div>
        </>
      )}
    </section>
  );
}
