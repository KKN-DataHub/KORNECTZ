"use client";

import React, { useMemo, useState } from "react";
import { BookMarked, Search } from "lucide-react";

interface TermItem {
  term: string;
  full: string;
  cat: "มูลค่า" | "ปันผล" | "พอร์ต & เสี่ยง" | "ตลาด & ระบบ";
  short: string;
  tip: string;
}

const TERMS: TermItem[] = [
  { term: "P/E", full: "Price-to-Earnings Ratio", cat: "มูลค่า", short: "ราคาหุ้นเทียบกับกำไรต่อหุ้น (กี่ปีคืนทุนจากกำไร)", tip: "ต่ำ = ถูกกว่า (เช่น 8–15x), สูง = ตลาดคาดหวังโตแรง (เช่น 30x+)" },
  { term: "EPS", full: "Earnings Per Share", cat: "มูลค่า", short: "กำไรสุทธิต่อหุ้น 1 หุ้น", tip: "ควรเติบโตต่อเนื่องทุกปี บอกความสามารถทำกำไรจริง" },
  { term: "DDM", full: "Dividend Discount Model", cat: "มูลค่า", short: "สูตรหามูลค่าเหมาะสมของหุ้นจากเงินปันผลในอนาคต", tip: "เหมาะกับหุ้นปันผลสม่ำเสมอ เช่น ธนาคาร สื่อสาร พลังงาน" },
  { term: "MoS", full: "Margin of Safety", cat: "มูลค่า", short: "ส่วนเผื่อปลอดภัย — ซื้อต่ำกว่ามูลค่าจริงกี่ %", tip: "นิยมตั้ง 10–25% เพื่อกันความผิดพลาดเวลาประเมินผิด" },
  { term: "Yield", full: "Dividend Yield (%)", cat: "ปันผล", short: "อัตราเงินปันผลต่อปีเทียบกับราคาหุ้นวันนี้", tip: "เช่น ราคา 100 ปันผล 5 บาท = Yield 5% ต่อปี" },
  { term: "YoC", full: "Yield on Cost (%)", cat: "ปันผล", short: "อัตราปันผลต่อปีเทียบกับ 'ต้นทุนเฉลี่ย' ที่เราซื้อไว้", tip: "ยิ่งถือหุ้นปันผลโตนาน ค่า YoC ของเราจะยิ่งสูงขึ้น" },
  { term: "Payout Ratio", full: "อัตราการจ่ายปันผล", cat: "ปันผล", short: "สัดส่วนกำไรที่บริษัทแบ่งมาจ่ายเป็นเงินปันผล", tip: "40–70% กำลังดี ถ้าเกิน 100% แปลว่าจ่ายเกินกำไรที่หาได้" },
  { term: "52W", full: "52-Week High / Low", cat: "พอร์ต & เสี่ยง", short: "กรอบราคาสูงสุด–ต่ำสุดในรอบ 1 ปีที่ผ่านมา", tip: "จุดสีเน้นใกล้ซ้าย = ใกล้จุดต่ำสุดรอบปี, ใกล้ขวา = ใกล้จุดสูงสุด" },
  { term: "Beta", full: "ค่าความผันผวนเทียบตลาด", cat: "พอร์ต & เสี่ยง", short: "วัดว่าหุ้นเหวี่ยงแรงกว่าตลาดกี่เท่า", tip: "Beta < 1 นิ่งกว่าตลาด (Defensive), Beta > 1.3 เหวี่ยงแรง (Tech/Growth)" },
  { term: "DCA", full: "Dollar-Cost Averaging", cat: "พอร์ต & เสี่ยง", short: "ทยอยลงทุนจำนวนเงินเท่ากันทุกงวดเพื่อเฉลี่ยต้นทุน", tip: "ลดความเสี่ยงจากการจับจังหวะซื้อผิดในครั้งเดียว" },
  { term: "Bull / Bear", full: "ฝั่งมองขึ้น / ฝั่งมองลง", cat: "พอร์ต & เสี่ยง", short: "Bull = ปัจจัยบวกหนุนราคา, Bear = ความเสี่ยงที่กดดันราคา", tip: "ควรอ่านทั้ง 2 ฝั่งก่อนตัดสินใจเพื่อลดอคติ" },
  { term: "Stress Test", full: "การจำลองภาวะวิกฤต", cat: "พอร์ต & เสี่ยง", short: "ทดลองปรับดอกเบี้ย ค่าเงิน และตลาด เพื่อดูผลกระทบต่อพอร์ต", tip: "ช่วยให้เห็นความเสียหายสูงสุดที่อาจรับได้ก่อนเกิดจริง" },
  { term: "ROE", full: "Return on Equity (%)", cat: "มูลค่า", short: "ผลตอบแทนต่อส่วนของผู้ถือหุ้น (ประสิทธิภาพใช้เงินทุน)", tip: "ยิ่งสูงยิ่งดี โดยทั่วไป > 12–15% ถือว่าแข็งแกร่ง" },
  { term: "FCF", full: "Free Cash Flow", cat: "มูลค่า", short: "กระแสเงินสดอิสระที่เหลือจริงหลังหักค่าลงทุนขยายกิจการ", tip: "เป็นแหล่งเงินสดจริงสำหรับจ่ายปันผลและซื้อหุ้นคืน" },
  { term: "ADR", full: "American Depositary Receipt", cat: "ตลาด & ระบบ", short: "ใบแสดงสิทธิหุ้นต่างชาติที่ซื้อขายในตลาดหุ้นสหรัฐฯ", tip: "เช่น TM (Toyota), BABA (Alibaba), HDB (HDFC อินเดีย) ซื้อด้วย USD ได้เลย" },
  { term: "13F", full: "SEC Form 13F Filing", cat: "ตลาด & ระบบ", short: "รายงานเปิดเผยพอร์ตหุ้นทุกไตรมาสของกองทุนใหญ่สหรัฐฯ", tip: "ใช้ตามดูว่ากูรูอย่าง Warren Buffett ซื้อหรือขายตัวไหน" },
  { term: "Net Worth", full: "ความมั่งคั่งสุทธิ", cat: "ตลาด & ระบบ", short: "ทรัพย์สินรวมทั้งหมด (เงินสด+หุ้น+กองทุน) ลบด้วยหนี้สินรวม", tip: "ตัวชี้วัดสุขภาพการเงินที่แท้จริงยิ่งกว่าตัวเลขรายได้" },
  { term: "BYOK", full: "Bring Your Own Key", cat: "ตลาด & ระบบ", short: "ใช้คีย์ AI / Google Sheet ส่วนตัวของแต่ละคน", tip: "แยกข้อมูลและโควต้า 100% ปลอดภัย ไม่ปนกับผู้อื่น" },
];

const CATS = ["ทั้งหมด", "มูลค่า", "ปันผล", "พอร์ต & เสี่ยง", "ตลาด & ระบบ"] as const;

export default function GlossaryPanel() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("ทั้งหมด");

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return TERMS.filter((t) => {
      if (cat !== "ทั้งหมด" && t.cat !== cat) return false;
      if (!kw) return true;
      return (
        t.term.toLowerCase().includes(kw) ||
        t.full.toLowerCase().includes(kw) ||
        t.short.toLowerCase().includes(kw) ||
        t.tip.toLowerCase().includes(kw)
      );
    });
  }, [q, cat]);

  return (
    <section className="space-y-4">
      <div className="t2-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <BookMarked className="w-4 h-4" style={{ color: "var(--teal-ink)" }} /> คลังคำศัพท์การลงทุน ({list.length})
          </h2>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาคำย่อ เช่น P/E, DDM, YoC..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className="px-3 py-1 rounded-full border shrink-0 transition"
              style={
                cat === c
                  ? { background: "var(--teal)", color: "var(--on-teal)", borderColor: "var(--teal)" }
                  : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--border)" }
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {list.map((item) => (
          <div key={item.term} className="t2-card rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-sm" style={{ color: "var(--strong)" }}>{item.term}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: "var(--teal-soft)", color: "var(--teal-ink)" }}>
                {item.cat}
              </span>
            </div>
            <div className="text-[11px] font-medium" style={{ color: "var(--muted)" }}>{item.full}</div>
            <div className="font-semibold leading-snug">{item.short}</div>
            <div className="p-2 rounded-xl text-[11px]" style={{ background: "var(--surface-2)", color: "var(--muted)" }}>
              💡 {item.tip}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
