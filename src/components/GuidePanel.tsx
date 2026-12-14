"use client";

import React, { useState } from "react";
import { BookOpen, Check, Cloud, Copy, KeyRound, ShieldCheck, Smartphone, Sparkles } from "lucide-react";

export default function GuidePanel({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [copiedCode, setCopiedCode] = useState(false);

  async function handleCopyCodeGs() {
    try {
      const res = await fetch("/Code.gs", { cache: "no-store" });
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2600);
      try {
        window.dispatchEvent(new CustomEvent("korn-toast", { detail: { text: "คัดลอกไฟล์ Code.gs (schema 2) เรียบร้อยแล้ว", tone: "pos" } }));
      } catch {}
    } catch {
      window.open("/Code.gs", "_blank");
    }
  }
  return (
    <section className="space-y-4">
      <div className="t2-card rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" style={{ color: "var(--teal-ink)" }} />
          <h2 className="text-base font-bold">คู่มือการใช้งาน KORNECTZ Invest</h2>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
          แอปนี้ออกแบบให้แยกข้อมูลของใครของมัน 100% — พอร์ตที่คุณเพิ่มจะบันทึกอยู่ในเครื่องของคุณเอง และหากต้องการใช้ AI วิเคราะห์หุ้นหรือบันทึกขึ้น Google Sheet ส่วนตัว สามารถเชื่อมต่อได้ฟรีใน 1 นาทีตามขั้นตอนด้านล่างครับ
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* 1. Install on Phone */}
        <div className="t2-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Smartphone className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
            1. วิธีติดตั้งไว้บนหน้าจอโฮมมือถือ (เหมือนแอปจริง)
          </h3>
          <div className="space-y-2" style={{ color: "var(--muted)" }}>
            <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <strong style={{ color: "var(--ink)" }}>iPhone (Safari):</strong> เปิดลิงก์เว็บนี้ด้วย Safari → กดปุ่ม <strong>แชร์ (สี่เหลี่ยมมีลูกศรขึ้น)</strong> ด้านล่าง → เลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong> → กด <strong>เพิ่ม</strong>
            </div>
            <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
              <strong style={{ color: "var(--ink)" }}>Android (Chrome):</strong> เปิดด้วย Chrome → กดจุด 3 จุดมุมบนขวา → เลือก <strong>เพิ่มลงในหน้าจอหลัก (Install App)</strong>
            </div>
          </div>
        </div>

        {/* 2. Connect Free Gemini API Key */}
        <div className="t2-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <KeyRound className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
            2. วิธีเชื่อม Gemini API Key ฟรี (BYOK)
          </h3>
          <ol className="list-decimal pl-4 space-y-1.5" style={{ color: "var(--muted)" }}>
            <li>เข้าไปที่ <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="underline font-bold" style={{ color: "var(--teal-ink)" }}>aistudio.google.com/apikey</a> แล้วล็อกอินบัญชี Google ของคุณ</li>
            <li>กดปุ่ม <strong>Create API Key</strong> แล้วคัดลอกคีย์ที่ได้ (ขึ้นต้นด้วย <code className="font-mono">AQ.</code> หรือ <code className="font-mono">AIza</code>)</li>
            <li>กลับมาที่แอปนี้ กดปุ่ม <strong>ตั้งค่า & เชื่อมต่อ</strong> แล้ววางคีย์ลงในช่อง <strong>Gemini API Key</strong> กดบันทึก</li>
          </ol>
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3 py-1.5 rounded-lg font-bold text-xs"
            style={{ background: "var(--teal)", color: "var(--on-teal)" }}
          >
            เปิดหน้าตั้งค่า & เชื่อมต่อตอนนี้
          </button>
        </div>

        {/* 3. Personal Google Sheet Sync */}
        <div className="t2-card rounded-2xl p-4 space-y-2.5 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Cloud className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
              3. วิธีผูก Google Sheet ของตัวเอง (ทำครั้งเดียว · รองรับผู้ใช้ทุกคน)
            </h3>
            <button
              type="button"
              onClick={handleCopyCodeGs}
              className="t2-spring-btn px-3 py-1.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 shadow-sm"
              style={
                copiedCode
                  ? { background: "var(--pos)", color: "#fff" }
                  : { background: "var(--teal)", color: "var(--on-teal)" }
              }
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? "คัดลอก Code.gs แล้ว!" : "คัดลอก Code.gs (1 คลิก)"}
            </button>
          </div>
          <p style={{ color: "var(--muted)" }}>
            ข้อมูลทุกอย่างบันทึกในเบราว์เซอร์เครื่องคุณทันทีอยู่แล้ว · ผูกชีตไว้เพื่อสำรองข้อมูล ย้ายเครื่อง และกู้ข้อมูลกลับเมื่อลืม PIN · ข้อมูลอยู่ในชีตของคุณเอง ไม่ปนกับเจ้าของเว็บ
          </p>
          <ol className="list-decimal pl-4 space-y-1.5" style={{ color: "var(--muted)" }}>
            <li>สร้าง Google Sheet ใหม่ในบัญชี Google ของคุณ → เมนู <strong>ส่วนขยาย (Extensions) → Apps Script</strong></li>
            <li>
              ลบโค้ดเดิมในไฟล์ <code className="font-mono">Code.gs</code> ทั้งหมด แล้ววางโค้ด <code className="font-mono">Code.gs</code> รุ่นล่าสุดที่ได้จากเจ้าของเว็บ
              (ส่วนหัวโค้ดต้องมีคำว่า <code className="font-mono">schema 2</code>) → กดบันทึก
            </li>
            <li>
              กด <strong>รูปเฟือง (Project Settings)</strong> ด้านซ้าย → เลื่อนลงไปที่ <strong>Script properties → Add script property</strong> →
              ช่อง Property ใส่ <code className="font-mono">API_SECRET</code> · ช่อง Value ใส่รหัสที่คุณคิดเอง <strong style={{ color: "var(--ink)" }}>ยาวอย่างน้อย 16 ตัว</strong> (แนะนำสุ่ม 32 ตัวขึ้นไป ผสมตัวอักษรและตัวเลข) → Save ·
              จดรหัสนี้เก็บไว้ ใช้ในข้อ 5 และตอนกู้ข้อมูล · ถ้าไม่ตั้งหรือสั้นกว่า 16 ตัว สคริปต์จะไม่ยอมอ่าน/เขียนข้อมูล
            </li>
            <li>
              Deploy:
              <ul className="list-disc pl-4 mt-1 space-y-1">
                <li>
                  <strong style={{ color: "var(--ink)" }}>ติดตั้งครั้งแรก:</strong> <strong>Deploy → New deployment</strong> → รูปเฟืองเลือก <strong>Web app</strong> ·
                  Execute as: <strong>Me</strong> · Who has access: <strong>Anyone</strong> → Deploy → อนุญาตสิทธิ์ → คัดลอก <strong>Web app URL</strong> ที่ลงท้าย <code className="font-mono">/exec</code>
                </li>
                <li>
                  <strong style={{ color: "var(--ink)" }}>อัปเดตโค้ดรุ่นใหม่ / เคยติดตั้งไว้แล้ว:</strong> <strong>Deploy → Manage deployments</strong> → กด <strong>Edit (ดินสอ)</strong> →
                  Version เลือก <strong>New version</strong> → Deploy · URL เดิมใช้ต่อได้ · อย่ากด New deployment ซ้ำ ถ้าในรายการมี deployment อื่นค้างอยู่ให้กด Archive
                  (deployment เก่ายังรันโค้ดรุ่นเก่าและเปิดอ่านข้อมูลได้)
                </li>
              </ul>
            </li>
            <li>
              กลับมาที่แอป → <strong>ตั้งค่า &amp; เชื่อมต่อ</strong> → ข้อ 2 วาง URL <code className="font-mono">/exec</code> ·
              ช่อง <strong>&quot;Secret ของชีตคุณ&quot;</strong> ใส่ค่าเดียวกับ <code className="font-mono">API_SECRET</code> ในข้อ 3 ทุกตัวอักษร → กด <strong>ตรวจสอบ &amp; บันทึก</strong>
            </li>
            <li>กด <strong>บันทึก Sheet</strong> เพื่อส่งข้อมูลในเครื่องขึ้นชีต · ใช้ <strong>ดึงพอร์ตจาก Google Sheet</strong> ตอนเปลี่ยนเครื่องหรือหลังลืม PIN</li>
            <li>ตั้ง PIN ของเครื่องนี้ในหน้าตั้งค่า ข้อ 3 (ตั้งได้หลังผูกชีตแล้ว)</li>
          </ol>
          <div className="p-2.5 rounded-xl border" style={{ borderColor: "var(--amber)", background: "var(--amber-soft)", color: "var(--amber)" }}>
            <strong>เคยใช้สคริปต์รุ่นเก่าอยู่:</strong> ทำสำเนาชีตก่อน (ไฟล์ → ทำสำเนา) แล้วทำข้อ 2–4 แบบ &quot;อัปเดตโค้ดรุ่นใหม่&quot; ให้เสร็จ
            <strong> ก่อนกดปุ่มบันทึก Sheet หรือดึงพอร์ตในแอป</strong> · สคริปต์รุ่นเก่าคุยกับแอปรุ่นนี้ไม่ถูกต้อง อาจเขียนพอร์ตว่างทับชีตได้
          </div>
          <p style={{ color: "var(--muted)" }}>
            <strong style={{ color: "var(--ink)" }}>สำหรับเจ้าของเว็บ:</strong> ใส่รหัสเจ้าของ (<code className="font-mono">WEALTH_API_SECRET</code>) 1 ครั้งในหน้าตั้งค่า เครื่องของคุณจะเชื่อมทั้งคีย์และชีตจาก Vercel อัตโนมัติ ·
            <code className="font-mono"> API_SECRET</code> ในสคริปต์ของเจ้าของต้องเป็นค่าเดียวกับ <code className="font-mono">WEALTH_API_SECRET</code>
          </p>
        </div>

        {/* 4. Overview of Modules */}
        <div className="t2-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
            4. แนะนำเครื่องมือแต่ละแท็บ
          </h3>
          <ul className="list-disc pl-4 space-y-1.5" style={{ color: "var(--muted)" }}>
            <li><strong style={{ color: "var(--ink)" }}>พอร์ต & แถบ 52W:</strong> ดูสัดส่วนพอร์ตและตำแหน่งต้นทุนเทียบราคาปัจจุบันในกรอบ 52 สัปดาห์</li>
            <li><strong style={{ color: "var(--ink)" }}>ประเมินมูลค่า DDM:</strong> คำนวณมูลค่าที่เหมาะสมของหุ้นปันผล 3 กรณี (Bear/Base/Bull) พร้อมตาราง Sensitivity 5×5</li>
            <li><strong style={{ color: "var(--ink)" }}>AI วิเคราะห์ 5 มุม:</strong> วิเคราะห์หุ้นทุกตัวครบสุขภาพการเงิน ข่าวสั้น-ยาว เทียบคู่แข่ง Bull/Bear และเช็กลิสต์ความเสี่ยง 6 ด้าน</li>
            <li><strong style={{ color: "var(--ink)" }}>จำลอง 12 เดือน & หุ้นโลก:</strong> ลองเลื่อนดอกเบี้ย Fed / กลุ่ม Tech / ค่าเงินบาท เพื่อดูผลกระทบต่อพอร์ตทันที</li>
          </ul>
        </div>
      </div>

      <div className="t2-card rounded-2xl p-4 text-xs flex items-start gap-2.5" style={{ color: "var(--muted)" }}>
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--pos)" }} />
        <div>
          <strong style={{ color: "var(--ink)" }}>ความปลอดภัยของข้อมูลและคีย์:</strong> คีย์ API และ URL/Secret Google Sheet ที่คุณกรอกจะถูกจัดเก็บเฉพาะในอุปกรณ์ของคุณเท่านั้น ไม่มีการบันทึกลงฐานข้อมูลกลางของเว็บ · อย่าส่ง URL และ Secret ชีตให้ใคร เพราะใครมีสองค่านี้อ่านและเขียนข้อมูลในชีตของคุณได้ ·
          PIN เก็บในเครื่องในรูปแฮช กันคนที่หยิบเครื่องไปเปิดแอป แต่ไม่ได้เข้ารหัสข้อมูลในเครื่อง ลืม PIN ต้องล้างข้อมูลในเครื่องแล้วดึงกลับจากชีต ·
          ข้อมูลวิเคราะห์ทั้งหมดมีไว้เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน
        </div>
      </div>
    </section>
  );
}
