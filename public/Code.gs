/**
 * KORNECTZ Invest — Google Apps Script Bridge (Wealth Sheet) · schema 2
 *
 * ติดตั้ง:
 * 1. เปิด Google Sheet → ส่วนขยาย → Apps Script → วางโค้ดนี้แทนของเดิม
 * 2. ตั้งค่าโปรเจกต์ (รูปเฟือง) → Script properties → เพิ่ม API_SECRET ยาวอย่างน้อย 16 ตัว (แนะนำสุ่ม 32 ตัวขึ้นไป)
 *    - ผู้ใช้ทั่วไป: ตั้งค่าเอง แล้วใส่ค่าเดียวกันในช่อง "Secret ของชีตคุณ" ในหน้าตั้งค่าของแอป
 *    - เจ้าของเว็บ: ใช้ค่าเดียวกับ WEALTH_API_SECRET บน Vercel
 * 3. ติดตั้งครั้งแรก: Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone → คัดลอก URL /exec
 *    อัปเดตโค้ด: Deploy → Manage deployments → Edit (ดินสอ) → Version: New version → Deploy (URL เดิม)
 *    ตอนอัปเดตอย่ากด New deployment ซ้ำ · ถ้าในรายการมี deployment อื่นค้างอยู่ให้ Archive ทิ้ง
 *    เพราะแต่ละ deployment รันโค้ดรุ่นของตัวเอง รุ่นเก่ายังเปิดอ่านข้อมูลได้
 *
 * พฤติกรรม:
 * - GET ไม่คืนข้อมูล · อ่าน/เขียนผ่าน POST ที่มี secret ถูกต้องเท่านั้น
 * - ข้อมูลเก็บในคอลัมน์ A ของชีต STATE แบ่งก้อนละ 45,000 ตัว (ทุกก้อนขึ้นต้นด้วย ~)
 * - ก่อนเขียนทับ เก็บรุ่นเดิมไว้ในชีต HISTORY ย้อนหลัง 30 รุ่น
 * - ไม่ยอมให้ข้อมูลว่างเขียนทับข้อมูลที่มีอยู่ เว้นส่ง force: true
 */

const SHEET_STATE = 'STATE';
const SHEET_HISTORY = 'HISTORY';
const SHEET_FEED = 'FEED';
const CHUNK = 45000;
const HISTORY_KEEP = 30;

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function secret_() {
  return String(PropertiesService.getScriptProperties().getProperty('API_SECRET') || '');
}

function authorized_(given) {
  const s = secret_();
  return s.length >= 16 && typeof given === 'string' && given === s;
}

function readRaw_(sh) {
  if (!sh) return '';
  const last = sh.getLastRow();
  if (last < 1) return '';
  const vals = sh.getRange(1, 1, last, 1).getValues();
  const first = String(vals[0][0] || '');
  if (first.charAt(0) !== '~') return first; // รูปแบบเก่า: JSON ทั้งก้อนใน A1
  return vals.map(function (r) { return String(r[0] || '').slice(1); }).join('');
}

function parse_(raw) {
  try { return JSON.parse(raw || '{}') || {}; } catch (e) { return {}; }
}

function toChunks_(raw) {
  const out = [];
  for (let i = 0; i < raw.length; i += CHUNK) out.push(['~' + raw.slice(i, i + CHUNK)]);
  if (out.length === 0) out.push(['~{}']);
  return out;
}

function countItems_(st) {
  let n = 0;
  ['holdings', 'ledger', 'goods'].forEach(function (k) { if (Array.isArray(st[k])) n += st[k].length; });
  if (st.hub && typeof st.hub === 'object') {
    ['cash', 'otherAssets', 'debt'].forEach(function (k) { if (Number(st.hub[k]) > 0) n += 1; });
  }
  return n;
}

function feed_(ss) {
  const feed = {};
  const sh = ss.getSheetByName(SHEET_FEED);
  if (sh) {
    sh.getDataRange().getValues().forEach(function (r) { if (r[0]) feed[String(r[0]).trim()] = Number(r[1]) || 0; });
  }
  return feed;
}

function doGet() {
  return json_({ ok: true, service: 'kornectz-wealth', schema: 2 });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = parse_((e && e.postData && e.postData.contents) || '{}');
    if (!authorized_(body.secret)) return json_({ ok: false, error: 'Unauthorized' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const stateSheet = ss.getSheetByName(SHEET_STATE) || ss.insertSheet(SHEET_STATE);
    const prevRaw = readRaw_(stateSheet);
    const prev = parse_(prevRaw);

    if (body.action === 'get') {
      return json_({ ok: true, state: prev, feed: feed_(ss), updatedAt: prev.updatedAt || null });
    }

    // บันทึก: รองรับทั้ง { state } และ { holdings, watchlist } แบบเก่า
    const incoming = body.state && typeof body.state === 'object' ? body.state : {
      holdings: Array.isArray(body.holdings) ? body.holdings : [],
      watchlist: Array.isArray(body.watchlist) ? body.watchlist : []
    };
    const next = {};
    Object.keys(prev).forEach(function (k) { next[k] = prev[k]; });
    Object.keys(incoming).forEach(function (k) { next[k] = incoming[k]; });
    next.updatedAt = new Date().toISOString();

    if (body.force !== true) {
      const wiped = ['holdings', 'ledger', 'goods'].filter(function (k) {
        return Array.isArray(incoming[k]) && incoming[k].length === 0 && Array.isArray(prev[k]) && prev[k].length > 0;
      });
      if (wiped.length > 0 || (countItems_(next) === 0 && countItems_(prev) > 0)) {
        return json_({ ok: false, error: 'EMPTY_OVERWRITE', fields: wiped });
      }
    }

    lock.waitLock(20000);
    if (prevRaw) {
      const hist = ss.getSheetByName(SHEET_HISTORY) || ss.insertSheet(SHEET_HISTORY);
      const chunks = toChunks_(prevRaw).map(function (c) { return c[0]; });
      hist.appendRow([new Date()].concat(chunks));
      const extra = hist.getLastRow() - HISTORY_KEEP;
      if (extra > 0) hist.deleteRows(1, extra);
    }

    const raw = JSON.stringify(next);
    const rows = toChunks_(raw);
    stateSheet.getRange('A:A').clearContent();
    stateSheet.getRange(1, 1, rows.length, 1).setValues(rows);

    return json_({ ok: true, savedAt: next.updatedAt });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}
