// dashboard-ai.gs — อ่านรูปใบจอง (ตั๋วเครื่องบิน / ที่พัก / รถไฟ / ตั๋ว / ใบเสร็จ) ด้วย Gemini แล้วตอบเป็น JSON (รุ่นไล่ตาม gemini-chain.gs)
// เรียกจาก dashboard: POST ?action=readBooking  body {image:"data:image/jpeg;base64,...", ctx:{trip,start,end,today,cur,stops:[...]}}
// hook: handleDashboardPost_ (dashboard-upload.gs) ส่ง action=readBooking มาที่ handleDashboardAi_(e)
// คีย์ Gemini: Script Property GEMINI_API_KEY ก่อน ถ้าไม่มีจะหาใน CONFIG (ชื่อที่มีคำว่า gemini)

function aiGeminiKey_() {
var k = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
if (k) return k;
try {
if (typeof CONFIG !== 'undefined' && CONFIG) {
for (var n in CONFIG) { if (/gemini/i.test(n) && CONFIG[n] && typeof CONFIG[n] === 'string') return CONFIG[n]; }
}
} catch (e) {}
return '';
}

function handleDashboardAi_(e) {
var out;
try {
var body = JSON.parse((e.postData && e.postData.contents) || '{}');
out = (e.parameter && e.parameter.action === 'lifeSum') ? aiLifeSum_(String(body.text || ''), body.ctx || {}) : aiReadBooking_(body.image || '', body.ctx || {});
} catch (err) {
out = { ok: false, error: String(err) };
}
return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function aiReadBooking_(dataUrl, ctx) {
var m = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
if (!m) return { ok: false, error: 'not an image' };
var prompt = 'You read travel booking screenshots (flight e-tickets, hotel/Airbnb confirmations, train/bus tickets, activity tickets, car rental, travel insurance, receipts). '
+ 'Trip context: ' + JSON.stringify(ctx) + '. Use the trip year for dates without a year. '
+ 'Return ONLY JSON: {"items":[{"type":"flight|hotel|train|car|ticket|ins|other",'
+ '"title":"short title, e.g. TG634 BKK→TPE or hotel name","date":"YYYY-MM-DD start / departure / check-in","time":"HH:MM or empty",'
+ '"endDate":"YYYY-MM-DD arrival / check-out or empty","endTime":"HH:MM or empty","from":"","to":"","code":"booking reference / PNR / confirmation no.",'
+ '"people":"number of guests/passengers or empty","price":number or null,"currency":"ISO code e.g. THB TWD JPY or empty",'
+ '"address":"full address for hotels, else empty","note":"short Thai note: terminal, seat, room type, check-in rules",'
+ '"uncertain":["field names you are not sure about"]}]}. '
+ 'One item per flight leg (outbound and return are separate items). A hotel stay is one item (date=check-in, endDate=check-out). '
+ 'price = total paid for that item if shown (number only). If nothing is a booking, return {"items":[]}.';
var payload = {
contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: m[1], data: m[2] } }] }],
generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
};
var g = geminiGenerate_(payload);
if (!g.ok) return { ok: false, error: 'gemini ' + (g.code || '') + ' ' + String(g.error || '').slice(0, 200) };
var txt = g.text;
var data = null;
try { data = JSON.parse(txt); } catch (e3) { var mm = String(txt).match(/\{[\s\S]*\}/); if (mm) { try { data = JSON.parse(mm[0]); } catch (e4) {} } }
if (!data || !data.items) return { ok: false, error: 'bad ai reply', raw: String(txt).slice(0, 300) };
return { ok: true, items: data.items };
}

// ===== Personal tab: เล่าเรื่องยาวๆ → Rudy สรุปเป็นรายการที่จะเพิ่มในไทม์ไลน์ (13 ธ.ค. 2026) =====
// POST ?action=lifeSum body {text, ctx:{today,birth,chapters:[{id,t,a,dt,sub,bl}],paths:[{n,from,to}],awards:[{t,y}],events:[{y,m,t}]}}
// ตอบ {ok, summary, ops:[...]} — หน้าเว็บให้คุณเดชติ๊กเลือกก่อนเพิ่มจริง (ไม่เขียนข้อมูลเอง)
function aiLifeSum_(text, ctx) {
text = String(text || '').trim().slice(0, 12000);
if (text.length < 10) return { ok: false, error: 'ข้อความสั้นเกินไป' };
var prompt = 'คุณคือ Rudy ผู้ช่วยส่วนตัวของคุณเดช หน้าที่: อ่านเรื่องที่คุณเดชเล่า แล้วแปลงเป็นรายการสั้นๆ เพื่อเพิ่มลงไทม์ไลน์ชีวิต (MY LIFE ARCHIVE)\n'
+ 'ข้อมูลไทม์ไลน์ตอนนี้ (JSON): ' + JSON.stringify(ctx).slice(0, 15000) + '\n'
+ 'กติกา:\n'
+ '- ใช้เฉพาะข้อเท็จจริงที่อยู่ในเรื่องที่เล่า ห้ามแต่งเพิ่ม ห้ามเดาตัวเลข/ปีที่ไม่ได้บอก (ปีที่คำนวณได้ชัดจากบริบทหรือจากช่วงเวลาของบทใช้ได้)\n'
+ '- ภาษาไทย กระชับ ข้อละไม่เกิน ~90 ตัวอักษร ชื่อเฉพาะ/ศัพท์เทคนิคคงภาษาอังกฤษได้\n'
+ '- ถ้าเรื่องอยู่ในช่วงของบทที่มีอยู่แล้ว ให้ใช้ add_bullet กับ chapter_id ของบทนั้น (ห้ามซ้ำกับจุดเด่นที่มีอยู่) และถ้ารู้ปีให้ต่อท้ายข้อความด้วยวงเล็บ เช่น "(2021)" หรือ "(เม.ย. 2021)"\n'
+ '- เหตุการณ์สำคัญที่ระบุปีได้แต่ไม่เข้ากับบทไหน → add_event · ช่วงชีวิตใหม่ที่ยังไม่มีบท → new_chapter · ที่เรียน/ที่ทำงานใหม่ที่มีเดือนปีเริ่ม → add_path · รางวัล/ใบรับรอง/คะแนนสอบ → add_award\n'
+ '- แนวคิด/บทเรียนที่คุณเดชพูดถึงช่วงไหน → set_mind (เฉพาะบทที่ยังไม่มี mind หรือคุณเดชบอกชัดว่าอยากเปลี่ยน)\n'
+ '- ไม่เกิน 12 รายการ เรียงตามเวลา\n'
+ 'ตอบเป็น JSON เท่านั้น: {"summary":"สรุปเรื่องที่เล่า 1-2 ประโยค","ops":[ '
+ '{"op":"add_bullet","chapter_id":"id","text":""} | {"op":"set_mind","chapter_id":"id","text":""} | '
+ '{"op":"new_chapter","t":"ชื่อบทภาษาอังกฤษสั้นๆ แบบ Finding My Path","sub":"","a":"ช่วงอายุ เช่น 27–28","dt":"ช่วงเวลา เช่น พ.ย. 2025 – ปัจจุบัน","bl":[""],"mind":"","ic":"compass|cap|bag|plane|chart|rocket|up|star|heart|home"} | '
+ '{"op":"add_event","y":2024,"m":0-11 หรือ null,"t":""} | {"op":"add_path","n":"ตำแหน่ง — ที่ไหน","from":"YYYY-MM","to":"YYYY-MM หรือ \'\' ถ้ายังอยู่"} | '
+ '{"op":"add_award","t":"","y":"ปี ค.ศ. + รายละเอียดสั้น","ic":"trophy|medal|cap|globe|cert|star|rocket"} ]}\n'
+ 'เรื่องที่คุณเดชเล่า:\n"""' + text + '"""';
var g = geminiGenerate_({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } });
if (!g.ok) return { ok: false, error: 'gemini ' + (g.code || '') + ' ' + String(g.error || '').slice(0, 200) };
var d = null;
try { d = JSON.parse(g.text); } catch (e1) { var mm = String(g.text).match(/\{[\s\S]*\}/); if (mm) { try { d = JSON.parse(mm[0]); } catch (e2) {} } }
if (!d || !Array.isArray(d.ops)) return { ok: false, error: 'bad ai reply', raw: String(g.text).slice(0, 300) };
var ids = {};
(ctx.chapters || []).forEach(function (c) { ids[c.id] = 1; });
var ops = d.ops.filter(function (o) {
if (!o || typeof o !== 'object') return false;
if (o.op === 'add_bullet' || o.op === 'set_mind') return ids[o.chapter_id] && String(o.text || '').trim();
if (o.op === 'new_chapter') return String(o.t || '').trim();
if (o.op === 'add_event') return +o.y > 1900 && String(o.t || '').trim();
if (o.op === 'add_path') return String(o.n || '').trim() && /^\d{4}-\d{2}$/.test(o.from || '');
if (o.op === 'add_award') return String(o.t || '').trim();
return false;
}).slice(0, 15);
return { ok: true, summary: String(d.summary || '').slice(0, 300), ops: ops, model: g.model };
}
