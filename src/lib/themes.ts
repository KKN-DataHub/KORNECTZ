export interface ThemeDef {
  id: string;
  name: string;
  sw: string;
  dark?: boolean;
  from?: number;
  to?: number;
  when: string;
}

// KORNECTZ Central Theme T2.1 — 16 Themes (8 Day + 8 Night, 2-way clock lock)
export const THEMES: ThemeDef[] = [
  { id: "sunrise",   name: "อรุณแรกแย้ม",       sw: "#e2622a", when: "ทุกเช้า" },
  { id: "mist",      name: "หมอกคลอพณา",        sw: "#4f5f8f", when: "ธ.ค.–ม.ค." },
  { id: "bloom",     name: "บุปผาแย้มไพร",       sw: "#a83a86", when: "ม.ค.–ก.พ." },
  { id: "cassia",    name: "ตะวันหลอมนภา",      sw: "#e0701a", when: "มี.ค.–เม.ย." },
  { id: "sea",       name: "คลื่นครามไล้ฝั่ง",    sw: "#0e8aa0", when: "เม.ย.–พ.ค." },
  { id: "afterrain", name: "เมฆฝนชโลมฟ้า",      sw: "#4a8fe8", when: "มิ.ย.–ก.ย." },
  { id: "forest",    name: "เงาไพรชุ่มฉ่ำ",      sw: "#2f7d4f", when: "ก.ค.–ก.ย." },
  { id: "paddy",     name: "เหมันต์แย้ม",        sw: "#8a7448", when: "ต.ค.–พ.ย." },
  { id: "sundown",   name: "อาทิตย์อัสดง",      sw: "#d1622a", dark: true, from: 18,   to: 19.5, when: "18:00" },
  { id: "dusk",      name: "สนธยาเคล้าราตรี",    sw: "#c04f8e", dark: true, from: 19.5, to: 21,   when: "19:30" },
  { id: "moon",      name: "จันทราทอแสง",      sw: "#d9c58a", dark: true, from: 21,   to: 22.5, when: "21:00" },
  { id: "midnight",  name: "ราตรีทอฝัน",        sw: "#2f7fc4", dark: true, from: 22.5, to: 24,   when: "22:30" },
  { id: "aurora",    name: "แสงเหนือเริงระบำ",   sw: "#34d399", dark: true, from: 0,    to: 1.5,  when: "00:00" },
  { id: "meteor",    name: "ดาราพร่างพราย",     sw: "#cfd8e6", dark: true, from: 1.5,  to: 3,    when: "01:30" },
  { id: "firefly",   name: "หิ่งห้อยแต้มไพร",    sw: "#a8d63a", dark: true, from: 3,    to: 4.5,  when: "03:00" },
  { id: "dawn",      name: "ประกายก่อนอรุณ",    sw: "#f0a3a8", dark: true, from: 4.5,  to: 6,    when: "04:30" },
];

export const DEFAULT_DAY_THEME = "sunrise";
export const DAY_THEME_KEY = "korn_invest_theme_day_v5";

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
  return (hit || THEMES.find((x) => x.dark))!.id;
}

export function getSavedDayTheme(): string {
  try {
    const v = localStorage.getItem(DAY_THEME_KEY);
    if (v && THEMES.some((x) => x.id === v && !x.dark)) return v;
  } catch {}
  return DEFAULT_DAY_THEME;
}

export function getAutoTheme(): string {
  return isNightHour() ? getNightThemeForClock() : getSavedDayTheme();
}

export function getSelectableThemes(h?: number): ThemeDef[] {
  const night = isNightHour(h);
  return THEMES.filter((t) => !!t.dark === night);
}
