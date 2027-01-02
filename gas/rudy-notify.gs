// rudy-notify.gs — ระบบแจ้งเตือน (แบบ B ไทม์ไลน์ + C ปลุก/รวมข้อความ · 12 ธ.ค. 2026)
// trigger ntfTick ทุก 5 นาที (ติดตั้งครั้งเดียว: รัน ntfSetup) → รวมทุกเรื่องที่ถึงเวลาเป็น LINE ข้อความเดียว + เก็บลงประวัติ (กระดิ่งในแดชบอร์ด)
// ประเภท: ev นัดใกล้ถึง · task งานครบกำหนดวันนี้ยังไม่เสร็จ · rem เตือนที่ตั้งเอง (Rudy/แดชบอร์ด) · trip เช็กอินเที่ยวบิน 24 ชม. / ของยังไม่แพ็กคืนก่อนเดินทาง
// ปลุก (alarm): เก็บไว้ให้คำสั่งลัด iPhone "Rudy Alarms" ดึงไปสร้างนาฬิกาปลุก (doGet action=ntfAlarms&k=<NTF_ALARM_KEY> — ผ่าน authGuard_ ด้วยคีย์)
// Script Properties: ntf_set ตั้งค่า · ntf_rem เตือนที่ตั้งไว้ · ntf_alarm ปลุก · ntf_log ประวัติ (50) · ntf_sent กันส่งซ้ำ · ntf_q ที่พักไว้ช่วงห้ามรบกวน
// wo ออกกำลังกาย: ถึงเวลา wo.time แล้ววันนี้มีแผน (workout__plan) แต่ยังไม่มีบันทึก (workout__all logs / Fitbit) · Fitbit ไม่ sync ≥2 วัน (เตือนวันละครั้ง 09:00)
// ห้ามรบกวน: เก็บไว้ส่งตอนหมดช่วง ยกเว้นนัด (ev) · ปิดทั้งระบบชั่วคราว: NTF_OFF = 1
// ประหยัดโควตา LINE: doPost เก็บ replyToken → processMessage ตั้ง _replyTok → pushToSelf ลอง reply ก่อน (ฟรี) ไม่ได้ค่อย push · สถิติ ntf_reply_stats

var NTF_DEF_ = { ev: { on: true, lead: 30, travel: true }, task: { on: true, time: '16:00' }, rem: { on: true }, trip: { on: true, checkin: true, pack: true }, alarm: { on: true }, wo: { on: true, time: '18:00', sync: true }, tl: { on: true, lead: 5, rt: true }, quiet: { on: true, from: '22:00', to: '07:00' } };
var NTF_IC_ = { ev: '📅', task: '✅', rem: '⏰', trip: '✈️', alarm: '⏰', wo: '🏃', tl: '🗓️' };
var _replyTok = '';

function ntfP_() { return PropertiesService.getScriptProperties(); }
function ntfGet_(k, def) { try { var v = ntfP_().getProperty(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function ntfPut_(k, v) { ntfP_().setProperty(k, JSON.stringify(v)); }
function ntfUid_() { return Utilities.getUuid().slice(0, 8); }
function ntfNow_() { var n = new Date(); return { ms: n.getTime(), d: Utilities.formatDate(n, 'Asia/Bangkok', 'yyyy-MM-dd'), hm: Utilities.formatDate(n, 'Asia/Bangkok', 'HH:mm') }; }
function ntfMs_(d, hm) { return new Date(d + 'T' + (hm || '00:00') + ':00+07:00').getTime(); }
function ntfHm_(ms) { return Utilities.formatDate(new Date(ms), 'Asia/Bangkok', 'HH:mm'); }
function ntfD_(ms) { return Utilities.formatDate(new Date(ms), 'Asia/Bangkok', 'yyyy-MM-dd'); }

function ntfSettings_() {
var s = ntfGet_('ntf_set', {}), o = JSON.parse(JSON.stringify(NTF_DEF_));
Object.keys(o).forEach(function (k) { if (s[k]) Object.keys(s[k]).forEach(function (x) { o[k][x] = s[k][x]; }); });
return o;
}
function ntfInQuiet_(hm, q) {
if (!q || !q.on) return false;
return q.from > q.to ? (hm >= q.from || hm < q.to) : (hm >= q.from && hm < q.to);
}

// ข้อความ LINE + ปุ่มตอบด่วน (ใช้ใน pushToSelf ของ รหัส.gs)
function ntfMsg_(text, quick) {
var m = { type: 'text', text: String(text).slice(0, 4900) };
if (quick && quick.length) m.quickReply = { items: quick.slice(0, 13).map(function (q) { return { type: 'action', action: { type: 'message', label: String(q).slice(0, 20), text: String(q).slice(0, 300) } }; }) };
return m;
}

// ---------- ตอบด้วย reply token (ไม่นับโควตา push) ----------
function ntfTryReply_(text, quick) {
if (!_replyTok) return false;
var tok = _replyTok; _replyTok = '';
var ok = false;
try {
var res = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + CONFIG.LINE_ACCESS_TOKEN }, payload: JSON.stringify({ replyToken: tok, messages: [ntfMsg_(text, quick)] }), muteHttpExceptions: true });
ok = res.getResponseCode() === 200;
} catch (e) {}
try {
var m = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM'), st = ntfGet_('ntf_reply_stats', {});
if (st.m !== m) st = { m: m, reply: 0, fail: 0 };
st[ok ? 'reply' : 'fail']++;
ntfPut_('ntf_reply_stats', st);
} catch (e) {}
return ok;
}
function ntfQuota_() {
try {
var h = { headers: { Authorization: 'Bearer ' + CONFIG.LINE_ACCESS_TOKEN }, muteHttpExceptions: true };
var q = JSON.parse(UrlFetchApp.fetch('https://api.line.me/v2/bot/message/quota', h).getContentText() || '{}');
var c = JSON.parse(UrlFetchApp.fetch('https://api.line.me/v2/bot/message/quota/consumption', h).getContentText() || '{}');
return { type: q.type || '', limit: q.value || null, used: c.totalUsage != null ? c.totalUsage : null, reply: ntfGet_('ntf_reply_stats', {}) };
} catch (e) { return { error: String(e) }; }
}

// ---------- ออกกำลังกาย ----------
function ntfStore_(keys) {
var out = {};
try {
var rows = noteSheet_().getDataRange().getValues();
for (var i = 1; i < rows.length; i++) if (keys.indexOf(rows[i][0]) >= 0) { try { out[rows[i][0]] = JSON.parse(rows[i][1]); } catch (e) {} }
} catch (e) {}
return out;
}
function ntfWoItems_(s, now, mark) {
var out = [], needPlan = now.hm >= s.wo.time && !mark('woq:' + now.d, true), needSync = s.wo.sync && now.hm >= '09:00' && !mark('fbs:' + now.d, true);
if (!needPlan && !needSync) return out;
var st = ntfStore_(['workout__plan', 'workout__all', 'health__fitbit', 'health__fitbit_ex']);
if (needPlan) {
mark('woq:' + now.d);
var plan = ((st.workout__plan || {}).d || {})[now.d] || [];
plan = plan.filter(function (x) { return x.k !== 'rest'; });
if (plan.length) {
var wa = st.workout__all || {}, logs = (wa.logs || []).filter(function (l) { return l.date === now.d && (+l.min || 0) >= 5; });
var fx = (((st.health__fitbit_ex || {}).ex) || ((st.health__fitbit || {}).ex) || []).filter(function (x) { return x.date === now.d && (+x.min || 0) >= 5; });
if (!logs.length && !fx.length) {
var names = plan.map(function (x) { if (x.k === 'prog') { var pg = (wa.progs || []).filter(function (p) { return p.id === x.pid; })[0]; return (pg ? pg.name : 'โปรแกรม') + (x.min ? ' ' + x.min + ' นาที' : ''); } return ({ walk: 'เดินเร็ว', run: 'วิ่ง', bike: 'ปั่นจักรยาน' }[x.k] || x.k) + (x.min ? ' ' + x.min + ' นาที' : ''); });
out.push({ k: 'wo', t: 'วันนี้ยังไม่ได้ออกกำลังกายตามแผน', s: names.join(', '), q: ['เตือนอีก 1 ชม.'] });
}
}
}
if (needSync) {
var days = Object.keys(((st.health__fitbit || {}).days) || {}).filter(function (d) { var x = st.health__fitbit.days[d]; return x && (x.steps || x.sleep || x.hr); }).sort();
var lastD = days.length ? days[days.length - 1] : '';
mark('fbs:' + now.d);
if (lastD && lastD < addDaysStr_(now.d, -2)) {
var n = Math.round((ntfMs_(now.d) - ntfMs_(lastD)) / 86400000);
out.push({ k: 'wo', t: 'Fitbit ไม่ได้ sync มา ' + n + ' วัน', s: 'ข้อมูลล่าสุด ' + rudyFmt_(lastD) + ' · เปิดแอป Fitbit ให้ sync แล้วค่อยเปิดแอป Health Connect/Google' });
}
}
return out;
}

// ---------- เตือนที่ตั้งเอง ----------
function ntfNextDate_(d, rep) {
if (rep === 'daily') return addDaysStr_(d, 1);
if (rep === 'weekly') return addDaysStr_(d, 7);
if (rep === 'monthly') return addMonthsStr_(d, 1);
if (rep === 'weekdays') { var n = addDaysStr_(d, 1); while ([0, 6].indexOf(new Date(n + 'T12:00:00+07:00').getDay()) >= 0) n = addDaysStr_(n, 1); return n; }
return '';
}
function ntfRemAdd_(t, d, hm, rep, note) {
if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(d || '') || !/^\d{1,2}:\d{2}$/.test(hm || '')) return { ok: false, error: 'bad input' };
if (hm.length === 4) hm = '0' + hm;
var a = ntfGet_('ntf_rem', []);
var r = { id: ntfUid_(), t: String(t).slice(0, 120), d: d, hm: hm, rep: rep || '', note: String(note || '').slice(0, 200) };
a.push(r); ntfPut_('ntf_rem', a.slice(-80));
return { ok: true, rem: r };
}
function ntfRemDel_(id) {
var a = ntfGet_('ntf_rem', []), b = a.filter(function (r) { return r.id !== id; });
ntfPut_('ntf_rem', b);
return { ok: b.length < a.length };
}

// ---------- ปลุก ----------
function ntfAlarmAdd_(d, hm, label, rep) {
if (!/^\d{1,2}:\d{2}$/.test(hm || '')) return { ok: false, error: 'bad time' };
if (hm.length === 4) hm = '0' + hm;
var now = ntfNow_();
if (!rep && !/^\d{4}-\d{2}-\d{2}$/.test(d || '')) d = hm > now.hm ? now.d : addDaysStr_(now.d, 1);
var a = ntfGet_('ntf_alarm', []);
var r = { id: ntfUid_(), d: rep ? '' : d, hm: hm, label: String(label || 'Rudy').slice(0, 60), rep: rep || '', on: true, sent: false };
a.push(r); ntfPut_('ntf_alarm', a.slice(-40));
return { ok: true, alarm: r, sendNow: ntfAlarmUrgent_(r) };
}
// ปลุกที่จะดังก่อนรอบอัตโนมัติ 21:00 คืนนี้/ถัดไป → ต้องกดส่งเข้า iPhone เอง
function ntfAlarmUrgent_(r) {
if (r.rep) return true;
var now = ntfNow_(), at = ntfMs_(r.d, r.hm), next21 = ntfMs_(now.hm < '21:00' ? now.d : addDaysStr_(now.d, 1), '21:00');
return at < next21 + 3600000;
}
function ntfAlarmSet_(id, on) {
var a = ntfGet_('ntf_alarm', []), hit = false;
a.forEach(function (r) { if (r.id === id) { r.on = !!on; if (on) r.sent = false; hit = true; } });
ntfPut_('ntf_alarm', a); return { ok: hit };
}
function ntfAlarmDel_(id) {
var a = ntfGet_('ntf_alarm', []), b = a.filter(function (r) { return r.id !== id; });
ntfPut_('ntf_alarm', b); return { ok: b.length < a.length };
}
// คำสั่งลัดดึงไปสร้างนาฬิกาปลุก: ส่งเฉพาะที่ยังไม่เคยส่ง และจะดังภายใน 30 ชม. (แบบทำซ้ำส่งครั้งเดียว)
function ntfAlarmsForShortcut_() {
var now = ntfNow_(), a = ntfGet_('ntf_alarm', []), out = [];
a = a.filter(function (r) { return r.rep || !r.d || ntfMs_(r.d, r.hm) > now.ms - 86400000; });
a.forEach(function (r) {
if (!r.on || r.sent) return;
if (!r.rep && ntfMs_(r.d, r.hm) > now.ms + 30 * 3600000) return;
if (!r.rep && ntfMs_(r.d, r.hm) < now.ms) return;
out.push({ time: r.hm, label: 'Rudy · ' + r.label, repeat: r.rep || '' });
r.sent = true;
});
ntfPut_('ntf_alarm', a);
return { alarms: out, count: out.length };
}
function ntfAlarmKey_() {
var k = ntfP_().getProperty('NTF_ALARM_KEY');
if (!k) { k = Utilities.getUuid().replace(/-/g, ''); ntfP_().setProperty('NTF_ALARM_KEY', k); }
return k;
}
// เรียกจาก authGuard_ (dashboard-auth.gs): ให้คำสั่งลัดผ่านได้ด้วยคีย์
function ntfAlarmKeyOk_(p) {
if (!p || p.action !== 'ntfAlarms' || !p.k) return false;
var k = ntfP_().getProperty('NTF_ALARM_KEY');
return !!k && String(p.k) === k;
}

// ---------- ประวัติ (กระดิ่ง) ----------
function ntfLog_(items) {
var log = ntfGet_('ntf_log', []), ts = Date.now();
items.forEach(function (x) { log.push({ id: ntfUid_(), k: x.k, t: x.t, s: x.s || '', ts: ts, read: false }); });
log = log.slice(-50);
while (JSON.stringify(log).length > 8500 && log.length) log.shift();
ntfPut_('ntf_log', log);
}

// ---------- รอบตรวจทุก 5 นาที ----------
function ntfTick() {
if (ntfP_().getProperty('NTF_OFF') === '1') return;
var lock = LockService.getScriptLock();
if (!lock.tryLock(5000)) return;
var prevInt = _dxInternal_;
_dxInternal_ = true;
try {
var s = ntfSettings_(), now = ntfNow_();
var sent = ntfGet_('ntf_sent', {}), items = [];
var mark = function (key, peek) { if (sent[key]) return peek ? true : false; if (peek) return false; sent[key] = now.ms; return true; };
// 1) นัด
if (s.ev.on) {
var evs = CalendarApp.getDefaultCalendar().getEvents(new Date(now.ms), new Date(now.ms + 3 * 3600000));
evs.forEach(function (ev) {
if (ev.isAllDayEvent()) return;
var st = ev.getStartTime().getTime(), loc = ev.getLocation() || '';
var lead = (+s.ev.lead || 30) + (s.ev.travel && loc ? 30 : 0);
if (now.ms >= st - lead * 60000 && now.ms < st && mark('ev:' + ev.getId() + ':' + st)) {
var mins = Math.round((st - now.ms) / 60000);
items.push({ k: 'ev', t: ev.getTitle() + ' ' + ntfHm_(st) + ' (อีก ' + mins + ' นาที)', s: loc, q: ['เตือนอีก 10 นาที'] });
}
});
}
// 2) งานครบกำหนดวันนี้
if (s.task.on && now.hm >= s.task.time && !sent['task:' + now.d]) {
var r = rudyCall_({ action: 'getTasks', date: now.d }) || {};
var due = (r.tasks || []).filter(function (t) { return !t.done && ((t.endDate || t.actionDate || '') === now.d); });
sent['task:' + now.d] = now.ms;
if (due.length) items.push({ k: 'task', t: 'งานครบกำหนดวันนี้ยังไม่เสร็จ ' + due.length + ' งาน', s: due.slice(0, 5).map(function (t) { return t.name; }).join(', '), q: ['เลื่อนงานค้างไปพรุ่งนี้'] });
}
// 3) เตือนที่ตั้งเอง
if (s.rem.on) {
var rems = ntfGet_('ntf_rem', []), changed = false;
rems.forEach(function (rm) {
var at = ntfMs_(rm.d, rm.hm);
if (at <= now.ms && at > now.ms - 6 * 3600000 && mark('rem:' + rm.id + ':' + rm.d)) {
items.push({ k: 'rem', t: rm.t, s: rm.note || '', q: ['เตือนอีก 1 ชม.', 'ทำแล้ว'] });
}
if (at <= now.ms) { var nx = ntfNextDate_(rm.d, rm.rep); if (nx) { rm.d = nx; changed = true; } else { rm.gone = true; changed = true; } }
});
if (changed) ntfPut_('ntf_rem', rems.filter(function (rm) { return !rm.gone; }));
}
// 4) ทริป
if (s.trip.on) ntfTripItems_(s, now, mark).forEach(function (x) { items.push(x); });
// 5) ออกกำลังกาย
if (s.wo.on) ntfWoItems_(s, now, mark).forEach(function (x) { items.push(x); });
// 6) บล็อกเวลา + กิจวัตรบนไทม์ไลน์ (2 ม.ค. 2027)
if (s.tl && s.tl.on) ntfTlItems_(s, now, mark).forEach(function (x) { items.push(x); });
// ห้ามรบกวน: พักไว้ (ยกเว้นนัด)
var q = ntfGet_('ntf_q', []);
var quiet = ntfInQuiet_(now.hm, s.quiet);
var go = [];
items.forEach(function (x) { if (quiet && x.k !== 'ev' && x.k !== 'tl') q.push(x); else go.push(x); });
if (!quiet && q.length) { go = q.concat(go); q = []; }
ntfPut_('ntf_q', q.slice(-20));
// ล้างกุญแจกันซ้ำเก่ากว่า 3 วัน
Object.keys(sent).forEach(function (k) { if (sent[k] < now.ms - 3 * 86400000) delete sent[k]; });
ntfPut_('ntf_sent', sent);
if (go.length) ntfSend_(go);
} catch (err) {
Logger.log('ntfTick error: ' + err);
} finally {
_dxInternal_ = prevInt;
lock.releaseLock();
}
}

// ---------- ไทม์ไลน์หน้างานวันนี้ (2 ม.ค. 2027) ----------
// อ่าน ui__fplan (แผนโฟกัสที่แดชบอร์ด sync ไว้): sched[วัน]=[{id,k,n,s,d}] (s,d = นาที) · กิจวัตร rtd[วัน] || rt || ค่าเริ่มต้น
// เตือนเมื่อ now อยู่ในช่วง [เริ่ม − lead, เริ่ม + 10 นาที) · กันซ้ำด้วย ntf_sent · ส่งแม้ช่วงห้ามรบกวน (ผู้ใช้ลงเวลาเอง)
var NTF_RT0_ = [{ id: 'sleep', n: 'นอน', s: 1260, d: 480 }, { id: 'ex', n: 'ออกกำลังกาย', s: 330, d: 120 }, { id: 'read', n: 'อ่านหนังสือ', s: 480, d: 60 }];
function ntfM2S_(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
function ntfPlan_() { try { return ntfStore_(['ui__fplan']).ui__fplan || {}; } catch (e) { return {}; } }
function ntfTlList_(P, d, s) {
var out = [];
((P.sched || {})[d] || []).forEach(function (b) { out.push({ id: 'b:' + b.id, s: +b.s || 0, d: +b.d || 60, n: b.n || 'งานที่ลงเวลาไว้', rt: false }); });
if (!s.tl || s.tl.rt !== false) { var R = (P.rtd && P.rtd[d]) || P.rt || NTF_RT0_; (R || []).forEach(function (r) { out.push({ id: 'r:' + r.id, s: +r.s || 0, d: +r.d || 60, n: r.n || 'กิจวัตร', rt: true }); }); }
return out;
}
function ntfTlItems_(s, now, mark) {
var P = ntfPlan_(), out = [], nm = +now.hm.slice(0, 2) * 60 + (+now.hm.slice(3, 5)), lead = +((s.tl || {}).lead) || 0;
ntfTlList_(P, now.d, s).forEach(function (x) {
if (nm >= x.s - lead && nm < x.s + 10 && mark('tl:' + now.d + ':' + x.id + ':' + x.s)) {
var left = x.s - nm;
out.push({ k: 'tl', t: x.n + ' ' + ntfM2S_(x.s) + '–' + ntfM2S_(x.s + x.d), s: (x.rt ? 'กิจวัตร · ' : 'บล็อกที่ลงเวลาไว้ · ') + (left > 0 ? 'อีก ' + left + ' นาที' : 'ถึงเวลาแล้ว'), q: x.rt ? [] : ['เตือนอีก 10 นาที'] });
}
});
return out;
}

function ntfTripItems_(s, now, mark) {
var out = [], data = null;
try {
var rows = noteSheet_().getDataRange().getValues();
for (var i = 1; i < rows.length; i++) if (rows[i][0] === 'trip__all') { data = JSON.parse(rows[i][1]); break; }
} catch (e) { return out; }
if (!data || !data.trips) return out;
data.trips.forEach(function (t) {
if (!t.end || t.end < now.d) return;
if (s.trip.checkin) (t.book || []).forEach(function (b) {
if (b.type !== 'flight' || !b.date || !/^\d{1,2}:\d{2}$/.test(b.time || '')) return;
var dep = ntfMs_(b.date, b.time.length === 4 ? '0' + b.time : b.time), open = dep - 24 * 3600000;
if (now.ms >= open && now.ms < dep - 3 * 3600000 && mark('ci:' + (b.id || b.title) + ':' + b.date)) out.push({ k: 'trip', t: 'เช็กอินออนไลน์เปิดแล้ว: ' + (b.title || 'เที่ยวบิน'), s: 'ออก ' + rudyFmt_(b.date) + ' ' + b.time + (b.code ? ' · รหัสจอง ' + b.code : ''), q: ['ตั้งปลุกก่อนไฟลท์ 3 ชม.'] });
});
if (s.trip.pack && t.start && now.d === addDaysStr_(t.start, -1) && now.hm >= '19:00') {
var left = (t.pack || []).filter(function (x) { return !x.done; });
if (left.length && mark('pack:' + t.id + ':' + t.start)) out.push({ k: 'trip', t: 'พรุ่งนี้เดินทาง (' + (t.name || 'ทริป') + ') ยังไม่ได้แพ็ก ' + left.length + ' อย่าง', s: left.slice(0, 6).map(function (x) { return x.t; }).join(', ') });
}
});
return out;
}

function ntfSend_(items) {
var text;
if (items.length === 1) {
var x = items[0];
text = NTF_IC_[x.k] + ' ' + x.t + (x.s ? '\n' + x.s : '');
} else {
text = '🔔 เตือนค่ะคุณเดช\n' + items.map(function (x) { return NTF_IC_[x.k] + ' ' + x.t + (x.s ? '\n   ' + x.s : ''); }).join('\n');
}
var quick = [];
items.forEach(function (x) { (x.q || []).forEach(function (q) { if (quick.indexOf(q) < 0) quick.push(q); }); });
if (items.length > 1) quick.push('เลื่อนทั้งหมด 1 ชม.');
quick.push('รับทราบ');
pushToSelf(text, quick);
ntfLog_(items);
try { var h = rudyHist_(); h.push({ r: 'm', t: '(แจ้งเตือนที่ส่งไป) ' + text.slice(0, 800) }); rudyHistSave_(h); } catch (e) {}
}

// ---------- ไทม์ไลน์สำหรับกระดิ่ง (วันนี้ / พรุ่งนี้) ----------
function ntfUpcoming_(d) {
var s = ntfSettings_(), now = ntfNow_(), out = [];
var start = new Date(d + 'T00:00:00+07:00'), end = new Date(start.getTime() + 86400000);
if (s.ev.on) CalendarApp.getDefaultCalendar().getEvents(start, end).forEach(function (ev) {
if (ev.isAllDayEvent()) return;
var st = ev.getStartTime().getTime(), loc = ev.getLocation() || '';
var lead = (+s.ev.lead || 30) + (s.ev.travel && loc ? 30 : 0);
out.push({ k: 'ev', ms: st - lead * 60000, t: ev.getTitle(), s: 'นัด ' + ntfHm_(st) + (loc ? ' · ' + loc : '') + ' · เตือนก่อน ' + lead + ' นาที' });
});
if (s.task.on) out.push({ k: 'task', ms: ntfMs_(d, s.task.time), t: 'เช็กงานครบกำหนดวันนี้', s: 'ถ้ายังไม่เสร็จจะเตือน' });
if (s.rem.on) ntfGet_('ntf_rem', []).forEach(function (r) { if (r.d === d) out.push({ k: 'rem', ms: ntfMs_(r.d, r.hm), t: r.t, s: (r.rep ? 'ทำซ้ำ ' + ntfRepTh_(r.rep) : 'ครั้งเดียว') + (r.note ? ' · ' + r.note : ''), id: r.id }); });
if (s.alarm.on) ntfGet_('ntf_alarm', []).forEach(function (a) {
if (!a.on) return;
var dow = new Date(d + 'T12:00:00+07:00').getDay();
var hit = a.rep ? (a.rep === 'daily' || (a.rep === 'weekdays' && dow > 0 && dow < 6)) : a.d === d;
if (hit) out.push({ k: 'alarm', ms: ntfMs_(d, a.hm), t: 'ปลุก ' + a.hm + ' · ' + a.label, s: a.sent ? 'ส่งเข้า iPhone แล้ว' : 'รอส่งเข้า iPhone', id: a.id });
});
if (s.tl && s.tl.on) { var lead0 = +s.tl.lead || 0; ntfTlList_(ntfPlan_(), d, s).forEach(function (x) { out.push({ k: 'tl', ms: ntfMs_(d, ntfM2S_(x.s)) - lead0 * 60000, t: x.n + ' ' + ntfM2S_(x.s) + '–' + ntfM2S_(x.s + x.d), s: x.rt ? 'กิจวัตร' : 'บล็อกเวลา' }); }); }
if (s.wo.on) { try { var pl = ((ntfStore_(['workout__plan']).workout__plan || {}).d || {})[d] || []; pl = pl.filter(function (x) { return x.k !== 'rest'; }); if (pl.length) out.push({ k: 'wo', ms: ntfMs_(d, s.wo.time), t: 'เช็กแผนออกกำลังกาย (' + pl.length + ' รายการ)', s: 'ถ้ายังไม่ได้เล่นจะเตือน' }); } catch (e) {} }
out.forEach(function (x) { x.hm = ntfHm_(x.ms); x.past = x.ms < now.ms; });
out.sort(function (a, b) { return a.ms - b.ms; });
return out;
}
function ntfRepTh_(r) { return { daily: 'ทุกวัน', weekly: 'ทุกสัปดาห์', monthly: 'ทุกเดือน', weekdays: 'จันทร์–ศุกร์' }[r] || r; }

// ---------- API ของแดชบอร์ด (route ใน dashboard-extra.gs) ----------
function ntfApi_(p) {
var a = p.action;
if (a === 'ntfGet') {
var now = ntfNow_(), log = ntfGet_('ntf_log', []);
return { ok: true, settings: ntfSettings_(), log: log.slice().reverse(), unread: log.filter(function (x) { return !x.read; }).length,
today: ntfUpcoming_(now.d), tomorrow: ntfUpcoming_(addDaysStr_(now.d, 1)), rems: ntfGet_('ntf_rem', []), alarms: ntfGet_('ntf_alarm', []),
hasKey: !!ntfP_().getProperty('NTF_ALARM_KEY'), now: now.d + ' ' + now.hm };
}
if (a === 'ntfQuota') return { ok: true, quota: ntfQuota_() };
if (a === 'ntfCount') { var lg = ntfGet_('ntf_log', []); return { ok: true, unread: lg.filter(function (x) { return !x.read; }).length }; }
if (a === 'ntfRead') { var l2 = ntfGet_('ntf_log', []); l2.forEach(function (x) { x.read = true; }); ntfPut_('ntf_log', l2); return { ok: true }; }
if (a === 'ntfSet') {
var cur = ntfGet_('ntf_set', {}), inc = {};
try { inc = JSON.parse(p.s || '{}'); } catch (e) { return { ok: false, error: 'bad json' }; }
Object.keys(inc).forEach(function (k) { if (NTF_DEF_[k]) { cur[k] = cur[k] || {}; Object.keys(inc[k]).forEach(function (x) { if (x in NTF_DEF_[k]) cur[k][x] = inc[k][x]; }); } });
ntfPut_('ntf_set', cur); return { ok: true, settings: ntfSettings_() };
}
if (a === 'ntfRem') {
if (p.op === 'del') return ntfRemDel_(p.id);
return ntfRemAdd_(decodeURIComponent(p.t || ''), p.d, p.hm, p.rep, decodeURIComponent(p.note || ''));
}
if (a === 'ntfAlarm') {
if (p.op === 'del') return ntfAlarmDel_(p.id);
if (p.op === 'on') return ntfAlarmSet_(p.id, String(p.on) === 'true');
return ntfAlarmAdd_(p.d, p.hm, decodeURIComponent(p.label || ''), p.rep);
}
if (a === 'ntfShortcut') {
return { ok: true, k: ntfAlarmKey_() };
}
if (a === 'ntfAlarms') return ntfAlarmsForShortcut_();
return null;
}

// ---------- ติดตั้ง / ทดสอบ ----------
function ntfSetup() {
ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'ntfTick') ScriptApp.deleteTrigger(t); });
ScriptApp.newTrigger('ntfTick').timeBased().everyMinutes(5).create();
Logger.log('ntfTick ทุก 5 นาที — ติดตั้งแล้ว');
}
function ntfTest() {
var d = ntfNow_().d;
Logger.log('settings ' + JSON.stringify(ntfSettings_()));
Logger.log('today ' + JSON.stringify(ntfUpcoming_(d)).slice(0, 1500));
Logger.log('trip ' + JSON.stringify(ntfTripItems_(ntfSettings_(), ntfNow_(), function () { return true; })).slice(0, 800));
}
