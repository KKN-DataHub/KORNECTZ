import { MacroEvent, StockHolding, WatchlistItem } from "./types";

// Clean empty default portfolio — no personal holdings exposed!
export const INITIAL_HOLDINGS: StockHolding[] = [];

// Objective Global Index Top 5 Leaders (Nov 21, 2026):
// US (S&P 500, Nasdaq-100, Dow Jones), TH (SET50), EU (STOXX Europe), JP (Nikkei/TSE), CN/HK (Hang Seng/China), IN (Nifty 50)
export const INITIAL_WATCHLIST: WatchlistItem[] = [
  // ── 🇺🇸 US: S&P 500 & Nasdaq-100 Top 5 ──
  {
    sym: "AAPL", yahooSym: "AAPL", name: "Apple Inc. (S&P/Nasdaq #1)", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "เติบโต (Growth)", price: 342.56, dayChg: -1.9, mktCap: "$4.98T", eps: 8.98, pe: 38.2,
    high52: 360.83, low52: 243.42, yield: 0.32, freq: "Quarterly", beta: 1.15, targetEntry: 315,
    note: "อันดับ 1 มูลค่าตลาดโลก (S&P 500 / Nasdaq-100) ระบบนิเวศ iPhone + Services",
    catalyst: "รายได้ Services มาร์จิ้นสูงและการเติบโตของ Apple Intelligence",
  },
  {
    sym: "MSFT", yahooSym: "MSFT", name: "Microsoft Corp. (S&P/Nasdaq/Dow Top 5)", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "เติบโต (Growth)", price: 418.2, dayChg: -2.77, mktCap: "$3.11T", eps: 13.8, pe: 30.3,
    high52: 468.3, low52: 366.5, yield: 0.78, freq: "Quarterly", beta: 1.05, targetEntry: 395,
    note: "ติด Top 5 ทั้ง S&P 500, Nasdaq-100 และ Dow Jones (#3 น้ำหนัก 5.98%)",
    catalyst: "Azure Cloud + AI องค์กร กระแสเงินสดและรายได้ประจำแข็งแกร่ง",
  },
  {
    sym: "GOOGL", yahooSym: "GOOGL", name: "Alphabet Inc. (S&P/Nasdaq Top 5)", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "เติบโต (Growth)", price: 265.29, dayChg: -2.7, mktCap: "$3.25T", eps: 19.15, pe: 13.9,
    high52: 408.61, low52: 264.22, yield: 0.33, freq: "Quarterly", beta: 1.12, targetEntry: 255,
    note: "Top 5 S&P 500 & Nasdaq-100 • Search, YouTube, Google Cloud & Gemini AI",
    catalyst: "P/E ต่ำสุดในกลุ่ม Big Tech ราว 13.9x ขณะที่ Cloud โตต่อเนื่อง",
  },
  {
    sym: "NVDA", yahooSym: "NVDA", name: "NVIDIA Corp. (S&P/Nasdaq Top 5)", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "เติบโต (Growth)", price: 128.0, dayChg: -4.2, mktCap: "$3.14T", eps: 8.8, pe: 14.5,
    high52: 212.2, low52: 86.6, yield: 0.6, freq: "Quarterly", beta: 1.72, targetEntry: 120,
    note: "งบ Q3 FY27 รายได้ $115.8B (+103% YoY) แต่เผชิญวิกฤตเปลี่ยนผ่าน CEO หลัง Jensen Huang ลาออก 12 พ.ย. 69",
    catalyst: "จับตาการแต่งตั้ง CEO ถาวรแทน Colette Kress (รักษาการ) และผลสอบสวนบอร์ด/วุฒิสภา",
  },
  {
    sym: "AMZN", yahooSym: "AMZN", name: "Amazon.com Inc. (S&P/Nasdaq Top 5)", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "เติบโต (Growth)", price: 246.82, dayChg: -4.1, mktCap: "$2.67T", eps: 12.37, pe: 20.0,
    high52: 287.16, low52: 196.0, yield: 0.0, freq: "None", beta: 1.22, targetEntry: 230,
    note: "Top 5 S&P 500 & Nasdaq-100 • ผู้นำ AWS Cloud และ E-Commerce ระดับโลก",
    catalyst: "มาร์จิ้น AWS และธุรกิจโฆษณาที่ขยายตัวต่อเนื่อง",
  },
  // ── 🇺🇸 US: Dow Jones Top 5 by Weight ──
  {
    sym: "GS", yahooSym: "GS", name: "Goldman Sachs (Dow Jones #1)", market: "US", exchange: "NYSE", ccy: "USD",
    group: "ปันผล (Dividend)", price: 790.69, dayChg: -6.71, mktCap: "$228B", eps: 69.56, pe: 11.4,
    high52: 1153.99, low52: 754.0, yield: 2.53, freq: "Quarterly", beta: 1.35, targetEntry: 760,
    note: "อันดับ 1 น้ำหนักดัชนี Dow Jones (9.76%) • วาณิชธนกิจและการบริหารสินทรัพย์",
    catalyst: "ดีล IPO/M&A และค่าธรรมเนียมบริหารความมั่งคั่ง • P/E เพียง 11.4x",
  },
  {
    sym: "CAT", yahooSym: "CAT", name: "Caterpillar Inc. (Dow Jones #2)", market: "US", exchange: "NYSE", ccy: "USD",
    group: "ปันผล (Dividend)", price: 510.45, dayChg: -5.01, mktCap: "$234B", eps: 25.49, pe: 20.0,
    high52: 1073.46, low52: 508.11, yield: 1.28, freq: "Quarterly", beta: 1.18, targetEntry: 495,
    note: "อันดับ 2 น้ำหนักดัชนี Dow Jones (6.30%) • ผู้นำเครื่องจักรหนักและระบบไฟฟ้า Data Center",
    catalyst: "ความต้องการเครื่องกำเนิดไฟฟ้าสำรองและโครงสร้างพื้นฐานทั่วโลก",
  },
  {
    sym: "AMGN", yahooSym: "AMGN", name: "Amgen Inc. (Dow Jones #4)", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "ปันผล (Dividend)", price: 435.64, dayChg: -0.15, mktCap: "$236B", eps: 17.25, pe: 25.3,
    high52: 483.99, low52: 312.53, yield: 2.31, freq: "Quarterly", beta: 0.62, targetEntry: 410,
    note: "อันดับ 4 น้ำหนักดัชนี Dow Jones (5.38%) • ชีวเภสัชภัณฑ์และยารักษาโรคเรื้อรัง",
    catalyst: "หุ้น Defensive สุขภาพ ปันผลมั่นคงและไปป์ไลน์ยารุ่นใหม่",
  },
  {
    sym: "UNH", yahooSym: "UNH", name: "UnitedHealth Group (Dow Jones Top 5)", market: "US", exchange: "NYSE", ccy: "USD",
    group: "ปันผล (Dividend)", price: 339.85, dayChg: 2.87, mktCap: "$305B", eps: 17.52, pe: 19.4,
    high52: 461.62, low52: 255.97, yield: 2.73, freq: "Quarterly", beta: 0.65, targetEntry: 320,
    note: "แกนกลางกลุ่ม Healthcare ของ Dow Jones • ประกันสุขภาพและ Optum",
    catalyst: "กระแสเงินสดมั่นคง ปันผล 2.73% และ Valuation ต่ำกว่าค่าเฉลี่ยในอดีต",
  },

  // ── 🇹🇭 Thailand: SET50 Top 5 by Market Cap ──
  {
    sym: "DELTA", yahooSym: "DELTA.BK", name: "เดลต้า อีเลคโทรนิคส์ (SET50 #1)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "เติบโต (Growth)", price: 173.5, dayChg: -3.88, mktCap: "฿2.25T", eps: 1.95, pe: 89.0,
    high52: 372.0, low52: 155.5, yield: 0.45, freq: "Annual", beta: 1.45, targetEntry: 155,
    note: "อันดับ 1 มูลค่าตลาด SET50 ไทย • ชิ้นส่วนพาวเวอร์ซัพพลาย Data Center & EV",
    catalyst: "อานิสงส์การลงทุน AI Data Center โลก แต่ Valuation ผันผวนสูง",
  },
  {
    sym: "PTT", yahooSym: "PTT.BK", name: "ปตท. (SET50 Top 5)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "ปันผล (Dividend)", price: 32.5, dayChg: 0.0, mktCap: "฿928B", eps: 3.4, pe: 9.6,
    high52: 36.25, low52: 29.75, yield: 6.15, freq: "Semi-Annual", beta: 0.88, targetEntry: 31.0,
    note: "Top 5 SET50 • หุ้นพลังงานแกนกลางไทย ปันผลสูงระดับ ~6% ต่อปี",
    catalyst: "กระแสเงินสดจากธุรกิจก๊าซและบริษัทลูก PTTEP",
  },
  {
    sym: "GULF", yahooSym: "GULF.BK", name: "กัลฟ์ ดีเวลลอปเมนท์ (SET50 Top 5)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "เติบโต (Growth)", price: 61.25, dayChg: 0.41, mktCap: "฿911B", eps: 1.85, pe: 33.1,
    high52: 68.5, low52: 39.75, yield: 1.65, freq: "Annual", beta: 0.95, targetEntry: 56.0,
    note: "Top 5 SET50 • โรงไฟฟ้า โครงสร้างพื้นฐาน ดิจิทัล และ Data Center ไทย",
    catalyst: "รับรู้ส่วนแบ่งกำไรจาก AIS และขยายโรงไฟฟ้าพลังงานสะอาด",
  },
  {
    sym: "AOT", yahooSym: "AOT.BK", name: "ท่าอากาศยานไทย (SET50 Top 5)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "เติบโต (Growth)", price: 60.5, dayChg: -1.63, mktCap: "฿879B", eps: 1.45, pe: 41.7,
    high52: 67.25, low52: 40.0, yield: 1.3, freq: "Annual", beta: 0.85, targetEntry: 55.0,
    note: "Top 5 SET50 • ผู้บริหารสนามบินหลัก 6 แห่งของไทย (สุวรรณภูมิ-ดอนเมือง-ภูเก็ต)",
    catalyst: "จำนวนผู้โดยสารต่างชาติและรายได้สัมปทานเชิงพาณิชย์",
  },
  {
    sym: "ADVANC", yahooSym: "ADVANC.BK", name: "แอดวานซ์ อินโฟร์ เซอร์วิส (SET50 Top 5)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "ปันผล (Dividend)", price: 292.0, dayChg: -0.59, mktCap: "฿868B", eps: 12.1, pe: 24.1,
    high52: 312.0, low52: 200.0, yield: 3.65, freq: "Semi-Annual", beta: 0.58, targetEntry: 275.0,
    note: "Top 5 SET50 • ผู้นำโทรคมนาคมและเน็ตบ้านไทย กระแสเงินสดแกร่ง",
    catalyst: "ARPU มือถือ-เน็ตบ้านเติบโตและขยายธุรกิจ Data Center",
  },

  // ── 🇪🇺 Europe: STOXX Europe Top 5 by Market Cap ──
  {
    sym: "ASML", yahooSym: "ASML", name: "ASML Holding (Europe #1)", market: "EU", exchange: "NASDAQ/AMS", ccy: "USD",
    group: "เติบโต (Growth)", price: 962.0, dayChg: 0.9, mktCap: "$378B", eps: 30.8, pe: 31.2,
    high52: 1110.0, low52: 660.0, yield: 0.82, freq: "Quarterly", beta: 1.41, targetEntry: 880,
    note: "อันดับ 1 หุ้นเทคยุโรป (เนเธอร์แลนด์) • ผู้ผูกขาดเครื่องผลิตชิป EUV รายเดียวในโลก",
    catalyst: "คำสั่งซื้อเครื่อง High-NA EUV จากโรงงานชิป AI ชั้นนำทั่วโลก",
  },
  {
    sym: "MC.PA", yahooSym: "MC.PA", name: "LVMH Moët Hennessy (Europe #2)", market: "EU", exchange: "Euronext Paris", ccy: "EUR",
    group: "เติบโต (Growth)", price: 381.95, dayChg: -2.54, mktCap: "€206B", eps: 21.93, pe: 17.4,
    high52: 654.3, low52: 375.65, yield: 2.15, freq: "Semi-Annual", beta: 1.05, targetEntry: 365,
    note: "Top 5 ยุโรป (ฝรั่งเศส) • เจ้าของ Louis Vuitton, Dior, Tiffany & Moët",
    catalyst: "P/E ปรับลงมาแถว 17.4x ใกล้จุดต่ำสุดรอบ 52 สัปดาห์ รอแรงฟื้นตัวกำลังซื้อเอเชีย",
  },
  {
    sym: "SIE.DE", yahooSym: "SIE.DE", name: "Siemens AG (Europe #3)", market: "EU", exchange: "XETRA (DE)", ccy: "EUR",
    group: "ปันผล (Dividend)", price: 254.65, dayChg: -4.59, mktCap: "€197B", eps: 10.84, pe: 23.5,
    high52: 291.7, low52: 198.0, yield: 2.16, freq: "Annual", beta: 1.12, targetEntry: 235,
    note: "Top 5 ยุโรป (เยอรมนี) • ผู้นำระบบอัตโนมัติโรงงาน โครงข่ายไฟฟ้า และรถไฟ",
    catalyst: "ความต้องการโครงข่ายไฟฟ้าอัจฉริยะ (Smart Grid) และ Automation ภาคอุตสาหกรรม",
  },
  {
    sym: "OR.PA", yahooSym: "OR.PA", name: "L'Oréal S.A. (Europe #4)", market: "EU", exchange: "Euronext Paris", ccy: "EUR",
    group: "ปันผล (Dividend)", price: 435.0, dayChg: -0.36, mktCap: "€232B", eps: 11.79, pe: 36.9,
    high52: 455.75, low52: 338.85, yield: 1.65, freq: "Annual", beta: 0.72, targetEntry: 400,
    note: "Top 5 ยุโรป (ฝรั่งเศส) • ผู้นำอุตสาหกรรมความงามและสกินแคร์อันดับ 1 ของโลก",
    catalyst: "อัตรากำไรขั้นต้นสูงและแบรนด์หรู/เวชสำอางเติบโตดีในตลาดเกิดใหม่",
  },
  {
    sym: "SAP", yahooSym: "SAP", name: "SAP SE (Europe #5)", market: "EU", exchange: "NYSE ADR", ccy: "USD",
    group: "เติบโต (Growth)", price: 198.93, dayChg: -2.13, mktCap: "$247B", eps: 7.6, pe: 26.2,
    high52: 255.9, low52: 144.97, yield: 1.48, freq: "Annual", beta: 1.08, targetEntry: 185,
    note: "Top 5 ยุโรป (เยอรมนี) • ผู้นำซอฟต์แวร์องค์กร ERP และ Cloud ระดับโลก",
    catalyst: "การย้ายฐานลูกค้าองค์กรขึ้น Cloud ERP และฟีเจอร์ Business AI",
  },

  // ── 🇯🇵 Japan: Nikkei / TSE Top 5 ──
  {
    sym: "TM", yahooSym: "TM", name: "Toyota Motor Corp. (Japan #1)", market: "JP", exchange: "NYSE ADR / TSE", ccy: "USD",
    group: "ปันผล (Dividend)", price: 207.49, dayChg: -1.79, mktCap: "$304B", eps: 21.55, pe: 9.6,
    high52: 248.9, low52: 166.1, yield: 2.2, freq: "Semi-Annual", beta: 0.85, targetEntry: 195,
    note: "อันดับ 1 มูลค่าตลาดญี่ปุ่น • ผู้นำรถยนต์ไฮบริดและยอดขายอันดับ 1 ของโลก",
    catalyst: "P/E ต่ำเพียง 9.6x พร้อมกระแสเงินสดแข็งแกร่งจากรถยนต์ Hybrid",
  },
  {
    sym: "MUFG", yahooSym: "MUFG", name: "Mitsubishi UFJ Financial (Japan #2)", market: "JP", exchange: "NYSE ADR / TSE", ccy: "USD",
    group: "ปันผล (Dividend)", price: 18.68, dayChg: -5.03, mktCap: "$226B", eps: 1.53, pe: 12.2,
    high52: 24.26, low52: 15.04, yield: 2.89, freq: "Semi-Annual", beta: 0.92, targetEntry: 17.5,
    note: "อันดับ 2 ญี่ปุ่น • กลุ่มธนาคารที่ใหญ่ที่สุดของญี่ปุ่น (และถือหุ้นใหญ่ใน Morgan Stanley)",
    catalyst: "ได้อานิสงส์ตรงจากการปรับขึ้นดอกเบี้ยนโยบายของธนาคารกลางญี่ปุ่น (BOJ)",
  },
  {
    sym: "9983.T", yahooSym: "9983.T", name: "Fast Retailing / Uniqlo (Japan #3)", market: "JP", exchange: "TSE (Tokyo)", ccy: "JPY",
    group: "เติบโต (Growth)", price: 82220, dayChg: -1.38, mktCap: "¥26.2T", eps: 1765.7, pe: 46.6,
    high52: 88690, low52: 53650, yield: 1.03, freq: "Semi-Annual", beta: 0.95, targetEntry: 76000,
    note: "หุ้นน้ำหนักอันดับ 1 ในดัชนี Nikkei 225 • เจ้าของแบรนด์ UNIQLO และ GU ทั่วโลก",
    catalyst: "การขยายสาขาในยุโรป อเมริกาเหนือ และเอเชียตะวันออกเฉียงใต้",
  },
  {
    sym: "SONY", yahooSym: "SONY", name: "Sony Group Corp. (Japan #4)", market: "JP", exchange: "NYSE ADR / TSE", ccy: "USD",
    group: "เติบโต (Growth)", price: 27.29, dayChg: 0.31, mktCap: "$166B", eps: 1.45, pe: 18.8,
    high52: 29.36, low52: 19.32, yield: 0.55, freq: "Semi-Annual", beta: 1.02, targetEntry: 25.0,
    note: "Top 5 ญี่ปุ่น • ยักษ์ใหญ่เกม PlayStation, เซ็นเซอร์กล้องมือถือ, เพลง และอนิเมะ",
    catalyst: "รายได้ประจำจาก PlayStation Network, Crunchyroll และลิขสิทธิ์เพลงโลก",
  },
  {
    sym: "8035.T", yahooSym: "8035.T", name: "Tokyo Electron (Japan #5)", market: "JP", exchange: "TSE (Tokyo)", ccy: "JPY",
    group: "เติบโต (Growth)", price: 8309, dayChg: -7.06, mktCap: "¥19.4T", eps: 310.9, pe: 26.7,
    high52: 16252, low52: 6012, yield: 1.88, freq: "Semi-Annual", beta: 1.48, targetEntry: 7800,
    note: "Top 5 ญี่ปุ่น • ผู้ผลิตเครื่องจักรเซมิคอนดักเตอร์ระดับท็อปของเอเชีย",
    catalyst: "อานิสงส์วัฏจักรลงทุนโรงงานชิป AI และ HBM Memory ทั่วโลก",
  },

  // ── 🇨🇳 China / Hong Kong: Top 5 Listed Giants ──
  {
    sym: "1398.HK", yahooSym: "1398.HK", name: "ICBC (China #1 Market Cap)", market: "CN", exchange: "HKEX", ccy: "HKD",
    group: "ปันผล (Dividend)", price: 7.89, dayChg: 0.25, mktCap: "HK$3.58T", eps: 1.2, pe: 6.6,
    high52: 8.18, low52: 5.96, yield: 4.71, freq: "Semi-Annual", beta: 0.68, targetEntry: 7.4,
    note: "อันดับ 1 มูลค่าตลาดจีน • ธนาคารพาณิชย์ที่มีสินทรัพย์ใหญ่ที่สุดในโลก",
    catalyst: "P/E เพียง 6.6x และปันผลสูง ~4.7% เป็นหุ้นแกนกลางสายรับเงินสดตลาดฮ่องกง",
  },
  {
    sym: "0700.HK", yahooSym: "0700.HK", name: "Tencent Holdings (China Tech #1)", market: "CN", exchange: "HKEX", ccy: "HKD",
    group: "เติบโต (Growth)", price: 344.0, dayChg: -1.26, mktCap: "HK$3.13T", eps: 30.3, pe: 11.4,
    high52: 639.0, low52: 339.6, yield: 1.54, freq: "Annual", beta: 1.25, targetEntry: 335,
    note: "Top 5 จีน/ฮ่องกง • เจ้าของ WeChat, เกมออนไลน์อันดับ 1 โลก และ Cloud",
    catalyst: "Valuation ถูกมาก (P/E ~11.4x) พร้อมโครงการซื้อหุ้นคืนต่อเนื่อง",
  },
  {
    sym: "0939.HK", yahooSym: "0939.HK", name: "China Construction Bank (China #3)", market: "CN", exchange: "HKEX", ccy: "HKD",
    group: "ปันผล (Dividend)", price: 10.48, dayChg: 0.0, mktCap: "HK$2.83T", eps: 1.56, pe: 6.7,
    high52: 10.73, low52: 7.37, yield: 4.53, freq: "Semi-Annual", beta: 0.65, targetEntry: 9.8,
    note: "Top 5 จีน/ฮ่องกง • ธนาคารรัฐขนาดใหญ่ด้านโครงสร้างพื้นฐานของจีน",
    catalyst: "ปันผลสม่ำเสมอ ~4.5% และ P/E ต่ำเพียง 6.7x",
  },
  {
    sym: "BABA", yahooSym: "BABA", name: "Alibaba Group (China E-Com/AI)", market: "CN", exchange: "NYSE ADR", ccy: "USD",
    group: "เติบโต (Growth)", price: 81.08, dayChg: -2.68, mktCap: "$202B", eps: 7.17, pe: 11.3,
    high52: 181.1, low52: 80.96, yield: 1.3, freq: "Annual", beta: 1.32, targetEntry: 78,
    note: "Top 5 หุ้นจีนยอดนิยมทั่วโลก • ผู้นำ E-Commerce และ Alibaba Cloud / Qwen AI",
    catalyst: "ราคาลงใกล้ฐาน 52 สัปดาห์ (P/E 11.3x) รอมาตรการกระตุ้นเศรษฐกิจจีน",
  },
  {
    sym: "1211.HK", yahooSym: "1211.HK", name: "BYD Company (China EV Leader)", market: "CN", exchange: "HKEX", ccy: "HKD",
    group: "เติบโต (Growth)", price: 62.35, dayChg: -1.34, mktCap: "HK$737B", eps: 4.09, pe: 15.2,
    high52: 113.4, low52: 61.9, yield: 0.66, freq: "Annual", beta: 1.38, targetEntry: 60,
    note: "Top 5 หุ้นจีนที่นักลงทุนทั่วโลกจับตา • ผู้นำรถยนต์ไฟฟ้า EV และแบตเตอรี่ระดับโลก",
    catalyst: "การขยายฐานผลิตและส่งออก EV ไปยุโรป อาเซียน และลาตินอเมริกา",
  },

  // ── 🇮🇳 India: Nifty 50 Top 5 by Market Cap ──
  {
    sym: "RELIANCE.NS", yahooSym: "RELIANCE.NS", name: "Reliance Industries (Nifty 50 #1)", market: "IN", exchange: "NSE India", ccy: "INR",
    group: "เติบโต (Growth)", price: 1377.5, dayChg: 0.14, mktCap: "₹18.6T", eps: 60.68, pe: 22.7,
    high52: 1611.8, low52: 1152.2, yield: 0.44, freq: "Annual", beta: 0.92, targetEntry: 1300,
    note: "อันดับ 1 มูลค่าตลาดอินเดีย (Nifty 50) • พลังงาน, Jio โทรคมนาคม และค้าปลีก",
    catalyst: "การเติบโตของ Jio 5G, Reliance Retail และโครงการพลังงานสะอาด",
  },
  {
    sym: "BHARTIARTL.NS", yahooSym: "BHARTIARTL.NS", name: "Bharti Airtel (Nifty 50 #2)", market: "IN", exchange: "NSE India", ccy: "INR",
    group: "เติบโต (Growth)", price: 2161.7, dayChg: 0.83, mktCap: "₹12.9T", eps: 50.78, pe: 42.6,
    high52: 2174.5, low52: 1726.3, yield: 1.11, freq: "Annual", beta: 0.78, targetEntry: 2000,
    note: "อันดับ 2 อินเดีย • ผู้นำโทรคมนาคมและ 5G ในอินเดียและแอฟริกา",
    catalyst: "การปรับขึ้นค่าบริการ ARPU ในตลาดประชากร 1.4 พันล้านคน",
  },
  {
    sym: "HDB", yahooSym: "HDB", name: "HDFC Bank (Nifty 50 #3)", market: "IN", exchange: "NYSE ADR / NSE", ccy: "USD",
    group: "ปันผล (Dividend)", price: 27.42, dayChg: 4.5, mktCap: "$142B", eps: 1.47, pe: 18.6,
    high52: 37.05, low52: 21.36, yield: 1.49, freq: "Annual", beta: 0.88, targetEntry: 25.5,
    note: "อันดับ 3 อินเดีย • ธนาคารเอกชนรายใหญ่ที่สุดของอินเดีย (ซื้อผ่าน NYSE ADR ได้สะดวก)",
    catalyst: "การเติบโตของสินเชื่อรายย่อยและชนชั้นกลางอินเดีย • P/E 18.6x",
  },
  {
    sym: "IBN", yahooSym: "IBN", name: "ICICI Bank (Nifty 50 #4)", market: "IN", exchange: "NYSE ADR / NSE", ccy: "USD",
    group: "เติบโต (Growth)", price: 35.47, dayChg: 1.6, mktCap: "$126B", eps: 1.75, pe: 20.3,
    high52: 36.19, low52: 25.08, yield: 0.71, freq: "Annual", beta: 0.9, targetEntry: 32.5,
    note: "อันดับ 4 อินเดีย • ธนาคารเอกชนที่เด่นด้าน Digital Banking และ ROE สูง",
    catalyst: "คุณภาพสินทรัพย์แข็งแกร่งและอัตราการเติบโตกำไรสม่ำเสมอ",
  },
  {
    sym: "SBIN.NS", yahooSym: "SBIN.NS", name: "State Bank of India (Nifty 50 #5)", market: "IN", exchange: "NSE India", ccy: "INR",
    group: "ปันผล (Dividend)", price: 1165.1, dayChg: 0.79, mktCap: "₹10.8T", eps: 97.96, pe: 11.9,
    high52: 1234.7, low52: 933.9, yield: 1.49, freq: "Annual", beta: 1.05, targetEntry: 1080,
    note: "อันดับ 5 อินเดีย • ธนาคารรัฐขนาดใหญ่ที่สุดของอินเดีย ครองส่วนแบ่งเงินฝากอันดับ 1",
    catalyst: "P/E ต่ำสุดในกลุ่ม Top 5 อินเดีย (11.9x) รับอานิสงส์การลงทุนโครงสร้างพื้นฐานรัฐ",
  },
];

export const INITIAL_MACRO_EVENTS: MacroEvent[] = [
  {
    id: "ev1",
    title: "มรสุมผู้นำ NVIDIA: Jensen Huang ลาออก (12 พ.ย. 69) แต่งตั้ง Colette Kress รักษาการ CEO",
    date: "21 พ.ย. 69",
    cat: "AI & Tech",
    impact: -8.5,
    prob: 100,
    affected: ["NVDA", "MSFT", "ASML", "DELTA"],
    summary: "ราคาหุ้น NVDA ร่วงจาก $173.73 ลงมาแถว $128 (มูลค่าหายกว่า $1.04 ล้านล้าน) หลังข่าวอื้อฉาวและการลาออกของ Jensen Huang แม้งบ Q3 FY27 รายได้โต 103% เป็น $115.8B และบอร์ดยืนยันยังไม่รับกลับ",
    action: "แยกแยะระหว่างพื้นฐานธุรกิจ (งบยังโตแรง) กับความเสี่ยงธรรมาภิบาล/ผู้นำ หลีกเลี่ยงการทุ่มซื้อก้อนเดียว รอความชัดเจนเรื่อง CEO ถาวร",
    sourceLabel: "NVIDIA Newsroom / TechCrunch",
    sourceUrl: "https://techcrunch.com/2026/11/19/nvidia-ceo-jensen-huangs-affair-with-alleged-chinese-spy-a-timeline/",
  },
  {
    id: "ev2",
    title: "ทิศทางดอกเบี้ย Fed และ BOJ กดดันอัตราแลกเปลี่ยนและ Valuation หุ้นโลก",
    date: "ล่าสุด",
    cat: "Macro / Fed",
    impact: -4.0,
    prob: 70,
    affected: ["AAPL", "MSFT", "TM", "MUFG"],
    summary: "ตลาดจับตาทิศทางดอกเบี้ยสหรัฐฯ และญี่ปุ่น หาก Bond Yield ทรงตัวสูงจะกดดันหุ้น Growth ในระยะสั้น แต่หนุนกลุ่มธนาคารญี่ปุ่น (MUFG) และหุ้น Value",
    action: "กระจายพอร์ตข้ามภูมิภาค (สหรัฐฯ ยุโรป ญี่ปุ่น เอเชีย) และใช้แท็บ Stress Test ประเมินความเสี่ยงค่าเงิน",
    sourceLabel: "Macro Policy Radar",
    sourceUrl: "https://news.google.com",
  },
  {
    id: "ev3",
    title: "เม็ดเงินไหลเข้าตลาดเอเชีย–อินเดีย และหุ้นปันผล SET50",
    date: "ล่าสุด",
    cat: "Defensive",
    impact: 5.0,
    prob: 75,
    affected: ["PTT", "ADVANC", "RELIANCE.NS", "0700.HK"],
    summary: "หุ้นขนาดใหญ่ในอินเดีย (Nifty 50) โตตามเศรษฐกิจในประเทศ ขณะที่หุ้นจีน/ฮ่องกง (P/E ~6–11x) และ SET50 สายปันผล (PTT, ADVANC) ให้ส่วนเผื่อปลอดภัยสูง",
    action: "ใช้แท็บ DDM และปันผล & คุ้มค่า คัดกรองหุ้นที่ P/E ต่ำและกระแสเงินสดมั่นคง",
    sourceLabel: "Global Equity Flow",
    sourceUrl: "https://www.set.or.th",
  },
];

export interface DeepAnalysisResult {
  ticker: string;
  companyName: string;
  verdictBadge: string;
  summaryOneLine: string;
  financialHealth: {
    score: number;
    revenueTrend: string;
    profitMargin: string;
    debtStatus: string;
    cashFlow: string;
    plainSummary: string;
  };
  newsImpact: {
    shortTerm: string;
    longTerm: string;
    catalystWatch: string;
  };
  peers: Array<{ sym: string; name: string; pe: string; growth: string; margin: string; position: string }>;
  bullCase: string[];
  bearCase: string[];
  riskChecklist: Array<{ category: string; level: string; detail: string }>;
}

// Built-in starter 5-angle analyses strictly for Global Index #1 Leaders (Zero personal stocks!)
export const INITIAL_DEEP_ANALYSES: Record<string, DeepAnalysisResult> = {
  AAPL: {
    ticker: "AAPL",
    companyName: "Apple Inc. (S&P 500 & Nasdaq-100 #1)",
    verdictBadge: "ผู้นำอันดับ 1 โลก • คุณภาพสูง / P/E ตึงเล็กน้อย",
    summaryOneLine: "บริษัทมูลค่าตลาดอันดับ 1 ของโลก ($4.98T) เด่นด้วยระบบนิเวศ iPhone + Services มาร์จิ้นสูงและกระแสเงินสดแข็งแกร่งที่สุดกลุ่มหนึ่ง",
    financialHealth: {
      score: 94,
      revenueTrend: "รายได้ Services เติบโตต่อเนื่อง ชดเชยรอบเปลี่ยนเครื่องฮาร์ดแวร์",
      profitMargin: "Gross Margin รวมสูงกว่า 46% โดยกลุ่ม Services สูงกว่า 70%",
      debtStatus: "เงินสดและสินทรัพย์สภาพคล่องมหาศาล โครงสร้างเงินทุนแข็งแกร่งมาก",
      cashFlow: "Free Cash Flow ระดับแสนล้านดอลลาร์ต่อปี ซื้อหุ้นคืนสม่ำเสมอ",
      plainSummary: "งบการเงินแข็งแกร่งระดับท็อปของโลก ความสามารถในการตั้งราคาและฐานผู้ใช้กว่า 2 พันล้านเครื่องสร้างรายได้ประจำต่อเนื่อง",
    },
    newsImpact: {
      shortTerm: "เคลื่อนไหวตามยอดขาย iPhone รุ่นใหม่และบรรยากาศตลาดหุ้นสหรัฐฯ โดยรวม",
      longTerm: "การขยายฟีเจอร์ Apple Intelligence และรายได้บริการสมัครสมาชิกช่วยยกระดับอัตรากำไรระยะยาว",
      catalystWatch: "อัตราการเติบโตของ Services, ยอดขายในจีน และกฎหมายกำกับดูแล App Store ในยุโรป/สหรัฐฯ",
    },
    peers: [
      { sym: "MSFT", name: "Microsoft Corp.", pe: "30.3x", growth: "+15%", margin: "Op. 44%", position: "ผู้นำ Cloud องค์กรและ AI Software" },
      { sym: "GOOGL", name: "Alphabet Inc.", pe: "13.9x", growth: "+13%", margin: "Op. 32%", position: "Valuation ถูกกว่า เด่น Search & Cloud" },
      { sym: "AMZN", name: "Amazon.com", pe: "20.0x", growth: "+12%", margin: "Op. 11%", position: "ผู้นำ AWS Cloud และ E-Commerce" },
    ],
    bullCase: [
      "ฐานผู้ใช้ที่เหนียวแน่น (Switching Cost สูง) และรายได้ Services โตต่อเนื่อง",
      "กระแสเงินสดสูงมาก รองรับโครงการซื้อหุ้นคืนและเพิ่มปันผลทุกปี",
      "ได้ประโยชน์จากการเป็นอุปกรณ์ปลายทางหลักสำหรับ AI ส่วนบุคคล",
    ],
    bearCase: [
      "P/E ราว 38.2x สูงกว่าค่าเฉลี่ยในอดีต ทำให้ Margin of Safety จำกัด",
      "การแข่งขันสมาร์ตโฟนในตลาดจีนและแรงกดดันด้านกฎระเบียบ App Store",
      "การพึ่งพาห่วงโซ่อุปทานในเอเชียต่อความเสี่ยงภูมิรัฐศาสตร์",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ต่ำ", detail: "แบรนด์และระบบนิเวศแข็งแกร่งที่สุดรายหนึ่งของโลก" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "กระแสเงินสดระดับแสนล้านดอลลาร์ต่อปี" },
      { category: "3. กฎระเบียบและนโยบาย", level: "ปานกลาง", detail: "คดีผูกขาด App Store ในสหรัฐฯ และ EU DMA" },
      { category: "4. คู่แข่งและ Disruption", level: "ปานกลาง", detail: "การแข่งขันด้าน AI และสมาร์ตโฟนระดับพรีเมียม" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "สูง", detail: "P/E ~38x ต้องการการเติบโตต่อเนื่องเพื่อรองรับราคา" },
      { category: "6. ปัจจัยมหภาคและภูมิรัฐศาสตร์", level: "ปานกลาง", detail: "ความเสี่ยงภาษีการค้าและตลาดจีน" },
    ],
  },
  NVDA: {
    ticker: "NVDA",
    companyName: "NVIDIA Corporation (อัปเดต 21 พ.ย. 2569)",
    verdictBadge: "งบโตแรงแต่ติดมรสุมผู้นำ • เฝ้าระวัง / รอความชัดเจน CEO",
    summaryOneLine: "พื้นฐานธุรกิจยังแกร่งมาก (งบ Q3 FY27 รายได้ $115.8B โต +103% YoY) แต่หุ้นดิ่งหนักกว่า $1 ล้านล้านหลัง Jensen Huang ลาออก 12 พ.ย. 69 จากข่าวอื้อฉาวและประเด็นความมั่นคง",
    financialHealth: {
      score: 92,
      revenueTrend: "Q3 FY27 รายได้ $115.8B (+103% YoY) • Data Center $107.6B (+110% YoY)",
      profitMargin: "Gross Margin 74.9% • Operating Margin 66.9% (คาด Q4 ~63.3%)",
      debtStatus: "ฐานะเงินสดแข็งแกร่งมาก มีภาระผูกพันการลงทุนพาร์ทเนอร์ที่ต้องติดตาม",
      cashFlow: "กระแสเงินสดอิสระระดับท็อปของโลก ซื้อหุ้นคืนและจ่ายปันผล $1/หุ้นต่อปี",
      plainSummary: "งบการเงินล่าสุด (17 พ.ย. 69) พิสูจน์ว่าความต้องการชิป AI และ Vera Rubin ยังร้อนแรงมาก ปัญหาตอนนี้ไม่ได้อยู่ที่ยอดขาย แต่อยู่ที่วิกฤตความเชื่อมั่นด้านผู้บริหาร",
    },
    newsImpact: {
      shortTerm: "หุ้นร่วงจาก $173.73 (11 พ.ย.) ลงมาแถว $125–$128 หลัง Jensen Huang ลาออก (12 พ.ย.) บอร์ดแต่งตั้ง CFO Colette Kress เป็น Interim CEO และยืนยันยังไม่รับ Huang กลับ",
      longTerm: "NVIDIA ประกาศยุติการขายชิป H200 ในจีนเพื่อลดความเสี่ยงความมั่นคง แต่ต้องพิสูจน์ว่าทีมบริหารชุดใหม่จะรักษาโมเมนตัมระยะยาวได้หรือไม่",
      catalystWatch: "การแต่งตั้ง CEO ถาวร, ผลสอบสวนของคณะกรรมการอิสระและวุฒิสภาสหรัฐฯ, และแนวโน้ม Margin ใน Q4 FY27",
    },
    peers: [
      { sym: "AVGO", name: "Broadcom Inc.", pe: "38x", growth: "+24%", margin: "Op. 54.3%", position: "ได้อานิสงส์ตรงจากกระแสกระจายความเสี่ยงไป Custom AI Chips" },
      { sym: "AMD", name: "Advanced Micro Devices", pe: "38x", growth: "+22%", margin: "Op. 21.2%", position: "หุ้นปรับขึ้นรับโอกาสชิงส่วนแบ่งตลาดช่วง NVDA เปลี่ยนผ่านผู้นำ" },
      { sym: "ASML", name: "ASML Holding", pe: "31.2x", growth: "+18%", margin: "Gross 52%", position: "ผู้ผูกขาดเครื่องผลิตชิปต้นน้ำให้ทั้งอุตสาหกรรม" },
    ],
    bullCase: [
      "งบ Q3 FY27 รายได้พุ่ง 103% เป็น $115.8B และชิป Vera Rubin เริ่มส่งมอบได้แข็งแกร่ง",
      "ราคาหุ้นที่ปรับลงแรงทำให้ Valuation ถูกลงมาก (P/E ~14.5x) เทียบกับการเติบโตจริง",
      "ระบบนิเวศ CUDA และคำสั่งซื้อจาก Hyperscalers ยังผูกแน่นในระยะสั้น–กลาง",
    ],
    bearCase: [
      "วิกฤตการเปลี่ยนผ่านผู้นำ: Huang เคยคุมสายงานตรงกว่า 60 คนและไม่มีทายาทชัดเจน",
      "การสอบสวนจากวุฒิสภาสหรัฐฯ คดีฟ้องร้องผู้ถือหุ้น และความเสี่ยงด้านความมั่นคง",
      "คู่แข่ง (AMD, Broadcom) และชิปที่ Big Tech ทำเองอาจเร่งกินส่วนแบ่งช่วงบริษัทระส่ำ",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ปานกลาง", detail: "ดีมานด์ AI ยังสูงแต่พาร์ทเนอร์อาจกระจายซัพพลายเออร์มากขึ้น" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "รายได้ $115.8B/ไตรมาส มาร์จิ้นสูงมาก งบการเงินแข็งแกร่ง" },
      { category: "3. กฎระเบียบและธรรมาภิบาล/CEO", level: "สูง", detail: "ผลสอบสวนบอร์ด/วุฒิสภาสหรัฐฯ และคดีฟ้องร้องผู้ถือหุ้นจากกรณี Jensen Huang" },
      { category: "4. คู่แข่งและ Disruption", level: "สูง", detail: "AMD และ Broadcom ได้แรงหนุนทันทีในช่วงที่ NVIDIA ขาดผู้ก่อตั้ง" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ปานกลาง", detail: "ราคาลงมามากจนไม่แพงเชิงตัวเลข แต่ตลาดยังให้ส่วนลดความเสี่ยงผู้นำ" },
      { category: "6. ปัจจัยมหภาคและภูมิรัฐศาสตร์", level: "สูง", detail: "ยุติขายชิป H200 ในจีนและความตึงเครียดด้านเทคโนโลยีสหรัฐฯ–จีน" },
    ],
  },
  DELTA: {
    ticker: "DELTA",
    companyName: "บมจ. เดลต้า อีเลคโทรนิคส์ (ประเทศไทย) — SET50 #1",
    verdictBadge: "ผู้นำ SET50 สาย AI/EV • เติบโตสูงแต่ P/E ผันผวน",
    summaryOneLine: "หุ้นมูลค่าตลาดอันดับ 1 ของตลาดหุ้นไทย (฿2.25T) ผลิตพาวเวอร์ซัพพลายและระบบระบายความร้อนสำหรับ AI Data Center และรถยนต์ไฟฟ้าทั่วโลก",
    financialHealth: {
      score: 82,
      revenueTrend: "ยอดขายกลุ่ม Power Electronics สำหรับ AI Data Center เติบโตเด่น",
      profitMargin: "Gross Margin ระดับ ~24–26% แข็งแกร่งกว่าผู้ผลิตชิ้นส่วนทั่วไป",
      debtStatus: "ฐานะการเงินแข็งแกร่ง หนี้สินที่มีภาระดอกเบี้ยต่ำมาก",
      cashFlow: "กระแสเงินสดจากการดำเนินงานเป็นบวกต่อเนื่อง รองรับขยายโรงงานในไทยและอินเดีย",
      plainSummary: "พื้นฐานธุรกิจอยู่ในเมกะเทรนด์ AI และ EV ชัดเจนที่สุดในตลาดหุ้นไทย แต่ราคาหุ้นมีค่า P/E สูงและผันผวนแรง",
    },
    newsImpact: {
      shortTerm: "อ่อนไหวต่อกระแสหุ้น AI โลก (เช่น NVDA) และมาตรการกำกับหลักทรัพย์/เกณฑ์คำนวณดัชนี SET",
      longTerm: "การขยายฐานผลิตในไทยและอินเดียรองรับคำสั่งซื้อ Data Center ระยะยาว",
      catalystWatch: "อัตรากำไรขั้นต้นรายไตรมาส, ภาษี Global Minimum Tax (GMT) และค่าเงินบาท",
    },
    peers: [
      { sym: "GULF", name: "กัลฟ์ ดีเวลลอปเมนท์", pe: "33.1x", growth: "+15%", margin: "EBITDA 35%", position: "โครงสร้างพื้นฐานพลังงานและ Data Center ไทย" },
      { sym: "ADVANC", name: "แอดวานซ์ อินโฟร์", pe: "24.1x", growth: "+12%", margin: "EBITDA 50%", position: "กระแสเงินสดและปันผลมั่นคงกว่า" },
      { sym: "PTT", name: "ปตท.", pe: "9.6x", growth: "+3%", margin: "Yield 6.15%", position: "สาย Value / ปันผลสูงของ SET50" },
    ],
    bullCase: [
      "ได้ประโยชน์ตรงจากการขยายตัวของ AI Server และ Data Center ทั่วโลก",
      "เป็นหุ้นขนาดใหญ่ที่สุดใน SET50 ทำให้กองทุนดัชนีต้องถือครอง",
      "ฐานะการเงินปลอดหนี้สุทธิและขยายโรงงานรองรับดีมานด์ใหม่ต่อเนื่อง",
    ],
    bearCase: [
      "P/E สูงราว 89x ทำให้มีโอกาสปรับฐานแรงหากงบต่ำกว่าคาดหรือตลาด Tech โลกผันผวน",
      "ผลกระทบจากภาษีขั้นต่ำสากล (Global Minimum Tax 15%) ต่อสิทธิประโยชน์ BOI",
      "ความเสี่ยงค่าเงินบาทแข็งค่ากระทบรายได้ส่งออก",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ปานกลาง", detail: "อิงวัฏจักรลงทุน Data Center และยอดขาย EV โลก" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "งบดุลแข็งแกร่ง หนี้สินต่ำ" },
      { category: "3. กฎระเบียบและภาษี", level: "สูง", detail: "เกณฑ์ Global Minimum Tax และเกณฑ์น้ำหนักหุ้นรายตัวใน SET50" },
      { category: "4. คู่แข่งและ Disruption", level: "ปานกลาง", detail: "การแข่งขันด้านราคาในชิ้นส่วน EV" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "สูง", detail: "P/E สูงมากและ Dividend Yield ต่ำ (~0.45%)" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "รายได้ส่วนใหญ่เป็นดอลลาร์ อ่อนไหวต่อ USD/THB" },
    ],
  },
  ASML: {
    ticker: "ASML",
    companyName: "ASML Holding N.V. (Europe #1 Tech Leader)",
    verdictBadge: "ผูกขาดเทคโนโลยี EUV 100% • หุ้นแกนกลางยุโรป",
    summaryOneLine: "บริษัทเทคโนโลยีอันดับ 1 ของยุโรป ($378B) และผู้ผลิตรายเดียวในโลกที่สร้างเครื่องลิโธกราฟี EUV สำหรับผลิตชิป AI ขั้นสูง 2nm/3nm",
    financialHealth: {
      score: 91,
      revenueTrend: "คำสั่งซื้อเครื่อง EUV และ High-NA EUV เติบโตตามรอบลงทุนโรงงานชิปโลก",
      profitMargin: "Gross Margin สูงกว่า 51% จากอำนาจผูกขาดทางเทคโนโลยี",
      debtStatus: "ฐานะเงินสดและงบดุลแข็งแกร่งมาก",
      cashFlow: "รายได้บริการบำรุงรักษาเครื่องจักรที่ติดตั้งแล้วสร้างกระแสเงินสดประจำสูง",
      plainSummary: "มีป้อมปราการทางธุรกิจ (Wide Moat) แกร่งที่สุดบริษัทหนึ่งในโลก เพราะโรงงานชิปทุกแห่งต้องพึ่งเครื่องของ ASML",
    },
    newsImpact: {
      shortTerm: "ผันผวนตามยอดจองเครื่องจักรรายไตรมาส (Bookings) และข่าวคุมส่งออกชิปไปจีน",
      longTerm: "ความต้องการชิปขนาดเล็กกว่า 2nm ทำให้ High-NA EUV เป็นสิ่งจำเป็นในทศวรรษหน้า",
      catalystWatch: "งบลงทุน (CapEx) ของ TSMC, Intel, Samsung และข้อจำกัดส่งออกของรัฐบาลเนเธอร์แลนด์/สหรัฐฯ",
    },
    peers: [
      { sym: "8035.T", name: "Tokyo Electron", pe: "26.7x", growth: "+18%", margin: "Op. 25%", position: "ผู้นำเครื่องจักรชิปจากญี่ปุ่น" },
      { sym: "SAP", name: "SAP SE", pe: "26.2x", growth: "+12%", margin: "Op. 28%", position: "หุ้นซอฟต์แวร์องค์กรอันดับ 1 ยุโรป" },
      { sym: "SIE.DE", name: "Siemens AG", pe: "23.5x", growth: "+8%", margin: "Op. 16%", position: "ยักษ์ใหญ่วิศวกรรมและ Automation ยุโรป" },
    ],
    bullCase: [
      "ผูกขาดเครื่องผลิตชิป EUV รายเดียวในโลก ไม่มีคู่แข่งทดแทนได้ในระยะใกล้",
      "ได้ประโยชน์จากการเติบโตของชิป AI ทุกค่าย ไม่ว่าแบรนด์ใดจะชนะ",
      "มีรายได้บริการหลังการขายที่โตตามจำนวนเครื่องที่ติดตั้งทั่วโลก",
    ],
    bearCase: [
      "ข้อจำกัดการส่งออกและบริการบำรุงรักษาเครื่องจักรให้ลูกค้าในจีน",
      "คำสั่งซื้อกระจุกตัวในลูกค้ารายใหญ่ไม่กี่ราย (TSMC, Samsung, Intel)",
      "ความผันผวนตามวัฏจักรอุตสาหกรรมเซมิคอนดักเตอร์",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ต่ำ", detail: "อำนาจผูกขาดทางเทคโนโลยีสูงมาก" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "อัตรากำไรสูงและงบดุลแข็งแกร่ง" },
      { category: "3. กฎระเบียบและภูมิรัฐศาสตร์", level: "สูง", detail: "มาตรการควบคุมการส่งออกเทคโนโลยีไปจีน" },
      { category: "4. คู่แข่งและ Disruption", level: "ต่ำ", detail: "กำแพงเทคโนโลยีสูงมาก คู่แข่งตามไม่ทันในระยะ 5–10 ปี" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ปานกลาง", detail: "P/E ~31x เหมาะกับการทยอยสะสมเมื่อปรับฐาน" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "อิงวัฏจักร CapEx โลกและค่าเงิน EUR/USD" },
    ],
  },
  TM: {
    ticker: "TM",
    companyName: "Toyota Motor Corporation (Japan #1 Market Cap)",
    verdictBadge: "อันดับ 1 ญี่ปุ่น • Value ถูกมาก (P/E 9.6x) + ผู้นำ Hybrid",
    summaryOneLine: "บริษัทมูลค่าตลาดอันดับ 1 ของญี่ปุ่น ($304B) และผู้ผลิตรถยนต์ยอดขายอันดับ 1 ของโลก เด่นด้วยรถยนต์ไฮบริดที่ทำกำไรสูงในจังหวะตลาด EV ชะลอ",
    financialHealth: {
      score: 88,
      revenueTrend: "ยอดขายรถยนต์ Hybrid ในสหรัฐฯ และทั่วโลกแข็งแกร่งต่อเนื่อง",
      profitMargin: "อัตรากำไรจากการดำเนินงานสูงกว่าค่าเฉลี่ยค่ายรถโลก",
      debtStatus: "เงินสดและสินทรัพย์ลงทุนในเครือมหาศาล (หนี้ส่วนใหญ่มาจากธุรกิจไฟแนนซ์รถยนต์)",
      cashFlow: "กระแสเงินสดมั่นคง จ่ายปันผล ~2.2% พร้อมโครงการซื้อหุ้นคืน",
      plainSummary: "หุ้น Value คุณภาพระดับโลกของญี่ปุ่นที่ซื้อขายใน P/E ต่ำกว่า 10 เท่า พร้อมฐานลูกค้าทั่วโลก",
    },
    newsImpact: {
      shortTerm: "เคลื่อนไหวตามค่าเงินเยน (USD/JPY) และนโยบายภาษีนำเข้ารถยนต์ของสหรัฐฯ",
      longTerm: "กลยุทธ์ Multi-Pathway (Hybrid + PHEV + แบตเตอรี่ Solid-State) ช่วยลดความเสี่ยงช่วงเปลี่ยนผ่านพลังงาน",
      catalystWatch: "ค่าเงินเยน, ยอดขายในอเมริกาเหนือ และความคืบหน้าแบตเตอรี่ Solid-State",
    },
    peers: [
      { sym: "1211.HK", name: "BYD Company", pe: "15.2x", growth: "+22%", margin: "Gross 20%", position: "คู่แข่งหลักด้าน EV และ PHEV จากจีน" },
      { sym: "MUFG", name: "Mitsubishi UFJ", pe: "12.2x", growth: "+10%", margin: "Yield 2.89%", position: "หุ้นอันดับ 2 ญี่ปุ่น รับดอกเบี้ย BOJ" },
      { sym: "SONY", name: "Sony Group", pe: "18.8x", growth: "+9%", margin: "Op. 11%", position: "หุ้นบันเทิงและเซ็นเซอร์ชั้นนำของญี่ปุ่น" },
    ],
    bullCase: [
      "P/E เพียง ~9.6x ถูกมากเมื่อเทียบกับความเป็นผู้นำอันดับ 1 โลก",
      "ได้เปรียบเต็มๆ จากกระแสผู้บริโภคหันมาเลือก Hybrid มากกว่ารถไฟฟ้าล้วน",
      "เครือข่ายผลิตและจำหน่ายแข็งแกร่งในแทบทุกทวีป",
    ],
    bearCase: [
      "การแข่งขันรุนแรงจากค่ายรถ EV จีน (BYD) ในอาเซียนและยุโรป",
      "ความเสี่ยงค่าเงินเยนแข็งค่ากดดันกำไรเมื่อแปลงกลับเป็นเยน",
      "ความเสี่ยงภาษีนำเข้าในตลาดสหรัฐฯ",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ปานกลาง", detail: "อุตสาหกรรมยานยนต์อยู่ในช่วงเปลี่ยนผ่านเทคโนโลยี" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "ฐานะเงินสดและระบบการผลิตมีประสิทธิภาพสูงสุดในอุตสาหกรรม" },
      { category: "3. กฎระเบียบและภาษีการค้า", level: "ปานกลาง", detail: "มาตรการภาษีนำเข้าและมาตรฐานไอเสียโลก" },
      { category: "4. คู่แข่งและ Disruption", level: "สูง", detail: "แรงกดดันจากค่าย EV จีนและเทคโนโลยีขับขี่อัตโนมัติ" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ต่ำ", detail: "P/E 9.6x มีส่วนเผื่อปลอดภัยสูง" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "อ่อนไหวต่อทิศทางค่าเงินเยนและดอกเบี้ย BOJ" },
    ],
  },
  "0700.HK": {
    ticker: "0700.HK",
    companyName: "Tencent Holdings Limited (China Tech #1)",
    verdictBadge: "ยักษ์เทคจีนราคาถูก • P/E 11.4x + ซื้อหุ้นคืนหนัก",
    summaryOneLine: "ผู้นำแพลตฟอร์มดิจิทัลจีน (WeChat 1.3 พันล้านบัญชี, เกมอันดับ 1 โลก, Cloud & Fintech) ซื้อขายใน Valuation ถูกมากเมื่อเทียบกับกระแสเงินสด",
    financialHealth: {
      score: 89,
      revenueTrend: "รายได้โฆษณา Video Accounts และเกมต่างประเทศขยายตัวดี",
      profitMargin: "Gross Margin ปรับขึ้นเหนือ 50% จากการคุมต้นทุนและรายได้มาร์จิ้นสูง",
      debtStatus: "ฐานะเงินสดสุทธิและพอร์ตลงทุนในบริษัทเทคทั่วโลกแข็งแกร่ง",
      cashFlow: "Free Cash Flow สูงมาก นำมาซื้อหุ้นคืนและจ่ายปันผลต่อเนื่อง",
      plainSummary: "ธุรกิจทำเงินสดมหาศาลในระดับ Big Tech โลก แต่ราคาหุ้นถูกกดดันด้วยส่วนลดความเสี่ยงตลาดจีน",
    },
    newsImpact: {
      shortTerm: "อ่อนไหวต่อมาตรการกระตุ้นเศรษฐกิจจีนและบรรยากาศตลาดหุ้นฮ่องกง",
      longTerm: "การนำ AI มาเพิ่มประสิทธิภาพโฆษณาบน WeChat และการขยายเกมสู่ตลาดโลกหนุนกำไรระยะยาว",
      catalystWatch: "ยอดซื้อหุ้นคืนรายไตรมาส, การอนุมัติเกมใหม่ และมาตรการกระตุ้นการบริโภคจีน",
    },
    peers: [
      { sym: "BABA", name: "Alibaba Group", pe: "11.3x", growth: "+7%", margin: "Op. 16%", position: "ผู้นำ E-Commerce และ Cloud จีน" },
      { sym: "1398.HK", name: "ICBC", pe: "6.6x", growth: "+2%", margin: "Yield 4.71%", position: "ธนาคารอันดับ 1 จีน สายปันผลสูง" },
      { sym: "1211.HK", name: "BYD Company", pe: "15.2x", growth: "+22%", margin: "Gross 20%", position: "ผู้นำ EV จีนสายเติบโต" },
    ],
    bullCase: [
      "P/E เพียง 11.4x ถูกมากเทียบกับคุณภาพธุรกิจและมาร์จิ้นระดับ 50%+",
      "WeChat เป็นซูเปอร์แอปที่ขาดไม่ได้ในชีวิตประจำวันของชาวจีน",
      "โครงการซื้อหุ้นคืนต่อเนื่องช่วยหนุน EPS ให้โตเร็วกว่ากำไรสุทธิ",
    ],
    bearCase: [
      "ความเสี่ยงด้านนโยบายรัฐและการกำกับดูแลเทคโนโลยี/เกมในจีน",
      "การชะลอตัวของเศรษฐกิจและการบริโภคภายในประเทศจีน",
      "แรงขายจากผู้ถือหุ้นใหญ่ (Prosus) ที่ทยอยลดสัดส่วนเป็นระยะ",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ต่ำ", detail: "ระบบนิเวศ WeChat และพอร์ตเกมระดับโลกแข็งแกร่งมาก" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "กระแสเงินสดอิสระสูงและฐานะการเงินแกร่ง" },
      { category: "3. กฎระเบียบและนโยบาย", level: "สูง", detail: "ความไม่แน่นอนด้านกฎระเบียบเทคและภูมิรัฐศาสตร์สหรัฐฯ–จีน" },
      { category: "4. คู่แข่งและ Disruption", level: "ปานกลาง", detail: "การแข่งขันเวลาหน้าจอกับ Douyin (ByteDance)" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ต่ำ", detail: "P/E 11.4x ต่ำกว่าค่าเฉลี่ยในอดีตมาก" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "อิงกำลังซื้อจีนและค่าเงิน HKD/CNY" },
    ],
  },
  "RELIANCE.NS": {
    ticker: "RELIANCE.NS",
    companyName: "Reliance Industries Limited (India Nifty 50 #1)",
    verdictBadge: "อันดับ 1 อินเดีย • เกาะเมกะเทรนด์ประชากร 1.4 พันล้านคน",
    summaryOneLine: "กลุ่มธุรกิจมูลค่าตลาดอันดับ 1 ของอินเดีย (₹18.6T) ครอบคลุม Jio โทรคมนาคมเบอร์ 1, Reliance Retail ค้าปลีกเบอร์ 1 และธุรกิจพลังงาน/พลังงานสะอาด",
    financialHealth: {
      score: 86,
      revenueTrend: "รายได้จาก Jio 5G และ Reliance Retail เติบโตแข็งแกร่งตาม GDP อินเดีย",
      profitMargin: "EBITDA กระจายสมดุลระหว่างธุรกิจพลังงานและธุรกิจผู้บริโภคดิจิทัล",
      debtStatus: "หนี้สินสุทธิอยู่ในระดับบริหารจัดการได้ดีเทียบกับกระแสเงินสด",
      cashFlow: "กระแสเงินสดจากธุรกิจ O2C (พลังงาน) ช่วยหล่อเลี้ยงการขยายธุรกิจดิจิทัลและพลังงานใหม่",
      plainSummary: "เป็นตัวแทนเศรษฐกิจอินเดียครบวงจรในหุ้นเดียว ทั้งโครงสร้างพื้นฐานดิจิทัล ค้าปลีก และพลังงาน",
    },
    newsImpact: {
      shortTerm: "เคลื่อนไหวตามค่าการกลั่น (GRM) และกระแสเงินทุนต่างชาติในตลาดอินเดีย",
      longTerm: "โอกาสปลดล็อกมูลค่าหากนำ Jio หรือ Reliance Retail เข้าจดทะเบียนแยก (IPO)",
      catalystWatch: "การปรับขึ้นค่าบริการ Jio ARPU, การขยายสาขาค้าปลีก และความคืบหน้า IPO บริษัทลูก",
    },
    peers: [
      { sym: "BHARTIARTL.NS", name: "Bharti Airtel", pe: "42.6x", growth: "+18%", margin: "EBITDA 52%", position: "คู่แข่งหลักด้านโทรคมนาคมในอินเดีย" },
      { sym: "HDB", name: "HDFC Bank", pe: "18.6x", growth: "+14%", margin: "Yield 1.49%", position: "ธนาคารเอกชนอันดับ 1 อินเดีย (ซื้อผ่าน ADR ได้)" },
      { sym: "SBIN.NS", name: "State Bank of India", pe: "11.9x", growth: "+12%", margin: "Yield 1.49%", position: "ธนาคารรัฐอันดับ 1 อินเดีย P/E ถูกสุด" },
    ],
    bullCase: [
      "ครองอันดับ 1 ทั้งตลาดโทรคมนาคม (Jio) และค้าปลีก (Reliance Retail) ในประเทศที่โตเร็วที่สุดในโลก",
      "P/E ~22.7x สมเหตุสมผลเมื่อเทียบกับอัตราเติบโตของตลาดหุ้นอินเดีย",
      "มี Catalyst ระยะยาวจากการแยก Jio / Retail เข้าตลาดหุ้น",
    ],
    bearCase: [
      "ธุรกิจพลังงาน/ปิโตรเคมี (O2C) ยังผันผวนตามราคาน้ำมันและค่าการกลั่นโลก",
      "งบลงทุนสูงในพลังงานสะอาดและ AI Infrastructure กดดันปันผลระยะสั้น (~0.44%)",
      "ความเสี่ยงค่าเงินรูปีอินเดีย (INR) อ่อนค่า",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ต่ำ", detail: "กระจายหลายธุรกิจหลักที่เป็นโครงสร้างพื้นฐานของอินเดีย" },
      { category: "2. การเงินและหนี้สิน", level: "ปานกลาง", detail: "มีแผนลงทุนขนาดใหญ่ต่อเนื่องแต่กระแสเงินสดรองรับได้" },
      { category: "3. กฎระเบียบและนโยบาย", level: "ปานกลาง", detail: "นโยบายพลังงานและโทรคมนาคมของรัฐบาลอินเดีย" },
      { category: "4. คู่แข่งและ Disruption", level: "ปานกลาง", detail: "แข่งขันกับ Bharti Airtel และค้าปลีกออนไลน์" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ปานกลาง", detail: "P/E ~22.7x ไม่แพงเกินไปสำหรับผู้นำตลาดอินเดีย" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "อิงเศรษฐกิจอินเดียและค่าเงิน INR" },
    ],
  },
};
