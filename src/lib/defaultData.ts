import { MacroEvent, StockHolding, WatchlistItem } from "./types";

// Clean empty default portfolio — no personal holdings exposed!
export const INITIAL_HOLDINGS: StockHolding[] = [];

// Curated interesting Global & Thai stocks for discovery (anyone can 1-click add to their own portfolio)
export const INITIAL_WATCHLIST: WatchlistItem[] = [
  {
    sym: "NVDA", yahooSym: "NVDA", name: "NVIDIA Corp.", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "Magnificent Growth", price: 185.6, dayChg: 1.4, mktCap: "$4.54T", eps: 4.5, pe: 41.2, fwdPe: 29.5,
    high52: 212.2, low52: 86.6, yield: 0.02, freq: "Quarterly", beta: 1.72, targetEntry: 165,
    note: "ผู้นำชิป AI Data Center และระบบนิเวศ CUDA",
    catalyst: "ความต้องการชิป AI รุ่นใหม่จาก Hyperscalers ทั่วโลก",
  },
  {
    sym: "MSFT", yahooSym: "MSFT", name: "Microsoft Corp.", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "Magnificent Growth", price: 418.2, dayChg: 0.6, mktCap: "$3.11T", eps: 13.8, pe: 30.3, fwdPe: 26.8,
    high52: 468.3, low52: 366.5, yield: 0.78, freq: "Quarterly", beta: 1.05, targetEntry: 395,
    note: "Azure Cloud + Copilot องค์กร รายได้ประจำแข็งแกร่ง",
    catalyst: "การเติบโตของ Azure AI และมาร์จิ้นซอฟต์แวร์องค์กร",
  },
  {
    sym: "AVGO", yahooSym: "AVGO", name: "Broadcom Inc.", market: "US", exchange: "NASDAQ", ccy: "USD",
    group: "Magnificent Growth", price: 332.1, dayChg: 1.1, mktCap: "$1.55T", eps: 8.6, pe: 38.6, fwdPe: 28.4,
    high52: 365.0, low52: 145.0, yield: 0.78, freq: "Quarterly", beta: 1.38, targetEntry: 300,
    note: "Custom AI Chips (ASIC) + โครงข่าย Data Center + VMware",
    catalyst: "ดีลชิป AI เฉพาะทางกับ Big Tech และกระแสเงินสดสูง",
  },
  {
    sym: "SCHD", yahooSym: "SCHD", name: "Schwab US Dividend Equity ETF", market: "US", exchange: "NYSE Arca", ccy: "USD",
    group: "Cash Flow Machine", price: 29.8, dayChg: 0.2, mktCap: "$66B", eps: 1.75, pe: 17.0,
    high52: 31.2, low52: 24.8, yield: 3.55, freq: "Quarterly", beta: 0.78, targetEntry: 28.0,
    note: "ETF หุ้นปันผลคุณภาพสูงสหรัฐฯ 100 ตัว โตปันผลต่อเนื่อง",
    catalyst: "แกนกลางสาย Cash Flow กระจายความเสี่ยงและค่าธรรมเนียมต่ำ 0.06%",
  },
  {
    sym: "O", yahooSym: "O", name: "Realty Income Corp.", market: "US", exchange: "NYSE", ccy: "USD",
    group: "Cash Flow Machine", price: 58.4, dayChg: 0.3, mktCap: "$51B", eps: 4.2, pe: 13.9,
    high52: 64.9, low52: 50.7, yield: 5.45, freq: "Monthly", beta: 0.85, targetEntry: 54.0,
    note: "REIT ปันผลรายเดือน (The Monthly Dividend Company)",
    catalyst: "ได้อานิสงส์ตรงหากดอกเบี้ยพันธบัตรสหรัฐฯ ปรับลดลง",
  },
  {
    sym: "TSM", yahooSym: "TSM", name: "Taiwan Semiconductor (TSMC)", market: "ASIA", exchange: "NYSE ADR", ccy: "USD",
    group: "Magnificent Growth", price: 278.5, dayChg: 1.5, mktCap: "$1.44T", eps: 10.6, pe: 26.3, fwdPe: 21.8,
    high52: 311.4, low52: 141.2, yield: 1.18, freq: "Quarterly", beta: 1.32, targetEntry: 255,
    note: "โรงงานผลิตชิป AI ระดับ 2nm/3nm เบอร์หนึ่งของโลก",
    catalyst: "กำลังการผลิต CoWoS เต็มยาวและอำนาจขึ้นราคาสูง",
  },
  {
    sym: "ASML", yahooSym: "ASML", name: "ASML Holding N.V.", market: "EU", exchange: "NASDAQ/AMS", ccy: "USD",
    group: "Magnificent Growth", price: 962.0, dayChg: 0.9, mktCap: "$378B", eps: 30.8, pe: 31.2, fwdPe: 27.0,
    high52: 1110.0, low52: 660.0, yield: 0.82, freq: "Quarterly", beta: 1.41, targetEntry: 880,
    note: "ผู้ผูกขาดเครื่องผลิตชิป EUV รายเดียวในโลก",
    catalyst: "คำสั่งซื้อ High-NA EUV จาก TSMC, Intel และ Samsung",
  },
  {
    sym: "KTB", yahooSym: "KTB.BK", name: "ธนาคารกรุงไทย (KTB)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "Cash Flow Machine", price: 44.0, dayChg: 0.5, mktCap: "฿615B", eps: 3.57, pe: 12.3,
    high52: 46.5, low52: 20.5, yield: 6.07, freq: "Semi-Annual", beta: 0.76, targetEntry: 40.0,
    note: "หุ้นปันผลไทยเกิน 4% ที่ราคาปิดเติบโตต่อเนื่อง",
    catalyst: "ROE แข็งแกร่ง ฐานลูกค้าภาครัฐและแอปเป๋าตัง",
  },
  {
    sym: "TCAP", yahooSym: "TCAP.BK", name: "ทุนธนชาต (TCAP)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "Cash Flow Machine", price: 81.5, dayChg: 0.2, mktCap: "฿85B", eps: 8.34, pe: 9.8,
    high52: 85.0, low52: 47.0, yield: 4.29, freq: "Semi-Annual", beta: 0.65, targetEntry: 76.0,
    note: "โฮลดิ้งการเงินปันผลสม่ำเสมอ + ซื้อหุ้นคืน",
    catalyst: "สัดส่วนจ่ายปันผลสมดุลและมีส่วนแบ่งกำไรจาก TTB/MBK",
  },
  {
    sym: "ADVANC", yahooSym: "ADVANC.BK", name: "แอดวานซ์ อินโฟร์ เซอร์วิส", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "Cash Flow Machine", price: 292.0, dayChg: 0.3, mktCap: "฿868B", eps: 12.1, pe: 24.1,
    high52: 312.0, low52: 200.0, yield: 3.65, freq: "Semi-Annual", beta: 0.58, targetEntry: 275.0,
    note: "ผู้นำโทรคมนาคมและอินเทอร์เน็ตบ้านไทย กระแสเงินสดแกร่ง",
    catalyst: "ARPU มือถือและเน็ตบ้านฟื้นตัว + ธุรกิจ Data Center",
  },
  {
    sym: "PTT", yahooSym: "PTT.BK", name: "ปตท. (PTT)", market: "TH", exchange: "SET (BKK)", ccy: "THB",
    group: "Cash Flow Machine", price: 32.5, dayChg: 0.0, mktCap: "฿928B", eps: 3.4, pe: 9.6,
    high52: 36.25, low52: 29.75, yield: 6.15, freq: "Semi-Annual", beta: 0.88, targetEntry: 31.0,
    note: "หุ้นพลังงานแกนกลางไทย ปันผลระดับ 6% ต่อปี",
    catalyst: "กระแสเงินสดจากก๊าซและบริษัทลูก PTTEP",
  },
];

export const INITIAL_MACRO_EVENTS: MacroEvent[] = [
  {
    id: "ev1",
    title: "Big Tech เดินหน้าลงทุน AI CapEx ต่อเนื่อง แรงหนุนห่วงโซ่ชิปโลก",
    date: "ล่าสุด",
    cat: "AI & Tech",
    impact: 7.5,
    prob: 85,
    affected: ["NVDA", "MSFT", "AVGO", "TSM", "ASML"],
    summary: "ผู้ให้บริการคลาวด์รายใหญ่ยังคงขยายงบลงทุน Data Center และชิป AI ทำให้ความต้องการ GPU และ Custom ASIC สูงต่อเนื่อง",
    action: "ทยอยสะสมหุ้นโครงสร้างพื้นฐาน AI เมื่อราคาย่อตัวลงใกล้แนวรับ และคุมสัดส่วนไม่ให้กระจุกตัวเกินแผน",
    sourceLabel: "Global Business & Tech Outlook",
    sourceUrl: "https://news.google.com",
  },
  {
    id: "ev2",
    title: "ทิศทางดอกเบี้ย Fed และอัตราผลตอบแทนพันธบัตรสหรัฐฯ ผันผวน",
    date: "ล่าสุด",
    cat: "Macro / Fed",
    impact: -4.0,
    prob: 70,
    affected: ["O", "SCHD", "NVDA", "MSFT"],
    summary: "ตลาดจับตาตัวเลขเงินเฟ้อและการจ้างงานสหรัฐฯ หาก Bond Yield ทรงตัวสูงจะกดดันมูลค่าหุ้น Growth และกลุ่ม REIT ในระยะสั้น",
    action: "รักษาสมดุลระหว่างหุ้นเติบโตกับหุ้นปันผลกระแสเงินสดสูง และใช้สไลเดอร์ Stress Test ประเมินความเสี่ยงค่าเงิน",
    sourceLabel: "Macro Policy Radar",
    sourceUrl: "https://news.google.com",
  },
  {
    id: "ev3",
    title: "หุ้นปันผลไทยกลุ่มธนาคารและสื่อสารยังเด่นด้าน Yield เทียบเงินฝาก",
    date: "ล่าสุด",
    cat: "Defensive",
    impact: 5.0,
    prob: 78,
    affected: ["KTB", "TCAP", "ADVANC", "PTT"],
    summary: "หุ้นธนาคารไทยหลายแห่งเพิ่มอัตราการจ่ายปันผลและซื้อหุ้นคืน ทำให้ Dividend Yield อยู่ในระดับ 4–6%+ ดึงดูดเงินลงทุนสายกระแสเงินสด",
    action: "ใช้แท็บ DDM ประเมินมูลค่าเทียบราคาตลาดและเช็กตารางความอ่อนไหวก่อนเข้าซื้อ",
    sourceLabel: "SET Dividend Watch",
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

// Built-in starter 5-angle analyses so anyone can explore immediately without API setup!
export const INITIAL_DEEP_ANALYSES: Record<string, DeepAnalysisResult> = {
  NVDA: {
    ticker: "NVDA",
    companyName: "NVIDIA Corporation",
    verdictBadge: "ผู้นำ AI ระดับโลก • ทยอยสะสมเมื่อย่อ",
    summaryOneLine: "ครองส่วนแบ่งชิป AI Data Center เกิน 80% กำไรและกระแสเงินสดแข็งแกร่งมาก แต่ Valuation สะท้อนความคาดหวังสูง",
    financialHealth: {
      score: 94,
      revenueTrend: "เติบโตระดับสูงจากกลุ่ม Data Center",
      profitMargin: "Gross Margin > 70% และ Net Margin > 50%",
      debtStatus: "หนี้สินต่ำมาก เงินสดสุทธิเป็นบวกสูง",
      cashFlow: "Free Cash Flow มหาศาล รองรับ R&D และซื้อหุ้นคืน",
      plainSummary: "งบการเงินแข็งแกร่งระดับท็อปของโลก ทำกำไรต่อยอดขายได้สูงผิดปกติและแทบไม่มีความเสี่ยงด้านหนี้สิน",
    },
    newsImpact: {
      shortTerm: "ราคาผันผวนแรงตามข่าวจำกัดการส่งออกชิปและงบลงทุนรายไตรมาสของ Big Tech",
      longTerm: "ความต้องการประมวลผล AI Inference และ Sovereign AI ทั่วโลกยังขยายตัวต่อเนื่องหลายปี",
      catalystWatch: "ยอดส่งมอบสถาปัตยกรรมชิปรุ่นใหม่และอัตรากำไรขั้นต้นรายไตรมาส",
    },
    peers: [
      { sym: "AMD", name: "Advanced Micro Devices", pe: "38x", growth: "+22%", margin: "52%", position: "ผู้ท้าชิงอันดับ 2 ด้าน GPU Data Center" },
      { sym: "AVGO", name: "Broadcom Inc.", pe: "38x", growth: "+24%", margin: "65%", position: "ผู้นำ Custom AI Chips (ASIC) ให้ Hyperscalers" },
      { sym: "TSM", name: "TSMC", pe: "26x", growth: "+25%", margin: "56%", position: "ผู้ผลิตชิปต้นน้ำให้ทั้ง NVDA และคู่แข่ง" },
    ],
    bullCase: [
      "ระบบนิเวศซอฟต์แวร์ CUDA สร้างความได้เปรียบที่คู่แข่งเจาะยาก",
      "ฐานลูกค้าองค์กรและรัฐบาลทั่วโลกเริ่มสร้างโครงสร้างพื้นฐาน AI ของตนเอง",
      "กระแสเงินสดอิสระสูงมาก ทำให้พัฒนาชิปรุ่นใหม่ได้เร็วกว่าคู่แข่งทุกปี",
    ],
    bearCase: [
      "ลูกค้ารายใหญ่ (Google, Amazon, Meta) พัฒนาชิป AI ใช้เองมากขึ้น",
      "ความเสี่ยงด้านภูมิรัฐศาสตร์และมาตรการคุมส่งออกชิปไปยังจีน",
      "หากวัฏจักร AI CapEx ชะลอตัว ราคาหุ้นอาจปรับฐานแรงจากฐาน P/E ที่สูง",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ปานกลาง", detail: "ขึ้นกับวัฏจักรการลงทุน Data Center ของลูกค้ารายใหญ่ไม่กี่ราย" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "เงินสดสูงกว่าหนี้สินมาก สภาพคล่องแข็งแกร่ง" },
      { category: "3. กฎระเบียบและนโยบาย", level: "สูง", detail: "มาตรการควบคุมการส่งออกเทคโนโลยีขั้นสูงระหว่างสหรัฐฯ-จีน" },
      { category: "4. คู่แข่งและ Disruption", level: "ปานกลาง", detail: "ชิป Custom ASIC จาก Broadcom/Big Tech เริ่มกินส่วนแบ่งงาน Inference" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "สูง", detail: "ตลาดคาดหวังการเติบโตสูง หากงบพลาดเป้าเล็กน้อยราคาจะผันผวนแรง" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "อ่อนไหวต่อทิศทางดอกเบี้ยสหรัฐฯ และภาวะ Risk-off ของกลุ่ม Tech" },
    ],
  },
  KTB: {
    ticker: "KTB",
    companyName: "ธนาคารกรุงไทย จำกัด (มหาชน)",
    verdictBadge: "หุ้นปันผลแกร่ง • ถือรับกระแสเงินสด",
    summaryOneLine: "ธนาคารขนาดใหญ่ที่ได้เปรียบด้านสินเชื่อภาครัฐและแพลตฟอร์มดิจิทัล ปันผลสูงกว่า 5–6% และราคาปิดเติบโตสม่ำเสมอ",
    financialHealth: {
      score: 84,
      revenueTrend: "รายได้ดอกเบี้ยและค่าธรรมเนียมทรงตัวแข็งแกร่ง",
      profitMargin: "ROE ระดับ ~11.5% สูงกว่าค่าเฉลี่ยแบงก์ใหญ่ไทย",
      debtStatus: "เงินกองทุน (BIS Ratio) และ Coverage Ratio อยู่ในระดับปลอดภัยสูง",
      cashFlow: "กระแสเงินสดและกำไรสะสมรองรับการจ่ายปันผลสม่ำเสมอ",
      plainSummary: "ฐานะการเงินมั่นคง สำรองหนี้เสียสูง และมีความเสี่ยงลูกหนี้ต่ำกว่าค่าเฉลี่ยเพราะมีสัดส่วนสินเชื่อภาครัฐสูง",
    },
    newsImpact: {
      shortTerm: "อ่อนไหวต่อมติอัตราดอกเบี้ยนโยบาย กนง. ที่กระทบส่วนต่างดอกเบี้ยสุทธิ (NIM)",
      longTerm: "ฐานผู้ใช้แอปเป๋าตังและระบบนิเวศดิจิทัลช่วยลดต้นทุนเงินฝากระยะยาว",
      catalystWatch: "อัตราการจ่ายปันผล (Payout Ratio), คุณภาพหนี้ SME และทิศทางดอกเบี้ยไทย",
    },
    peers: [
      { sym: "BBL", name: "ธนาคารกรุงเทพ", pe: "8.2x", growth: "+5%", margin: "ROE 7.3%", position: "สินเชื่อธุรกิจขนาดใหญ่และต่างประเทศแกร่ง" },
      { sym: "TISCO", name: "ทิสโก้ไฟแนนเชียล", pe: "12.5x", growth: "+2%", margin: "ROE 16.3%", position: "ปันผลสูงมาก (~7-8%) เน้นเช่าซื้อและเวลธ์" },
      { sym: "TTB", name: "ทหารไทยธนชาต", pe: "9.5x", growth: "+8%", margin: "ROE 9.0%", position: "เด่นด้านสิทธิประโยชน์ทางภาษีและซื้อหุ้นคืน" },
    ],
    bullCase: [
      "สัดส่วนสินเชื่อภาครัฐและพนักงานรัฐวิสาหกิจสูง ช่วยคุม NPL ได้ดี",
      "อัตราเงินปันผลระดับ ~5–6% น่าสนใจมากเมื่อเทียบกับดอกเบี้ยเงินฝาก",
      "ประสิทธิภาพการทำกำไร (ROE) พัฒนาขึ้นชัดเจนต่อเนื่อง",
    ],
    bearCase: [
      "หาก กนง. ลดดอกเบี้ยต่อเนื่องอาจกดดัน NIM ในระยะสั้น",
      "เศรษฐกิจไทยโตช้าและหนี้ครัวเรือนสูงจำกัดการเติบโตของสินเชื่อใหม่",
      "ราคาหุ้นปรับขึ้นมาพอสมควรแล้ว ควรเช็ก Upside ผ่านแท็บ DDM ก่อนไล่ซื้อ",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ปานกลาง", detail: "การเติบโตสินเชื่อผูกกับ GDP ไทยที่ฟื้นตัวช้า" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "เงินกองทุนและสำรองหนี้เสียอยู่ในเกณฑ์แข็งแกร่งมาก" },
      { category: "3. กฎระเบียบและนโยบาย", level: "ปานกลาง", detail: "มาตรการช่วยเหลือลูกหนี้และเกณฑ์ของ ธปท." },
      { category: "4. คู่แข่งและ Disruption", level: "ปานกลาง", detail: "Virtual Bank รายใหม่ที่จะเริ่มเข้ามาแข่งขันในตลาดรายย่อย" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ต่ำ", detail: "P/E และ P/BV ยังอยู่ในระดับไม่แพงเมื่อเทียบกับปันผลที่ได้" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "อ่อนไหวต่อวัฏจักรดอกเบี้ยไทยและกำลังซื้อในประเทศ" },
    ],
  },
  SCHD: {
    ticker: "SCHD",
    companyName: "Schwab U.S. Dividend Equity ETF",
    verdictBadge: "แกนกลางสายปันผล US • DCA ระยะยาว",
    summaryOneLine: "กองทุน ETF รวมหุ้นปันผลคุณภาพสูงสหรัฐฯ 100 บริษัท คัดกรองกระแสเงินสดและประวัติจ่ายปันผล 10 ปีต่อเนื่อง ค่าธรรมเนียมต่ำมาก 0.06%",
    financialHealth: {
      score: 90,
      revenueTrend: "กระจายใน 100 บริษัทชั้นนำสหรัฐฯ รายได้มั่นคง",
      profitMargin: "คัดเฉพาะบริษัทที่ ROE และ Cash Flow-to-Debt สูง",
      debtStatus: "ความเสี่ยงรายบริษัทต่ำเพราะกระจายความเสี่ยงอัตโนมัติ",
      cashFlow: "อัตราเติบโตของเงินปันผลเฉลี่ย 5 ปีสูงกว่าเงินเฟ้อ",
      plainSummary: "เหมือนมีผู้จัดการกองทุนคัดหุ้นปันผลชั้นดีของสหรัฐฯ 100 ตัวมาปรับพอร์ตให้ทุกปีในค่าธรรมเนียมแทบเป็นศูนย์",
    },
    newsImpact: {
      shortTerm: "อาจปรับตัวช้ากว่าหุ้น AI/Tech ในช่วงตลาดกระทิงสายเติบโต",
      longTerm: "สร้างกระแสเงินสดปันผลเติบโตทบต้นและช่วยลดความผันผวนของพอร์ตรวมได้ดีมาก",
      catalystWatch: "รอบปรับพอร์ตประจำปี (Annual Reconstitution) เดือนมีนาคม และอัตราปันผลรายไตรมาส",
    },
    peers: [
      { sym: "VYM", name: "Vanguard High Dividend", pe: "18x", growth: "+6%", margin: "ER 0.06%", position: "กระจายกว่า 400 ตัว แต่ Yield ต่ำกว่าเล็กน้อย" },
      { sym: "VIG", name: "Vanguard Dividend Apprec.", pe: "22x", growth: "+9%", margin: "ER 0.06%", position: "เน้นหุ้นปันผลโต (มี Tech เยอะกว่า) Yield ~1.8%" },
      { sym: "JEPI", name: "JPMorgan Equity Premium", pe: "20x", growth: "+3%", margin: "ER 0.35%", position: "ปันผลรายเดือนสูงมาก (7-8%) จากกลยุทธ์ Options" },
    ],
    bullCase: [
      "ค่าธรรมเนียมต่ำเพียง 0.06% และจ่ายปันผลทุกไตรมาสสม่ำเสมอ",
      "เกณฑ์คัดเลือกเข้มงวด ทำให้หลีกเลี่ยงกับดักหุ้นปันผลที่พื้นฐานแย่ (Dividend Trap)",
      "ช่วยถ่วงสมดุลพอร์ตได้ดีมากในวันที่หุ้นกลุ่ม Tech ปรับฐาน",
    ],
    bearCase: [
      "มีสัดส่วนหุ้นกลุ่ม AI/Big Tech น้อย อาจแพ้ดัชนี S&P 500 ในช่วงตลาดเน้น Growth",
      "ผู้ลงทุนไทยถูกหักภาษีปันผล ณ ที่จ่ายสหรัฐฯ 15% (ตามอนุสัญญาภาษีซ้อน)",
      "มีความเสี่ยงอัตราแลกเปลี่ยน USD/THB",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ต่ำ", detail: "กระจายหลายอุตสาหกรรม (การเงิน, สุขภาพ, อุปโภคบริโภค, พลังงาน)" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "คัดเฉพาะบริษัทที่กระแสเงินสดต่อหนี้สินแข็งแกร่ง" },
      { category: "3. กฎระเบียบและนโยบาย", level: "ต่ำ", detail: "เกณฑ์ภาษีปันผลสหรัฐฯ 15% และเกณฑ์นำเงินได้กลับไทย" },
      { category: "4. คู่แข่งและ Disruption", level: "ต่ำ", detail: "ปรับพอร์ตคัดตัวที่อ่อนแอออกให้อัตโนมัติทุกปี" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ต่ำ", detail: "P/E เฉลี่ยราว 16–18 เท่า ถูกกว่า S&P 500 ชัดเจน" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ปานกลาง", detail: "ผันผวนตามค่าเงิน USD/THB และเศรษฐกิจสหรัฐฯ" },
    ],
  },
  ADVANC: {
    ticker: "ADVANC",
    companyName: "บมจ. แอดวานซ์ อินโฟร์ เซอร์วิส",
    verdictBadge: "หุ้นโครงสร้างพื้นฐานไทย • กระแสเงินสดเด่น",
    summaryOneLine: "ผู้นำตลาดมือถือและเน็ตบ้านไทยหลังควบรวม 3BB การแข่งขันราคาลดลงหนุน ARPU และกำไรเติบโตสม่ำเสมอพร้อมปันผล ~3.5–4%",
    financialHealth: {
      score: 86,
      revenueTrend: "รายได้มือถือ เน็ตบ้าน และลูกค้าองค์กรขยายตัวต่อเนื่อง",
      profitMargin: "EBITDA Margin สูงกว่า 50% แข็งแกร่งมาก",
      debtStatus: "หนี้สินจากการลงทุนคลื่นและ 3BB ลดลงต่อเนื่องจากกระแสเงินสดที่สูง",
      cashFlow: "Free Cash Flow แข็งแกร่ง จ่ายปันผลได้สม่ำเสมอปีละ 2 ครั้ง",
      plainSummary: "ธุรกิจเก็บเงินรายเดือนจากผู้ใช้หลายสิบล้านราย กระแสเงินสดคาดการณ์ได้ง่ายและมั่นคงสูง",
    },
    newsImpact: {
      shortTerm: "เคลื่อนไหวตามงบรายไตรมาสและการประมูลคลื่นความถี่ใหม่",
      longTerm: "การขยายธุรกิจ Data Center และ Cloud ร่วมกับพาร์ทเนอร์ระดับโลกเป็นเครื่องยนต์เติบโตใหม่",
      catalystWatch: "ตัวเลข ARPU มือถือ-เน็ตบ้าน และต้นทุนการประมูลคลื่นความถี่",
    },
    peers: [
      { sym: "TRUE", name: "ทรู คอร์ปอเรชั่น", pe: "30x+", growth: "+15%", margin: "EBITDA ~48%", position: "คู่แข่งหลักรายเดียวในตลาด 2 เจ้าใหญ่" },
      { sym: "INTUCH", name: "อินทัช โฮลดิ้งส์", pe: "24x", growth: "+10%", margin: "Holding", position: "โครงสร้างผู้ถือหุ้นในเครือเดียวกัน" },
      { sym: "DIF", name: "กองทุนโครงสร้างพื้นฐาน DIF", pe: "10x", growth: "0%", margin: "Yield ~9%", position: "เน้นรับปันผลค่าเช่าเสาสัญญาณ" },
    ],
    bullCase: [
      "โครงสร้างตลาดเหลือผู้เล่นหลัก 2 ราย ทำให้สงครามราคาจบลงและ ARPU ขยับขึ้น",
      "ธุรกิจเน็ตบ้านหลังรวม 3BB ขึ้นแท่นเบอร์ 1 และช่วยขายพ่วงแพ็กเกจได้",
      "มีธุรกิจใหม่ Data Center รองรับกระแส AI ในประเทศไทย",
    ],
    bearCase: [
      "ราคาหุ้นปรับขึ้นมามาก ทำให้ Dividend Yield ลดลงมาอยู่ราว 3.5–4%",
      "ภาระค่าใช้จ่ายลงทุนโครงข่ายและประมูลคลื่นในอนาคต",
      "กำลังซื้อผู้บริโภคในประเทศที่ชะลอตัวอาจจำกัดการปรับขึ้นราคาแพ็กเกจ",
    ],
    riskChecklist: [
      { category: "1. ธุรกิจและอุตสาหกรรม", level: "ต่ำ", detail: "โครงสร้างตลาดผู้เล่นน้อยราย (Duopoly) แข็งแกร่ง" },
      { category: "2. การเงินและหนี้สิน", level: "ต่ำ", detail: "กระแสเงินสดจากการดำเนินงานสูงครอบคลุมภาระหนี้ได้สบาย" },
      { category: "3. กฎระเบียบและนโยบาย", level: "ปานกลาง", detail: "การกำกับดูแลอัตราค่าบริการและการประมูลคลื่นของ กสทช." },
      { category: "4. คู่แข่งและ Disruption", level: "ต่ำ", detail: "ต้นทุนสร้างโครงข่ายสูงมากทำให้คู่แข่งหน้าใหม่เข้ามายาก" },
      { category: "5. มูลค่าหุ้น (Valuation)", level: "ปานกลาง", detail: "P/E ราว 24 เท่า สะท้อนคุณภาพไปพอสมควร" },
      { category: "6. ปัจจัยมหภาคและค่าเงิน", level: "ต่ำ", detail: "ธุรกิจ Defensive ที่คนยังต้องใช้อินเทอร์เน็ตทุกวัน" },
    ],
  },
};
