// KHUMTONE Health sync — แยกเป็นโปรเจกต์ Apps Script ของตัวเอง ("KHUMTONE Health") ไม่ยุ่งกับ LINE bot
// 1) Fitbit / Pixel Watch: Google Health API (health.googleapis.com/v4) — token ของสคริปต์เอง (ScriptApp) ใช้ไม่ได้
//    (403 DISALLOWED_OAUTH_SCOPES: token ต้องมีแต่ scope googlehealth.*) → OAuth แยก: OAuth client (Web) ใน GCP project
//    ee-padungdechw (consent "In production" → refresh token ไม่หมดอายุทุก 7 วัน), Script Properties HS_CLIENT_ID / HS_CLIENT_SECRET,
//    redirect URI = https://script.google.com/macros/d/<scriptId>/usercallback · hsAuthStart → เปิดลิงก์ใน log → อนุญาต → HS_REFRESH
// 2) iPhone (Apple Health): คำสั่งลัด (Shortcut) POST ก้าวเดินมาที่ Web app นี้ (k = รหัสลับ APPLE_KEY, s = "YYYY-MM-DD=จำนวน" หลายบรรทัด)
// ผลลัพธ์เขียนลง Sheet "KHUMTONE Note HTML (dashboard sync)" เป็น key health__fitbit / health__apple
// แดชบอร์ดอ่านผ่าน getNoteHtml เดิม (มีล็อกอินคุ้มครองอยู่แล้ว)
// ติดตั้ง: hsSetup (ตั้ง Sheet ID + trigger ทุก 2 ชม. + สร้าง APPLE_KEY) → ใส่ HS_CLIENT_ID/SECRET → hsAuthStart → hsCheck → hsBackfill (ย้อนหลัง 60 วัน)

var HS_SHEET_DEFAULT = '1uva1AjC-Q5m1vYoQ8WONHMAKDYDTDRPSrU7HVRxyzEQ';
var HS_TZ = 'Asia/Bangkok';
var HS_KEEP_DAYS = 120;

function hsProps_() { return PropertiesService.getScriptProperties(); }

function hsSheet_() {
var id = hsProps_().getProperty('NOTE_HTML_SHEET_ID') || HS_SHEET_DEFAULT;
return SpreadsheetApp.openById(id).getSheets()[0];
}

function hsFind_(sh, key) {
var n = sh.getLastRow();
if (n < 2) return 0;
var ids = sh.getRange(2, 1, n - 1, 1).getValues();
for (var i = 0; i < ids.length; i++) if (ids[i][0] === key) return i + 2;
return 0;
}

function hsGet_(key) {
var sh = hsSheet_(), row = hsFind_(sh, key);
if (!row) return null;
try { return JSON.parse(String(sh.getRange(row, 2).getValue() || 'null')); } catch (e) { return null; }
}

function hsPut_(key, obj) {
var lock = LockService.getScriptLock();
lock.waitLock(20000);
try {
var sh = hsSheet_(), ts = Date.now();
obj.ts = ts;
var s = JSON.stringify(obj);
if (s.length > 49000) throw new Error('ข้อมูลยาวเกิน (' + s.length + ')');
var row = hsFind_(sh, key);
if (row) sh.getRange(row, 2, 1, 2).setValues([[s, ts]]);
else sh.appendRow([key, s, ts]);
} finally {
lock.releaseLock();
}
}

function hsDay_(d) { return Utilities.formatDate(d, HS_TZ, 'yyyy-MM-dd'); }
function hsAdd_(ds, n) { var d = new Date(ds + 'T12:00:00+07:00'); d.setDate(d.getDate() + n); return hsDay_(d); }
function hsPad_(n) { return (n < 10 ? '0' : '') + n; }

function hsPrune_(days) {
var cut = hsAdd_(hsDay_(new Date()), -HS_KEEP_DAYS), out = {};
Object.keys(days || {}).forEach(function (d) { if (d >= cut) out[d] = days[d]; });
return out;
}

// ---------- OAuth (เฉพาะ scope ของ Google Health) ----------
var HS_SCOPES = ['https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly',
'https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly',
'https://www.googleapis.com/auth/googlehealth.sleep.readonly'];

function hsRedirect_() { return 'https://script.google.com/macros/d/' + ScriptApp.getScriptId() + '/usercallback'; }

function hsAuthStart() {
var id = hsProps_().getProperty('HS_CLIENT_ID');
if (!id || !hsProps_().getProperty('HS_CLIENT_SECRET')) { Logger.log('ยังไม่ได้ใส่ HS_CLIENT_ID / HS_CLIENT_SECRET ใน Script Properties'); return; }
var state = ScriptApp.newStateToken().withMethod('hsAuthCallback').withTimeout(3600).createToken();
var url = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + encodeURIComponent(id)
+ '&redirect_uri=' + encodeURIComponent(hsRedirect_()) + '&response_type=code&access_type=offline&prompt=consent&include_granted_scopes=false'
+ '&scope=' + encodeURIComponent(HS_SCOPES.join(' ')) + '&state=' + encodeURIComponent(state);
Logger.log('เปิดลิงก์นี้แล้วกดอนุญาต:\n' + url);
}

function hsAuthCallback(req) {
var code = req && req.parameter && req.parameter.code;
if (!code) return HtmlService.createHtmlOutput('ไม่ได้รับรหัสอนุญาต: ' + ((req && req.parameter && req.parameter.error) || ''));
var p = hsProps_();
var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true, payload: {
code: code, client_id: p.getProperty('HS_CLIENT_ID'), client_secret: p.getProperty('HS_CLIENT_SECRET'),
redirect_uri: hsRedirect_(), grant_type: 'authorization_code' } });
var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
if (!j.refresh_token) return HtmlService.createHtmlOutput('เชื่อมไม่สำเร็จ (' + r.getResponseCode() + ') ' + String(j.error_description || j.error || '').slice(0, 200));
p.setProperty('HS_REFRESH', j.refresh_token);
if (j.access_token) CacheService.getScriptCache().put('hs_at', j.access_token, Math.max(60, (j.expires_in || 3600) - 120));
return HtmlService.createHtmlOutput('<h2 style="font-family:sans-serif">✅ เชื่อม Fitbit กับ KHUMTONE เรียบร้อย ปิดหน้านี้ได้เลย</h2>');
}

function hsToken_() {
var c = CacheService.getScriptCache(), at = c.get('hs_at');
if (at) return at;
var p = hsProps_(), rt = p.getProperty('HS_REFRESH');
if (!rt) throw new Error('ยังไม่ได้เชื่อม Fitbit — รัน hsAuthStart');
var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true, payload: {
client_id: p.getProperty('HS_CLIENT_ID'), client_secret: p.getProperty('HS_CLIENT_SECRET'), refresh_token: rt, grant_type: 'refresh_token' } });
var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
if (!j.access_token) throw new Error('ต่ออายุ token ไม่ได้ (' + r.getResponseCode() + ' ' + (j.error || '') + ') — รัน hsAuthStart ใหม่');
c.put('hs_at', j.access_token, Math.max(60, (j.expires_in || 3600) - 120));
return j.access_token;
}

// ---------- Google Health API ----------
function hsApi_(method, path, body) {
var opt = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + hsToken_(), Accept: 'application/json' } };
if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
var r = UrlFetchApp.fetch('https://health.googleapis.com/v4/users/me/' + path, opt);
var c = r.getResponseCode(), t = r.getContentText();
if (c >= 300) throw new Error(path.split('?')[0] + ' → ' + c + ' ' + t.slice(0, 300));
return t ? JSON.parse(t) : {};
}

function hsCivil_(ds) { var p = ds.split('-'); return { date: { year: +p[0], month: +p[1], day: +p[2] } }; }

// CivilDateTime {date:{year,month,day}} / "2026-12-04T..." / {startTime:ISO}
function hsDateOf_(c, iso) {
if (c && c.date && c.date.year) return c.date.year + '-' + hsPad_(c.date.month) + '-' + hsPad_(c.date.day);
if (c && c.year) return c.year + '-' + hsPad_(c.month) + '-' + hsPad_(c.day);
if (typeof c === 'string' && /^\d{4}-\d\d-\d\d/.test(c)) return c.slice(0, 10);
if (iso) return hsDay_(new Date(iso));
return '';
}
function hsTimeOf_(c, iso) {
if (c && c.time) return hsPad_(c.time.hours || 0) + ':' + hsPad_(c.time.minutes || 0);
if (iso) return Utilities.formatDate(new Date(iso), HS_TZ, 'HH:mm');
return '';
}

// ค่าตัวเลขตัวแรกใน rollup value (ชอบ key ที่ลงท้าย Sum / Avg ก่อน)
function hsNum_(v, prefer) {
if (v == null) return null;
if (typeof v === 'number') return v;
if (typeof v === 'string') return isNaN(+v) ? null : +v;
var ks = Object.keys(v), pick = null;
(prefer || ['Sum', 'Avg', 'Max']).some(function (suf) { pick = ks.filter(function (k) { return k.slice(-suf.length) === suf; })[0]; return !!pick; });
if (pick != null) { var x = hsNum_(v[pick]); if (x != null) return x; }
for (var i = 0; i < ks.length; i++) { var y = hsNum_(v[ks[i]]); if (y != null) return y; }
return null;
}

function hsDaily_(type, from, toExcl) {
var out = {}, tok = '', guard = 0;
do {
var b = { range: { start: hsCivil_(from), end: hsCivil_(toExcl) }, windowSizeDays: 1 };
if (tok) b.pageToken = tok;
var r = hsApi_('post', 'dataTypes/' + type + '/dataPoints:dailyRollUp', b);
(r.rollupDataPoints || []).forEach(function (p) {
var d = hsDateOf_(p.civilStartTime);
var k = Object.keys(p).filter(function (x) { return x !== 'civilStartTime' && x !== 'civilEndTime'; })[0];
if (d && k) out[d] = p[k];
});
tok = r.nextPageToken || '';
} while (tok && ++guard < 20);
return out;
}

function hsList_(type, filter, max) {
var out = [], tok = '', guard = 0;
do {
var q = 'dataTypes/' + type + '/dataPoints?pageSize=' + Math.min(max || 100, 100) + (filter ? '&filter=' + encodeURIComponent(filter) : '') + (tok ? '&pageToken=' + encodeURIComponent(tok) : '');
var r = hsApi_('get', q);
out = out.concat(r.dataPoints || []);
tok = r.nextPageToken || '';
} while (tok && out.length < (max || 100) && ++guard < 20);
return out;
}

function hsKind_(t) {
t = String(t || '').toUpperCase();
if (/WALK|HIK/.test(t)) return 'walk';
if (/RUN|JOG/.test(t)) return 'run';
if (/BIK|CYCL|SPINNING/.test(t)) return 'bike';
return 'fit';
}
var HS_TH = { run: 'วิ่ง', walk: 'เดิน', bike: 'ปั่นจักรยาน' };

function hsSec_(dur) { var m = /^([\d.]+)s$/.exec(String(dur || '')); return m ? Math.round(+m[1]) : 0; }

// ดึง Fitbit ย้อนหลัง n วัน (รวมวันนี้) แล้วรวมกับของเดิม
function hsSyncFitbit(n) {
n = n || 4;
var today = hsDay_(new Date()), from = hsAdd_(today, -(n - 1)), toExcl = hsAdd_(today, 1);
var obj = hsGet_('health__fitbit') || {};
var days = obj.days || {}, ex = obj.ex || [], err = [];
var put = function (d, k, v) { if (v == null || !d) return; (days[d] = days[d] || {})[k] = v; };

try { var st = hsDaily_('steps', from, toExcl); Object.keys(st).forEach(function (d) { put(d, 'steps', Math.round(hsNum_(st[d]) || 0)); }); } catch (e) { err.push(String(e.message || e)); }
try { var di = hsDaily_('distance', from, toExcl); Object.keys(di).forEach(function (d) { var v = hsNum_(di[d]); if (v != null) put(d, 'km', Math.round(v / 1e4) / 100); }); } catch (e) { err.push(String(e.message || e)); }
try { var tc = hsDaily_('total-calories', from, toExcl); Object.keys(tc).forEach(function (d) { var v = hsNum_(tc[d]); if (v != null) put(d, 'kcal', Math.round(v)); }); } catch (e) { err.push(String(e.message || e)); }
try { var wt = hsDaily_('weight', from, toExcl); Object.keys(wt).forEach(function (d) { var v = hsNum_(wt[d], ['Avg', 'Max', 'Sum']); if (v) put(d, 'weight', Math.round((v > 1000 ? v / 1000 : v) * 10) / 10); }); } catch (e) { err.push(String(e.message || e)); }

try {
hsList_('daily-resting-heart-rate', '', n + 3).forEach(function (p) {
var h = p.dailyRestingHeartRate || {};
var d = hsDateOf_(h.date);
if (d && d >= from && h.beatsPerMinute != null) put(d, 'hr', Math.round(+h.beatsPerMinute));
});
} catch (e) { err.push(String(e.message || e)); }

try {
var sl = {};
hsList_('sleep', 'sleep.interval.civil_end_time >= "' + from + '"', 60).forEach(function (p) {
var s = p.sleep || {}, iv = s.interval || {};
var d = hsDateOf_(iv.civilEndTime, iv.endTime);
var m = +((s.summary || {}).minutesAsleep) || 0;
if (d && m) sl[d] = (sl[d] || 0) + m;
});
Object.keys(sl).forEach(function (d) { put(d, 'sleep', Math.round(sl[d] / 6) / 10); });
} catch (e) { err.push(String(e.message || e)); }

try {
var seen = {};
ex.forEach(function (x) { seen[x.id] = x; });
hsList_('exercise', 'exercise.interval.civil_start_time >= "' + from + '"', 100).forEach(function (p) {
var x = p.exercise || {}, iv = x.interval || {}, ms = x.metricsSummary || {};
var id = String(p.name || '').split('/').pop() || (iv.startTime || '');
var dur = hsSec_(x.activeDuration);
if (!dur && iv.startTime && iv.endTime) dur = Math.round((new Date(iv.endTime) - new Date(iv.startTime)) / 1000);
var kind = hsKind_(x.exerciseType);
seen[id] = {
id: id, date: hsDateOf_(iv.civilStartTime, iv.startTime), at: hsTimeOf_(iv.civilStartTime, iv.startTime),
kind: kind, name: x.displayName || HS_TH[kind] || String(x.exerciseType || 'ออกกำลังกาย'),
dur: dur, min: Math.round(dur / 60),
dist: ms.distanceMillimeters ? Math.round(ms.distanceMillimeters / 1e4) / 100 : 0,
kcal: ms.caloriesKcal ? Math.round(ms.caloriesKcal) : 0,
steps: ms.steps ? +ms.steps : 0,
hr: ms.averageHeartRateBeatsPerMinute ? +ms.averageHeartRateBeatsPerMinute : 0
};
});
var cut = hsAdd_(today, -HS_KEEP_DAYS);
ex = Object.keys(seen).map(function (k) { return seen[k]; }).filter(function (x) { return x.date >= cut; });
ex.sort(function (a, b) { return (b.date + b.at) > (a.date + a.at) ? 1 : -1; });
} catch (e) { err.push(String(e.message || e)); }

var res = { src: 'fitbit', days: hsPrune_(days), ex: ex.slice(0, 300), err: err.slice(0, 5), at: new Date().toISOString() };
hsPut_('health__fitbit', res);
return res;
}

function hsSyncAll() {
try { hsSyncFitbit(4); } catch (e) { Logger.log('Fitbit sync ไม่สำเร็จ: ' + e); }
}

function hsBackfill() {
var r = hsSyncFitbit(60);
Logger.log('ย้อนหลัง 60 วัน: ' + Object.keys(r.days).length + ' วัน, ออกกำลัง ' + r.ex.length + ' ครั้ง' + (r.err.length ? '\nข้อผิดพลาด: ' + r.err.join('\n') : ''));
}

// ทดสอบการเชื่อมต่อ Fitbit (ไม่แสดงค่าลับใด ๆ)
function hsCheck() {
try {
var id = hsApi_('get', 'identity');
Logger.log('เชื่อม Google Health แล้ว ✔ (health user ' + (id.healthUserId ? 'มี' : 'ไม่มี') + ' id)');
} catch (e) {
Logger.log('ยังเรียก Google Health API ไม่ได้: ' + e);
if (/ACCOUNT_NOT_LINKED/.test(String(e))) Logger.log('→ เปิดแอป Google Health (Fitbit) บนมือถือแล้วล็อกอินด้วยบัญชี Google นี้ก่อน');
return;
}
var r = hsSyncFitbit(7);
var ds = Object.keys(r.days).sort().slice(-7);
ds.forEach(function (d) { var x = r.days[d]; Logger.log(d + ' · ก้าว ' + (x.steps || '-') + ' · นอน ' + (x.sleep || '-') + ' ชม. · ชีพจรพัก ' + (x.hr || '-') + ' · ' + (x.km || '-') + ' km'); });
Logger.log('ออกกำลัง ' + r.ex.length + ' ครั้ง' + (r.err.length ? '\nข้อผิดพลาด:\n' + r.err.join('\n') : ''));
}

function hsSetup() {
var p = hsProps_();
if (!p.getProperty('NOTE_HTML_SHEET_ID')) p.setProperty('NOTE_HTML_SHEET_ID', HS_SHEET_DEFAULT);
if (!p.getProperty('APPLE_KEY')) p.setProperty('APPLE_KEY', Utilities.getUuid().replace(/-/g, ''));
ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'hsSyncAll') ScriptApp.deleteTrigger(t); });
ScriptApp.newTrigger('hsSyncAll').timeBased().everyHours(2).create();
Logger.log('ตั้งค่าเสร็จ: Sheet ' + hsSheet_().getParent().getName() + ' · trigger ทุก 2 ชม. · รหัสสำหรับคำสั่งลัด iPhone ดูได้ด้วย hsShowAppleKey');
}

// แสดงรหัสสำหรับใส่ในคำสั่งลัดบน iPhone (Dech ดูเองใน Execution log)
function hsShowAppleKey() { Logger.log(hsProps_().getProperty('APPLE_KEY') || 'ยังไม่มี — รัน hsSetup ก่อน'); }

// ---------- iPhone (Shortcut) ----------
function doPost(e) { return hsApple_(e); }
function doGet(e) {
if (e && e.parameter && e.parameter.k) return hsApple_(e);
return ContentService.createTextOutput('KHUMTONE Health OK');
}

function hsApple_(e) {
var p = (e && e.parameter) || {}, body = {};
try { if (e && e.postData && /json/.test(e.postData.type || '')) body = JSON.parse(e.postData.contents || '{}'); } catch (x) { body = {}; }
var k = String(body.k || p.k || ''), s = body.s != null ? body.s : p.s;
var key = hsProps_().getProperty('APPLE_KEY');
if (!key || k !== key) return ContentService.createTextOutput('รหัสไม่ถูกต้อง');
var got = hsParseSteps_(s), n = Object.keys(got).length;
if (!n) return ContentService.createTextOutput('ไม่พบข้อมูลก้าวเดิน');
var obj = hsGet_('health__apple') || {}, days = obj.days || {};
Object.keys(got).forEach(function (d) { (days[d] = days[d] || {}).steps = got[d]; });
hsPut_('health__apple', { src: 'apple', days: hsPrune_(days), at: new Date().toISOString() });
var today = hsDay_(new Date());
return ContentService.createTextOutput('✓ ส่งก้าวเดินแล้ว ' + n + ' วัน' + (got[today] != null ? ' · วันนี้ ' + got[today] + ' ก้าว' : ''));
}

// "2026-12-04=8,123\n2569-12-03 10234.0" / {"2026-12-04":8123} / [{date,steps}]
function hsParseSteps_(s) {
var out = {}, today = hsDay_(new Date()), min = hsAdd_(today, -HS_KEEP_DAYS);
var add = function (d, v) {
var m = /(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(String(d || ''));
if (!m) return;
var y = +m[1]; if (y > 2400) y -= 543; // ปฏิทินพุทธ
var ds = y + '-' + hsPad_(+m[2]) + '-' + hsPad_(+m[3]);
var n = Math.round(+String(v).replace(/[^\d.]/g, ''));
if (ds >= min && ds <= today && n >= 0 && n < 200000 && !isNaN(n)) out[ds] = Math.max(out[ds] || 0, n);
};
if (s == null) return out;
if (typeof s === 'object') {
if (Array.isArray(s)) s.forEach(function (x) { add(x.date || x.d, x.steps != null ? x.steps : x.v); });
else Object.keys(s).forEach(function (d) { add(d, s[d]); });
return out;
}
String(s).split(/[\n;|]+/).forEach(function (line) {
var m = /^\s*(\S+?)\s*[=:,\s]\s*([\d,.]+)\s*$/.exec(line);
if (m) add(m[1], m[2]);
});
return out;
}

function hsDebug() {
var t = hsDay_(new Date()), f = hsAdd_(t, -2), e = hsAdd_(t, 1);
['steps','distance','total-calories'].forEach(function (ty) {
try { var r = hsApi_('post', 'dataTypes/' + ty + '/dataPoints:dailyRollUp', { range: { start: hsCivil_(f), end: hsCivil_(e) }, windowSizeDays: 1 }); Logger.log(ty + ': ' + JSON.stringify(r).slice(0, 700)); } catch (x) { Logger.log(ty + ' ERR ' + x); }
});
['daily-resting-heart-rate','sleep','steps'].forEach(function (ty) {
try { var r = hsApi_('get', 'dataTypes/' + ty + '/dataPoints?pageSize=2'); Logger.log(ty + ' list: ' + JSON.stringify(r).slice(0, 900)); } catch (x) { Logger.log(ty + ' list ERR ' + x); }
});
}

// ทดลองดึงทุกชนิดข้อมูล (ใน 3 scope ที่อนุญาตไว้) แล้ว log ตัวอย่าง — ใช้ดูว่านาฬิกามีข้อมูลอะไรบ้าง
var HS_ROLL = ['steps','distance','total-calories','active-energy-burned','active-minutes','active-zone-minutes','altitude','floors','calories-in-heart-rate-zone','time-in-heart-rate-zone','heart-rate','sedentary-period','run-vo2-max','weight','body-fat','swim-lengths-data','core-body-temperature','blood-glucose'];
var HS_LIST = ['daily-heart-rate-variability','daily-heart-rate-zones','daily-oxygen-saturation','daily-respiratory-rate','daily-resting-heart-rate','daily-sleep-temperature-derivations','daily-vo2-max','vo2-max','heart-rate-variability','oxygen-saturation','respiratory-rate-sleep-summary','skin-temperature-sensors','activity-level','height','sleep','exercise'];
function hsProbe() {
var t = hsDay_(new Date()), f = hsAdd_(t, -14), e = hsAdd_(t, 1), out = [];
HS_ROLL.forEach(function (ty) {
try { var r = hsApi_('post', 'dataTypes/' + ty + '/dataPoints:dailyRollUp', { range: { start: hsCivil_(hsAdd_(t, -20)), end: hsCivil_(hsAdd_(t, -6)) }, windowSizeDays: 1 });
var p = (r.rollupDataPoints || []); out.push('R ' + ty + ' n=' + p.length + ' ' + (p.length ? JSON.stringify(p[p.length - 1]).slice(0, 260) : ''));
} catch (x) { out.push('R ' + ty + ' ERR ' + String(x).slice(0, 160)); }
});
HS_LIST.forEach(function (ty) {
try { var r = hsApi_('get', 'dataTypes/' + ty + '/dataPoints?pageSize=1');
var p = (r.dataPoints || []); out.push('L ' + ty + ' n=' + p.length + ' ' + (p.length ? JSON.stringify(p[0]).replace(/users\/\d+/g, 'u').slice(0, 420) : ''));
} catch (x) { out.push('L ' + ty + ' ERR ' + String(x).slice(0, 160)); }
});
out.forEach(function (s) { Logger.log(s); });
}
