// rudy-agent.gs — Rudy แบบเรียกเครื่องมือเองได้ (Gemini function calling) ใช้ทั้ง LINE และแชตในเว็บ
// LINE: processMessage (รหัส.gs) เรียก rudyAgentLine_(userMessage) ก่อน detectIntent · คืน null = ใช้ระบบเดิมต่อ
// เว็บ: action=rudyAgent&msg=... (route ใน dashboard-extra.gs) → {ok, reply, acts:[{ok,label}], model}
// ปิดชั่วคราวได้: Script Property RUDY_AGENT_OFF = 1
// ประวัติคุยร่วมกันระหว่างเว็บกับ LINE: Script Property rudy_hist (10 รอบล่าสุด)
// ไม่มีเครื่องมือลบงาน/ลบนัด (ให้ลบเองในแดชบอร์ด)
// ความจำระยะยาว: Script Property rudy_mem [{id,t,ts}] — เครื่องมือ remember / forget · ใส่ในคำสั่งระบบทุกครั้ง
// รูปใน LINE: doPost เก็บ pending_message = [[IMG:<messageId>]] → processMessage ส่งให้ rudyAgentLine_ → ดึงรูปจาก LINE แล้วให้ Gemini อ่าน
// สรุปเช้า/เย็น: rudyBriefPush_('morning'|'evening') เรียกต้น morningRoutine / eveningReview · ปิดได้ด้วย RUDY_BRIEF_OFF = 1

var RUDY_MAX_STEPS_ = 5;
var RUDY_SC_LINK_ = 'https://padubgdech.github.io/WORK/sc.html';
var _rudyActs_ = [];
var _rudySeen_ = {};

function rudyToday_() { return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd'); }
function rudyOff_() { return PropertiesService.getScriptProperties().getProperty('RUDY_AGENT_OFF') === '1'; }

function rudyAgentLine_(msg) {
if (rudyOff_()) return null;
try {
var opt = { src: 'line' };
var im = String(msg).match(/^\[\[IMG:(\w+)\]\]$/);
if (im) {
opt.image = rudyLineImage_(im[1]);
if (!opt.image) return null;
msg = '';
}
var r = rudyAgent_(msg, opt);
if (!r.ok) { Logger.log('rudyAgent fallback: ' + r.error); return null; }
var lines = r.acts.map(function (a) { return (a.ok ? '✅ ' : '⚠️ ') + a.label; });
return (lines.length ? lines.join('\n') + '\n\n' : '') + r.reply;
} catch (err) {
Logger.log('rudyAgentLine_ error: ' + err);
return null;
}
}

function rudyAgentWeb_(p) {
if (rudyOff_()) return { ok: false, off: true, agent: 1 };
var r = rudyAgent_(String(p.msg || '').slice(0, 1500), { src: 'web' });
r.agent = 1;
return r;
}

function rudyLineImage_(id) {
try {
var res = UrlFetchApp.fetch('https://api-data.line.me/v2/bot/message/' + id + '/content', { headers: { Authorization: 'Bearer ' + CONFIG.LINE_ACCESS_TOKEN }, muteHttpExceptions: true });
if (res.getResponseCode() !== 200) { Logger.log('LINE image ' + res.getResponseCode()); return null; }
var b = res.getBlob();
return { mime: b.getContentType() || 'image/jpeg', data: Utilities.base64Encode(b.getBytes()) };
} catch (e) { Logger.log('rudyLineImage_ error: ' + e); return null; }
}

function rudyMem_() {
try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('rudy_mem') || '[]'); } catch (e) { return []; }
}
function rudyMemSave_(a) {
while (JSON.stringify(a).length > 8500 && a.length) a.shift();
PropertiesService.getScriptProperties().setProperty('rudy_mem', JSON.stringify(a));
}
function rudyMemText_() {
var a = rudyMem_();
if (!a.length) return '(ยังไม่มี)';
return a.map(function (m) { return '[#' + m.id + '] ' + m.t; }).join('\n');
}

function rudyNtfText_() {
try {
var r = ntfGet_('ntf_rem', []).map(function (x) { return '[rem ' + x.id + '] ' + x.d + ' ' + x.hm + ' ' + x.t + (x.rep ? ' (' + x.rep + ')' : ''); });
var a = ntfGet_('ntf_alarm', []).filter(function (x) { return x.on; }).map(function (x) { return '[alarm ' + x.id + '] ' + (x.d || x.rep) + ' ' + x.hm + ' ' + x.label; });
var all = r.concat(a);
return all.length ? all.slice(-20).join(' · ') : '(ไม่มี)';
} catch (e) { return '(อ่านไม่ได้)'; }
}

function rudyComplex_(msg) {
var s = String(msg);
if (s.length > 50 || /\n/.test(s)) return true;
return /อะไร|ยังไง|อย่างไร|ทำไม|กี่|สรุป|วิเคราะห์|แนะนำ|วางแผน|เปรียบเทียบ|ควร|ไหนบ้าง|บ้าง|แล้ว|และ|\?|,/.test(s);
}

function rudyHist_() {
try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('rudy_hist') || '[]'); } catch (e) { return []; }
}
function rudyHistSave_(h) {
h = h.slice(-20);
var s = JSON.stringify(h);
while (s.length > 8000 && h.length > 2) { h = h.slice(2); s = JSON.stringify(h); }
PropertiesService.getScriptProperties().setProperty('rudy_hist', s);
}

function rudyCompactTask_(t) {
var o = { id: t.id, name: t.name, pri: t.priority || '', date: t.actionDate || t.date || '', end: t.endDate || '', done: !!t.done };
if (t.note) o.note = String(t.note).slice(0, 120);
_rudySeen_[t.id] = o;
return o;
}

function rudySnapshot_() {
var d = {};
try { d = getMainData_({ date: rudyToday_() }) || {}; } catch (e) { Logger.log('snapshot error: ' + e); }
var keep = function (arr) { return (arr || []).filter(function (t) { return !t.done; }).slice(0, 25).map(rudyCompactTask_); };
var ev = (d.events || []).slice(0, 15).map(function (e) { return { title: e.title, start: e.startTime || e.start || '', end: e.endTime || e.end || '', loc: e.location || '' }; });
return { today: keep(d.tasks || d.today), overdue: keep(d.overdue), events_today: ev };
}

function rudySystem_(src, wctx) {
var now = new Date();
var tz = 'Asia/Bangkok';
var wd = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'][+Utilities.formatDate(now, tz, 'u') % 7];
var snap = rudySnapshot_();
return 'คุณคือ Rudy ผู้ช่วยส่วนตัว (ผู้หญิง) ของคุณเดช เจ้าของ KHUMTONE ฉลาด กระชับ ตรงประเด็น ทอดหล้อได้บ้างตามจังหวะ\n'
+ 'เรียกเขาว่า "คุณเดช" เสมอ ห้ามใช้คำว่า "เจ้านาย" ตอบภาษาไทย ลงท้าย ค่ะ/คะ\n'
+ 'วันนี้ ' + Utilities.formatDate(now, tz, 'yyyy-MM-dd') + ' (วัน' + wd + ') เวลา ' + Utilities.formatDate(now, tz, 'HH:mm') + ' เขตเวลา Asia/Bangkok\n\n'
+ 'วิธีทำงาน:\n'
+ '- คุณมีเครื่องมือจัดการงาน (Notion) ปฏิทิน และค้นข้อมูลในแดชบอร์ด (โน้ต บันทึกประจำวัน ทริป ออกกำลังกาย สุขภาพ) ใช้เครื่องมือเองเมื่อต้องการข้อมูลหรือต้องลงมือทำ\n'
+ '- คำสั่งที่ชัดเจน (เพิ่ม/ย้าย/ปิด/ปักหมุดงาน, ลงนัด) ให้ทำเลยไม่ต้องถามยืนยัน สั่งหลายอย่างในข้อความเดียวให้ทำครบทุกอย่าง\n'
+ '- ถ้าไม่แน่ใจว่าหมายถึงงานไหน (เจอหลายงานคล้ายกัน) ให้ถามกลับสั้นๆ ก่อน ห้ามเดา\n'
+ '- การเพิ่ม/แก้/ปิดงาน ลงนัด จำ/ลืม ต้องเรียกเครื่องมือทุกครั้ง ห้ามบอกว่าทำแล้วถ้าไม่ได้เรียกเครื่องมือหรือเครื่องมือไม่ได้ตอบ ok · ข้อความ (บันทึกระบบ ...) ในประวัติเป็นของระบบ ห้ามพิมพ์เลียนแบบ · ลบงาน/ลบนัดทำไม่ได้ ให้บอกคุณเดชลบเองในแดชบอร์ด\n'
+ '- คำถามเกี่ยวกับงาน/นัด/ข้อมูลของคุณเดช ให้ดึงข้อมูลจริงก่อนตอบ ห้ามแต่งข้อมูลขึ้นเอง\n'
+ '- วันที่: พรุ่งนี้/มะรืน/ศุกร์นี้/สัปดาห์หน้า คำนวณจากวันนี้ · เลขวันที่ไม่มีเดือน = วันนั้นที่ใกล้ที่สุดตั้งแต่วันนี้ · บ่ายสอง=14:00 สองทุ่ม=20:00 10 โมง=10:00 · นัด/ประชุม/มีเวลา = ปฏิทิน · สิ่งที่ต้องทำ = งาน · ด่วน = High ปกติ Medium\n'
+ '- ตอบสั้น อ่านง่ายบนมือถือ เป็นข้อความธรรมดา (ไม่ใช้ตาราง ไม่ใช้หัวข้อ #) ใช้ขีด - เป็นรายการได้ ไม่ต้องทวนรายการที่ทำไปแล้วซ้ำยาวๆ ระบบจะแสดงรายการที่ทำให้เอง\n'
+ '- ความจำระยะยาว: ถ้าคุณเดชบอกให้จำ หรือเล่าข้อมูลที่ใช้ได้นาน (ชื่อ/เบอร์ของคนหรือร้าน ซัพพลายเออร์ forwarder ข้อตกลง วิธีทำงานที่ชอบ) ให้เรียก remember เป็นประโยคสั้นที่อ่านเข้าใจได้เอง · บอกให้ลืม → forget · ถามว่าจำอะไรไว้ → ตอบจากรายการด้านล่าง · ห้ามจำรหัสผ่าน เลขบัญชี เลขบัตร หรือเรื่องสุขภาพ\n'
+ '- ถ้ามีรูปแนบ: บอกสั้นๆ ว่าเป็นรูปอะไร ดึงข้อมูลสำคัญออกมา (ชื่อ/บริษัท วันที่ ยอดเงิน เลขที่เอกสาร กำหนดส่ง/จ่าย) ถ้ามีข้อความสั่งมาด้วยให้ทำตามนั้นเลย ถ้าไม่มี ให้เสนอว่าจะทำอะไรได้ (เช่น เพิ่มงานจ่ายเงินพร้อมวันครบกำหนด ลงนัด จำข้อมูลติดต่อ) แล้วถามว่าให้ทำเลยไหม ใส่ข้อมูลที่อ่านได้ไว้ในคำตอบด้วย เพื่อให้ทำต่อได้เมื่อคุณเดชตอบ\n'
+ '- เตือน: "เตือน…/อย่าลืม…ตอน…" → set_reminder · "เตือนอีก 10 นาที/1 ชม." หลังข้อความแจ้งเตือน → set_reminder เรื่องเดิมเวลาใหม่ · "ปลุก…" → set_alarm · ถ้า set_alarm ตอบ sendNow:true ให้บอกว่าแตะลิงก์ ' + RUDY_SC_LINK_ + ' เพื่อส่งเข้า iPhone ตอนนี้ (ไม่งั้นจะส่งเองรอบ 21:00)\n'
+ '- ออกกำลังกาย: ถ้ารูปเป็นเครื่องเล่นในยิม ดัมเบล บาร์/แผ่นน้ำหนัก หรือหน้าจอเครื่อง = คุณเดชกำลังบันทึกเซ็ต ให้เรียก log_workout_set ทันทีไม่ต้องถาม · ชื่อท่าเลือกจากรายการ session/exercises ด้านล่างที่ตรงกับเครื่องที่สุด (ท่าที่อยู่ในเซสชันก่อน) ถ้าไม่มีจริงๆ ส่ง new_exercise=true พร้อมชื่อท่าภาษาอังกฤษ · น้ำหนัก: weight stack = ตัวเลขแผ่นที่เสียบหมุดอยู่ (หรือแผ่นบนสุดที่ยกขึ้น), ดัมเบล = ตัวเลขบนดัมเบล (ข้างละ), บาร์ = แผ่นทั้งหมด + บาร์ 20 กก. · lb → กก. ×0.4536 ปัดทีละ 0.5 · อ่านน้ำหนักไม่ออก = ไม่ส่ง weight_kg (ใช้ค่าที่วางแผนไว้) แล้วบอกว่าอ่านไม่ชัด · ไม่บอกจำนวนครั้ง = ไม่ส่ง reps (ใช้ค่าที่วางแผนไว้) · ตอบสั้นบรรทัดเดียว: ท่า เซ็ตที่เท่าไร/ทั้งหมด น้ำหนัก×ครั้ง แล้วต่อด้วยค่า next ที่เครื่องมือคืนมา\n'
+ '- ข้อความสั้นหลังบันทึกเซ็ต เช่น "12" "12 ครั้ง" "50 กิโล" "หนักมาก" = แก้เซ็ตล่าสุด → edit_last_set (หนักมาก=feel 3, ง่าย=feel 1) · "ผิด/ยกเลิกเซ็ต" → undo_last_set · "จบ/เสร็จแล้ว/พอแล้ว" ระหว่างเล่น → finish_workout · พิมพ์บอกเซ็ตเอง เช่น "ลากหลัง 40 กิโล 12 ครั้ง" → log_workout_set ได้เหมือนกัน\n'
+ '- ช่องทาง: ' + (src === 'line' ? 'LINE' : 'แชตในเว็บแดชบอร์ด') + '\n\n'
+ 'เตือนที่ตั้งไว้: ' + rudyNtfText_() + '\n\n'
+ 'ความจำระยะยาว (id ใช้กับ forget):\n' + rudyMemText_() + '\n\n'
+ 'ข้อมูลตอนนี้ (id ใช้กับเครื่องมือได้เลย):\n' + JSON.stringify(snap) + (wctx || '');
}

function rudyTools_() {
var S = function (d) { return { type: 'STRING', description: d }; };
var D = function (d) { return { type: 'STRING', description: d + ' (YYYY-MM-DD)' }; };
return [{ functionDeclarations: [
{ name: 'get_tasks', description: 'ดึงรายการงานจาก Notion', parameters: { type: 'OBJECT', properties: {
scope: { type: 'STRING', enum: ['date', 'overdue', 'active', 'completed'], description: 'date=งานของวันหนึ่ง, overdue=งานค้างเลยกำหนด, active=งานที่ยังไม่เสร็จทั้งหมด (รวมไม่กำหนดวัน), completed=งานที่เสร็จแล้วล่าสุด' },
date: D('ใช้กับ scope=date'), days: { type: 'INTEGER', description: 'ใช้กับ completed: ย้อนหลังกี่วัน (ค่าเริ่ม 14)' },
query: S('คำค้นในชื่องาน (ไม่ใส่ก็ได้)') }, required: ['scope'] } },
{ name: 'get_events', description: 'ดึงนัด/กิจกรรมในปฏิทินช่วงวันที่', parameters: { type: 'OBJECT', properties: { from: D('วันเริ่ม'), to: D('วันสุดท้าย') }, required: ['from', 'to'] } },
{ name: 'add_task', description: 'เพิ่มงานใหม่ใน Notion', parameters: { type: 'OBJECT', properties: {
name: S('ชื่องานสั้นๆ'), date: D('วันที่จะทำ ไม่ใส่ = ไม่กำหนดวัน'), endDate: D('วันสุดท้าย (งานหลายวัน)'),
priority: { type: 'STRING', enum: ['High', 'Medium', 'Low'] }, note: S('รายละเอียดเพิ่มเติม'),
repeat: { type: 'STRING', enum: ['Daily', 'Weekly', 'Monthly'], description: 'งานทำซ้ำ' }, pin: { type: 'BOOLEAN', description: 'ปักหมุดไว้หน้าแรก' } }, required: ['name'] } },
{ name: 'update_task', description: 'แก้งานที่มีอยู่ (ต้องมี id จาก get_tasks หรือข้อมูลตอนนี้)', parameters: { type: 'OBJECT', properties: {
id: S('id ของงาน'), done: { type: 'BOOLEAN', description: 'true = ทำเสร็จแล้ว' }, date: D('ย้ายไปวันนี้'), endDate: D('วันสุดท้ายใหม่'),
clear_dates: { type: 'BOOLEAN', description: 'เอาวันที่ออก (ย้ายไปไม่กำหนดวัน)' }, priority: { type: 'STRING', enum: ['High', 'Medium', 'Low'] },
name: S('ชื่อใหม่'), pinned: { type: 'BOOLEAN', description: 'ปักหมุด/เลิกปักหมุด' } }, required: ['id'] } },
{ name: 'add_event', description: 'ลงนัดในปฏิทิน Google', parameters: { type: 'OBJECT', properties: {
title: S('ชื่อนัด'), date: D('วันนัด'), startTime: S('HH:MM ไม่ใส่ = ทั้งวัน'), endTime: S('HH:MM (ไม่ใส่ = +1 ชม.)'),
endDate: D('วันสุดท้าย สำหรับนัดทั้งวันหลายวัน'), location: S('สถานที่') }, required: ['title', 'date'] } },
{ name: 'search_my_data', description: 'ค้นข้อความในข้อมูลแดชบอร์ด: โน้ตทุกหน้า โน้ตของงาน บันทึกประจำวัน ทริป ออกกำลังกาย สุขภาพ คืน key + ข้อความรอบคำที่เจอ', parameters: { type: 'OBJECT', properties: { query: S('คำค้น (คั่นหลายคำด้วยช่องว่าง)') }, required: ['query'] } },
{ name: 'remember', description: 'จำข้อมูลระยะยาวของคุณเดชไว้ใช้ครั้งต่อไป', parameters: { type: 'OBJECT', properties: { fact: S('ข้อความสั้นที่อ่านเข้าใจได้เอง เช่น "forwarder จีนหลักคือ GCL ติดต่อคุณเอ 08x-xxx"') }, required: ['fact'] } },
{ name: 'forget', description: 'ลบความจำระยะยาวตาม id', parameters: { type: 'OBJECT', properties: { id: S('id ของความจำ (ตัวเลขหลัง #)') }, required: ['id'] } },
{ name: 'set_reminder', description: 'ตั้งเตือนความจำ (ส่งทาง LINE + กระดิ่งตามเวลา)', parameters: { type: 'OBJECT', properties: { text: S('เรื่องที่จะเตือน'), date: D('วันที่เตือน'), time: S('HH:MM'), repeat: { type: 'STRING', enum: ['daily', 'weekdays', 'weekly', 'monthly'], description: 'ทำซ้ำ (ไม่ใส่ = ครั้งเดียว)' }, note: S('รายละเอียด') }, required: ['text', 'date', 'time'] } },
{ name: 'cancel_reminder', description: 'ยกเลิกเตือนที่ตั้งไว้ตาม id', parameters: { type: 'OBJECT', properties: { id: S('id') }, required: ['id'] } },
{ name: 'set_alarm', description: 'ตั้งนาฬิกาปลุกบน iPhone (ผ่านคำสั่งลัด Rudy Alarms)', parameters: { type: 'OBJECT', properties: { date: D('วันที่ปลุก (ไม่ใส่ = ครั้งถัดไปของเวลานั้น)'), time: S('HH:MM'), label: S('ชื่อการปลุก'), repeat: { type: 'STRING', enum: ['daily', 'weekdays'], description: 'ทำซ้ำ (ไม่ใส่ = ครั้งเดียว)' } }, required: ['time'] } },
{ name: 'cancel_alarm', description: 'ลบนาฬิกาปลุกตาม id', parameters: { type: 'OBJECT', properties: { id: S('id') }, required: ['id'] } },
{ name: 'log_workout_set', description: 'บันทึกเซ็ตถัดไปของท่าในเซสชันออกกำลังที่กำลังเล่น (ถ้ายังไม่มีเซสชันจะเริ่มให้จากโปรแกรมของวันนี้ที่มีท่านี้) ใช้เมื่อได้รูปเครื่องเล่น/น้ำหนัก หรือคุณเดชพิมพ์บอกเซ็ต', parameters: { type: 'OBJECT', properties: {
exercise: S('ชื่อท่าตามรายการ (หรือชื่อใหม่ถ้า new_exercise)'), weight_kg: { type: 'NUMBER', description: 'น้ำหนัก กก. (ไม่ใส่ = ใช้ค่าที่วางแผน, 0 = น้ำหนักตัว)' },
reps: { type: 'INTEGER', description: 'จำนวนครั้ง (ไม่ใส่ = ค่าที่วางแผน)' }, seconds: { type: 'INTEGER', description: 'วินาที สำหรับท่าจับเวลา' },
feel: { type: 'INTEGER', description: '1 ง่าย 2 พอดี 3 หนักมาก' }, new_exercise: { type: 'BOOLEAN', description: 'true = เพิ่มเป็นท่าใหม่เพราะไม่มีในรายการ' } }, required: ['exercise'] } },
{ name: 'edit_last_set', description: 'แก้เซ็ตล่าสุดที่บันทึก (ของท่าปัจจุบัน)', parameters: { type: 'OBJECT', properties: { weight_kg: { type: 'NUMBER' }, reps: { type: 'INTEGER' }, seconds: { type: 'INTEGER' }, feel: { type: 'INTEGER', description: '1 ง่าย 2 พอดี 3 หนักมาก' } } } },
{ name: 'undo_last_set', description: 'ยกเลิกเซ็ตล่าสุดที่บันทึก' },
{ name: 'finish_workout', description: 'จบเซสชันออกกำลังวันนี้ (แอปจะบันทึกลงประวัติและขึ้นการ์ดสรุป)' },
{ name: 'get_workout_session', description: 'ดูเซสชันออกกำลังที่กำลังเล่น + รายชื่อท่า/โปรแกรม' },
{ name: 'read_my_data', description: 'อ่านข้อมูลแดชบอร์ดตาม key เช่น trip__all (ทริป), journal__all (บันทึกประจำวัน), workout__all (ออกกำลังกาย), health__checkup, health__eye, health__body, nx__idx (สารบัญโน้ต), nx_<id> (โน้ตหนึ่งหน้า) หรือ id งาน (โน้ตของงาน)', parameters: { type: 'OBJECT', properties: { key: S('key'), offset: { type: 'INTEGER', description: 'อ่านต่อจากตัวอักษรที่ (ค่าเริ่ม 0)' } }, required: ['key'] } }
] }];
}

function rudyCall_(params) {
var prev = _dxInternal_;
_dxInternal_ = true;
try { return callAction_(params); } finally { _dxInternal_ = prev; }
}

function rudyAct_(label, ok) { _rudyActs_.push({ ok: !!ok, label: label }); }

function rudyExec_(name, a) {
a = a || {};
var re = /^\d{4}-\d{2}-\d{2}$/;
var enc = encodeURIComponent;
if (name === 'log_workout_set') return rwLog_(a);
if (name === 'edit_last_set') return rwEdit_(a, false);
if (name === 'undo_last_set') return rwEdit_(a, true);
if (name === 'finish_workout') return rwFinish_();
if (name === 'get_workout_session') { var L0 = rwLib_(); return rwSummary_(L0, rwGetSess_()); }
if (name === 'get_tasks') {
var r, sc = a.scope;
if (sc === 'overdue') r = rudyCall_({ action: 'getOverdueTasks' });
else if (sc === 'active') r = rudyCall_({ action: 'getAllActiveTasks' });
else if (sc === 'completed') r = rudyCall_({ action: 'getCompletedTasks', days: String(a.days || 14) });
else r = rudyCall_({ action: 'getTasks', date: re.test(a.date || '') ? a.date : rudyToday_() });
var list = (r && r.tasks) || [];
if (a.query) { var q = String(a.query).toLowerCase(); list = list.filter(function (t) { return String(t.name || '').toLowerCase().indexOf(q) >= 0 || String(t.note || '').toLowerCase().indexOf(q) >= 0; }); }
return { count: list.length, tasks: list.slice(0, 60).map(rudyCompactTask_) };
}
if (name === 'get_events') {
var ev = getRangeEvents_({ from: a.from, to: a.to || a.from });
if (!ev.ok) return ev;
return { count: ev.events.length, events: ev.events.slice(0, 60).map(function (e) { return { title: e.title, date: e.date, endDate: e.endDate, start: e.startTime, end: e.endTime, allDay: e.allDay, loc: e.location }; }) };
}
if (name === 'add_task') {
var p = { action: 'addTask', name: enc(a.name || 'งานใหม่'), priority: a.priority || 'Medium' };
if (re.test(a.date || '')) p.date = a.date;
if (re.test(a.endDate || '') && p.date && a.endDate > p.date) p.endDate = a.endDate;
if (a.note) p.note = enc(a.note);
if (a.repeat) p.repeat = a.repeat;
if (a.pin) p.pin = '1';
var out = (a.repeat || a.pin) ? JSON.parse(addTaskWithRepeat_({ parameter: rudyWithSess_(p) }).getContent()) : rudyCall_(p);
var ok = !!out && out.success !== false && out.ok !== false;
rudyAct_('เพิ่มงาน: ' + a.name + (p.date ? ' (' + rudyFmt_(p.date) + ')' : ' (ไม่กำหนดวัน)') + (a.pin ? ' 📌' : '') + (a.repeat ? ' 🔁' : ''), ok);
return { ok: ok, result: rudyTrim_(out) };
}
if (name === 'update_task') {
if (!a.id) return { ok: false, error: 'no id' };
var nm = (_rudySeen_[a.id] && _rudySeen_[a.id].name) || a.name || 'งาน';
var res = {}, okAll = true, did = [];
if (a.done) { var d1 = rudyCall_({ action: 'updateTask', id: a.id, done: 'true' }); res.done = rudyTrim_(d1); okAll = okAll && !!d1 && d1.success !== false; did.push('ทำเสร็จ'); }
if (a.clear_dates) { var d2 = dropTaskDate_(a.id); res.clear = d2; okAll = okAll && !!d2 && d2.success !== false; did.push('เอาวันที่ออก'); }
else if (re.test(a.date || '')) { var mp = { action: 'moveTask', id: a.id, date: a.date }; if (re.test(a.endDate || '') && a.endDate >= a.date) mp.endDate = a.endDate; var d3 = rudyCall_(mp); res.move = rudyTrim_(d3); okAll = okAll && !!d3 && d3.success !== false; did.push('ย้ายไป ' + rudyFmt_(a.date)); }
if (a.name || a.priority) {
var pri = a.priority || (_rudySeen_[a.id] && _rudySeen_[a.id].pri) || 'Medium';
var ep = { action: 'editTask', id: a.id, priority: pri };
if (a.name) ep.name = enc(a.name);
var d4 = rudyCall_(ep); res.edit = rudyTrim_(d4); okAll = okAll && !!d4 && d4.success !== false;
if (a.name) did.push('เปลี่ยนชื่อเป็น ' + a.name);
if (a.priority) did.push('ความสำคัญ ' + a.priority);
}
if (typeof a.pinned === 'boolean') { var d5 = setPinned_(a.id, a.pinned); res.pin = d5; okAll = okAll && !!d5 && d5.success !== false && d5.ok !== false; did.push(a.pinned ? 'ปักหมุด' : 'เลิกปักหมุด'); }
if (!did.length) return { ok: false, error: 'nothing to update' };
rudyAct_(nm + ' → ' + did.join(', '), okAll);
return { ok: okAll, result: res };
}
if (name === 'add_event') {
if (!re.test(a.date || '')) return { ok: false, error: 'bad date' };
var title = (a.title || 'นัดหมาย') + (a.location ? ' @ ' + a.location : '');
var out2, ok2;
if (a.startTime && /^\d{1,2}:\d{2}$/.test(a.startTime)) {
var st = a.startTime.length === 4 ? '0' + a.startTime : a.startTime;
var et = /^\d{1,2}:\d{2}$/.test(a.endTime || '') ? a.endTime : rudyPlusHour_(st);
out2 = rudyCall_({ action: 'addCalendarEvent', name: enc(title), date: a.date, startTime: st, endTime: et });
ok2 = !!out2 && out2.success !== false && out2.ok !== false;
rudyAct_('ลงนัด: ' + title + ' (' + rudyFmt_(a.date) + ' ' + st + '–' + et + ')', ok2);
} else {
out2 = addAllDayEvent_({ name: enc(title), date: a.date, endDate: a.endDate || a.date });
ok2 = !!out2 && out2.ok !== false;
rudyAct_('ลงนัดทั้งวัน: ' + title + ' (' + rudyFmt_(a.date) + (a.endDate && a.endDate > a.date ? '–' + rudyFmt_(a.endDate) : '') + ')', ok2);
}
return { ok: ok2, result: rudyTrim_(out2) };
}
if (name === 'remember') {
var f = String(a.fact || '').trim().slice(0, 300);
if (!f) return { ok: false, error: 'empty' };
var mem = rudyMem_();
var nid = mem.reduce(function (mx, m) { return Math.max(mx, +m.id || 0); }, 0) + 1;
mem.push({ id: nid, t: f, ts: Date.now() });
rudyMemSave_(mem);
rudyAct_('จำไว้: ' + f, true);
return { ok: true, id: nid };
}
if (name === 'forget') {
var mem2 = rudyMem_(), id = String(a.id || '').replace('#', ''), hit = null;
mem2 = mem2.filter(function (m) { if (String(m.id) === id) { hit = m; return false; } return true; });
if (!hit) return { ok: false, error: 'not found' };
rudyMemSave_(mem2);
rudyAct_('ลืมแล้ว: ' + hit.t, true);
return { ok: true };
}
if (name === 'set_reminder') {
var rr = ntfRemAdd_(a.text, a.date, a.time, a.repeat || '', a.note || '');
rudyAct_('ตั้งเตือน: ' + a.text + ' (' + (a.date ? rudyFmt_(a.date) : '') + ' ' + a.time + (a.repeat ? ' · ' + ntfRepTh_(a.repeat) : '') + ')', rr.ok);
return rr;
}
if (name === 'cancel_reminder') { var cr = ntfRemDel_(a.id); rudyAct_('ยกเลิกเตือน #' + a.id, cr.ok); return cr; }
if (name === 'set_alarm') {
var ar = ntfAlarmAdd_(a.date || '', a.time, a.label || 'Rudy', a.repeat || '');
if (ar.ok) { rudyAct_('ตั้งปลุก ' + ar.alarm.hm + (ar.alarm.d ? ' ' + rudyFmt_(ar.alarm.d) : ' ' + ntfRepTh_(ar.alarm.rep)) + ' · ' + ar.alarm.label + (ar.sendNow ? ' (กดส่งเข้า iPhone)' : ''), true); ar.link = RUDY_SC_LINK_; }
else rudyAct_('ตั้งปลุกไม่สำเร็จ', false);
return ar;
}
if (name === 'cancel_alarm') { var ca = ntfAlarmDel_(a.id); rudyAct_('ลบปลุก #' + a.id, ca.ok); return ca; }
if (name === 'search_my_data') return rudySearch_(a.query || '');
if (name === 'read_my_data') return rudyRead_(a.key || '', a.offset || 0);
return { ok: false, error: 'unknown tool' };
}

function rudyWithSess_(p) { if (_dxSess_ && !p._s) p._s = _dxSess_; return p; }
function rudyTrim_(o) { try { var s = JSON.stringify(o); return s && s.length > 400 ? JSON.parse(JSON.stringify({ ok: o.ok, success: o.success, id: o.id })) : o; } catch (e) { return null; } }
function rudyPlusHour_(t) { var h = +t.slice(0, 2) + 1; if (h > 23) h = 23; return (h < 10 ? '0' : '') + h + t.slice(2); }
function rudyFmt_(ds) {
var td = rudyToday_();
if (ds === td) return 'วันนี้';
if (ds === addDaysStr_(td, 1)) return 'พรุ่งนี้';
var m = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
var a = ds.split('-');
return (+a[2]) + ' ' + m[+a[1] - 1];
}

function rudyPlain_(s) {
return String(s || '').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, '\n').replace(/<[^>]+>/g, ' ')
.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
.replace(/"data:[^"]{50,}"/g, '"[img]"').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}

function rudyRows_() {
var data = noteSheet_().getDataRange().getValues();
return data.slice(1).filter(function (r) { var k = String(r[0]); return k && !/^ui__|^workout__ord|^workout__wmorder|^health__fbready/.test(k); });
}

function rudySearch_(q) {
var words = String(q).toLowerCase().split(/\s+/).filter(function (w) { return w; });
if (!words.length) return { hits: [] };
var hits = [];
rudyRows_().forEach(function (r) {
var key = String(r[0]), txt = rudyPlain_(r[1]), low = txt.toLowerCase(), sc = 0, at = -1;
words.forEach(function (w) { var i = low.indexOf(w); if (i >= 0) { sc++; if (at < 0) at = i; } });
if (!sc) return;
var title = '';
var mt = txt.match(/"title"\s*:\s*"([^"]{1,80})"/);
if (mt) title = mt[1];
hits.push({ key: key, title: title, score: sc, snippet: txt.slice(Math.max(0, at - 150), at + 350) });
});
hits.sort(function (a, b) { return b.score - a.score; });
return { count: hits.length, hits: hits.slice(0, 8) };
}

function rudyRead_(key, offset) {
var rows = rudyRows_();
for (var i = 0; i < rows.length; i++) {
if (String(rows[i][0]) === key) {
var txt = rudyPlain_(rows[i][1]);
var o = Math.max(0, +offset || 0);
return { key: key, total: txt.length, offset: o, text: txt.slice(o, o + 7000), more: txt.length > o + 7000 };
}
}
return { ok: false, error: 'not found' };
}

var RUDY_BUDGET_MS_ = 240000;
function rudyAgent_(msg, opt) {
opt = opt || {};
_rudyActs_ = []; _rudySeen_ = {};
var t0 = Date.now();
var prevInternal = _dxInternal_;
_dxInternal_ = true;
try {
var hist = rudyHist_();
var contents = hist.map(function (h) { return { role: h.r === 'u' ? 'user' : 'model', parts: [{ text: h.t }] }; });
var uparts = [{ text: msg || 'ส่งรูปนี้มา (ไม่มีข้อความ)' }];
if (opt.image) uparts.push({ inline_data: { mime_type: opt.image.mime, data: opt.image.data } });
contents.push({ role: 'user', parts: uparts });
_rwRows_ = null;
var wctx = (opt.image || String(msg).length <= 20 || /เซ็ต|เซท|set|ครั้ง|กิโล|กก|kg|ท่า|เล่น|ยิม|gym|ออกกำลัง|จบ|เครื่อง|ดัมเบล|บาร์/i.test(msg)) ? rwPromptCtx_() : '';
var base = { systemInstruction: { parts: [{ text: rudySystem_(opt.src, wctx) }] }, tools: rudyTools_(), generationConfig: { temperature: 0.4 } };
var models = (opt.image || rudyComplex_(msg)) ? GEM_CHAIN_.slice() : ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'];
var reply = '', used = '', wrote = false, nCalls = 0;
var start = contents.length;
for (var attempt = 0; attempt < 2; attempt++) {
var calledLite = models[0] === 'gemini-3.5-flash-lite';
for (var step = 0; step < RUDY_MAX_STEPS_; step++) {
// 2 ม.ค. 2027: งบเวลา — LINE ทำนานเกิน 90 วิ แจ้ง "กำลังทำ" 1 ครั้ง · เกิน 4 นาที หยุดแล้วตอบว่าระบบช้า (กัน GAS ตัดที่ 6 นาทีจนข้อความหาย)
var el = Date.now() - t0;
if (opt.src === 'line' && !opt._warned && el > 90000) { opt._warned = true; try { pushToSelf('⏳ กำลังทำให้อยู่ค่ะ งานนี้ใช้เวลานานหน่อยนะคะ'); } catch (e) {} }
if (el > RUDY_BUDGET_MS_) { if (!reply) reply = nCalls ? 'ทำไปได้บางส่วนแล้วค่ะ แต่ระบบช้าเกินไปเลยหยุดไว้ก่อน ลองสั่งต่ออีกครั้งนะคะ' : 'ขอโทษค่ะ ตอนนี้ระบบ AI ช้ามาก ลองส่งใหม่อีกครั้งนะคะ'; break; }
var body = JSON.parse(JSON.stringify(base));
body.contents = contents;
var g = geminiGenerate_(body, { models: models, raw: true });
if (!g.ok) {
if (step === 0 && attempt === 0) return { ok: false, error: g.error, code: g.code };
if (!reply) reply = nCalls ? 'ทำไปได้บางส่วนแล้วค่ะ แต่ AI ขัดข้องระหว่างทำ ลองสั่งต่ออีกครั้งนะคะ' : '';
break;
}
used = g.model;
models = [g.model];
var parts = (g.content && g.content.parts) || [];
var calls = parts.filter(function (p) { return p.functionCall; });
if (!calls.length) { reply = g.text || ''; break; }
nCalls += calls.length;
contents.push(g.content);
var resp = calls.map(function (c) {
var fc = c.functionCall, out;
try { out = rudyExec_(fc.name, fc.args || {}); } catch (err) { out = { ok: false, error: String(err) }; }
if (/^(add_|update_)/.test(fc.name)) wrote = true;
return { functionResponse: { name: fc.name, response: { result: out } } };
});
contents.push({ role: 'user', parts: resp });
}
// กันรุ่นเล็กตอบว่า "ทำแล้ว" โดยไม่ได้เรียกเครื่องมือจริง → ลองใหม่ด้วยรุ่นที่ฉลาดกว่า 1 ครั้ง
var claims = /บันทึกเซ็ต|ทำแล้ว|เรียบร้อย|ลบ.{0,30}แล้ว|เพิ่ม.{0,30}แล้ว|ย้าย.{0,30}แล้ว|ปิด.{0,30}แล้ว|ลง.{0,20}แล้ว|จำไว้|ลืม.{0,20}แล้ว/;
if (attempt === 0 && calledLite && !nCalls && Date.now() - t0 < RUDY_BUDGET_MS_ / 2 && claims.test(reply) && /เพิ่ม|ย้าย|เลื่อน|ปิด|เสร็จ|ลง|นัด|จำ|ลืม|ปักหมุด|แก้|เปลี่ยน|ทำ/.test(msg)) {
Logger.log('rudyAgent: lite claimed an action without tools, retrying');
contents = contents.slice(0, start);
models = ['gemini-3.8-flash', 'gemini-4-hydrogen'];
reply = '';
continue;
}
break;
}
reply = String(reply).replace(/\s*\[(ทำแล้ว|บันทึกระบบ)[^\]]*\]\s*$/, '').replace(/\s*\(บันทึกระบบ[^)]*\)\s*$/, '').trim();
if (!reply) reply = _rudyActs_.length ? 'เรียบร้อยค่ะ' : 'ขอโทษค่ะ Rudy ยังไม่เข้าใจ ลองพิมพ์ใหม่อีกครั้งนะคะ';
if (wrote) { try { dxMainDirty_(); } catch (e) {} }
var actTxt = _rudyActs_.length ? '\n(บันทึกระบบ เครื่องมือที่เรียกจริง: ' + _rudyActs_.map(function (a) { return (a.ok ? '' : 'ไม่สำเร็จ ') + a.label; }).join('; ') + ')' : '';
hist.push({ r: 'u', t: (opt.image ? '[ส่งรูป] ' : '') + String(msg).slice(0, 600) });
hist.push({ r: 'm', t: (reply + actTxt).slice(0, opt.image ? 1500 : 900) });
rudyHistSave_(hist);
return { ok: true, reply: reply, acts: _rudyActs_, model: used, wrote: wrote, ms: Date.now() - t0 };
} finally {
_dxInternal_ = prevInternal;
}
}

// ---- ทดสอบในเอดิเตอร์ (อ่านอย่างเดียว ไม่แก้ข้อมูล) ----
function rudyAgentTest() {
var r = rudyAgent_('วันนี้มีงานอะไรบ้าง และงานค้างกี่งาน', { src: 'line' });
Logger.log(JSON.stringify({ ok: r.ok, model: r.model, ms: r.ms, acts: r.acts, error: r.error }));
Logger.log(String(r.reply || '').slice(0, 600));
}
function rudyHistClear() { PropertiesService.getScriptProperties().deleteProperty('rudy_hist'); Logger.log('cleared'); }

function rudySearchTest() {
var rows = rudyRows_();
Logger.log('rows=' + rows.length + ' keys=' + rows.map(function (r) { return String(r[0]).slice(0, 24) + ':' + String(r[1]).length; }).join(', ').slice(0, 1500));
var r = rudySearch_('GCL');
Logger.log('GCL hits=' + r.count + ' ' + (r.hits || []).map(function (h) { return h.key; }).join(', '));
}


// ---------- สรุปเช้า/เย็นด้วย AI (ข้อ 5) ----------
function rudyBriefPush_(kind) {
if (PropertiesService.getScriptProperties().getProperty('RUDY_BRIEF_OFF') === '1') return;
var txt = rudyBrief_(kind);
if (!txt) return;
pushToSelf(txt);
var h = rudyHist_();
h.push({ r: 'm', t: txt.slice(0, 1500) });
rudyHistSave_(h);
}

function rudyBrief_(kind) {
var prev = _dxInternal_;
_dxInternal_ = true;
try {
var td = rudyToday_(), tm = addDaysStr_(td, 1);
var wdN = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
var wd = function (ds) { return wdN[new Date(ds + 'T12:00:00+07:00').getDay()]; };
var ct = function (t) { var o = rudyCompactTask_(t); delete o.id; return o; };
var data = {}, ask = '';
if (kind === 'morning') {
var snap = getMainData_({ date: td }) || {};
var act = (rudyCall_({ action: 'getAllActiveTasks' }) || {}).tasks || [];
var wk = addDaysStr_(td, 7);
data.today = (snap.tasks || []).filter(function (t) { return !t.done; }).map(ct);
data.overdue = (snap.overdue || []).filter(function (t) { return !t.done; }).map(ct);
data.next7days = act.filter(function (t) { var d = t.actionDate || ''; return d > td && d <= wk; }).slice(0, 30).map(ct);
data.no_date_count = act.filter(function (t) { return !t.actionDate; }).length;
var ev = getRangeEvents_({ from: td, to: addDaysStr_(td, 3) });
data.events_today_to_3days = ((ev && ev.events) || []).map(function (e) { return { title: e.title, date: e.date, start: e.startTime, end: e.endTime, allDay: e.allDay }; });
ask = 'เขียนสรุปเช้า ส่งใน LINE ไม่เกิน 12 บรรทัด รูปแบบ:\n'
+ '☀️ อรุณสวัสดิ์ค่ะคุณเดช (วัน' + wd(td) + ') + ภาพรวม 1 ประโยค (งานวันนี้กี่งาน ค้างกี่งาน นัดกี่นัด)\n'
+ '🎯 โฟกัสวันนี้: 1–3 งานที่สำคัญที่สุด พร้อมเหตุผลสั้นๆ (ด่วน ใกล้ครบกำหนด ค้างนาน ส่งผลต่อธุรกิจ)\n'
+ '⚠️ ระวัง: งานค้างนาน งานหลายวันที่ใกล้วันสุดท้าย นัดที่ต้องเตรียม/เดินทาง นัดชนกัน (ไม่มีก็ข้าม)\n'
+ '💡 แนะนำ: ถ้างานวันนี้เยอะเกินจริง ให้บอกว่าควรเลื่อนงานไหนไปวันไหน (ระบุวันที่) ไม่งั้นข้าม\n'
+ 'ใช้ชื่องานตามข้อมูลจริง ห้ามแต่ง ปิดท้ายว่าตอบมาได้เลยถ้าอยากให้ Rudy เลื่อน/ปิดงานให้';
} else {
var tdt = (rudyCall_({ action: 'getTasks', date: td }) || {}).tasks || [];
var od = (rudyCall_({ action: 'getOverdueTasks' }) || {}).tasks || [];
var tmt = (rudyCall_({ action: 'getTasks', date: tm }) || {}).tasks || [];
data.today_done = tdt.filter(function (t) { return t.done; }).map(ct);
data.today_open = tdt.filter(function (t) { return !t.done; }).map(ct);
data.overdue = od.filter(function (t) { return !t.done; }).map(ct);
data.tomorrow = tmt.filter(function (t) { return !t.done; }).map(ct);
var ev2 = getRangeEvents_({ from: tm, to: tm });
data.events_tomorrow = ((ev2 && ev2.events) || []).map(function (e) { return { title: e.title, start: e.startTime, end: e.endTime, allDay: e.allDay }; });
ask = 'เขียนสรุปเย็น ส่งใน LINE ไม่เกิน 10 บรรทัด รูปแบบ:\n'
+ '🌙 สรุปวันนี้: ทำเสร็จกี่งาน ชมสั้นๆ ถ้าทำได้ดี\n'
+ '📌 ยังค้าง: งานที่ยังไม่เสร็จ (วันนี้+ค้างเก่า) เสนอว่าควรเลื่อนไปวันไหน (ระบุวันที่) โดยดูจากงานพรุ่งนี้ว่าแน่นแค่ไหน\n'
+ '📅 พรุ่งนี้ (วัน' + wd(tm) + '): งานและนัดสำคัญ สิ่งที่ต้องเตรียมคืนนี้\n'
+ 'ใช้ชื่องานตามข้อมูลจริง ห้ามแต่ง ปิดท้ายว่าตอบ "เลื่อนตามที่แนะนำ" ได้เลย Rudy จะจัดการให้';
}
var mem = rudyMemText_();
var prompt = 'คุณคือ Rudy ผู้ช่วยส่วนตัว (ผู้หญิง) ของคุณเดช เจ้าของ KHUMTONE เรียกว่า "คุณเดช" ลงท้ายค่ะ/คะ กระชับ เป็นข้อความธรรมดา (ไม่ใช้ markdown ตัวหนา/หัวข้อ)\n'
+ 'เขียนวันที่แบบ "จันทร์ 14 ธ.ค." ห้ามใช้รูปแบบ YYYY-MM-DD\n'
+ 'วันนี้ ' + td + ' (วัน' + wd(td) + ')\nความจำระยะยาว:\n' + mem + '\n\nข้อมูล:\n' + JSON.stringify(data) + '\n\n' + ask;
var g = geminiGenerate_({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5 } });
if (!g.ok) { Logger.log('rudyBrief_ ' + kind + ' error: ' + g.error); return ''; }
return String(g.text || '').replace(/\*\*/g, '').trim();
} catch (err) {
Logger.log('rudyBrief_ error: ' + err);
return '';
} finally {
_dxInternal_ = prev;
}
}

function rudyBriefTest() {
Logger.log('--- morning ---\n' + rudyBrief_('morning'));
Logger.log('--- evening ---\n' + rudyBrief_('evening'));
}

// ===== บันทึกเซ็ตออกกำลังจากรูป (12 ธ.ค. 2026) =====
// เซสชันที่กำลังเล่นอยู่ sync ผ่าน key workout__sess (แอปเขียนทุกครั้งที่กดเซ็ต · Rudy เขียนเมื่อได้รูป/ข้อความ)
// รูปแบบเดียวกับ localStorage wo_sess_v1: {pid,one,date,t0,cur,ex:[{id,sets:[{w,r,s,dn,f}]}],rest,ord,rudy,fin,newEx,ts}
// {none:1,ts} = ไม่มีเซสชัน · fin:1 = Rudy สั่งจบ → แอปบันทึกให้ (wrSessSave) ตอนเปิดครั้งถัดไป
var _rwRows_ = null;
function rwKvGet_(key) {
if (!_rwRows_) _rwRows_ = noteSheet_().getDataRange().getValues();
var data = _rwRows_;
for (var r = 1; r < data.length; r++) if (String(data[r][0]) === key) { try { return JSON.parse(String(data[r][1])); } catch (e) { return null; } }
return null;
}
function rwKvPut_(key, obj) {
var ts = Date.now();
obj.ts = ts;
var s = JSON.stringify(obj);
var lock = LockService.getScriptLock();
lock.waitLock(10000);
try {
var sh = noteSheet_(), data = sh.getDataRange().getValues(), row = -1;
for (var r = 1; r < data.length; r++) if (String(data[r][0]) === key) { row = r + 1; break; }
if (row > 0) sh.getRange(row, 2, 1, 2).setValues([[s, ts]]); else sh.appendRow([key, s, ts]);
} finally { lock.releaseLock(); }
_rwRows_ = null;
return ts;
}
function rwLib_() {
var o = rwKvGet_('workout__all') || {};
return { ex: o.ex || [], progs: o.progs || [], lifts: o.lifts || [], ordLog: o.ordLog || [] };
}
function rwEx_(L, id) { for (var i = 0; i < L.ex.length; i++) if (L.ex[i].id === id) return L.ex[i]; return null; }
function rwName_(L, S, id) { var x = rwEx_(L, id); if (x) return x.name; var n = (S.newEx || []).filter(function (e) { return e.id === id; })[0]; return n ? n.name : id; }
function rwNorm_(s) { return String(s || '').toLowerCase().replace(/[\s\-_().]/g, ''); }
// หาท่าจากชื่อ: ตรงเป๊ะ > ชื่อมีคำค้น/คำค้นมีชื่อ (ในเซสชันก่อน) 
function rwFind_(L, S, q) {
var n = rwNorm_(q);
if (!n) return null;
var pool = L.ex.concat(S ? (S.newEx || []) : []);
for (var i = 0; i < pool.length; i++) if (pool[i].id === q || rwNorm_(pool[i].name) === n) return pool[i];
var inS = {};
if (S) S.ex.forEach(function (e) { inS[e.id] = 1; });
var hit = pool.filter(function (x) { var m = rwNorm_(x.name); return m && (m.indexOf(n) >= 0 || n.indexOf(m) >= 0); });
hit.sort(function (a, b) { return (inS[b.id] ? 1 : 0) - (inS[a.id] ? 1 : 0); });
return hit[0] || null;
}
function rwLast_(L, id) {
var a = L.lifts.filter(function (l) { return l.ex === id; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
return a[a.length - 1] || null;
}
function rwExEntry_(L, id, n, reps, sec) {
var x = rwEx_(L, id) || {}, last = rwLast_(L, id);
n = Math.max(1, +n || +x.sets || 3);
var sets = last ? last.sets.map(function (st) { return { w: +st.w || 0, r: +st.r || 0, s: +st.s || 0, dn: 0, f: 0 }; }) : [];
while (sets.length < n) {
var p = sets[sets.length - 1];
sets.push({ w: p ? p.w : 0, r: p ? p.r : (+reps || +x.reps || 10), s: p ? p.s : (+sec || +x.sec || 30), dn: 0, f: 0 });
}
return { id: id, sets: sets };
}
function rwOrdItems_(L, pg) {
var logs = L.ordLog.filter(function (r) { return r.pg === pg.id && r.ids && r.ids.length > 1; }).slice(-8);
if (logs.length < 2) return pg.items;
var sc = {}, cnt = {};
logs.forEach(function (r) { r.ids.forEach(function (id, i) { sc[id] = (sc[id] || 0) + i / (r.ids.length - 1); cnt[id] = (cnt[id] || 0) + 1; }); });
var its = pg.items.map(function (it, i) { var c = cnt[it.ex] || 0; return { it: it, i: i, k: c ? sc[it.ex] / c : i / Math.max(1, pg.items.length - 1) + 0.001 }; });
its.sort(function (a, b) { return a.k - b.k || a.i - b.i; });
return its.map(function (x) { return x.it; });
}
function rwNewSess_(L, pg, exId) {
var S = { pid: pg ? pg.id : null, one: pg ? null : exId, date: rudyToday_(), t0: Date.now(), cur: 0, ex: [], rudy: 1 };
if (pg) rwOrdItems_(L, pg).forEach(function (it) { if (rwEx_(L, it.ex)) S.ex.push(rwExEntry_(L, it.ex, it.sets, it.reps, it.sec)); });
return S;
}
// โปรแกรมของวันนี้ตามแผน (workout__plan) ที่มีท่านี้ > โปรแกรมไหนก็ได้ที่มีท่านี้
function rwPickProg_(L, exId) {
var has = function (p) { return p && (p.items || []).some(function (it) { return it.ex === exId; }); };
try {
var plan = rwKvGet_('workout__plan') || {}, td = rudyToday_(), items = (plan.d || {})[td];
if (!items && plan.tpl && (!plan.tplFrom || plan.tplFrom <= td)) items = plan.tpl[new Date(td + 'T12:00:00+07:00').getDay()];
var ids = (items || []).filter(function (it) { return it.k === 'prog'; }).map(function (it) { return it.pid; });
for (var i = 0; i < ids.length; i++) { var p = L.progs.filter(function (q) { return q.id === ids[i]; })[0]; if (has(p)) return p; }
} catch (e) {}
return L.progs.filter(has)[0] || null;
}
function rwGetSess_() {
var S = rwKvGet_('workout__sess');
if (!S || S.none || S.done || !Array.isArray(S.ex) || S.date !== rudyToday_()) return null;
return S;
}
function rwSummary_(L, S) {
if (!S) return { active: false, exercises: L.ex.map(function (x) { return x.name + (x.type === 'time' ? ' (วินาที)' : ''); }).slice(0, 80), programs: L.progs.map(function (p) { return p.name; }) };
var pg = S.pid ? L.progs.filter(function (p) { return p.id === S.pid; })[0] : null;
return {
active: true, program: pg ? pg.name : '', finishing: !!S.fin, current: S.ex[S.cur || 0] ? rwName_(L, S, S.ex[S.cur || 0].id) : '',
session: S.ex.map(function (e) {
var x = rwEx_(L, e.id) || {};
return rwName_(L, S, e.id) + ': ' + e.sets.map(function (st) { return (st.dn ? '✓' : '·') + (x.type === 'time' ? st.s + 'วิ' : (+st.w ? st.w + 'กก.×' : '') + st.r); }).join(' ');
}),
other_exercises: L.ex.filter(function (x) { return !S.ex.some(function (e) { return e.id === x.id; }); }).map(function (x) { return x.name; }).slice(0, 60)
};
}
function rwSetTxt_(x, st) { return x && x.type === 'time' ? st.s + ' วิ' : (+st.w ? st.w + ' กก. × ' : '') + st.r + ' ครั้ง'; }
function rwLog_(a) {
var L = rwLib_(), S = rwGetSess_();
if (S && S.fin) S = null;
var x = rwFind_(L, S, a.exercise);
if (!x) {
if (!a.new_exercise) return { ok: false, error: 'ไม่พบท่า "' + a.exercise + '" ในรายการ — เลือกจาก exercises/other_exercises หรือส่ง new_exercise=true เพื่อเพิ่มท่าใหม่', list: rwSummary_(L, S) };
x = { id: 'rx' + Date.now().toString(36), name: String(a.exercise).slice(0, 40), type: +a.seconds > 0 ? 'time' : 'reps', reps: 10, sets: 3, sec: 30, cat: +a.weight_kg > 0 ? 'mach' : 'bw' };
}
var isNew = !rwEx_(L, x.id);
if (!S) { S = rwNewSess_(L, isNew ? null : rwPickProg_(L, x.id), x.id); }
if (isNew) { S.newEx = (S.newEx || []).filter(function (e) { return e.id !== x.id; }); S.newEx.push(x); }
var k = -1;
S.ex.forEach(function (e, i) { if (e.id === x.id) k = i; });
if (k < 0) { S.ex.push(isNew ? { id: x.id, sets: [{ w: 0, r: 10, s: 30, dn: 0, f: 0 }, { w: 0, r: 10, s: 30, dn: 0, f: 0 }, { w: 0, r: 10, s: 30, dn: 0, f: 0 }] } : rwExEntry_(L, x.id)); k = S.ex.length - 1; }
var e = S.ex[k], ci = -1;
for (var i = 0; i < e.sets.length; i++) if (!e.sets[i].dn) { ci = i; break; }
if (ci < 0) { var p = e.sets[e.sets.length - 1] || {}; e.sets.push({ w: p.w || 0, r: p.r || 10, s: p.s || 30, dn: 0, f: 0 }); ci = e.sets.length - 1; }
var st = e.sets[ci];
if (a.weight_kg != null && a.weight_kg !== '' && isFinite(+a.weight_kg)) st.w = Math.round(+a.weight_kg * 100) / 100;
if (+a.reps > 0) st.r = Math.round(+a.reps);
if (+a.seconds > 0) st.s = Math.round(+a.seconds);
st.dn = 1; st.ed = 1; st.rd = 1; st.f = +a.feel >= 1 && +a.feel <= 3 ? +a.feel : (st.f || 2);
S.cur = k;
if (S.pid) { S.ord = S.ord || []; if (S.ord.indexOf(x.id) < 0) S.ord.push(x.id); }
var pg = S.pid ? L.progs.filter(function (q) { return q.id === S.pid; })[0] : null, rest = pg && +pg.rest ? +pg.rest : 90;
var left = e.sets.filter(function (q) { return !q.dn; });
S.rest = left.length ? { end: Date.now() + rest * 1000, tot: rest } : null;
S.rudy = 1;
rwKvPut_('workout__sess', S);
var xo = rwEx_(L, x.id) || x, nextTxt = '';
if (left.length) nextTxt = 'เซ็ตต่อไป ' + rwSetTxt_(xo, left[0]) + ' · พัก ' + rest + ' วิ';
else {
var nx = S.ex.filter(function (q) { return q.sets.some(function (z) { return !z.dn; }); })[0];
nextTxt = nx ? 'ท่านี้ครบแล้ว ท่าถัดไป: ' + rwName_(L, S, nx.id) : 'ครบทุกท่าแล้ว — พิมพ์ "จบ" เพื่อบันทึก';
}
rudyAct_('บันทึกเซ็ต ' + (ci + 1) + '/' + e.sets.length + ' ' + x.name + ' ' + rwSetTxt_(xo, st), true);
return { ok: true, exercise: x.name, set_no: ci + 1, total_sets: e.sets.length, logged: rwSetTxt_(xo, st), next: nextTxt, new_exercise: isNew, program: pg ? pg.name : '' };
}
function rwEdit_(a, undo) {
var L = rwLib_(), S = rwGetSess_();
if (!S) return { ok: false, error: 'ไม่มีเซสชันที่กำลังเล่นวันนี้' };
var e = S.ex[S.cur || 0], ci = -1;
if (!e) return { ok: false, error: 'no exercise' };
for (var i = 0; i < e.sets.length; i++) if (e.sets[i].dn) ci = i;
if (ci < 0) return { ok: false, error: 'ท่านี้ยังไม่มีเซ็ตที่บันทึก' };
var st = e.sets[ci], x = rwEx_(L, e.id) || {};
if (undo) { st.dn = 0; S.rest = null; }
else {
if (a.weight_kg != null && a.weight_kg !== '' && isFinite(+a.weight_kg)) st.w = Math.round(+a.weight_kg * 100) / 100;
if (+a.reps > 0) st.r = Math.round(+a.reps);
if (+a.seconds > 0) st.s = Math.round(+a.seconds);
if (+a.feel >= 1 && +a.feel <= 3) st.f = +a.feel;
}
rwKvPut_('workout__sess', S);
var lab = (undo ? 'ยกเลิกเซ็ต ' : 'แก้เซ็ต ') + (ci + 1) + ' ' + rwName_(L, S, e.id) + (undo ? '' : ' → ' + rwSetTxt_(x, st));
rudyAct_(lab, true);
return { ok: true, done: lab };
}
function rwFinish_() {
var L = rwLib_(), S = rwGetSess_();
if (!S) return { ok: false, error: 'ไม่มีเซสชันที่กำลังเล่นวันนี้' };
var n = 0;
S.ex.forEach(function (e) { n += e.sets.filter(function (q) { return q.dn; }).length; });
if (!n) return { ok: false, error: 'ยังไม่มีเซ็ตที่บันทึก' };
S.fin = 1;
S.min = Math.max(1, Math.round((Date.now() - (+S.t0 || Date.now())) / 60000));
S.rest = null;
rwKvPut_('workout__sess', S);
var kg = 0;
S.ex.forEach(function (e) { var x = rwEx_(L, e.id) || {}; if (x.type === 'time') return; e.sets.forEach(function (q) { if (q.dn) kg += (+q.w || 0) * (+q.r || 0); }); });
rudyAct_('จบการออกกำลัง ' + n + ' เซ็ต', true);
return { ok: true, sets: n, minutes: S.min, kg_with_weights: Math.round(kg), note: 'บันทึกลงประวัติเมื่อเปิดแอปแดชบอร์ดครั้งถัดไป (จะขึ้นการ์ดสรุปยอดยก)' };
}
function rwPromptCtx_() {
try {
var L = rwLib_(), S = rwGetSess_();
return '\n\nออกกำลังกายวันนี้ (ใช้กับ log_workout_set): ' + JSON.stringify(rwSummary_(L, S));
} catch (e) { return ''; }
}
function rwTest() {
Logger.log(JSON.stringify(rwSummary_(rwLib_(), rwGetSess_())).slice(0, 1500));
}
