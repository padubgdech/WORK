// ===== คิวข้อความ LINE ที่ทนขึ้น (2 ม.ค. 2027) =====
// ปัญหาเดิม: trigger ทุกนาทีเรียก processMessage (รหัส.gs) ซึ่งอ่าน pending_message แล้วล้างทิ้งก่อนประมวลผล
//   ถ้าทำเกิน 6 นาที GAS ตัดกลางทาง → ข้อความหายเงียบ (เคสนัด ANNY-SECRETARY 30 ธ.ค.)
// แก้: trigger เรียก rqTick แทน → จดข้อความไว้ใน rq_inflight {m,n,at} ก่อนเรียก processMessage → ทำจบค่อยลบ
//   รอบถัดไปเจอ rq_inflight อายุเกิน 6.5 นาที = รอบก่อนโดนตัด → ใส่คืน pending_message + แจ้ง "ระบบช้า กำลังลองใหม่" (ลองใหม่ RQ_MAX_RETRY_ ครั้ง)
//   ยังไม่ถึง 6.5 นาที = รอบก่อนยังทำอยู่ → ข้าม (ไม่ใช้ LockService เพื่อไม่ให้ ntfTick ต้องรอ)
//   ข้อความใหม่ที่เข้ามาระหว่างลองใหม่ → เก็บใน rq_q แล้วทำต่อทีละข้อความ
// ติดตั้ง: รัน rqSetup() ครั้งเดียว (เปลี่ยน trigger processMessage → rqTick) · ย้อนกลับ: rqUndo()
var RQ_MAX_RETRY_ = 1, RQ_DEAD_MS_ = 390000;
function rqP_() { return PropertiesService.getScriptProperties(); }
function rqQ_() { try { return JSON.parse(rqP_().getProperty('rq_q') || '[]'); } catch (e) { return []; } }
function rqQSave_(q) { rqP_().setProperty('rq_q', JSON.stringify(q.slice(0, 10))); }
function rqTick() {
var P = rqP_(), inf = null;
try { inf = JSON.parse(P.getProperty('rq_inflight') || 'null'); } catch (e) { inf = null; }
if (inf && inf.m && Date.now() - (inf.at || 0) < RQ_DEAD_MS_) return; // รอบก่อนยังทำอยู่
var cur = P.getProperty('pending_message') || '', tries = 0;
if (inf && inf.m) {
if ((inf.n || 0) >= RQ_MAX_RETRY_) {
P.deleteProperty('rq_inflight');
try { pushToSelf('⚠️ ขอโทษค่ะ Rudy ประมวลผลข้อความนี้ไม่ทัน รบกวนส่งใหม่อีกครั้ง หรือแบ่งเป็นข้อความสั้น ๆ นะคะ\n「' + String(inf.m).replace(/\[\[IMG:\w+\]\]/, '(รูปภาพ)').slice(0, 120) + '」'); } catch (e) {}
inf = null;
} else {
if (cur && cur !== inf.m) { var q = rqQ_(); q.unshift(cur); rqQSave_(q); }
cur = inf.m; tries = (inf.n || 0) + 1;
P.setProperty('pending_message', cur);
try { pushToSelf('⏳ ระบบช้า ข้อความเมื่อกี้ยังทำไม่เสร็จ กำลังลองใหม่ให้นะคะ'); } catch (e) {}
}
}
if (!cur) { var q2 = rqQ_(); if (q2.length) { cur = q2.shift(); rqQSave_(q2); P.setProperty('pending_message', cur); } }
if (cur) P.setProperty('rq_inflight', JSON.stringify({ m: cur, n: tries, at: Date.now() }));
else P.deleteProperty('rq_inflight');
try { processMessage(); }
catch (err) { Logger.log('rqTick processMessage error: ' + err); }
finally { if (cur) P.deleteProperty('rq_inflight'); }
}
function rqSetup() {
var n = 0;
ScriptApp.getProjectTriggers().forEach(function (t) { var h = t.getHandlerFunction(); if (h === 'processMessage' || h === 'rqTick') { ScriptApp.deleteTrigger(t); n++; } });
ScriptApp.newTrigger('rqTick').timeBased().everyMinutes(1).create();
Logger.log('rqTick ทุก 1 นาที — ติดตั้งแล้ว (ลบ trigger เดิม ' + n + ' ตัว)');
}
function rqUndo() {
ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'rqTick') ScriptApp.deleteTrigger(t); });
ScriptApp.newTrigger('processMessage').timeBased().everyMinutes(1).create();
Logger.log('กลับไปใช้ processMessage ทุก 1 นาที');
}
function rqStatus() {
var P = rqP_();
Logger.log('triggers: ' + ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }).join(', '));
Logger.log('inflight: ' + (P.getProperty('rq_inflight') ? 'มี' : 'ไม่มี') + ' · queue: ' + rqQ_().length + ' · pending: ' + (P.getProperty('pending_message') ? 'มี' : 'ไม่มี'));
}
