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
// แบ่งเป็นช่วงละ 14 วัน (heart-rate 90 วันในครั้งเดียว = 503 timeout)
var out = {}, a = from;
while (a < toExcl) { var b = hsAdd_(a, 14); if (b > toExcl) b = toExcl; var part = hsDailyPart_(type, a, b); Object.keys(part).forEach(function (k) { out[k] = part[k]; }); a = b; }
return out;
}
function hsDailyPart_(type, from, toExcl) {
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

// ดึง Fitbit ย้อนหลัง n วัน (รวมวันนี้) แล้วรวมกับของเดิม — ทุกค่าที่ scope activity/health/sleep ให้ได้ (ทดสอบกับ Fitbit Air 4 ธ.ค.)
// health__fitbit = {days:{d:{...}}} (90 วัน) · health__fitbit_ex = {ex:[...]} (แยก key เพราะ 49k/key)
var HS_KEEP_FB = 90;
function hsRound_(v, dp) { var m = Math.pow(10, dp || 0); return Math.round(v * m) / m; }
function hsSecMin_(d) { return Math.round(hsSec_(d) / 60); }
function hsListDaily_(type, key, n, fn, put, from) {
hsList_(type, '', n + 5).forEach(function (p) { var v = p[key] || {}; var d = hsDateOf_(v.date); if (d && d >= from) fn(d, v, put); });
}
function hsListSince_(type, from, max) {
var out = [], tok = '', guard = 0, stop = false;
do {
var r = hsApi_('get', 'dataTypes/' + type + '/dataPoints?pageSize=25' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
(r.dataPoints || []).forEach(function (p) {
var v = p[Object.keys(p).filter(function (k) { return k !== 'name' && k !== 'dataSource'; })[0]] || {};
var iv = v.interval || {}, d = hsDateOf_(iv.civilEndTime, iv.endTime || iv.startTime);
if (d && d < from) stop = true; else out.push(p);
});
tok = r.nextPageToken || '';
} while (tok && !stop && out.length < (max || 200) && ++guard < 15);
return out;
}
function hsSyncFitbit(n) {
n = n || 4;
var today = hsDay_(new Date()), from = hsAdd_(today, -(n - 1)), toExcl = hsAdd_(today, 1);
var obj = hsGet_('health__fitbit') || {}, exo = hsGet_('health__fitbit_ex') || {};
var days = obj.days || {}, ex = exo.ex || obj.ex || [], err = [];
var put = function (d, k, v) { if (v == null || v === '' || !d || (typeof v === 'number' && isNaN(v))) return; (days[d] = days[d] || {})[k] = v; };
var roll = function (type, fn) { try { var r = hsDaily_(type, from, toExcl); Object.keys(r).forEach(function (d) { fn(d, r[d]); }); } catch (e) { err.push(type + ': ' + String(e.message || e).slice(0, 160)); } };
var safe = function (name, fn) { try { fn(); } catch (e) { err.push(name + ': ' + String(e.message || e).slice(0, 160)); } };

roll('steps', function (d, v) { put(d, 'steps', Math.round(+v.countSum || 0)); });
roll('distance', function (d, v) { if (v.millimetersSum != null) put(d, 'km', hsRound_(v.millimetersSum / 1e6, 2)); });
roll('total-calories', function (d, v) { if (v.kcalSum != null) put(d, 'kcal', Math.round(v.kcalSum)); });
roll('active-energy-burned', function (d, v) { if (v.kcalSum != null) put(d, 'akcal', Math.round(v.kcalSum)); });
roll('floors', function (d, v) { if (v.countSum != null) put(d, 'floors', +v.countSum); });
roll('sedentary-period', function (d, v) { if (v.durationSum) put(d, 'sed', hsSecMin_(v.durationSum)); });
roll('active-minutes', function (d, v) { var o = {}; (v.activeMinutesRollupByActivityLevel || []).forEach(function (x) { o[String(x.activityLevel || '').charAt(0).toLowerCase()] = +x.activeMinutesSum || 0; }); if (Object.keys(o).length) put(d, 'am', o); });
roll('active-zone-minutes', function (d, v) { var o = { f: +v.sumInFatBurnHeartZone || 0, c: +v.sumInCardioHeartZone || 0, p: +v.sumInPeakHeartZone || 0 }; o.t = o.f + 2 * (o.c + o.p); put(d, 'azm', o); });
roll('heart-rate', function (d, v) { if (v.beatsPerMinuteAvg != null) put(d, 'hrd', { a: Math.round(v.beatsPerMinuteAvg), x: +v.beatsPerMinuteMax || 0, n: +v.beatsPerMinuteMin || 0 }); });
roll('time-in-heart-rate-zone', function (d, v) { var o = {}; (v.timeInHeartRateZones || []).forEach(function (x) { o[String(x.heartRateZone || '').charAt(0).toLowerCase()] = hsSecMin_(x.duration); }); if (Object.keys(o).length) put(d, 'hrz', o); });
roll('swim-lengths-data', function (d, v) { if (+v.strokeCountSum) put(d, 'swim', +v.strokeCountSum); });
roll('weight', function (d, v) { var x = hsNum_(v, ['Avg', 'Max', 'Sum']); if (x) put(d, 'weight', hsRound_(x > 1000 ? x / 1000 : x, 1)); });
roll('body-fat', function (d, v) { var x = hsNum_(v, ['Avg', 'Max']); if (x) put(d, 'fat', hsRound_(x, 1)); });
roll('run-vo2-max', function (d, v) { var x = hsNum_(v, ['Avg', 'Max']); if (x) put(d, 'vo2', hsRound_(x, 1)); });

safe('resting-hr', function () { hsListDaily_('daily-resting-heart-rate', 'dailyRestingHeartRate', n, function (d, v) { if (v.beatsPerMinute != null) put(d, 'hr', Math.round(+v.beatsPerMinute)); }, put, from); });
safe('hrv', function () { hsListDaily_('daily-heart-rate-variability', 'dailyHeartRateVariability', n, function (d, v) { if (v.averageHeartRateVariabilityMilliseconds != null) put(d, 'hrv', hsRound_(+v.averageHeartRateVariabilityMilliseconds, 1)); if (v.deepSleepRootMeanSquareOfSuccessiveDifferencesMilliseconds != null) put(d, 'hrvd', hsRound_(+v.deepSleepRootMeanSquareOfSuccessiveDifferencesMilliseconds, 1)); if (v.nonRemHeartRateBeatsPerMinute != null) put(d, 'hrs', +v.nonRemHeartRateBeatsPerMinute); }, put, from); });
safe('spo2', function () { hsListDaily_('daily-oxygen-saturation', 'dailyOxygenSaturation', n, function (d, v) { if (v.averagePercentage != null) put(d, 'spo2', { a: hsRound_(+v.averagePercentage, 1), l: hsRound_(+v.lowerBoundPercentage || 0, 1), h: hsRound_(+v.upperBoundPercentage || 0, 1) }); }, put, from); });
safe('breath', function () { hsListDaily_('daily-respiratory-rate', 'dailyRespiratoryRate', n, function (d, v) { if (v.breathsPerMinute != null) put(d, 'br', hsRound_(+v.breathsPerMinute, 1)); }, put, from); });
safe('temp', function () { hsListDaily_('daily-sleep-temperature-derivations', 'dailySleepTemperatureDerivations', n, function (d, v) { if (v.nightlyTemperatureCelsius != null) put(d, 'temp', { n: hsRound_(+v.nightlyTemperatureCelsius, 2), b: hsRound_(+v.baselineTemperatureCelsius || 0, 2), dv: hsRound_((+v.nightlyTemperatureCelsius) - (+v.baselineTemperatureCelsius || 0), 2) }); }, put, from); });
safe('vo2', function () { hsListDaily_('daily-vo2-max', 'dailyVo2Max', n, function (d, v) { var x = hsNum_(v, ['Avg', 'Max']); if (x) put(d, 'vo2', hsRound_(x, 1)); }, put, from); });

safe('sleep', function () {
var agg = {};
hsListSince_('sleep', from, 120).forEach(function (p) {
var s = p.sleep || {}, iv = s.interval || {}, sm = s.summary || {};
var d = hsDateOf_(iv.civilEndTime, iv.endTime);
var a = agg[d] = agg[d] || { m: 0, bed: 0, aw: 0, dp: 0, rem: 0, lt: 0, fa: 0, st: '', en: '' };
a.m += +sm.minutesAsleep || 0; a.bed += +sm.minutesInSleepPeriod || 0; a.fa += +sm.minutesToFallAsleep || 0;
(sm.stagesSummary || []).forEach(function (x) { var k = { AWAKE: 'aw', DEEP: 'dp', REM: 'rem', LIGHT: 'lt' }[x.type]; if (k) a[k] += +x.minutes || 0; });
var st = hsTimeOf_(iv.civilStartTime, iv.startTime), en = hsTimeOf_(iv.civilEndTime, iv.endTime);
if (+sm.minutesAsleep >= 120 || !a.st) { a.st = st; a.en = en; }
});
Object.keys(agg).forEach(function (d) { var a = agg[d]; if (!a.m) return; put(d, 'sleep', hsRound_(a.m / 60, 1)); put(d, 'sl', a); });
});

safe('exercise', function () {
var seen = {};
ex.forEach(function (x) { seen[x.id] = x; });
hsListSince_('exercise', from, 150).forEach(function (p) {
var x = p.exercise || {}, iv = x.interval || {}, ms = x.metricsSummary || {};
var id = String(p.name || '').split('/').pop() || (iv.startTime || '');
var dur = hsSec_(x.activeDuration);
if (!dur && iv.startTime && iv.endTime) dur = Math.round((new Date(iv.endTime) - new Date(iv.startTime)) / 1000);
var kind = hsKind_(x.exerciseType);
seen[id] = { id: id, date: hsDateOf_(iv.civilStartTime, iv.startTime), at: hsTimeOf_(iv.civilStartTime, iv.startTime), kind: kind,
name: x.displayName || HS_TH[kind] || String(x.exerciseType || 'ออกกำลังกาย'), dur: dur, min: Math.round(dur / 60),
dist: ms.distanceMillimeters ? hsRound_(ms.distanceMillimeters / 1e6, 2) : 0, kcal: ms.caloriesKcal ? Math.round(ms.caloriesKcal) : 0,
steps: ms.steps ? +ms.steps : 0, hr: ms.averageHeartRateBeatsPerMinute ? Math.round(+ms.averageHeartRateBeatsPerMinute) : 0 };
});
var cut = hsAdd_(today, -HS_KEEP_DAYS);
ex = Object.keys(seen).map(function (k) { return seen[k]; }).filter(function (x) { return x.date >= cut; });
ex.sort(function (a, b) { return (b.date + b.at) > (a.date + a.at) ? 1 : -1; });
});

var cutD = hsAdd_(today, -HS_KEEP_FB), dd = {};
Object.keys(days).forEach(function (d) { if (d >= cutD) dd[d] = days[d]; });
var last = Object.keys(dd).filter(function (d) { return dd[d].steps || dd[d].sleep || dd[d].hr; }).sort().pop() || '';
var res = { src: 'fitbit', days: dd, last: last, err: err.slice(0, 8), at: new Date().toISOString() };
while (JSON.stringify(res).length > 48000) { var ks = Object.keys(res.days).sort(); delete res.days[ks[0]]; }
hsPut_('health__fitbit', res);
try { var bw = {}; Object.keys(days).forEach(function (d) { if (d >= from && (days[d].weight || days[d].fat)) bw[d] = { w: days[d].weight, f: days[d].fat }; }); hsBodyMerge_(bw, 'fitbit'); } catch (e) { err.push('body: ' + e); }
var exr = { ex: ex.slice(0, 250), at: res.at };
while (JSON.stringify(exr).length > 48000) exr.ex.pop();
hsPut_('health__fitbit_ex', exr);
res.ex = exr.ex;
return res;
}

function hsSyncAll() {
try { hsSyncFitbit(4); } catch (e) { Logger.log('Fitbit sync ไม่สำเร็จ: ' + e); }
// ครั้งแรกหลังเพิ่ม health__body: ดึงน้ำหนัก/ไขมันย้อนหลัง 1 ปีให้เอง
try { if (!hsProps_().getProperty('HS_BODY_BF')) { hsBodyBackfill(); hsProps_().setProperty('HS_BODY_BF', new Date().toISOString()); } } catch (e) { Logger.log('body backfill ไม่สำเร็จ: ' + e); }
}

function hsBackfill() {
var r = hsSyncFitbit(90);
Logger.log('ย้อนหลัง 90 วัน: ' + Object.keys(r.days).length + ' วัน, ออกกำลัง ' + r.ex.length + ' ครั้ง' + (r.err.length ? '\nข้อผิดพลาด: ' + r.err.join('\n') : ''));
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
if (e && e.parameter && e.parameter.sync) return hsSyncNow_();
return ContentService.createTextOutput('KHUMTONE Health OK');
}

// ปุ่ม "อัปเดต" ในแดชบอร์ด (5 Dec) — ดึง Google Health ทันที · กันกดถี่ 60 วิ · ไม่คืนข้อมูลสุขภาพ (คืนแค่สถานะ)
function hsSyncNow_() {
var c = CacheService.getScriptCache(), out = { ok: false };
if (c.get('hs_now')) { out.msg = 'เพิ่งอัปเดตไป รอสักครู่'; out.busy = true; }
else {
c.put('hs_now', '1', 60);
try { var r = hsSyncFitbit(3); out.ok = true; out.last = r.last; out.err = (r.err || []).length; } catch (x) { out.msg = String(x.message || x).slice(0, 120); }
}
return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function hsApple_(e) {
var p = (e && e.parameter) || {}, body = {};
try { if (e && e.postData && /json/.test(e.postData.type || '')) body = JSON.parse(e.postData.contents || '{}'); } catch (x) { body = {}; }
var g = function (n) { return body[n] != null ? body[n] : p[n]; };
var k = String(g('k') || '');
var key = hsProps_().getProperty('APPLE_KEY');
if (!key || k !== key) return ContentService.createTextOutput('รหัสไม่ถูกต้อง');
// s = ก้าว, w = น้ำหนัก (กก.), f = ไขมัน (%) — เช่น "2026-12-04=67.6" หลายบรรทัดได้ (4 Dec: เครื่องชั่ง Xiaomi → Apple Health → Shortcut)
var sets = [['steps', hsParseSteps_(g('s'))], ['weight', hsParseVals_(g('w'), 20, 300, 1)], ['fat', hsParseFat_(g('f'))]];
var obj = hsGet_('health__apple') || {}, days = obj.days || {}, msg = [];
sets.forEach(function (x) {
var ds = Object.keys(x[1]); if (!ds.length) return;
ds.forEach(function (d) { (days[d] = days[d] || {})[x[0]] = x[1][d]; });
var last = ds.sort().pop();
msg.push(x[0] === 'steps' ? 'ก้าว ' + ds.length + ' วัน (ล่าสุด ' + x[1][last] + ')' : x[0] === 'weight' ? 'น้ำหนัก ' + x[1][last] + ' กก.' : 'ไขมัน ' + x[1][last] + '%');
});
if (!msg.length) return ContentService.createTextOutput('ไม่พบข้อมูล (ส่ง s=ก้าว, w=น้ำหนัก, f=ไขมัน)');
Object.keys(days).forEach(function (d) { var v = days[d]; if (v.fat != null && (v.fat >= 60 || v.fat === v.weight)) delete v.fat; });
hsPut_('health__apple', { src: 'apple', days: hsPrune_(days), at: new Date().toISOString() });
var bx = {}; [['w', sets[1][1]], ['f', sets[2][1]]].forEach(function (z) { Object.keys(z[1]).forEach(function (d) { (bx[d] = bx[d] || {})[z[0]] = z[1][d]; }); }); hsBodyMerge_(bx, 'xiaomi');
return ContentService.createTextOutput('✓ ส่งแล้ว · ' + msg.join(' · '));
}

// ค่าทศนิยมต่อวัน (ค่าล่าสุดของวันชนะ) — "2026-12-04=67.6" / "2569-12-04 67,6" / {"2026-12-04":67.6} / ค่าเดียวไม่มีวันที่ = วันนี้
function hsParseVals_(s, lo, hi, dec) {
var out = {}, today = hsDay_(new Date()), min = hsAdd_(today, -HS_KEEP_DAYS), f = Math.pow(10, dec || 0);
var add = function (d, v) {
var m = /(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(String(d || ''));
var ds = today;
if (m) { var y = +m[1]; if (y > 2400) y -= 543; ds = y + '-' + hsPad_(+m[2]) + '-' + hsPad_(+m[3]); }
var n = +String(v).replace(',', '.').replace(/[^\d.]/g, '');
if (ds >= min && ds <= today && !isNaN(n) && n >= lo && n <= hi) out[ds] = Math.round(n * f) / f;
};
if (s == null || s === '') return out;
if (typeof s === 'object') { if (Array.isArray(s)) s.forEach(function (x) { add(x.date || x.d, x.v != null ? x.v : x.value); }); else Object.keys(s).forEach(function (d) { add(d, s[d]); }); return out; }
String(s).split(/[\n;|]+/).forEach(function (line) {
line = String(line).replace(/\s*(kg|kgs|กก\.?|กิโลกรัม|%|percent)\s*/gi, ' ').trim(); // Shortcut ส่ง "67.6 kg" / "19.5 %"
var m = /^\s*(\S+?)\s*[=:\s]\s*([\d.,]+)\s*$/.exec(line);
if (m && /\d{4}[-\/.]\d/.test(m[1])) add(m[1], m[2]); else { var n = /^\s*(\d+(?:[.,]\d+)?)\s*$/.exec(line); if (n) add('', n[1]); }
});
return out;
}
// Apple Health เก็บไขมันเป็นสัดส่วน 0–1 บางครั้ง (0.195) → แปลงเป็น %
function hsParseFat_(s) {
var o = hsParseVals_(s, 0.02, 60, 3); // > 60% = ส่งผิดช่อง (เช่นน้ำหนัก)
Object.keys(o).forEach(function (d) { var v = o[d]; if (v < 1) v = v * 100; o[d] = Math.round(v * 10) / 10; if (o[d] < 2) delete o[d]; });
return o;
}


// ---------- น้ำหนัก / % ไขมัน ระยะยาว (key health__body, เก็บ ~2 ปี) — 5 Dec: กราฟรายเดือน/รายปีใน Insight ----------
// days[d] = {w, f, s:'xiaomi'|'fitbit'} · ค่าจากเครื่องชั่ง (Shortcut) ชนะ Fitbit
var HS_BODY_DAYS = 800;
function hsBodyMerge_(add, src) {
var o = hsGet_('health__body') || {}, days = o.days || {}, cut = hsAdd_(hsDay_(new Date()), -HS_BODY_DAYS), ch = 0;
Object.keys(add || {}).forEach(function (d) {
var a = add[d] || {}, cur = days[d] || {};
if (src === 'fitbit' && cur.s === 'xiaomi') return;
if (a.w == null && a.f == null) return;
days[d] = { w: a.w != null ? a.w : cur.w, f: a.f != null ? a.f : cur.f, s: src }; ch++;
});
Object.keys(days).forEach(function (d) { var v = days[d]; if (d < cut) { delete days[d]; return; } if (v.f != null && (v.f >= 60 || v.f === v.w)) delete v.f; if (v.w == null) delete v.w; if (v.f == null) delete v.f; });
if (ch) hsPut_('health__body', { days: days, at: new Date().toISOString() });
return ch;
}
// รันครั้งเดียว: ดึงน้ำหนัก/ไขมันย้อนหลัง 1 ปีจาก Fitbit + ค่าเครื่องชั่งที่ส่งมาแล้ว
function hsBodyBackfill() {
var t = hsDay_(new Date()), from = hsAdd_(t, -365), toExcl = hsAdd_(t, 1), add = {};
var w = hsDaily_('weight', from, toExcl), f = hsDaily_('body-fat', from, toExcl);
Object.keys(w).forEach(function (d) { var x = hsNum_(w[d], ['Avg', 'Max', 'Sum']); if (x) (add[d] = add[d] || {}).w = hsRound_(x > 1000 ? x / 1000 : x, 1); });
Object.keys(f).forEach(function (d) { var x = hsNum_(f[d], ['Avg', 'Max']); if (x) (add[d] = add[d] || {}).f = hsRound_(x, 1); });
var n1 = hsBodyMerge_(add, 'fitbit');
var ap = (hsGet_('health__apple') || {}).days || {}, ax = {};
Object.keys(ap).forEach(function (d) { if (ap[d].weight != null || ap[d].fat != null) ax[d] = { w: ap[d].weight, f: ap[d].fat }; });
var n2 = hsBodyMerge_(ax, 'xiaomi');
Logger.log('Fitbit ' + n1 + ' วัน · เครื่องชั่ง ' + n2 + ' วัน');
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

function hsProbe2() {
var t = hsDay_(new Date());
var r = hsApi_('get', 'dataTypes/sleep/dataPoints?pageSize=1&filter=' + encodeURIComponent('sleep.interval.civil_end_time >= "' + hsAdd_(t, -20) + '"'));
var s = (r.dataPoints || [])[0] || {};
Logger.log('SLEEPKEYS ' + JSON.stringify(Object.keys(s.sleep || {})) + ' SUMMARY ' + JSON.stringify((s.sleep || {}).summary || {}).slice(0, 900));
var a = hsApi_('post', 'dataTypes/active-minutes/dataPoints:dailyRollUp', { range: { start: hsCivil_(hsAdd_(t, -12)), end: hsCivil_(hsAdd_(t, -10)) }, windowSizeDays: 1 });
Logger.log('ACTMIN ' + JSON.stringify((a.rollupDataPoints || [])[0] || {}).replace(/"civil[^}]*}[^}]*}},?/g, '').slice(0, 600));
var z = hsApi_('post', 'dataTypes/time-in-heart-rate-zone/dataPoints:dailyRollUp', { range: { start: hsCivil_(hsAdd_(t, -12)), end: hsCivil_(hsAdd_(t, -10)) }, windowSizeDays: 1 });
Logger.log('HRZONE ' + JSON.stringify((z.rollupDataPoints || [])[0] || {}).replace(/"civil[^}]*}[^}]*}},?/g, '').slice(0, 600));
}
