export type ThemeGroup = "day" | "night" | "special";

export interface ThemeDef {
  id: string;
  name: string;
  group: ThemeGroup;
  sw: string;
  page: string;
  orbs: [string, string, string, string];
  dark?: boolean;
  from?: number;
  to?: number;
  when: string;
}

// KORNECTZ 24-Theme Japanese Color Engine (DAY 8 + NIGHT 8 + SPECIAL 8) with WCAG Auto-Contrast
export const THEMES: ThemeDef[] = [
  // DAY (8)
  { id: "sunrise",     name: "อรุณเบนิบานะ",  group: "day",     sw: "#c83e4d", page: "#fdf4f2", orbs: ["#fecdd3", "#fde68a", "#fed7aa", "#fbcfe8"], when: "กลางวัน" },
  { id: "mist",        name: "หมอกฟูจิ",      group: "day",     sw: "#5b6bc0", page: "#f3f5fa", orbs: ["#c7d2fe", "#e0e7ff", "#ddd6fe", "#bae6fd"], when: "กลางวัน" },
  { id: "bloom",       name: "ฝนซากุระ",      group: "day",     sw: "#be4b78", page: "#fdf2f7", orbs: ["#fbcfe8", "#f5d0fe", "#fecdd3", "#e9d5ff"], when: "กลางวัน" },
  { id: "cassia",      name: "ตะวันคากิ",     group: "day",     sw: "#c95b24", page: "#fdf6ee", orbs: ["#fed7aa", "#fde68a", "#fecaca", "#fef08a"], when: "กลางวัน" },
  { id: "sea",         name: "คลื่นอาซางิ",   group: "day",     sw: "#0e7c86", page: "#eff8f9", orbs: ["#99f6e4", "#a5f3fc", "#bae6fd", "#bbf7d0"], when: "กลางวัน" },
  { id: "afterrain",   name: "ฟ้ารูริ",       group: "day",     sw: "#2563eb", page: "#eef4fc", orbs: ["#93c5fd", "#bfdbfe", "#a5f3fc", "#c7d2fe"], when: "กลางวัน" },
  { id: "forest",      name: "ป่าอาโอตาเกะ",  group: "day",     sw: "#1b7a58", page: "#eff8f3", orbs: ["#a7f3d0", "#bbf7d0", "#99f6e4", "#d9f99d"], when: "กลางวัน" },
  { id: "paddy",       name: "ทุ่งโคฮาคุ",    group: "day",     sw: "#9e6b1b", page: "#faf7ee", orbs: ["#fde68a", "#fef08a", "#fed7aa", "#d9f99d"], when: "กลางวัน" },

  // NIGHT (8)
  { id: "sundown",     name: "สายัณห์อากาเนะ", group: "night",   sw: "#f06a6a", page: "#161117", orbs: ["#7f1d1d", "#78350f", "#581c87", "#9a3412"], dark: true, from: 18,   to: 19.5, when: "กลางคืน" },
  { id: "dusk",        name: "สนธยาอายาเมะ",   group: "night",   sw: "#8b93f8", page: "#12121f", orbs: ["#312e81", "#4c1d95", "#1e3a8a", "#581c87"], dark: true, from: 19.5, to: 21,   when: "กลางคืน" },
  { id: "moon",        name: "จันทร์สุมิ",     group: "night",   sw: "#4cc3b6", page: "#0f1520", orbs: ["#164e63", "#1e3a5f", "#115e59", "#312e81"], dark: true, from: 21,   to: 22.5, when: "กลางคืน" },
  { id: "midnight",    name: "ราตรีอุรุชิ",    group: "night",   sw: "#e59866", page: "#0e1015", orbs: ["#1f2937", "#374151", "#1e293b", "#451a03"], dark: true, from: 22.5, to: 24,   when: "กลางคืน" },
  { id: "aurora",      name: "แสงเซจิ",       group: "night",   sw: "#34d399", page: "#0d181a", orbs: ["#065f46", "#155e75", "#115e59", "#1e3a8a"], dark: true, from: 0,    to: 1.5,  when: "กลางคืน" },
  { id: "meteor",      name: "ดาวเท็ตสึซาบิ", group: "night",   sw: "#60a5fa", page: "#10151d", orbs: ["#1e3a8a", "#0f766e", "#1e40af", "#3730a3"], dark: true, from: 1.5,  to: 3,    when: "กลางคืน" },
  { id: "firefly",     name: "หิ่งห้อยยูซุ",   group: "night",   sw: "#d4b845", page: "#141711", orbs: ["#3f6212", "#713f12", "#14532d", "#365314"], dark: true, from: 3,    to: 4.5,  when: "กลางคืน" },
  { id: "dawn",        name: "ฟ้ายูนางิ",      group: "night",   sw: "#c084fc", page: "#141221", orbs: ["#4c1d95", "#831843", "#1e3a8a", "#581c87"], dark: true, from: 4.5,  to: 6,    when: "กลางคืน" },

  // SPECIAL (8) — 4 Special Day + 4 Special Night
  { id: "yuzusun",     name: "ยูซุเช้า",       group: "special", sw: "#c47f17", page: "#fbf8ec", orbs: ["#fef08a", "#fde68a", "#fed7aa", "#bae6fd"], when: "พิเศษ" },
  { id: "matcha",      name: "มัทฉะ",         group: "special", sw: "#4a7c38", page: "#f2f7f0", orbs: ["#bbf7d0", "#d9f99d", "#a7f3d0", "#fef08a"], when: "พิเศษ" },
  { id: "kinkan",      name: "คินกัน",        group: "special", sw: "#d95d24", page: "#fdf5ee", orbs: ["#fed7aa", "#fde68a", "#fca5a5", "#fef08a"], when: "พิเศษ" },
  { id: "sorayuzu",    name: "ฟ้ายูซุ",       group: "special", sw: "#0f766e", page: "#eef5fb", orbs: ["#7dd3fc", "#fde68a", "#99f6e4", "#bfdbfe"], when: "พิเศษ" },
  { id: "hotaru",      name: "หิ่งห้อยลึก",   group: "special", sw: "#a3e635", page: "#0e1410", orbs: ["#14532d", "#3f6212", "#064e3b", "#164e63"], dark: true, when: "พิเศษ" },
  { id: "matchanight", name: "มัทฉะคืน",      group: "special", sw: "#6ee7b7", page: "#101712", orbs: ["#14532d", "#166534", "#115e59", "#365314"], dark: true, when: "พิเศษ" },
  { id: "chochin",     name: "โคมแดง",        group: "special", sw: "#fb7185", page: "#181012", orbs: ["#881337", "#9a3412", "#7f1d1d", "#78350f"], dark: true, when: "พิเศษ" },
  { id: "sorayoru",    name: "ราตรีโซระ",     group: "special", sw: "#38bdf8", page: "#0c1322", orbs: ["#0c4a6e", "#1e3a8a", "#155e75", "#312e81"], dark: true, when: "พิเศษ" },
];

export const DEFAULT_DAY_THEME = "sorayuzu";
export const DAY_THEME_KEY = "korn_invest_theme_v24";

function hex2rgb(h: string): [number, number, number] {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lum([r, g, b]: [number, number, number]): number {
  const a = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function contrastRatio(a: string, b: string): number {
  const l1 = lum(hex2rgb(a));
  const l2 = lum(hex2rgb(b));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function pushContrast(hex: string, bg: string, isDark: boolean): string {
  let [r, g, b] = hex2rgb(hex);
  for (let i = 0; i < 14; i++) {
    const cur =
      "#" +
      [r, g, b]
        .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0"))
        .join("");
    if (contrastRatio(cur, bg) >= 4.5) return cur;
    if (isDark) {
      r += (255 - r) * 0.12;
      g += (255 - g) * 0.12;
      b += (255 - b) * 0.12;
    } else {
      r *= 0.88;
      g *= 0.88;
      b *= 0.88;
    }
  }
  return hex;
}

/** Paint all KORNECTZ CSS variables dynamically using the exact 24-Theme Japanese Engine */
export function applyThemePaint(themeId: string): ThemeDef {
  const t = THEMES.find((x) => x.id === themeId) || THEMES.find((x) => x.id === DEFAULT_DAY_THEME) || THEMES[0];
  if (typeof document === "undefined") return t;

  const isDark = !!t.dark;
  const root = document.documentElement;
  const acc = pushContrast(t.sw, t.page, isDark);
  const onTeal = contrastRatio("#ffffff", acc) >= 3.2 ? "#ffffff" : "#0f172a";
  const ink = isDark ? "#eaf0fb" : "#132238";
  const strong = isDark ? "#f8fafc" : "#0f172a";
  const muted = isDark ? "#98a8be" : "#52657c";

  root.setAttribute("data-theme", t.id);
  root.style.colorScheme = isDark ? "dark" : "light";

  const vars: Record<string, string> = {
    "--bg": t.page,
    "--surface": isDark ? "rgba(22, 30, 44, 0.80)" : "rgba(255, 255, 255, 0.82)",
    "--surface-2": isDark ? "rgba(234, 240, 251, 0.07)" : "rgba(19, 34, 56, 0.055)",
    "--card-art": isDark ? "#161f2e" : "#ffffff",
    "--border": isDark ? "rgba(234, 240, 251, 0.12)" : "rgba(19, 34, 56, 0.09)",
    "--strong": strong,
    "--ink": ink,
    "--muted": muted,
    "--teal": acc,
    "--teal-soft": `color-mix(in srgb, ${acc} ${isDark ? "18%" : "12%"}, transparent)`,
    "--teal-ink": acc,
    "--on-teal": onTeal,
    "--bar-bg": isDark
      ? `linear-gradient(135deg, color-mix(in srgb, ${t.page} 88%, #000), color-mix(in srgb, ${acc} 26%, ${t.page}))`
      : `linear-gradient(135deg, ${acc}, color-mix(in srgb, ${acc} 76%, #0f172a))`,
    "--navy": isDark
      ? `color-mix(in srgb, ${t.page} 82%, #000)`
      : `color-mix(in srgb, ${acc} 88%, #0f172a)`,
    "--hero2": isDark
      ? `color-mix(in srgb, ${acc} 28%, ${t.page})`
      : acc,
    "--hero3": isDark
      ? `color-mix(in srgb, ${t.orbs[1]} 32%, ${t.page})`
      : `color-mix(in srgb, ${acc} 72%, ${t.orbs[1]})`,
    "--navtxt": "#ffffff",
    "--navsub": "rgba(255, 255, 255, 0.78)",
    "--pos": isDark ? "#34d399" : "#059669",
    "--pos-soft": isDark ? "rgba(52, 211, 153, 0.15)" : "rgba(5, 150, 105, 0.11)",
    "--neg": isDark ? "#f87171" : "#dc2626",
    "--neg-soft": isDark ? "rgba(248, 113, 113, 0.15)" : "rgba(220, 38, 38, 0.11)",
    "--amber": isDark ? "#fbbf24" : "#b45309",
    "--amber-soft": isDark ? "rgba(251, 191, 36, 0.15)" : "rgba(217, 119, 6, 0.12)",
    "--violet": isDark ? "#c084fc" : "#7c3aed",
    "--violet-soft": isDark ? "rgba(192, 132, 252, 0.15)" : "rgba(124, 58, 237, 0.11)",
    "--card-shadow": isDark
      ? "0 14px 36px -14px rgba(0, 0, 0, 0.55)"
      : "0 10px 28px -12px rgba(15, 35, 60, 0.12), 0 2px 6px -2px rgba(15, 35, 60, 0.05)",
    "--orb-1": t.orbs[0],
    "--orb-2": t.orbs[1],
    "--orb-3": t.orbs[2],
    "--orb-4": t.orbs[3],
    "--orb-op": isDark ? "0.42" : "0.55",
  };

  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  return t;
}

export function nowHour(): number {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}

export function isNightHour(h?: number): boolean {
  const t = h == null ? nowHour() : h;
  return t >= 18 || t < 6;
}

export function getNightThemeForClock(h?: number): string {
  const t = h == null ? nowHour() : h;
  const tt = t < 6 ? t + 24 : t;
  const hit = THEMES.filter((x) => x.dark && x.from != null && x.to != null).find((x) => {
    const a = x.from! < 6 ? x.from! + 24 : x.from!;
    const b = x.to! <= 6 ? x.to! + 24 : x.to!;
    return tt >= a && tt < b;
  });
  return (hit || THEMES.find((x) => x.id === "matchanight") || THEMES[0]).id;
}

export function getSavedDayTheme(): string {
  try {
    const v = localStorage.getItem(DAY_THEME_KEY);
    if (v && THEMES.some((x) => x.id === v)) return v;
  } catch {}
  return DEFAULT_DAY_THEME;
}

export function getAutoTheme(): string {
  try {
    const saved = localStorage.getItem(DAY_THEME_KEY);
    if (saved && THEMES.some((x) => x.id === saved)) return saved;
  } catch {}
  return isNightHour() ? getNightThemeForClock() : DEFAULT_DAY_THEME;
}

export function getSelectableThemes(): ThemeDef[] {
  return THEMES;
}
