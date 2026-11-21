/**
 * KORN Invest Platform — Google Apps Script Bridge สำหรับไฟล์ Wealth Sheet
 * วิธีติดตั้ง:
 * 1. เปิดไฟล์ Google Sheet "Wealth" -> ส่วนขยาย (Extensions) -> Apps Script
 * 2. วางโค้ดนี้แทนที่ไฟล์เดิม แล้วตั้งค่า API_SECRET ให้ตรงกับ .env.local
 * 3. กด Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone)
 * 4. นำ Web App URL ไปใส่ในตัวแปร WEALTH_SYNC_URL ของ Next.js
 */

const SHEET_STATE = 'STATE';
const SHEET_FEED = 'FEED';
const API_SECRET = 'change_this_secret_key'; // ตั้งให้ตรงกับ WEALTH_API_SECRET

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const stateSheet = ss.getSheetByName(SHEET_STATE);
    const feedSheet = ss.getSheetByName(SHEET_FEED);

    const rawState = stateSheet ? stateSheet.getRange('A1').getValue() : '{}';
    let parsedState = {};
    try { parsedState = JSON.parse(rawState || '{}'); } catch (err) {}

    const feed = {};
    if (feedSheet) {
      const rows = feedSheet.getDataRange().getValues();
      rows.forEach(r => {
        if (r[0]) feed[String(r[0]).trim()] = Number(r[1]) || 0;
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, state: parsedState, feed, updatedAt: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (API_SECRET && body.secret !== API_SECRET) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Unauthorized' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const stateSheet = ss.getSheetByName(SHEET_STATE) || ss.insertSheet(SHEET_STATE);
    stateSheet.getRange('A1').setValue(JSON.stringify(body.state || {}));

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, savedAt: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
