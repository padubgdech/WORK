/**
 * KHUMTONE dashboard — Note HTML sync
 * เก็บ note ที่มี format/รูป (HTML) ไว้ใน Google Sheet ให้เปิดเครื่องไหนก็เห็นเหมือนกัน
 *
 * วิธีติดตั้ง (ทำครั้งเดียว):
 *  1. เปิดโปรเจกต์ Apps Script ของ Rudy → กด + สร้างไฟล์ใหม่ชื่อ note-html-sync → วางโค้ดนี้ทั้งไฟล์
 *  2. ในฟังก์ชัน doGet(e) เดิม เพิ่ม 2 บรรทัดนี้ไว้ "บรรทัดแรกสุด" ของฟังก์ชัน:
 *        var nh = handleNoteHtml_(e);
 *        if (nh) return nh;
 *  3. เลือกฟังก์ชัน setupNoteHtmlSync ในแถบด้านบน → กด Run → อนุญาตสิทธิ์ Google Sheets
 *  4. Deploy → Manage deployments → แก้ deployment เดิม → Version: New version → Deploy
 *     (ต้องใช้ deployment เดิม URL จะได้ไม่เปลี่ยน)
 */

function setupNoteHtmlSync() {
  var sh = noteSheet_();
  Logger.log('พร้อมใช้งาน — Sheet: ' + sh.getParent().getUrl());
}

function handleNoteHtml_(e) {
  var p = (e && e.parameter) || {};
  var a = p.action;
  if (a !== 'saveNoteHtml' && a !== 'getNoteHtml') return null;
  var out;
  try {
    out = (a === 'saveNoteHtml') ? saveNoteHtml_(p) : getNoteHtml_(p);
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  out.noteHtml = true; // หน้าเว็บใช้เช็กว่า GAS รองรับ sync แล้ว
  var body = JSON.stringify(out);
  if (p.callback) {
    return ContentService.createTextOutput(p.callback + '(' + body + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

// 30 ธ.ค. 2026: เดิมถ้า openById ล้มเหลวแม้แค่ครั้งเดียว จะสร้าง Sheet ใหม่แล้วเปลี่ยน NOTE_HTML_SHEET_ID ถาวร
// (เกิดจริง 14 ธ.ค. 20:59 → แดชบอร์ดอ่าน Sheet ว่าง ขณะที่ KHUMTONE Health ยังเขียน Fitbit ลง Sheet เดิม) — ตอนนี้ลองเปิดซ้ำ 3 ครั้งแล้ว throw
// สร้างใหม่เฉพาะตอนยังไม่เคยตั้งค่าเลยเท่านั้น
var NH_SHEET_MAIN_ = '1uva1AjC-Q5m1vYoQ8WONHMAKDYDTDRPSrU7HVRxyzEQ';
function noteSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('NOTE_HTML_SHEET_ID');
  if (!id) {
    var ss0 = SpreadsheetApp.create('KHUMTONE Note HTML (dashboard sync)');
    props.setProperty('NOTE_HTML_SHEET_ID', ss0.getId());
    ss0.getSheets()[0].appendRow(['taskId', 'html', 'updatedAt']);
    return ss0.getSheets()[0];
  }
  var last = null;
  for (var k = 0; k < 3; k++) {
    try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (e) { last = e; Utilities.sleep(400 * (k + 1)); }
  }
  throw new Error('เปิด Sheet sync ไม่ได้ชั่วคราว: ' + last);
}

// ซ่อมครั้งเดียว (30 ธ.ค.): ชี้กลับไป Sheet หลัก + รวมแถวที่เขียนลง Sheet ที่สร้างผิดตั้งแต่ 14 ธ.ค. (เอาค่าที่ ts ใหม่กว่า) · ไม่ลบ Sheet ที่สร้างผิด (เก็บไว้เป็นสำรอง)
function nhRepair() {
  var props = PropertiesService.getScriptProperties(), cur = props.getProperty('NOTE_HTML_SHEET_ID');
  if (!cur || cur === NH_SHEET_MAIN_) { Logger.log('ชี้ Sheet หลักอยู่แล้ว'); return; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var main = SpreadsheetApp.openById(NH_SHEET_MAIN_).getSheets()[0], stray = SpreadsheetApp.openById(cur).getSheets()[0];
    var md = main.getDataRange().getValues(), sd = stray.getDataRange().getValues(), row = {}, upd = 0, add = 0, keep = 0;
    for (var r = 1; r < md.length; r++) row[String(md[r][0])] = r + 1;
    for (var q = 1; q < sd.length; q++) {
      var key = String(sd[q][0]); if (!key) continue;
      var ts = Number(sd[q][2]) || 0;
      if (row[key]) {
        var mts = Number(md[row[key] - 1][2]) || 0;
        if (ts > mts) { main.getRange(row[key], 2, 1, 2).setValues([[sd[q][1], ts]]); upd++; } else keep++;
      } else { main.appendRow([key, sd[q][1], ts]); add++; }
    }
    props.setProperty('NOTE_HTML_SHEET_ID', NH_SHEET_MAIN_);
    props.setProperty('NOTE_HTML_SHEET_STRAY', cur);
    Logger.log('เสร็จ: อัปเดต ' + upd + ' · เพิ่มใหม่ ' + add + ' · คงค่าเดิม (Sheet หลักใหม่กว่า) ' + keep + ' · แถวใน Sheet หลักเดิม ' + (md.length - 1));
  } finally { lock.releaseLock(); }
}

// รับ HTML ทีละ chunk (URL ส่งยาวมากไม่ได้) → ครบแล้วค่อยรวมเขียนลง Sheet
function saveNoteHtml_(p) {
  var id = p.id, idx = Number(p.chunkIdx) || 0, total = Number(p.chunkTotal) || 1;
  var tok = p.token || '', ts = Number(p.ts) || Date.now();
  if (!id) return { ok: false, error: 'no id' };
  var cache = CacheService.getScriptCache();
  var key = 'nh_' + id + '_' + tok + '_';
  cache.put(key + idx, p.html || '', 21600);
  if (idx < total - 1) return { ok: true, partial: idx };

  var keys = [];
  for (var i = 0; i < total; i++) keys.push(key + i);
  var got = cache.getAll(keys), parts = [];
  for (var j = 0; j < total; j++) {
    if (got[key + j] === undefined || got[key + j] === null) return { ok: false, error: 'missing chunk ' + j };
    parts.push(got[key + j]);
  }
  var html = parts.join('');
  if (html.length > 49000) return { ok: false, error: 'note too long' }; // 1 ช่องใน Sheet เก็บได้ 50,000 ตัวอักษร

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = noteSheet_();
    var data = sh.getDataRange().getValues(), row = -1;
    for (var r = 1; r < data.length; r++) { if (data[r][0] === id) { row = r + 1; break; } }
    if (row > 0) {
      var cur = Number(data[row - 1][2]) || 0;
      if (cur > ts) return { ok: true, stale: true }; // มีฉบับใหม่กว่าจากอีกเครื่องแล้ว
      sh.getRange(row, 2, 1, 2).setValues([[html, ts]]);
    } else {
      sh.appendRow([id, html, ts]);
    }
  } finally {
    lock.releaseLock();
  }
  cache.removeAll(keys);
  return { ok: true, saved: true, ts: ts };
}

function getNoteHtml_(p) {
  var want = {};
  String(p.ids || '').split(',').forEach(function (i) { if (i) want[i] = 1; });
  var data = noteSheet_().getDataRange().getValues(), notes = {};
  for (var r = 1; r < data.length; r++) {
    if (want[data[r][0]]) notes[data[r][0]] = { html: String(data[r][1]), ts: Number(data[r][2]) || 0 };
  }
  return { ok: true, notes: notes };
}
