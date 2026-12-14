"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Sparkles, Zap } from "lucide-react";

export type CornNectMood = "idle" | "working" | "success" | "alert";
export type CornNectAction = "none" | "spin" | "wave" | "alert" | "celebrate";

interface BurstParticle {
  id: number;
  src: string;
  bx: string;
  by: string;
  br: string;
}

const KERNEL_SPRITES = [
  "/mascot/kernel-blue.png",
  "/mascot/kernel-green.png",
  "/mascot/kernel-purple.png",
  "/mascot/kernel-coral.png",
];

/**
 * น้องคอร์นนี่ — มาสคอต 3D ไดคัทหลายมิติประจำระบบ KORNECTZ
 * รองรับ:
 * 1. Global Live Reaction (`korn-mascot-react`): ตอบสนองอัตโนมัติเมื่อบันทึก Sheet, อัปเดตหุ้น, จดสลิป/ของใช้
 * 2. 3D Kernel Confetti Burst: เมล็ดทีมงาน 4 สีพุ่งกระจายเมื่อทำรายการสำเร็จหรือแตะตัวน้อง
 * 3. Scroll Depth Parallax: เมล็ดทีมงานลอยต่างระดับตามการเลื่อนหน้าจอ
 * 4. Elastic Drag-and-Snap (variant="dock"): ลากน้องเล่นได้แล้วดีดกลับด้วยสปริง
 */
export default function CornNectMascot({
  mood = "idle",
  variant = "cob",
  size = 120,
  className = "",
  onInteract,
}: {
  mood?: CornNectMood;
  variant?: "hero" | "scene" | "dock" | "cob" | "captain";
  size?: number;
  className?: string;
  onInteract?: () => void;
}) {
  const [bouncing, setBouncing] = useState(false);
  const [activeAction, setActiveAction] = useState<CornNectAction>("none");
  const [poseIdx, setPoseIdx] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [bursts, setBursts] = useState<BurstParticle[]>([]);
  const [reactMsg, setReactMsg] = useState<string | null>(null);
  const [forcedWorking, setForcedWorking] = useState(false);

  function playAction(act: CornNectAction, msg?: string) {
    setActiveAction("none");
    requestAnimationFrame(() => {
      setActiveAction(act);
      if (act === "wave") setPoseIdx(1); // idle waving hand pose
      if (act === "celebrate" || act === "spin") spawnBurst();
      if (msg) {
        setReactMsg(msg);
        setTimeout(() => setReactMsg(null), 2800);
      }
      setTimeout(() => setActiveAction("none"), act === "alert" ? 1750 : 1200);
    });
  }

  // Elastic Drag state for dock companion
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; moved: boolean }>({ x: 0, y: 0, moved: false });

  function spawnBurst() {
    const now = Date.now();
    const angles = [-145, -105, -65, -30, 15, 155];
    const items: BurstParticle[] = angles.map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const dist = 58 + (idx % 3) * 20;
      return {
        id: now + idx,
        src: KERNEL_SPRITES[idx % KERNEL_SPRITES.length],
        bx: `${Math.round(Math.cos(rad) * dist)}px`,
        by: `${Math.round(Math.sin(rad) * dist)}px`,
        br: `${(idx % 2 === 0 ? 1 : -1) * (140 + idx * 35)}deg`,
      };
    });
    setBursts(items);
    setTimeout(() => setBursts([]), 980);
  }

  function triggerBounce() {
    setBouncing(true);
    setPoseIdx((p) => (p + 1) % 3);
    spawnBurst();
    onInteract?.();
    setTimeout(() => setBouncing(false), 620);
  }

  // Listen to Global Live Reaction Bus (supports spin, wave, alert, celebrate, working!)
  useEffect(() => {
    const onReact = (ev: Event) => {
      const detail = (ev as CustomEvent<{ type?: "celebrate" | "working" | "alert" | "spin" | "wave"; message?: string }>).detail;
      if (!detail) return;
      if (detail.message) {
        setReactMsg(detail.message);
        setTimeout(() => setReactMsg(null), 3200);
      }
      if (detail.type === "celebrate") {
        playAction("celebrate");
      } else if (detail.type === "spin") {
        playAction("spin");
      } else if (detail.type === "wave") {
        playAction("wave");
      } else if (detail.type === "alert") {
        playAction("alert");
      } else if (detail.type === "working") {
        setForcedWorking(true);
        setTimeout(() => setForcedWorking(false), 2400);
      }
    };
    window.addEventListener("korn-mascot-react", onReact);
    return () => window.removeEventListener("korn-mascot-react", onReact);
  }, []);

  // Subtle Scroll Depth Parallax for Hero Orbiting Kernels
  useEffect(() => {
    if (variant !== "hero") return;
    const onScroll = () => {
      setScrollY(Math.min(180, window.scrollY));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

  const burstOverlay = bursts.length > 0 && (
    <div className="absolute inset-0 pointer-events-none z-30 overflow-visible">
      {bursts.map((p) => (
        <img
          key={p.id}
          src={p.src}
          alt=""
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 w-6 h-6 object-contain korn-burst-item drop-shadow"
          style={
            {
              "--bx": p.bx,
              "--by": p.by,
              "--br": p.br,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );

  // ── 1. HERO INTERACTIVE 3D STAGE (200px - 260px + Scroll Parallax + Burst) ──
  if (variant === "hero") {
    const poses = [
      "/mascot/cornnect-orchestrator.png",
      "/mascot/cornnect-idle.png",
      "/mascot/cornnect-working.png",
    ];
    const activeSrc =
      forcedWorking || (mood === "working" && poseIdx === 0)
        ? "/mascot/cornnect-working.png"
        : poses[poseIdx];

    return (
      <div
        onClick={triggerBounce}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / r.width - 0.5) * 14;
          const ny = ((e.clientY - r.top) / r.height - 0.5) * -12;
          setTilt({ x: ny, y: nx });
        }}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") triggerBounce(); }}
        aria-label="แตะน้องคอร์นนี่เพื่อสลับท่าทาง"
        className={`relative select-none cursor-pointer flex items-center justify-center group ${className}`}
        style={{
          width: size,
          height: size,
          perspective: "750px",
        }}
      >
        {burstOverlay}

        {/* Soft Sunlit Aura Glow */}
        <div
          className="absolute inset-3 rounded-full blur-2xl opacity-65 transition-transform duration-500 group-hover:scale-110 pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(250,204,21,0.44) 0%, var(--teal-soft) 58%, transparent 76%)",
          }}
        />

        {/* Animated SVG Connection Energy Streams */}
        <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" fill="none">
          <path d="M 28 74 Q 78 92 118 118" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" className="corn-pulse-line" opacity="0.75" />
          <path d="M 212 68 Q 165 90 124 118" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" className="corn-pulse-line" opacity="0.75" />
          <path d="M 24 166 Q 74 154 116 132" stroke="#A78BFA" strokeWidth="2.2" strokeLinecap="round" className="corn-pulse-line" opacity="0.75" />
          <path d="M 216 164 Q 168 152 126 132" stroke="#FB923C" strokeWidth="2.2" strokeLinecap="round" className="corn-pulse-line" opacity="0.75" />
        </svg>

        {/* 4 Independent Orbiting 3D Team Kernel Buddies with Scroll Parallax */}
        <div className="absolute -left-2 top-5 pointer-events-none" style={{ transform: `translateY(${scrollY * -0.08}px)` }}>
          <img src="/mascot/kernel-blue.png" alt="" aria-hidden="true" className="w-9 sm:w-11 h-auto object-contain drop-shadow-md corn-orbit-a" />
        </div>
        <div className="absolute -right-2 top-4 pointer-events-none" style={{ transform: `translateY(${scrollY * 0.06}px)` }}>
          <img src="/mascot/kernel-green.png" alt="" aria-hidden="true" className="w-9 sm:w-11 h-auto object-contain drop-shadow-md corn-orbit-b" />
        </div>
        <div className="absolute -left-1 bottom-9 pointer-events-none" style={{ transform: `translateY(${scrollY * 0.05}px)` }}>
          <img src="/mascot/kernel-purple.png" alt="" aria-hidden="true" className="w-8 sm:w-10 h-auto object-contain drop-shadow-md corn-orbit-c" />
        </div>
        <div className="absolute -right-1 bottom-8 pointer-events-none" style={{ transform: `translateY(${scrollY * -0.06}px)` }}>
          <img src="/mascot/kernel-coral.png" alt="" aria-hidden="true" className="w-9 sm:w-10 h-auto object-contain drop-shadow-md corn-orbit-d" />
        </div>

        <Sparkles className="absolute top-2 left-1/4 w-4 h-4 text-amber-400 corn-twinkle pointer-events-none" />
        <Sparkles className="absolute bottom-6 right-1/4 w-3.5 h-3.5 corn-twinkle pointer-events-none" style={{ color: "var(--teal)", animationDelay: "-1.2s" }} />

        <div className="absolute bottom-1 left-1/2 w-3/5 h-4 rounded-full bg-black/30 blur-md corn-shadow pointer-events-none" />

        {/* Alert Radar Ripple Rings when in alert action */}
        {activeAction === "alert" && (
          <>
            <span className="absolute inset-4 rounded-full border-2 border-amber-500 corn-alert-radar pointer-events-none" />
            <span className="absolute inset-8 rounded-full border-2 border-red-500 corn-alert-radar pointer-events-none" style={{ animationDelay: "0.35s" }} />
          </>
        )}

        {/* Main Cutout 3D น้องคอร์นนี่ */}
        <div
          className="relative z-10 w-[86%] h-[86%] flex items-center justify-center transition-transform duration-200 ease-out"
          style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`, transformStyle: "preserve-3d" }}
        >
          <div
            className={`w-full h-full flex items-center justify-center ${
              activeAction === "spin"
                ? "corn-act-spin"
                : activeAction === "wave"
                ? "corn-act-wave"
                : activeAction === "alert"
                ? "corn-act-alert"
                : activeAction === "celebrate"
                ? "corn-act-celebrate"
                : bouncing
                ? "corn-pop"
                : "corn-float"
            }`}
          >
            <img
              src={activeSrc}
              alt="น้องคอร์นนี่ 3D Mascot"
              className="w-full h-full object-contain drop-shadow-[0_16px_24px_rgba(0,0,0,0.18)]"
              draggable={false}
            />
          </div>
        </div>

        {mood === "success" && (
          <span className="absolute top-2 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white corn-bubble" style={{ background: "var(--pos)", color: "#fff" }}>
            <CheckCircle2 className="w-4 h-4" />
          </span>
        )}
        {mood === "alert" && (
          <span className="absolute top-2 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white corn-bubble" style={{ background: "var(--amber)", color: "#fff" }}>
            <AlertTriangle className="w-4 h-4" />
          </span>
        )}
      </div>
    );
  }

  // ── 2. PANORAMIC SCENE BANNER WITH WAVE SCANNER, SIGNAL TRACE & VIEWFINDER ──
  if (variant === "scene") {
    return (
      <div
        onClick={triggerBounce}
        className={`relative w-full overflow-hidden rounded-3xl p-4 sm:p-5 cursor-pointer select-none border korn-fluid-shader ${className}`}
        style={{
          minHeight: 220,
          backgroundImage:
            "linear-gradient(135deg, color-mix(in srgb, var(--teal-soft) 82%, #fef3c7) 0%, var(--surface-2) 48%, color-mix(in srgb, var(--pos-soft) 76%, var(--surface)) 100%)",
          borderColor: "var(--border)",
        }}
      >
        {burstOverlay}
        <div
          className="absolute top-3.5 right-3.5 z-20 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm flex items-center gap-2 border border-white/60 backdrop-blur-md"
          style={{ background: "rgba(255,255,255,0.90)", color: "#15803d" }}
        >
          <span className="inline-flex items-center gap-[2px] h-3" aria-hidden="true">
            {[0, 0.15, 0.3, 0.15, 0].map((d, idx) => (
              <span key={idx} className="w-[2.5px] h-3 rounded-full bg-emerald-500 korn-wave-bar" style={{ animationDelay: `${d}s` }} />
            ))}
          </span>
          <span>พร้อมสแกนสลิป &amp; ซิงก์พอร์ต</span>
        </div>

        <svg viewBox="0 0 420 120" className="hidden sm:block absolute left-1/4 top-1/2 -translate-y-1/2 w-56 h-20 pointer-events-none z-0 opacity-75" fill="none">
          <path d="M 10 60 C 70 20, 130 100, 190 60 C 250 20, 310 100, 400 60" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" className="corn-pulse-line" />
        </svg>

        <div className="relative z-10 grid grid-cols-12 items-center gap-2 pt-4 sm:pt-1">
          <div className="col-span-6 relative flex items-center justify-center">
            <img src="/mascot/kernel-blue.png" alt="" aria-hidden="true" className="absolute left-1 top-2 w-8 sm:w-9 h-auto corn-orbit-a drop-shadow pointer-events-none" />
            <img src="/mascot/kernel-coral.png" alt="" aria-hidden="true" className="absolute right-2 bottom-3 w-8 sm:w-9 h-auto corn-orbit-b drop-shadow pointer-events-none" />
            <div className={bouncing ? "corn-pop" : "corn-float"}>
              <img src="/mascot/cornnect-working.png" alt="น้องคอร์นนี่ กำลังสแกนข้อมูล" className="w-40 h-40 sm:w-48 sm:h-48 object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.16)]" draggable={false} />
            </div>
          </div>

          <div className="col-span-6 flex flex-col items-center sm:items-end justify-center pr-1">
            <div className="relative p-2 korn-viewfinder">
              <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 rounded-tl-md border-sky-500 pointer-events-none" />
              <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 rounded-tr-md border-sky-500 pointer-events-none" />
              <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 rounded-bl-md border-sky-500 pointer-events-none" />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 rounded-br-md border-sky-500 pointer-events-none" />

              <div
                className="relative w-full max-w-[195px] rounded-2xl p-3.5 border border-sky-300/80 shadow-[0_12px_28px_rgba(14,165,233,0.18)] overflow-hidden backdrop-blur-md"
                style={{ background: "rgba(255,255,255,0.90)", color: "#0f172a" }}
              >
                <div
                  className="absolute left-0 right-0 top-2 h-1.5 rounded-full pointer-events-none corn-scan-beam"
                  style={{ background: "linear-gradient(90deg, transparent, #38bdf8, #f59e0b, #38bdf8, transparent)", boxShadow: "0 0 12px #38bdf8" }}
                />
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-extrabold text-sky-700 mb-2">
                  <span className="inline-flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-500" /> KORNECTZ AI</span>
                  <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">SCAN</span>
                </div>
                <div className="space-y-1.5 mb-2.5">
                  <div className="h-2 w-4/5 rounded-full bg-sky-200/85" />
                  <div className="h-2 w-3/5 rounded-full bg-amber-200/85" />
                  <div className="h-2 w-2/3 rounded-full bg-emerald-200/85" />
                </div>
                <div className="text-[11px] font-extrabold text-center py-1 rounded-xl bg-sky-50 text-sky-900 border border-sky-200/70">
                  น้องคอร์นนี่พร้อมจดสลิป
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── 3. DOCK CUTOUT CAPTAIN WITH ELASTIC DRAG-AND-SNAP + LIVE REACTION PILL ──
  if (variant === "dock") {
    return (
      <div
        onPointerDown={(e) => {
          setDragging(true);
          dragStart.current = { x: e.clientX, y: e.clientY, moved: false };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          const dx = Math.max(-75, Math.min(75, e.clientX - dragStart.current.x));
          const dy = Math.max(-75, Math.min(75, e.clientY - dragStart.current.y));
          if (Math.abs(dx) > 6 || Math.abs(dy) > 6) dragStart.current.moved = true;
          setDragOffset({ x: dx, y: dy });
        }}
        onPointerUp={() => {
          if (!dragging) return;
          setDragging(false);
          setDragOffset({ x: 0, y: 0 });
          if (dragStart.current.moved) {
            spawnBurst();
            setBouncing(true);
            setTimeout(() => setBouncing(false), 600);
          } else {
            triggerBounce();
          }
        }}
        className={`relative inline-flex items-center justify-center select-none touch-none ${dragging ? "cursor-grabbing" : "cursor-grab"} ${className}`}
        style={{
          width: size,
          height: size,
          transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${dragOffset.x * 0.2}deg)`,
          transition: dragging ? "none" : "transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        {burstOverlay}
        {reactMsg && (
          <div
            className="korn-spring-pop absolute -top-9 right-0 px-3 py-1 rounded-2xl border shadow-lg text-[10.5px] font-bold whitespace-nowrap pointer-events-none z-40"
            style={{ background: "var(--surface)", borderColor: "var(--teal)", color: "var(--ink)" }}
          >
            🌽 {reactMsg}
          </div>
        )}
        <div className="absolute inset-2 rounded-full blur-lg opacity-55 pointer-events-none" style={{ background: "radial-gradient(circle, rgba(251,191,36,0.55), transparent 72%)" }} />
        <div className={`w-full h-full flex items-center justify-center ${bouncing ? "corn-pop" : "corn-float"}`}>
          <img
            src={forcedWorking ? "/mascot/cornnect-working.png" : "/mascot/cornnect-captain-solo.png"}
            alt="กัปตันคอร์นนี่"
            className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.24)]"
            draggable={false}
          />
        </div>
      </div>
    );
  }

  // ── 4. COMPACT COB / CAPTAIN ──
  const compactSrc =
    forcedWorking || mood === "working"
      ? "/mascot/cornnect-working.png"
      : variant === "captain"
      ? "/mascot/cornnect-captain-solo.png"
      : "/mascot/cornnect-orchestrator.png";

  return (
    <div
      onClick={triggerBounce}
      className={`relative inline-flex items-center justify-center shrink-0 select-none cursor-pointer ${className}`}
      style={{ width: size, height: size }}
    >
      {burstOverlay}
      <div className={`w-full h-full flex items-center justify-center ${bouncing ? "corn-pop" : "corn-float"}`}>
        <img src={compactSrc} alt="น้องคอร์นนี่" width={size} height={size} className="w-full h-full object-contain drop-shadow-md" draggable={false} />
      </div>
    </div>
  );
}
