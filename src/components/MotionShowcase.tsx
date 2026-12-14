"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  Globe,
  Layers,
  Newspaper,
  Pause,
  PieChart,
  Play,
  Plus,
  Receipt,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { WatchlistItem } from "@/lib/types";
import CornNect3DModel from "@/components/CornNect3DModel";

/**
 * 1. 3D Perspective Fluid-Wave Shader Cards (@GaoShanZkk Folder-Tab Shader + 3D Step Cards)
 */
export function KornPerspectiveCards({
  items,
  onNavigate,
}: {
  items: Array<{
    num: string;
    tab: "finance" | "portfolio" | "goods" | "market_ai";
    title: string;
    sub: string;
    badge: string;
    shader: string;
    accentColor: string;
    softBg: string;
    Icon: React.ComponentType<{ className?: string }>;
  }>;
  onNavigate: (tab: "overview" | "finance" | "goods" | "portfolio" | "market_ai" | "news" | "guide") => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [tiltMap, setTiltMap] = useState<Record<number, { rx: number; ry: number; gx: number; gy: number }>>({});

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {items.map((tile, idx) => {
        const t = tiltMap[idx] || { rx: 0, ry: 0, gx: 50, gy: 30 };
        const isHovered = hoveredIdx === idx;
        return (
          <div
            key={tile.tab}
            style={{ perspective: "850px" }}
            onPointerEnter={() => setHoveredIdx(idx)}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width;
              const py = (e.clientY - r.top) / r.height;
              setTiltMap((prev) => ({
                ...prev,
                [idx]: {
                  rx: (py - 0.5) * -12,
                  ry: (px - 0.5) * 14,
                  gx: Math.round(px * 100),
                  gy: Math.round(py * 100),
                },
              }));
            }}
            onPointerLeave={() => {
              setHoveredIdx(null);
              setTiltMap((prev) => ({ ...prev, [idx]: { rx: 0, ry: 0, gx: 50, gy: 30 } }));
            }}
          >
            <button
              type="button"
              onClick={() => onNavigate(tile.tab)}
              className="w-full h-full rounded-3xl overflow-hidden text-left border flex flex-col justify-between relative group active:scale-95"
              style={{
                background: "var(--surface)",
                borderColor: isHovered ? "var(--teal)" : "var(--border)",
                boxShadow: isHovered
                  ? "0 18px 34px -12px rgba(0,0,0,0.22), var(--card-shadow)"
                  : "var(--card-shadow)",
                transform: `rotateX(${t.rx}deg) rotateY(${t.ry}deg) translateZ(0)`,
                transition: isHovered
                  ? "transform 0.12s ease-out, box-shadow 0.25s ease, border-color 0.2s ease"
                  : "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease, border-color 0.2s ease",
              }}
            >
              <div
                className="relative w-full h-14 sm:h-18 overflow-hidden korn-fluid-shader flex items-start justify-between p-3"
                style={{ backgroundImage: tile.shader }}
              >
                <svg
                  viewBox="0 0 280 70"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-0 w-[140%] h-9 opacity-45 pointer-events-none korn-ribbon-wave"
                >
                  <path
                    d="M0,35 C55,5 110,65 170,30 C220,5 255,55 280,25 L280,70 L0,70 Z"
                    fill="var(--surface)"
                  />
                </svg>

                <span className="relative z-10 px-2 py-0.5 rounded-lg text-[10px] font-mono font-extrabold bg-black/25 text-white backdrop-blur-md border border-white/25">
                  {tile.num}
                </span>

                <div className="relative z-10 w-8 h-8 rounded-2xl flex items-center justify-center bg-white/90 shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" style={{ color: tile.accentColor }}>
                  <tile.Icon className="w-4 h-4" />
                </div>
              </div>

              {isHovered && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-35"
                  style={{
                    background: `radial-gradient(circle at ${t.gx}% ${t.gy}%, rgba(255,255,255,0.65), transparent 60%)`,
                  }}
                />
              )}

              <div className="p-3.5 pt-2.5 space-y-2 w-full">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold flex items-center justify-between gap-1" style={{ color: "var(--ink)" }}>
                    <span>{tile.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0" style={{ color: "var(--teal-ink)" }} />
                  </div>
                  <div className="text-[11px] font-mono mt-0.5 truncate" style={{ color: "var(--muted)" }}>
                    {tile.sub}
                  </div>
                </div>
                <span
                  className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono"
                  style={{ background: tile.softBg, color: tile.accentColor }}
                >
                  {tile.badge}
                </span>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export const PERSPECTIVE_ICONS = { Receipt, PieChart, ShoppingBag, Cpu };

/**
 * 2. Dual-Mode Swipeable 3D Stack Deck (Menu Launcher 3D + 6-Market Stock Deck)
 *    รองรับปัดนิ้วซ้าย-ขวา (Touch/Pointer Swipe) + สลับโหมดเปิดเมนู 3D / หุ้นเด่นโลกได้ในจุดเดียว
 */
const REGION_BADGES: Record<string, { flag: string; shader: string }> = {
  US: { flag: "🇺🇸 US", shader: "linear-gradient(125deg, #1d4ed8, #0ea5e9, #6366f1)" },
  TH: { flag: "🇹🇭 TH", shader: "linear-gradient(125deg, #0f766e, #10b981, #f59e0b)" },
  EU: { flag: "🇪🇺 EU", shader: "linear-gradient(125deg, #4338ca, #8b5cf6, #ec4899)" },
  JP: { flag: "🇯🇵 JP", shader: "linear-gradient(125deg, #be123c, #f43f5e, #fb923c)" },
  CN: { flag: "🇨🇳 CN", shader: "linear-gradient(125deg, #b45309, #ef4444, #f59e0b)" },
  IN: { flag: "🇮🇳 IN", shader: "linear-gradient(125deg, #ea580c, #eab308, #16a34a)" },
};

export interface MenuDeckModule {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  metricLabel: string;
  metricValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  cta: string;
  shader: string;
  tab: "overview" | "finance" | "goods" | "portfolio" | "market_ai" | "news" | "guide";
  Icon: React.ComponentType<{ className?: string }>;
}

export function Korn3dMarketDeck({
  watchlist,
  menuModules = [],
  onSelectStock,
  onNavigate,
  onExploreAll,
}: {
  watchlist: WatchlistItem[];
  menuModules?: MenuDeckModule[];
  onSelectStock?: (sym: string, yahooSym?: string, name?: string) => void;
  onNavigate?: (tab: "overview" | "finance" | "goods" | "portfolio" | "market_ai" | "news" | "guide") => void;
  onExploreAll: () => void;
}) {
  const [deckMode, setDeckMode] = useState<"menu" | "stocks">(menuModules.length > 0 ? "menu" : "stocks");
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [pausedByHover, setPausedByHover] = useState(false);
  const dragStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const stockItems = useMemo(() => {
    if (!watchlist || watchlist.length === 0) return [];
    const picked: WatchlistItem[] = [];
    const seenMarkets = new Set<string>();
    for (const w of watchlist) {
      if (!seenMarkets.has(w.market)) {
        seenMarkets.add(w.market);
        picked.push(w);
      }
    }
    for (const w of watchlist) {
      if (picked.length >= 8) break;
      if (!picked.some((p) => p.sym === w.sym)) picked.push(w);
    }
    return picked;
  }, [watchlist]);

  const n = deckMode === "menu" ? menuModules.length : stockItems.length;

  useEffect(() => {
    setActiveIdx(0);
  }, [deckMode]);

  useEffect(() => {
    if (!autoPlay || pausedByHover || n <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((i) => (i + 1) % n);
    }, 3600);
    return () => clearInterval(id);
  }, [autoPlay, pausedByHover, n]);

  if (n === 0) return null;

  function step(delta: number) {
    setActiveIdx((i) => (i + delta + n) % n);
  }

  function handlePointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
    didSwipe.current = false;
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) > 36) {
      didSwipe.current = true;
      step(dx < 0 ? 1 : -1);
      setTimeout(() => {
        didSwipe.current = false;
      }, 120);
    }
  }

  return (
    <div
      className="t2-card rounded-[28px] p-4 sm:p-5 border space-y-3.5 overflow-hidden"
      style={{ background: "var(--surface)", borderColor: "var(--border)", boxShadow: "var(--card-shadow)" }}
      onPointerEnter={() => setPausedByHover(true)}
      onPointerLeave={() => setPausedByHover(false)}
    >
      {/* Header + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}
          >
            {deckMode === "menu" ? <Layers className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              KORNECTZ 3D Deck
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                {deckMode === "menu" ? "เปิดเมนูไว" : "6 ตลาดโลก"}
              </span>
            </h2>
            <p className="text-[11px]" style={{ color: "var(--muted)" }}>
              ปัดซ้าย-ขวา หรือแตะการ์ดด้านข้างเพื่อหมุน · แตะการ์ดกลางเพื่อเปิดทันที
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {menuModules.length > 0 && stockItems.length > 0 && (
            <div className="inline-flex p-0.5 rounded-full border text-[11px] font-bold" style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => setDeckMode("menu")}
                className="px-2.5 py-1 rounded-full transition"
                style={deckMode === "menu" ? { background: "var(--teal)", color: "var(--on-teal)" } : { color: "var(--muted)" }}
              >
                เมนู 3D
              </button>
              <button
                type="button"
                onClick={() => setDeckMode("stocks")}
                className="px-2.5 py-1 rounded-full transition"
                style={deckMode === "stocks" ? { background: "var(--teal)", color: "var(--on-teal)" } : { color: "var(--muted)" }}
              >
                หุ้นเด่นโลก
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            aria-label={autoPlay ? "หยุดหมุนอัตโนมัติ" : "เล่นหมุนอัตโนมัติ"}
            className="t2-spring-btn w-8 h-8 rounded-full border flex items-center justify-center"
            style={
              autoPlay
                ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                : { background: "var(--surface-2)", color: "var(--ink)", borderColor: "var(--border)" }
            }
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="การ์ดก่อนหน้า"
            className="t2-spring-btn w-8 h-8 rounded-full border flex items-center justify-center"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="การ์ดถัดไป"
            className="t2-spring-btn w-8 h-8 rounded-full border flex items-center justify-center"
            style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--ink)" }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Swipeable Compact 3D Cylindrical Stage */}
      <div
        className="relative w-full h-[206px] sm:h-[214px] flex items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing overflow-x-clip overflow-y-visible py-1"
        style={{ perspective: "1050px" }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        {deckMode === "menu"
          ? menuModules.map((mod, idx) => {
              let diff = idx - activeIdx;
              if (diff > n / 2) diff -= n;
              if (diff < -n / 2) diff += n;
              const absDiff = Math.abs(diff);
              if (absDiff > 2) return null;

              const isCenter = diff === 0;
              const tx = diff * 134;
              const tz = isCenter ? 28 : absDiff === 1 ? -55 : -130;
              const ry = diff * -24;
              const sc = isCenter ? 1 : absDiff === 1 ? 0.85 : 0.7;
              const op = isCenter ? 1 : absDiff === 1 ? 0.84 : 0.38;
              const zIdx = 30 - absDiff * 10;

              return (
                <div
                  key={mod.id}
                  onClick={() => {
                    if (didSwipe.current) return;
                    if (!isCenter) setActiveIdx(idx);
                    else if (onNavigate) onNavigate(mod.tab);
                  }}
                  role="button"
                  tabIndex={isCenter ? 0 : -1}
                  className="absolute w-[216px] sm:w-[244px] rounded-2xl overflow-hidden border cursor-pointer"
                  style={{
                    zIndex: zIdx,
                    opacity: op,
                    background: "var(--surface)",
                    borderColor: isCenter ? "var(--teal)" : "var(--border)",
                    boxShadow: isCenter
                      ? "0 16px 32px -10px rgba(0,0,0,0.22), var(--card-shadow)"
                      : "0 8px 18px -8px rgba(0,0,0,0.12)",
                    transform: `translate3d(${tx}px, 0px, ${tz}px) rotateY(${ry}deg) scale(${sc})`,
                    transition:
                      "transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease, border-color 0.25s ease",
                  }}
                >
                  <div
                    className="relative px-3 py-2.5 text-white korn-fluid-shader flex items-center justify-between rounded-t-[15px]"
                    style={{ backgroundImage: mod.shader }}
                  >
                    <div className="min-w-0">
                      <div className="text-[9px] font-bold opacity-85 uppercase tracking-wider truncate">{mod.tag}</div>
                      <div className="text-xs sm:text-sm font-bold tracking-tight truncate">{mod.title}</div>
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/25 shrink-0">
                      <mod.Icon className="w-4 h-4 text-white" />
                    </div>
                  </div>

                  <div className="p-3 space-y-2 text-[11px]">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="px-2 py-1.5 rounded-lg" style={{ background: "var(--surface-2)" }}>
                        <span className="text-[9.5px] block truncate" style={{ color: "var(--muted)" }}>{mod.metricLabel}</span>
                        <div className="font-mono font-bold truncate" style={{ color: "var(--strong)" }}>
                          {mod.metricValue}
                        </div>
                      </div>
                      <div className="px-2 py-1.5 rounded-lg" style={{ background: "var(--surface-2)" }}>
                        <span className="text-[9.5px] block truncate" style={{ color: "var(--muted)" }}>{mod.secondaryLabel}</span>
                        <div className="font-mono font-bold truncate" style={{ color: "var(--teal-ink)" }}>
                          {mod.secondaryValue}
                        </div>
                      </div>
                    </div>
                    <div
                      className="w-full py-1.5 rounded-lg text-center text-[10.5px] font-bold flex items-center justify-center gap-1 transition"
                      style={
                        isCenter
                          ? { background: "var(--teal)", color: "var(--on-teal)" }
                          : { background: "var(--surface-2)", color: "var(--muted)" }
                      }
                    >
                      {isCenter ? (
                        <>
                          {mod.cta} <ArrowRight className="w-3 h-3" />
                        </>
                      ) : (
                        "แตะเพื่อเลื่อน"
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          : stockItems.map((stock, idx) => {
              let diff = idx - activeIdx;
              if (diff > n / 2) diff -= n;
              if (diff < -n / 2) diff += n;

              const absDiff = Math.abs(diff);
              if (absDiff > 2) return null;

              const isCenter = diff === 0;
              const tx = diff * 134;
              const tz = isCenter ? 28 : absDiff === 1 ? -55 : -130;
              const ry = diff * -24;
              const sc = isCenter ? 1 : absDiff === 1 ? 0.85 : 0.7;
              const op = isCenter ? 1 : absDiff === 1 ? 0.82 : 0.38;
              const zIdx = 30 - absDiff * 10;

              const meta = REGION_BADGES[stock.market] || REGION_BADGES.US;
              const rangeSpan = Math.max(0.01, stock.high52 - stock.low52);
              const pos52 = Math.min(100, Math.max(4, ((stock.price - stock.low52) / rangeSpan) * 100));
              const isHigh = pos52 >= 50;

              return (
                <div
                  key={stock.sym}
                  onClick={() => {
                    if (didSwipe.current) return;
                    if (!isCenter) {
                      setActiveIdx(idx);
                    } else if (onSelectStock) {
                      onSelectStock(
                        stock.sym,
                        stock.yahooSym || (stock.market === "TH" ? `${stock.sym}.BK` : stock.sym),
                        stock.name
                      );
                    } else {
                      onExploreAll();
                    }
                  }}
                  role="button"
                  tabIndex={isCenter ? 0 : -1}
                  className="absolute w-[216px] sm:w-[244px] rounded-2xl overflow-hidden border cursor-pointer"
                  style={{
                    zIndex: zIdx,
                    opacity: op,
                    background: "var(--surface)",
                    borderColor: isCenter ? "var(--teal)" : "var(--border)",
                    boxShadow: isCenter
                      ? "0 16px 32px -10px rgba(0,0,0,0.24), var(--card-shadow)"
                      : "0 8px 18px -8px rgba(0,0,0,0.14)",
                    transform: `translate3d(${tx}px, 0px, ${tz}px) rotateY(${ry}deg) scale(${sc})`,
                    transition:
                      "transform 0.48s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease, border-color 0.25s ease",
                  }}
                >
                  <div
                    className="relative px-3 py-2 text-white korn-fluid-shader flex items-center justify-between rounded-t-[15px]"
                    style={{ backgroundImage: meta.shader }}
                  >
                    <div>
                      <div className="text-[9px] font-bold opacity-85">{meta.flag}</div>
                      <div className="text-sm font-extrabold font-mono tracking-tight">{stock.sym}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-extrabold font-mono">
                        {stock.price.toLocaleString("en-US", { maximumFractionDigits: 2 })}{" "}
                        <span className="text-[9px] opacity-85">{stock.ccy}</span>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-white/20">
                        {isHigh ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                        {stock.yield.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 space-y-2 text-[11px]">
                    <div className="font-semibold truncate text-[11px]" style={{ color: "var(--ink)" }}>
                      {stock.name}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                      <div className="px-2 py-1 rounded-lg" style={{ background: "var(--surface-2)" }}>
                        <span className="text-[9.5px]" style={{ color: "var(--muted)" }}>P/E</span>
                        <div className="font-mono font-bold" style={{ color: "var(--strong)" }}>
                          {stock.pe > 0 ? `${stock.pe.toFixed(1)}x` : "N/A"}
                        </div>
                      </div>
                      <div className="px-2 py-1 rounded-lg" style={{ background: "var(--surface-2)" }}>
                        <span className="text-[9.5px]" style={{ color: "var(--muted)" }}>เป้าหมาย</span>
                        <div className="font-mono font-bold" style={{ color: "var(--teal-ink)" }}>
                          {stock.targetEntry.toLocaleString("en-US", { maximumFractionDigits: 1 })}
                        </div>
                      </div>
                    </div>

                    <div
                      className="w-full py-1.5 rounded-lg text-center text-[10.5px] font-bold flex items-center justify-center gap-1 transition"
                      style={
                        isCenter
                          ? { background: "var(--teal)", color: "var(--on-teal)" }
                          : { background: "var(--surface-2)", color: "var(--muted)" }
                      }
                    >
                      {isCenter ? (
                        <>
                          ดูกราฟ &amp; AI <ArrowRight className="w-3 h-3" />
                        </>
                      ) : (
                        "แตะเพื่อเลื่อน"
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
      </div>

      {/* Bottom Indicator Dots + Explore All */}
      <div className="flex items-center justify-between pt-0.5">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: n }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveIdx(i)}
              aria-label={`การ์ดที่ ${i + 1}`}
              className="h-2 rounded-full transition-all duration-300"
              style={{
                width: i === activeIdx ? 22 : 8,
                background: i === activeIdx ? "var(--teal)" : "var(--border)",
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={deckMode === "menu" ? () => setDeckMode("stocks") : onExploreAll}
          className="text-xs font-bold inline-flex items-center gap-1"
          style={{ color: "var(--teal-ink)" }}
        >
          {deckMode === "menu" ? "สลับดู 6 ตลาดหุ้นโลก" : "สำรวจครบ 34 หุ้นทั่วโลก"} <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/**
 * 3. VisionOS Glass Halo Radial Menu (วงแบบ 1 — แหวนกระจกฝ้าใส + ปุ่มวงกลมลอย)
 *    เปิดเมื่อคลิกที่ "น้องคอร์นนี่" — คงฉากหลังให้เห็นชัด + วงแหวนกระจกฝ้าสีตามธีม
 */
export function CornyQuickMenuOverlay({
  open,
  onClose,
  onNavigate,
  onOpenAddStock,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: "overview" | "finance" | "goods" | "portfolio" | "market_ai" | "news" | "guide") => void;
  onOpenAddStock?: () => void;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    const raf = requestAnimationFrame(() => setReady(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const actions = [
    {
      label: "สแกนสลิป",
      Icon: Receipt,
      accent: "var(--pos)",
      soft: "var(--pos-soft)",
      tx: 0,
      ty: -116,
      delay: "20ms",
      onClick: () => { onClose(); onNavigate("finance"); },
    },
    {
      label: "ของใช้",
      Icon: ShoppingBag,
      accent: "var(--amber)",
      soft: "var(--amber-soft)",
      tx: 102,
      ty: -58,
      delay: "55ms",
      onClick: () => { onClose(); onNavigate("goods"); },
    },
    {
      label: "เพิ่มหุ้น",
      Icon: Plus,
      accent: "var(--teal-ink)",
      soft: "var(--teal-soft)",
      tx: 102,
      ty: 58,
      delay: "90ms",
      onClick: () => { onClose(); if (onOpenAddStock) onOpenAddStock(); else onNavigate("portfolio"); },
    },
    {
      label: "AI 5 มุม",
      Icon: Cpu,
      accent: "var(--violet)",
      soft: "var(--violet-soft)",
      tx: 0,
      ty: 116,
      delay: "125ms",
      onClick: () => { onClose(); onNavigate("market_ai"); },
    },
    {
      label: "สินทรัพย์",
      Icon: Coins,
      accent: "var(--amber)",
      soft: "var(--amber-soft)",
      tx: -102,
      ty: 58,
      delay: "160ms",
      onClick: () => { onClose(); onNavigate("portfolio"); },
    },
    {
      label: "ข่าวโลก",
      Icon: Newspaper,
      accent: "var(--teal-ink)",
      soft: "var(--teal-soft)",
      tx: -102,
      ty: -58,
      delay: "195ms",
      onClick: () => { onClose(); onNavigate("news"); },
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center p-4 transition-all duration-300"
      style={{
        background: ready ? "color-mix(in srgb, var(--bg) 32%, rgba(15,23,42,0.16))" : "transparent",
        backdropFilter: ready ? "blur(3.5px)" : "blur(0px)",
        WebkitBackdropFilter: ready ? "blur(3.5px)" : "blur(0px)",
      }}
      onClick={onClose}
    >
      {/* Minimal Top-Right Close Circle */}
      <button
        type="button"
        onClick={onClose}
        aria-label="ปิดเมนูทางลัด"
        className="fixed top-4 right-4 z-20 w-9 h-9 rounded-full border flex items-center justify-center shadow-md backdrop-blur-xl transition hover:scale-105 active:scale-95"
        style={{
          background: "color-mix(in srgb, var(--surface) 86%, transparent)",
          borderColor: "color-mix(in srgb, var(--border) 65%, rgba(255,255,255,0.6))",
          color: "var(--strong)",
        }}
      >
        <X className="w-4 h-4" />
      </button>

      {/* VisionOS Frosted Glass Halo Stage */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: 312, height: 312 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Thin Luminous Hairline Halo Ring (Theme-Adaptive!) */}
        <div
          className="absolute rounded-full pointer-events-none transition-all duration-500"
          style={{
            width: 232,
            height: 232,
            border: "1.5px solid color-mix(in srgb, var(--teal) 32%, rgba(255,255,255,0.55))",
            background: "radial-gradient(circle, color-mix(in srgb, var(--teal-soft) 45%, transparent) 0%, transparent 70%)",
            boxShadow: "0 0 40px color-mix(in srgb, var(--teal) 16%, transparent), inset 0 0 24px rgba(255,255,255,0.35)",
            transform: ready ? "scale(1)" : "scale(0.35)",
            opacity: ready ? 1 : 0,
          }}
        />

        {/* 6 Frosted Glass Circular Orbs */}
        {actions.map((act) => (
          <button
            key={act.label}
            type="button"
            onClick={act.onClick}
            className="absolute left-1/2 top-1/2 flex flex-col items-center gap-1 group cursor-pointer focus:outline-none"
            style={{
              width: 76,
              marginLeft: -38,
              marginTop: -38,
              transform: ready
                ? `translate(${act.tx}px, ${act.ty}px) scale(1)`
                : "translate(0px, 0px) scale(0.2)",
              opacity: ready ? 1 : 0,
              transition: `transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1) ${act.delay}, opacity 240ms ease ${act.delay}`,
            }}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center border shadow-lg backdrop-blur-2xl transition-all duration-200 group-hover:scale-110 group-active:scale-95"
              style={{
                background: "color-mix(in srgb, var(--surface) 88%, transparent)",
                borderColor: "color-mix(in srgb, var(--border) 60%, rgba(255,255,255,0.75))",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6), 0 8px 20px -6px rgba(0,0,0,0.18)",
              }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: act.soft, color: act.accent }}
              >
                <act.Icon className="w-4 h-4" />
              </div>
            </div>
            <span
              className="px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap border shadow-sm backdrop-blur-xl"
              style={{
                background: "color-mix(in srgb, var(--surface) 92%, transparent)",
                borderColor: "var(--border)",
                color: "var(--strong)",
              }}
            >
              {act.label}
            </span>
          </button>
        ))}

        {/* Center Real 3D Corny inside Frosted Medallion */}
        <button
          type="button"
          onClick={onClose}
          title="แตะเพื่อปิดเมนูทางลัด"
          className="relative z-10 w-[112px] h-[112px] rounded-full border flex flex-col items-center justify-center backdrop-blur-2xl shadow-xl transition-transform duration-500 active:scale-95"
          style={{
            background: "color-mix(in srgb, var(--surface) 80%, transparent)",
            borderColor: "color-mix(in srgb, var(--border) 55%, rgba(255,255,255,0.8))",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.65), 0 14px 32px -8px rgba(0,0,0,0.22)",
            transform: ready ? "scale(1)" : "scale(0.5)",
            transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <div className="-mt-1">
            <CornNect3DModel size={102} initialAction="present" />
          </div>
          <span
            className="absolute -bottom-2.5 px-2.5 py-0.5 rounded-full text-[9.5px] font-bold border shadow-sm"
            style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--teal-ink)" }}
          >
            แตะปิด
          </span>
        </button>
      </div>

      {/* Minimal Frosted 3D Gesture Pills */}
      <div className="mt-5 flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
        {[
          { type: "wave", label: "👋 โบกมือ", msg: "สวัสดีครับ! น้องคอร์นนี่พร้อมช่วยแล้ว 👋" },
          { type: "spin", label: "🌀 หมุน 360°", msg: "หมุนโชว์รอบตัว 360 องศา! 🌽" },
          { type: "celebrate", label: "🎉 ฉลอง", msg: "เย้! พอร์ตและความมั่งคั่งเติบโตแข็งแกร่ง 🎉" },
        ].map((g) => (
          <button
            key={g.type}
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("korn-mascot-react", { detail: { type: g.type, message: g.msg } }));
              onClose();
            }}
            className="px-3 py-1 rounded-full border text-[11px] font-bold backdrop-blur-xl shadow-sm transition hover:scale-105 active:scale-95"
            style={{
              background: "color-mix(in srgb, var(--surface) 88%, transparent)",
              borderColor: "color-mix(in srgb, var(--border) 65%, rgba(255,255,255,0.6))",
              color: "var(--strong)",
            }}
          >
            {g.label}
          </button>
        ))}
      </div>
    </div>,
    document.body
  );
}
