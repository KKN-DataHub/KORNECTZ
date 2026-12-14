# KORNECTZ Invest — Project & Development Guide (v11)

> คู่มืออ้างอิงกลางของโปรเจกต์ **KORNECTZ Invest** (`kornectzinvest.vercel.app`)  
> ใช้สำหรับ AI / ผู้พัฒนาอ่านก่อนแก้ไขโค้ดทุกครั้ง เพื่อรักษามาตรฐานธีม โลโก้ ความเป็นส่วนตัว และ UX บนมือถือ

---

## 1. Tech Stack & Deployment
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS + Chart.js + Lucide Icons
- **GitHub Repo**: `KKN-DataHub/KORNECTZ-INVEST` (**Private**)
- **Hosting**: Vercel (`kornectzinvest.vercel.app`) — Auto-deploy จาก branch `main`

---

## 2. Design & Branding Rules (ห้ามเปลี่ยน)
- **Theme System**: ใช้ **KORNECTZ Central Theme T2.1** (`src/app/globals.css` + `src/lib/themes.ts`)
  - 16 ชุดสี (กลางวัน 8 สี 06:00–18:00 / กลางคืน 8 สี 18:00–06:00) สลับอัตโนมัติตามเวลา
  - ตัวแปรหลัก: `--navy`, `--hero2`, `--hero3`, `--bar-bg`, `--bg`, `--surface`, `--surface-2`, `--teal`, `--on-teal`, `--pos`, `--neg`, `--amber`
- **Official Logos (`public/`)**:
  - `logo-h-dark.svg` (ใช้บน Header พื้นเข้ม) / `logo-h-light.svg` (ใช้ใน Modal พื้นสว่าง)
  - `logo-v-dark.svg` / `logo-v-light.svg` (ใช้ในหน้า Empty State ตามโหมดสว่าง/มืด)
  - App Icons: `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (มี `?v=8` กันแคช)

---

## 3. Mobile UX Standard
- **Header บนมือถือ (`< sm`)**:
  - สูง 1 แถวบางเฉียบ มี `paddingTop: calc(env(safe-area-inset-top, 0px) + 10px)` กันชน Notch iPhone
  - แสดงเฉพาะ **3 ปุ่มหลัก**: `+` (เพิ่มหุ้น), `✦` (อัปเดตสด), และ **จุดสี** (เปิด Modal เลือกธีม 16 สี)
  - ปุ่ม `บันทึก Sheet`, `สลับ ฿/$`, และ `ตั้งค่า API` ซ่อนบนมือถือแล้วย้ายไปอยู่ในเมนู `•••` ด้านล่าง
- **Bottom Navigation**: Floating Pill Dock (`var(--bar-bg)`) ประกอบด้วย `ภาพรวม`, `การเงิน`, `AI 5 มุม`, `จำลอง`, `•••`

---

## 4. Privacy & BYOK Quota Protection (กฎเหล็ก)
- **Default Portfolio**: `INITIAL_HOLDINGS = []` เสมอ ห้ามใส่หุ้นส่วนตัวเจ้าของเว็บเป็นค่าเริ่มต้น
- **Local Storage**: พอร์ต (`korn_prod_holdings_v7`), บัญชีรายรับ-รายจ่าย (`korn_personal_ledger_v10`), และความมั่งคั่ง (`korn_hub_quick_v7`) เก็บแยกเฉพาะในเครื่องผู้ใช้แต่ละคน
- **API Endpoints (`src/app/api/`)**:
  - `/api/deep-analyze` — วิเคราะห์ 5 มุม + Google News RSS 14 วัน + Google Search Grounding
  - `/api/analyze` — เรดาร์ข่าวโลก + สรุปพอร์ต
  - `/api/parse-slip` — สแกนสลิปโอนเงินไทยด้วย Gemini Vision
  - `/api/portfolio` — ซิงก์ Google Sheet (`WEALTH_SYNC_URL`)
  - **การยืนยันตัวตน**: ใช้ `x-user-gemini-key` / `x-user-sheet-url` ของผู้ใช้เอง หรือ `x-owner-secret` (`WEALTH_API_SECRET`) ของเจ้าของเว็บเท่านั้น
  - `/api/market` — ดึงราคาหุ้นสด + FX (`USD`, `THB`, `JPY`, `HKD`, `EUR`, `INR`) สูงสุด 50 ตัวต่อรอบ

---

## 5. Key Project Files
- `src/components/CockpitApp.tsx` — หน้าหลัก, Header, Mobile Dock, Portfolio, Screener, Global Gurus 13F
- `src/components/PersonalHubPanel.tsx` — ศูนย์การเงิน (แปะสลิป AI / `Ctrl+V`, รายรับ-รายจ่าย, Export CSV, Net Worth)
- `src/components/DeepAnalyzePanel.tsx` — AI วิเคราะห์ 5 มุม (ดึงหุ้นจากพอร์ตผู้ใช้ + Top 5 ครบ 6 ตลาด)
- `src/components/DdmPanel.tsx` — 2-Stage DDM & 5×5 Sensitivity Matrix
- `src/components/GuidePanel.tsx` — คู่มือใช้งาน & ติดตั้งลง Home Screen
- `src/lib/defaultData.ts` — หุ้น Top 5 ครบ 6 ตลาดใหญ่ (`US`, `TH`, `EU`, `JP`, `CN`, `IN`) รวม 34 ตัว + บทวิเคราะห์ตั้งต้นผู้นำดัชนี
- `src/lib/finance.ts` & `src/lib/types.ts` — คำนวณพอร์ตและรองรับ 6 สกุลเงินรวม `INR (₹)`

## v14 Upgrades (Interactive Charts, Icon-First UI, Investment Glossary & Unified Navigation)
- **Individual Stock Charts (`/api/chart` + `StockChartCard.tsx`)**: Interactive Chart.js price history (`1M`–`5Y`) with dashed Cost / DDM Fair Value reference lines embedded in Portfolio, DDM Valuation, AI 5-Angle Analysis, Dividend table, and Watchlist/Screener cards.
- **Investment Glossary (`GlossaryPanel.tsx`)**: Searchable Thai-English glossary of 18 core investing abbreviations (`P/E`, `EPS`, `Yield`, `YoC`, `DDM`, `MoS`, `52W`, `Beta`, `DCA`, `ROE`, `FCF`, `ADR`, `13F`, `Net Worth`, `BYOK`, etc.).
- **Unified Top–Bottom Navigation (Zero Duplicates)**: 4 consistent main pillars (`พอร์ต`, `การเงิน`, `AI`, `ตลาด`) with strictly contextual top sub-pills; mobile `•••` menu contains only non-duplicated utility & learning links (`คำศัพท์ลงทุน`, `คู่มือใช้งาน`, `บันทึก Sheet`, `สลับ ฿/$`, `ตั้งค่า API/Sheet`).
- **Icon-First Compact Copy**: Trimmed verbose helper prose across cards and replaced with crisp Lucide icons and status badges.
