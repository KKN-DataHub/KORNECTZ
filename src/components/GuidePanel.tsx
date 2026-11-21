"use client";

import React from "react";
import { BookOpen, Cloud, KeyRound, ShieldCheck, Smartphone, Sparkles } from "lucide-react";

export default function GuidePanel({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <section className="space-y-4">
      <div className="t2-card rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" style={{ color: "var(--teal-ink)" }} />
          <h2 className="text-base font-bold">คู่มือการใช้งาน KORN Invest Super App</h2>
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
        <div className="t2-card rounded-2xl p-4 space-y-2.5">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Cloud className="w-4 h-4" style={{ color: "var(--teal-ink)" }} />
            3. วิธีบันทึกและซิงก์พอร์ตขึ้น Google Sheet ของตัวเอง
          </h3>
          <ul className="list-disc pl-4 space-y-1.5" style={{ color: "var(--muted)" }}>
            <li><strong style={{ color: "var(--ink)" }}>เก็บในเครื่องอัตโนมัติ:</strong> ทุกครั้งที่กดเพิ่ม/แก้/ลบหุ้น ข้อมูลจะบันทึกในเบราว์เซอร์เครื่องคุณทันที</li>
            <li><strong style={{ color: "var(--ink)" }}>ซิงก์ขึ้น Google Sheet ส่วนตัว:</strong> หากต้องการกดปุ่ม <strong>บันทึก Sheet</strong> ให้สร้าง Google Apps Script Web App บนชีตของตัวเอง แล้วนำลิงก์ลงท้าย <code className="font-mono">/exec</code> มาวางในหน้าตั้งค่า (ข้อมูลจะไม่ไปปนกับเจ้าของเว็บ)</li>
            <li><strong style={{ color: "var(--ink)" }}>สำหรับเจ้าของเว็บ:</strong> ใส่รหัสเจ้าของ (<code className="font-mono">WEALTH_API_SECRET</code>) 1 ครั้งในหน้าตั้งค่า เครื่องของคุณจะเชื่อมทั้งคีย์และชีตจาก Vercel อัตโนมัติ</li>
          </ul>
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
          <strong style={{ color: "var(--ink)" }}>ความปลอดภัยของข้อมูลและคีย์:</strong> คีย์ API และ URL Google Sheet ที่คุณกรอกจะถูกจัดเก็บเฉพาะในอุปกรณ์ของคุณเท่านั้น ไม่มีการบันทึกลงฐานข้อมูลกลางของเว็บ และข้อมูลวิเคราะห์ทั้งหมดมีไว้เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน
        </div>
      </div>
    </section>
  );
}
