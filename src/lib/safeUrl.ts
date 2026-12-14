// ลิงก์จาก AI หรือ RSS ใช้ได้เฉพาะ http/https · กัน javascript: และ data: ใน href
export function safeHttpUrl(raw: unknown, fallback = ""): string {
  if (typeof raw !== "string") return fallback;
  const s = raw.trim();
  if (!s) return fallback;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : fallback;
  } catch {
    return fallback;
  }
}
