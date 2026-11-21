# KORN Invest Cockpit — Production PWA (KORNECTZ T2.1)

แพลตฟอร์มติดตามพอร์ตหุ้นทั่วโลก + วิเคราะห์ปันผล + Gemini AI + ล็อก PIN ส่วนตัว + ติดตั้งเป็นแอปมือถือ (PWA)

## วิธีนำขึ้น GitHub (`KKN-DataHub`) และ Deploy ฟรีบน Vercel

1. สร้าง Repository ใหม่แบบ **Private** บน GitHub ชื่อ `korn-invest` (`https://github.com/KKN-DataHub/korn-invest`)
2. เปิด PowerShell ในโฟลเดอร์ `korn-invest-platform` แล้วรัน:
   ```powershell
   git init
   git add .
   git commit -m "Initial KORN Invest Cockpit T2.1"
   git branch -M main
   git remote add origin https://github.com/KKN-DataHub/korn-invest.git
   git push -u origin main
   ```
   *(ไฟล์ `.gitignore` จะกัน `.env.local` และ `node_modules` ไม่ให้หลุดขึ้น GitHub ให้อัตโนมัติ)*
3. เข้า [vercel.com](https://vercel.com) → Add New Project → เลือก `KKN-DataHub/korn-invest`
4. เพิ่ม **Environment Variables** 4 ตัว:
   - `GEMINI_API_KEY`
   - `WEALTH_SYNC_URL`
   - `WEALTH_API_SECRET`
   - `APP_PIN` (เช่น `2536` หรือรหัส 4–6 หลักที่คุณต้องการ)
5. กด **Deploy** แล้วเปิดลิงก์บนมือถือ → กด **Add to Home Screen** เพื่อใช้งานแบบแอปเต็มจอครับ
