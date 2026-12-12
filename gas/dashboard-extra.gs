// KHUMTONE dashboard — เปิดแอปคำขอเดียว (getMainData) + งานที่ทำซ้ำ (Repeat)
// doGet เรียก handleDashboardExtra_(e) ต่อจาก handleNoteHtml_(e)
// ใช้ Notion property "Repeat" (select: Daily / Weekly / Monthly) — setupRepeatProperty() สร้างให้ถ้ายังไม่มี
// ใช้ Notion property "Pinned" (checkbox) = งานปักหมุดหน้า Main — setupPinnedProperty() สร้างให้ถ้ายังไม่มี
function handleDashboardExtra_(e) {
var p = (e && e.parameter) || {};
var a = p.action;
if (a && !_dxInternal_ && DX_WRITE_.indexOf(a) >= 0) dxMainDirty_();
if (a === 'getMainData') return jsonpResponse(e, getMainData_(p));
if (a === 'setupRepeat') return jsonpResponse(e, setupRepeatProperty());
if (a === 'setupPinned') return jsonpResponse(e, setupPinnedProperty());
if (a === 'getPinned') { var pl = pinnedList_(); return jsonpResponse(e, { pinned: pl, subtasks: subtasksBatch_(pl.map(function (x) { return x.id; })) }); }
if (a === 'setPinned') return jsonpResponse(e, setPinned_(p.id, String(p.pinned) === 'true'));
if (a === 'dropTaskDate') return jsonpResponse(e, dropTaskDate_(p.id));
if (a === 'ntfAlarms') { var al = ntfAlarmsForShortcut_(); return ContentService.createTextOutput(JSON.stringify(al)).setMimeType(ContentService.MimeType.JSON); }
if (a && /^ntf/.test(a)) { var nr = ntfApi_(p); if (nr) return jsonpResponse(e, nr); }
if (a === 'rudyAgent') { _dxSess_ = p._s || ''; return jsonpResponse(e, rudyAgentWeb_(p)); }
if (a === 'addAllDayEvent') return jsonpResponse(e, addAllDayEvent_(p));
if (a === 'getRangeEvents') return jsonpResponse(e, getRangeEvents_(p));
if (a === 'updateTask' && String(p.done) === 'true') { try { createNextRepeat_(p.id); } catch (err) { Logger.log('repeat error: ' + err); } return null; }
if (a === 'addTask' && (p.repeat || p.pin) && !p._noRepeat) return addTaskWithRepeat_(e);
return null;
}

// ---------- เปิดแอปคำขอเดียว ----------
var _dxSess_ = '';
function callAction_(params) {
if (_dxSess_ && !params._s) params._s = _dxSess_;
var out = doGet({ parameter: params });
try { return JSON.parse(out.getContent()); } catch (err) { return null; }
}

function getMainData_(p) {
var date0 = p.date || Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
if (String(p.fresh) !== '1') { var hit = dxMainGet_(date0); if (hit) { hit.d.cached = hit.ts; return hit.d; } }
var out = getMainDataLive_(p);
dxMainPut_(date0, out);
return out;
}

function getMainDataLive_(p) {
var t0 = Date.now();
_dxSess_ = p._s || '';
var date = p.date || Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
var today = callAction_({ action: 'getTasks', date: date }) || {};
var overdue = callAction_({ action: 'getOverdueTasks' }) || {};
var events = callAction_({ action: 'getCalendarEvents', date: date }) || {};
var tasks = today.tasks || [], od = overdue.tasks || [];
var pinned = pinnedList_();
var ids = tasks.concat(od).filter(function (t) { return !t.done; }).map(function (t) { return t.id; }).concat(pinned.map(function (x) { return x.id; }));
var st = subtasksBatch_(ids);
return { mainData: true, tasks: tasks, overdue: od, events: events.events || [], pinned: pinned, subtasks: st, ms: Date.now() - t0 };
}

// ---------- แคชหน้าแรก (8 ธ.ค. 2026) ----------
// เก็บผล getMainData ไว้ใน CacheService (คีย์ md_<วันที่>) → เปิดแอปได้ในไม่ถึงวิ แทนที่จะรอ Notion 3–4 วิ
// อายุใช้ได้ DX_MAX_MS (10 นาที) · trigger dxMainWarm ทุก 5 นาทีสร้างใหม่ให้เอง
// ล้างทันทีเมื่อหน้าเว็บสั่งแก้งาน (DX_WRITE_) หรือมีข้อความ LINE เข้ามา (doPost → handleDashboardPost_)
// ส่ง fresh=1 เพื่อข้ามแคช · ติดตั้ง trigger: รัน setupMainWarm() ครั้งเดียว
var DX_WRITE_ = ['addTask', 'updateTask', 'editTask', 'deleteTask', 'moveTask', 'setTaskDate', 'dropTaskDate', 'saveNote', 'setPinned',
'addSubtask', 'toggleSubtask', 'deleteSubtask', 'addCalendarEvent', 'deleteCalendarEvent', 'addAllDayEvent'];
var DX_MAX_MS = 10 * 60 * 1000;
var _dxInternal_ = false;
function dxMainGet_(date) {
try {
var c = CacheService.getScriptCache(), v = c.get('md_' + date);
if (!v) return null;
var o = JSON.parse(v);
if (!o || !o.ts || Date.now() - o.ts > DX_MAX_MS) return null;
if (+(c.get('md_dirty') || 0) > o.ts) return null;
return o;
} catch (err) { return null; }
}
function dxMainPut_(date, d) {
try {
var s = JSON.stringify({ ts: Date.now(), d: d });
if (s.length < 95000) CacheService.getScriptCache().put('md_' + date, s, 21600);
} catch (err) { }
}
function dxMainDirty_() {
try { CacheService.getScriptCache().put('md_dirty', String(Date.now()), 21600); } catch (err) { }
}
function dxMainWarm() {
var date = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
var h = +Utilities.formatDate(new Date(), 'Asia/Bangkok', 'H');
if (h < 5) return;
_dxInternal_ = true;
try { dxMainPut_(date, getMainDataLive_({ date: date })); } finally { _dxInternal_ = false; }
}
function setupMainWarm() {
ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dxMainWarm') ScriptApp.deleteTrigger(t); });
ScriptApp.newTrigger('dxMainWarm').timeBased().everyMinutes(5).create();
dxMainWarm();
Logger.log('ตั้ง trigger dxMainWarm ทุก 5 นาทีแล้ว · แคช: ' + (dxMainGet_(Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd')) ? 'พร้อม' : 'ไม่มี'));
}

// ---------- งานปักหมุด ----------
function pinnedList_() {
try {
var q = notionReq_('databases/' + CONFIG.NOTION_DATABASE_ID + '/query', 'post', { filter: { property: 'Pinned', checkbox: { equals: true } }, page_size: 100 });
return (q.results || []).map(function (pg) { return { id: pg.id, created: String(pg.created_time || '').slice(0, 10) }; });
} catch (err) { return []; }
}

function setPinned_(id, on) {
if (!id) return { ok: false };
var r = notionReq_('pages/' + id, 'patch', { properties: { Pinned: { checkbox: !!on } } });
return { ok: r.object !== 'error', pinned: !!on };
}

function setupPinnedProperty() {
var db = notionReq_('databases/' + CONFIG.NOTION_DATABASE_ID, 'get');
if (db.properties && db.properties.Pinned) return { ok: true, existed: true };
var r = notionReq_('databases/' + CONFIG.NOTION_DATABASE_ID, 'patch', { properties: { Pinned: { checkbox: {} } } });
Logger.log(r.object === 'error' ? 'ERROR ' + r.message : 'สร้าง property Pinned แล้ว');
return { ok: r.object !== 'error', created: true };
}

// ดึงงานย่อยของหลายงานพร้อมกัน (ขนานกัน) แทนการยิงทีละการ์ด
function subtasksBatch_(ids) {
var out = {};
if (!ids.length) return out;
var reqs = ids.map(function (id) {
return { url: 'https://api.notion.com/v1/blocks/' + id + '/children?page_size=100', method: 'get', headers: { Authorization: 'Bearer ' + CONFIG.NOTION_TOKEN, 'Notion-Version': '2022-06-28' }, muteHttpExceptions: true };
});
var res = UrlFetchApp.fetchAll(reqs);
res.forEach(function (r, i) {
try {
var data = JSON.parse(r.getContentText());
out[ids[i]] = (data.results || []).filter(function (b) { return b.type === 'to_do'; }).map(function (b) {
var t = b.to_do.rich_text && b.to_do.rich_text[0] ? b.to_do.rich_text[0].plain_text : '';
return { id: b.id, name: t, done: !!b.to_do.checked };
});
} catch (err) {}
});
return out;
}

// ---------- งานที่ทำซ้ำ ----------
function notionReq_(path, method, body) {
var opt = { method: method, headers: { Authorization: 'Bearer ' + CONFIG.NOTION_TOKEN, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }, muteHttpExceptions: true };
if (body) opt.payload = JSON.stringify(body);
return JSON.parse(UrlFetchApp.fetch('https://api.notion.com/v1/' + path, opt).getContentText());
}

function setupRepeatProperty() {
var db = notionReq_('databases/' + CONFIG.NOTION_DATABASE_ID, 'get');
if (db.properties && db.properties.Repeat) return { ok: true, existed: true };
var r = notionReq_('databases/' + CONFIG.NOTION_DATABASE_ID, 'patch', { properties: { Repeat: { select: { options: [ { name: 'Daily', color: 'blue' }, { name: 'Weekly', color: 'green' }, { name: 'Monthly', color: 'purple' } ] } } } });
Logger.log(r.object === 'error' ? 'ERROR ' + r.message : 'สร้าง property Repeat แล้ว');
return { ok: r.object !== 'error', created: true };
}

function addDaysStr_(ds, n) { var d = new Date(ds + 'T00:00:00+07:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, 'Asia/Bangkok', 'yyyy-MM-dd'); }
function addMonthsStr_(ds, n) { var d = new Date(ds + 'T00:00:00+07:00'); var day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return Utilities.formatDate(d, 'Asia/Bangkok', 'yyyy-MM-dd'); }
function stepDate_(ds, rule) { return rule === 'Daily' ? addDaysStr_(ds, 1) : rule === 'Weekly' ? addDaysStr_(ds, 7) : addMonthsStr_(ds, 1); }

function createNextRepeat_(pageId) {
if (!pageId) return null;
var page = notionReq_('pages/' + pageId, 'get');
var pr = page.properties || {};
var rule = pr.Repeat && pr.Repeat.select ? pr.Repeat.select.name : '';
if (['Daily', 'Weekly', 'Monthly'].indexOf(rule) === -1) return null;
var todayStr = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
var start = pr['Action Date'] && pr['Action Date'].date ? pr['Action Date'].date.start.slice(0, 10) : todayStr;
var end = pr['End Date'] && pr['End Date'].date ? pr['End Date'].date.start.slice(0, 10) : '';
var next = stepDate_(start, rule), guard = 0;
while (next <= todayStr && guard++ < 400) next = stepDate_(next, rule); // ทำช้า → รอบถัดไปต้องอยู่หลังวันนี้
var key = 'rep_' + pageId + '_' + next, props = PropertiesService.getScriptProperties();
if (props.getProperty(key)) return null; // สร้างไปแล้ว (กัน Done ซ้ำ)
var np = {};
Object.keys(pr).forEach(function (k) {
var v = pr[k];
if (k === 'Action Date' || k === 'End Date') return;
if (v.type === 'title') np[k] = { title: (v.title || []).map(function (t) { return { text: { content: t.plain_text } }; }) };
else if (v.type === 'rich_text') np[k] = { rich_text: (v.rich_text || []).map(function (t) { return { text: { content: t.plain_text } }; }) };
else if (v.type === 'select' && v.select) np[k] = { select: { name: v.select.name } };
else if (v.type === 'multi_select') np[k] = { multi_select: (v.multi_select || []).map(function (o) { return { name: o.name }; }) };
else if (v.type === 'number' && v.number !== null) np[k] = { number: v.number };
else if (v.type === 'checkbox') np[k] = { checkbox: false };
else if (v.type === 'url' && v.url) np[k] = { url: v.url };
});
np['Action Date'] = { date: { start: next } };
if (end && end >= start) np['End Date'] = { date: { start: addDaysStr_(next, Math.round((new Date(end) - new Date(start)) / 864e5)) } };
var kids = notionReq_('blocks/' + pageId + '/children?page_size=100', 'get');
var todos = (kids.results || []).filter(function (b) { return b.type === 'to_do'; }).map(function (b) {
return { object: 'block', type: 'to_do', to_do: { rich_text: (b.to_do.rich_text || []).map(function (t) { return { type: 'text', text: { content: t.plain_text } }; }), checked: false } };
});
var body = { parent: { database_id: CONFIG.NOTION_DATABASE_ID }, properties: np };
if (todos.length) body.children = todos;
var created = notionReq_('pages', 'post', body);
if (created.object === 'error') { Logger.log('repeat create error: ' + created.message); return null; }
props.setProperty(key, created.id);
return created.id;
}

// เพิ่มงานพร้อมตั้ง Repeat / Pinned — ให้ addTask เดิมสร้างงาน แล้วหางานที่เพิ่งสร้างมาใส่ property
function addTaskWithRepeat_(e) {
var p = {}; Object.keys(e.parameter).forEach(function (k) { p[k] = e.parameter[k]; });
var rule = p.repeat, pin = p.pin === '1'; delete p.repeat; delete p.pin; p._noRepeat = '1';
var out = doGet({ parameter: p });
var props = {};
if (['Daily', 'Weekly', 'Monthly'].indexOf(rule) !== -1) props.Repeat = { select: { name: rule } };
if (pin) props.Pinned = { checkbox: true };
if (!Object.keys(props).length) return out;
try {
var name = decodeURIComponent(p.name || '');
var q = notionReq_('databases/' + CONFIG.NOTION_DATABASE_ID + '/query', 'post', { filter: { property: 'Task', title: { equals: name } }, sorts: [{ timestamp: 'created_time', direction: 'descending' }], page_size: 1 });
var pg = q.results && q.results[0];
if (pg) notionReq_('pages/' + pg.id, 'patch', { properties: props });
} catch (err) { Logger.log('addTaskWithRepeat error: ' + err); }
return out;
}

// ---------- นัดหมายทั้งวัน / หลายวัน (เช่น ไปเที่ยว 13–23) — ใช้จากแชท Rudy ----------
// date, endDate = YYYY-MM-DD (endDate = วันสุดท้าย รวมวันนั้นด้วย) · name เข้ารหัส URL มาแล้ว
function addAllDayEvent_(p) {
var re = /^\d{4}-\d{2}-\d{2}$/;
if (!re.test(p.date || '')) return { ok: false, error: 'bad date' };
var end = re.test(p.endDate || '') && p.endDate >= p.date ? p.endDate : p.date;
var title = decodeURIComponent(p.name || 'นัดหมาย');
var toD = function (s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
var s = toD(p.date), last = toD(end), after = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
var cal = CalendarApp.getDefaultCalendar();
var ev = (end === p.date) ? cal.createAllDayEvent(title, s) : cal.createAllDayEvent(title, s, after);
return { ok: true, id: ev.getId() };
}

// ---------- นัดหมายทั้งช่วง (ปฏิทินทั้งเดือนในคำขอเดียว) ----------
// from, to = YYYY-MM-DD (รวมวัน to) → events: [{id,title,allDay,date,endDate,startTime,endTime,location}]
function getRangeEvents_(p) {
var re = /^\d{4}-\d{2}-\d{2}$/;
if (!re.test(p.from || '') || !re.test(p.to || '')) return { ok: false, error: 'bad range' };
var toD = function (s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
var tz = 'Asia/Bangkok', f = function (d, fmt) { return Utilities.formatDate(d, tz, fmt); };
var start = toD(p.from), endX = toD(p.to); endX.setDate(endX.getDate() + 1);
var evs = CalendarApp.getDefaultCalendar().getEvents(start, endX);
return { ok: true, events: evs.map(function (ev) {
var all = ev.isAllDayEvent(), s = ev.getStartTime(), e = ev.getEndTime();
var last = new Date(e.getTime() - (all ? 86400000 : 60000));
if (last < s) last = s;
return { id: ev.getId(), title: ev.getTitle(), allDay: all, date: f(s, 'yyyy-MM-dd'), endDate: f(last, 'yyyy-MM-dd'),
startTime: all ? '' : f(s, 'HH:mm'), endTime: all ? '' : f(e, 'HH:mm'), location: ev.getLocation() || '' };
}) };
}

// ---------- Drop: เอาวันที่ออก → งานไม่กำหนดวัน (10 ธ.ค. 2026) ----------
function dropTaskDate_(id) {
if (!id) return { error: 'no id' };
var r = notionReq_('pages/' + id, 'patch', { properties: { 'Action Date': { date: null }, 'End Date': { date: null } } });
return { success: !!(r && r.id), id: id };
}
