// gemini-chain.gs — เรียก Gemini แบบไล่รุ่น (ฟรี tier): Hydrogen → 3.8 Flash → 3.5 Flash Lite
// ใช้โดย askGemini (รหัส.gs: Rudy LINE + askRudy ของ dashboard) และ aiReadBooking_ (dashboard-ai.gs)
// รุ่นที่โควตาหมด/ล่ม จะถูกข้ามชั่วคราว (Script Property gemskip_<model> = เวลาที่จะลองใหม่)
//  - 429 โควตารายวัน → ข้ามจนโควตารีเซ็ต (เที่ยงคืนเวลา Pacific ≈ 15:00 ไทย)
//  - 429 รายนาที → ข้าม 65 วินาที · 5xx → ข้าม 2 นาที · 404 → ข้าม 6 ชม. · ตอบช้าเกิน 25 วิ → ข้าม 30 นาที
// รุ่นสุดท้ายในรายการจะถูกลองเสมอ (กัน Rudy เงียบ)

var GEM_CHAIN_ = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];
var GEM_SLOW_MS_ = 25000;
var GEM_LAST_ = null;

function gemKey_() {
try { if (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.GEMINI_API_KEY) return CONFIG.GEMINI_API_KEY; } catch (e) {}
return PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '';
}

function gemMsToPacificMidnight_() {
var t = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'H:m:s').split(':');
var sec = (+t[0]) * 3600 + (+t[1]) * 60 + (+t[2]);
return (86400 - sec) * 1000 + 60000;
}

function gemSkip_(model, ms, why) {
try {
PropertiesService.getScriptProperties().setProperty('gemskip_' + model, JSON.stringify({ until: Date.now() + ms, why: String(why || '').slice(0, 80) }));
} catch (e) {}
}

function gemSkipped_(model) {
try {
var v = PropertiesService.getScriptProperties().getProperty('gemskip_' + model);
if (!v) return false;
var o = JSON.parse(v);
return o.until > Date.now();
} catch (e) { return false; }
}

function gemText_(data) {
try {
var parts = data.candidates[0].content.parts || [];
return parts.filter(function (p) { return p.text && !p.thought; }).map(function (p) { return p.text; }).join('');
} catch (e) { return ''; }
}

// payload = body ของ generateContent (contents, generationConfig, ...) · opt.models = รายการรุ่น (ไม่ใส่ = GEM_CHAIN_)
// opt.raw = คืน content ของคำตอบด้วย (ใช้กับ function calling: คำตอบที่มีแต่ functionCall ถือว่าสำเร็จ)
// คืน {ok, text, model, ms} หรือ {ok:false, error, code}
function geminiGenerate_(payload, opt) {
opt = opt || {};
var key = gemKey_();
if (!key) return { ok: false, error: 'no gemini key' };
var models = opt.models || GEM_CHAIN_;
var last = { ok: false, error: 'no model available' };
for (var i = 0; i < models.length; i++) {
var model = models[i];
var isLast = i === models.length - 1;
if (!isLast && gemSkipped_(model)) continue;
var body = JSON.parse(JSON.stringify(payload));
var useThink = !/lite/.test(model) && !opt.noThinkCfg;
if (useThink) {
body.generationConfig = body.generationConfig || {};
if (!body.generationConfig.thinkingConfig) body.generationConfig.thinkingConfig = { thinkingLevel: 'low' };
}
var r = gemFetch_(model, key, body);
if (r.code === 400 && useThink && /think/i.test(r.raw)) {
delete body.generationConfig.thinkingConfig;
r = gemFetch_(model, key, body);
}
if (r.code === 200) {
var txt = gemText_(r.data);
var c0 = r.data && r.data.candidates && r.data.candidates[0];
var hasCall = !!(opt.raw && c0 && c0.content && (c0.content.parts || []).some(function (p) { return p.functionCall; }));
if (txt || hasCall) {
if (r.ms > GEM_SLOW_MS_ && !isLast) gemSkip_(model, 30 * 60000, 'slow ' + r.ms + 'ms');
GEM_LAST_ = { model: model, ms: r.ms, ts: Date.now() };
try { PropertiesService.getScriptProperties().setProperty('gem_last', JSON.stringify(GEM_LAST_)); } catch (e) {}
return { ok: true, text: txt, model: model, ms: r.ms, content: opt.raw && c0 ? c0.content : undefined };
}
last = { ok: false, error: 'empty reply (' + model + ')', code: 200 };
Logger.log('Gemini empty ' + model + ': ' + String(r.raw).slice(0, 300));
continue;
}
var msg = (r.data && r.data.error && r.data.error.message) || String(r.raw).slice(0, 200);
Logger.log('Gemini ' + model + ' ' + r.code + ': ' + String(msg).slice(0, 300));
last = { ok: false, error: msg, code: r.code, model: model };
if (r.code === 429) {
if (/per.?day|PerDay|daily/i.test(r.raw)) gemSkip_(model, gemMsToPacificMidnight_(), 'daily quota');
else gemSkip_(model, 65000, 'rate limit');
} else if (r.code >= 500 || r.code === 0) {
gemSkip_(model, 120000, 'server ' + r.code);
} else if (r.code === 404) {
gemSkip_(model, 6 * 3600000, 'not found');
}
}
return last;
}

function gemFetch_(model, key, body) {
var t0 = Date.now();
try {
var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), {
method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true
});
var raw = res.getContentText();
var data = null;
try { data = JSON.parse(raw); } catch (e) {}
return { code: res.getResponseCode(), raw: raw, data: data, ms: Date.now() - t0 };
} catch (err) {
return { code: 0, raw: String(err), data: null, ms: Date.now() - t0 };
}
}

// ---- เครื่องมือเช็ก (รันในเอดิเตอร์) ----
function gemListModels() {
var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + encodeURIComponent(gemKey_()), { muteHttpExceptions: true });
var j = JSON.parse(res.getContentText());
var names = (j.models || []).map(function (m) { return m.name.replace('models/', ''); }).filter(function (n) { return /gemini-(4|3\.8|3\.5)/.test(n); });
Logger.log(names.join('\n'));
GEM_CHAIN_.forEach(function (m) { Logger.log(m + ' : ' + (names.indexOf(m) >= 0 ? 'OK' : 'NOT FOUND')); });
}

function gemStatus() {
var p = PropertiesService.getScriptProperties();
GEM_CHAIN_.forEach(function (m) { Logger.log(m + ' skip=' + (p.getProperty('gemskip_' + m) || '-')); });
Logger.log('last=' + (p.getProperty('gem_last') || '-'));
}

function gemResetSkips() {
var p = PropertiesService.getScriptProperties();
GEM_CHAIN_.forEach(function (m) { p.deleteProperty('gemskip_' + m); });
Logger.log('cleared');
}

function gemTest() {
GEM_CHAIN_.forEach(function (m) {
var r = geminiGenerate_({ contents: [{ parts: [{ text: 'ตอบสั้นๆ ภาษาไทย: 2+2 เท่ากับเท่าไร' }] }] }, { models: [m] });
Logger.log(m + ' → ' + (r.ok ? ('OK ' + r.ms + 'ms: ' + r.text.slice(0, 60)) : ('ERR ' + r.code + ' ' + String(r.error).slice(0, 120))));
});
Logger.log('chain → ' + askGemini('สวัสดี Rudy ตอบสั้นๆ หนึ่งประโยค').slice(0, 120) + ' [' + (GEM_LAST_ && GEM_LAST_.model) + ']');
}
