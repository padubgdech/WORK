# Backend — GAS files in the "LINE" project

Dashboard actions installed in the LINE/Rudy Apps Script project. Read before changing any `gas/*.gs` or deploying.

- `note-html-sync.gs` — note HTML sync to a Google Sheet (`saveNoteHtml`/`getNoteHtml`). Hook: first lines of `doGet`.
- `dashboard-upload.gs` — note images → Drive folder "KHUMTONE Dashboard Images" (POST `?action=uploadImage`, hook first lines of `doPost`) + `dashboardDateProps_` used by `moveTask`/`setTaskDate` to update End Date.
- `dashboard-extra.gs` — `getMainData` (one request: today + overdue + events + subtasks via `fetchAll`) and recurring tasks
  (Notion "Repeat" select Daily/Weekly/Monthly; marking a repeat task Done creates the next one; dedupe via Script Properties `rep_<id>_<date>`).
  Hook: `doGet` line after `if (nh) return nh;` → `var ex = handleDashboardExtra_(e); if (ex) return ex;`.
  Installed 29 Oct 2026, `setupRepeatProperty` run (property created). `USE_MAIN_DATA=true` in index.html.
  Pinned tasks (same file): Notion checkbox "Pinned" (`setupPinnedProperty` run). `getMainData` returns `pinned:[{id,created}]`
  (+ their subtasks); actions `getPinned`, `setPinned` (id, pinned=true|false); `addTask` with `pin=1` → pins the new task.
  Dashboard deployment = **version 198** (26 Nov: `callAction_` forwards the caller's `_s` session via `_dxSess_` — since login was enforced on 7 Nov the
  internal doGet calls were blocked by `authGuard_`, so getMainData returned no today/overdue tasks/events). Before that: version 197 (7 Nov 2026: auth installed but OFF + secrets from Script Properties; 196 = readBooking AI).
- **Version 199 (8 Dec 2026): getMainData cache.** `getMainData_` serves CacheService `md_<date>` (≤10 min old, not older than `md_dirty`), else `getMainDataLive_` (+`ms` timing) and stores it. Trigger **`dxMainWarm` every 5 min** (installed via `setupMainWarm`, skips 00–05h) rebuilds it — it runs with `_dxInternal_=true`, which `authGuard_` lets through (module variable, can't be set by a request). Dirty flag set by `DX_WRITE_` actions in `handleDashboardExtra_` and by LINE webhook posts (no `action`) in `handleDashboardPost_`. `fresh=1` bypasses. Live edits made on 8 Dec were applied surgically to the live `dashboard-upload.gs` / `dashboard-auth.gs` (they differ slightly from the repo copies).
  Measured from the browser: GAS floor for any action (e.g. `authStatus`) ≈ 1.7 s; getMainData cached ≈ 1.9–2.1 s vs live ≈ 3.9 s. Below ~1.7 s isn't possible on Apps Script — the frontend's `khum_main_v1` localStorage cache covers the first paint.
- **Version 201 (12 Dec 2026): Gemini model chain.** New file `gemini-chain.gs` (copy in repo); `askGemini` in รหัส.gs now calls
  `geminiGenerate_(payload)` (Hydrogen → 3.8 Flash → 3.5 Flash Lite, see `docs/rudy-chat.md`); `dashboard-ai.gs` too. Model IDs verified
  with `gemListModels`. The LINE bot needed no deployment change: `doPost` only queues, replies come from the `processMessage`
  time trigger, and triggers always run the latest saved code. First test: Hydrogen 4.3 s; 3.8 Flash and Hydrogen sometimes 503 "high demand" → fell back to Lite.
- **Version 202 (12 Dec 2026): Rudy agent.** New file `rudy-agent.gs`; route `rudyAgent` in dashboard-extra.gs; hook in `processMessage` (รหัส.gs,
  just above `// ที่เหลือเหมือนเดิม` / `detectIntent`). `geminiGenerate_` got `opt.raw` (function-call replies). Tested live: calendar question (Hydrogen 5.4 s),
  note search (3.8 Flash 16 s), add task + mark done (test task "ทดสอบ Rudy agent" left as Done in Notion). Details: `docs/rudy-chat.md`.
- **Versions 203–204 (12 Dec 2026):** Rudy memory, AI morning/evening briefs, LINE image reading (`doPost` image branch + `processMessage` `[[IMG:id]]`
  branch, see `docs/rudy-chat.md`), guard that retries with 3.8 Flash/Hydrogen when Lite claims an action without calling a tool. The RUDY channel's
  webhook URL is the dashboard deployment (AKfycbzUocf5…), so the doPost change is live with v203+.
- **Version 205 (12 Dec 2026): notifications.** New file `rudy-notify.gs` + trigger `ntfTick` every 5 min (installed with `ntfSetup`).
  `pushToSelf(message, quick)` in รหัส.gs now builds the message with `ntfMsg_` (quick replies). `authGuard_` allows `ntfAlarms`
  with a valid key. The ntf routes are in dashboard-extra.gs. The first real run at 16:00 sent the due-task reminder. Details: `docs/notify.md`.

## v207–v208 (12 ธ.ค. 2026 ค่ำ)
- v207: rudy-agent.gs เพิ่มเครื่องมือบันทึกเซ็ตออกกำลังจากรูป (rw*, key workout__sess) — ดู docs/workout.md
- v208: **แก้บั๊กจาก v205:** enum repeat ของ set_reminder / set_alarm มีค่า '' → Gemini ตอบ 400 ทุกข้อความ ("enum[0]: cannot be empty") ทำให้ agent ล้มแล้วไปใช้ Rudy แบบเดิมตั้งแต่ประมาณ 16:00 วันที่ 12 ธ.ค. · ตอนนี้เอา '' ออกแล้ว และเครื่องมือที่ไม่มีพารามิเตอร์ไม่ประกาศ parameters เลย
- ข้อควรระวัง: function declarations ห้ามมี enum เป็นค่าว่าง และห้ามมี OBJECT ที่ properties เป็น {} · หลังแก้ rudyTools_ ทุกครั้งให้รัน rudyAgentTest ในเอดิเตอร์

## v209 (13 ธ.ค. 2026)
- dashboard-ai.gs: เพิ่ม `aiLifeSum_` (POST ?action=lifeSum) สำหรับกล่อง "เล่าเรื่องให้ Rudy" ในแถบส่วนตัว · ทดสอบจริงแล้ว: Hydrogen ตอบใน 6 วินาที
- dashboard-upload.gs: แก้แค่ 2 บรรทัด route ใน `handleDashboardPost_` (whitelist + ส่งต่อไป handleDashboardAi_) · หมายเหตุ: ไฟล์ใน GAS ไม่ตรงกับ gas/dashboard-upload.gs ใน repo (มีส่วนอื่นต่างกันมาก่อนแล้ว) → ห้ามเอาไฟล์จาก repo ไปทับทั้งไฟล์ ให้แก้เฉพาะจุด

## 30 ธ.ค. 2026 — Sheet sync แตกเป็น 2 อัน (ข้อมูล Fitbit/ทุก key ไม่อัปเดตตั้งแต่ 14 ธ.ค.)
- อาการ: กด "อัปเดต" ใน Health Insight → KHUMTONE Health ตอบ ok (ข้อมูลถึงวันนี้) แต่แดชบอร์ดยังโชว์ถึง 14 ธ.ค. · `getNoteHtml` คืน `{}` ทุก key
- สาเหตุ: `noteSheet_()` เดิมใน note-html-sync.gs ถ้า `openById` ล้มเหลวครั้งเดียว จะ `SpreadsheetApp.create` แล้วตั้ง NOTE_HTML_SHEET_ID ใหม่ถาวร → 14 ธ.ค. 20:59 ได้ Sheet ใหม่ว่าง `1Te_0Hzp…` ขณะที่ KHUMTONE Health เขียนลง Sheet หลัก `1uva1AjC…` (ไม่มีบั๊กนี้ เพราะ throw)
- แก้:
  - `noteSheet_` ลองเปิดซ้ำ 3 ครั้งแล้ว throw · สร้างใหม่เฉพาะตอนยังไม่มี property
  - `nhRepair()` (รันครั้งเดียว) รวมแถวจาก Sheet ที่สร้างผิดเข้า Sheet หลัก โดยเลือกค่าที่ ts ใหม่กว่า แล้วชี้ property กลับไปที่ Sheet หลัก · เก็บ id Sheet ผิดไว้ใน `NOTE_HTML_SHEET_STRAY` (ไม่ลบ ใช้เป็นสำรอง)
- ผลจริง (30 ธ.ค. 14:23): `nhRepair` → อัปเดต 1 · เพิ่มใหม่ 0 · คงค่าเดิม 6 · Sheet หลักมี 37 แถว · ตรวจหน้าเว็บแล้ว อ่าน key ได้ครบ Fitbit ถึง 30 ธ.ค.
- โค้ด `noteSheet_` ใหม่ **บันทึกใน HEAD แล้ว แต่ยังไม่ได้ deploy** เพราะ deployment ปัจจุบันเป็น v211 "ANNY menu + direct LINE event acknowledgement" (14 ธ.ค. 20:32) จาก session อื่น — HEAD อาจมีงานที่ยังไม่พร้อม · trigger (HEAD) ใช้โค้ดใหม่แล้ว ส่วนคำขอจากเว็บยังใช้โค้ด v211 (ชี้ Sheet ถูกแล้ว แต่ยังเสี่ยงแตก Sheet อีกถ้า openById สะดุด) → **Dech สั่ง deploy แล้ว (30 ธ.ค. 15:24) = v212** "Sync sheet: no auto-create on openById glitch + nhRepair" · ตรวจหลัง deploy: getNoteHtml / askRudy / getMainData ใช้ได้

## ความเร็วโหลด (2 ม.ค. 2027)
- index.html ~1.7 MB / gzip ~445 KB · วัดด้วย CPU ช้าลง 4 เท่า: first paint ~0.4 วิ, DOMContentLoaded ~0.6 วิ → ตัวถ่วงคือเน็ต ไม่ใช่การประมวลผล จึงยังไม่แยกไฟล์ (แยกต้องรื้อโครงสร้างทั้งแอป เสี่ยงกว่าที่ได้)
- sw.js: มีตัวเก็บไว้ → รอเน็ตแค่ 1.5 วิ (เดิม 3.5) แล้วเปิดตัวเก็บไว้ · เน็ตตอบทีหลังและไฟล์เปลี่ยน (ETag/Last-Modified) → เก็บตัวใหม่ + ส่ง `sw-updated` → ปุ่ม "มีเวอร์ชันใหม่ · แตะเพื่อโหลด"
- ฟอนต์: ตัด IBM Plex weight 300 (ไม่ได้ใช้) · Sarabun/Noto Serif Thai/Mitr (ฟอนต์เลือกได้ของ Note) โหลดตอนเปิด Note ครั้งแรก (`nxFontsLoad`) · preconnect script.google.com

## Rudy ทนขึ้น (2 ม.ค. 2027)
- `gas/rudy-queue.gs` (ไฟล์ใหม่): trigger ทุกนาทีเรียก `rqTick` แทน `processMessage` → จด `rq_inflight {m,n,at}` ก่อนเรียก processMessage, จบแล้วลบ
  · เจอ inflight อายุ >6.5 นาที = รอบก่อนโดน GAS ตัด → ใส่คืน pending_message + push "⏳ ระบบช้า กำลังลองใหม่" (ลองใหม่ 1 ครั้ง แล้วขอให้ส่งใหม่)
  · อายุน้อยกว่า = ยังทำอยู่ → ข้าม (ไม่ใช้ LockService ไม่ให้ ntfTick ต้องรอ) · ข้อความใหม่ระหว่างลองใหม่ → `rq_q`
  · ติดตั้ง `rqSetup()` (ลบ trigger processMessage) · ย้อน `rqUndo()` · ดูสถานะ `rqStatus()`
- `rudyAgent_`: งบเวลา `RUDY_BUDGET_MS_` 240 วิ → หยุดแล้วตอบว่าระบบช้า · LINE เกิน 90 วิ ส่ง "⏳ กำลังทำให้อยู่" 1 ครั้ง · ไม่ retry รุ่นใหญ่ถ้าใช้เวลาไปเกินครึ่งงบ
- **Version 213 (2 ม.ค. 2027 14:17)** บน deployment เดิม (…FrnjvFc4eHA): rudy-notify.gs (tl), rudy-agent.gs (งบเวลา), ไฟล์ใหม่ rudy-queue.gs · รัน `rqSetup` แล้ว — triggers ตอนนี้: eveningReview, rqTick, morningRoutine, ntfTick, dxMainWarm
- ข้อจำกัดที่ยังเหลือ: `doPost` (รหัส.gs) เขียนทับ `pending_message` ถ้าส่ง 2 ข้อความภายในนาทีเดียว ข้อความแรกอาจหาย (ไม่ได้แก้ รหัส.gs)
