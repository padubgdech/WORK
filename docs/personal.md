# Personal tab — MY LIFE ARCHIVE (12 Dec 2026, canvas page "Personal · MY LIFE ARCHIVE", board PS1 = design A without Life Growth Score)

- Tab `personal` (after Journal; label "Personal", mobile short name ส่วนตัว, goes into the "เพิ่มเติม" sheet on phones). Page `#page-personal`, rendered by `psRender()`.
- **Data: real personal data lives ONLY in the sync key `personal__archive`** (+ localStorage `ps_v1`). Never put it in code or tests — the repo is public.
  Shape: `{ts, birth:'YYYY-MM-DD', quote, chapters:[{id,t,sub,a(age range),dt(period text),bl:[bullets],mind,ic,col,cur}], paths:[{id,n,from:'YYYY-MM',to:'YYYY-MM'|''}], awards:[{id,ic,t,y}] (ic ∈ PS_AW: trophy medal cap globe cert star rocket; old `e` emoji mapped via PS_AWE)}`.
  Newer `ts` wins (`psPull` on render; `psSave` → `nxPutKey`). First import was done from the live tab with `psMerge({...})`.
- Layout:
  - Age card `psAge(birth)`: years/months/days, days to the next birthday. Quote. "แก้ไข" → `psInfoDlg`.
  - Left: chapter timeline `.ps-ch` (age, coloured icon dot, card with period, sub, bullets, “mind”, `.cur` = บทปัจจุบัน). Tap a card → `psChDlg` (edit/delete/↑↓, icon `PS_IC`, colour `PS_COL`). "+ เพิ่มบท".
  - Right: durations `psDurHtml` (`psMonths` = month difference from→to (Jul→Oct = 3), ongoing = to empty → dark red bar "· ต่อ") and awards `psAwHtml`.
  - Phone: chips ไทม์ไลน์ / ระยะเวลา / ความสำเร็จ (`psView`, `.ps[data-v]`).
- Not built (from the mockups): Life Growth Score radar (Dech removed it), annual diary per birthday, yearly metrics table.

## มุมมองตามปี (13 ธ.ค. 2026)
- ปุ่มสลับ `.ps-tm` "ตามอายุ / ตามปี" อยู่ที่หัวไทม์ไลน์ (บนมือถือแยกเป็นแถวเต็มความกว้าง) → `psTm(m)` และจำค่าไว้ใน localStorage `ps_tm`
- `psYrData(o)` รวมข้อมูลเป็นรายปี:
  - **บท:** ปีมาจาก `c.dt` (หา ค.ศ./พ.ศ. 4 หลักด้วย `psYrs`) ถ้าไม่มีใช้ช่วงอายุ `c.a` + ปีเกิด · บทปัจจุบันลากถึงปีนี้ · แสดงเป็นชิปมีป้าย "เริ่ม" / "จบ"
  - **จุดเด่นของบท** ที่มีปีในข้อความ (เช่น "ฝึกงาน (เม.ย. 2021)") ไปอยู่ปีนั้น พร้อมเดือน (`psMonOf`) · ข้อที่ไม่มีปีจะไม่แสดง เพราะเดาปีไม่ได้
  - **เส้นทาง (paths):** "เริ่ม …" ในปีและเดือนที่เริ่ม · "จบ … · ระยะเวลา" ในปีที่จบ
  - **รางวัล:** ปีจาก `a.y` · "เกิด" ในปีเกิด
  - **เหตุการณ์ที่เพิ่มเอง** `o.events [{id,y,m,t}]` (m = 0–11 หรือ '') → `psEvDlg(id,y)` / `psEvSave` / `psDel('events',id)`
- `psYrHtml`: ใต้ปีแสดงอายุ "อายุ a–a+1" · ปีที่ไม่มีอะไรเลยรวมเป็นแถวเดียว "1997–2013 ไม่มีเหตุการณ์ · + เพิ่ม" · ปีนี้เป็นจุดใหญ่ "ปีนี้" · ทุกการ์ดมีปุ่ม + เพิ่มเหตุการณ์ของปีนั้น · แตะรายการเพื่อแก้ (เส้นทาง / รางวัล / เหตุการณ์ / บท)
- smoke: `personal year view`

## เล่าเรื่องให้ Rudy (13 ธ.ค. 2026)
- กล่อง `.ps-stb` อยู่ใต้ความสำเร็จ (บนมือถือเป็นชิปที่ 4 "เล่าเรื่อง" data-v=`st`) · ร่างข้อความเก็บไว้ใน localStorage `ps_st_draft`
- `psStGo()` → POST `?action=lifeSum` body {text, ctx: `psStCtx(o)`} → GAS `aiLifeSum_` (gas/dashboard-ai.gs; route ผ่าน `handleDashboardPost_` ใน dashboard-upload.gs) · ใช้ `geminiGenerate_` แบบ JSON
- ระบบตอบ {summary, ops[]} โดย op มีแบบ add_bullet / set_mind (ต้องอ้าง chapter_id ที่มีอยู่จริง) · new_chapter · add_event · add_path · add_award · GAS กรองรายการที่ไม่ถูกต้องทิ้งก่อนส่งกลับ
- `psStPreview()` เปิดหน้ารายการให้ติ๊กเลือก และแก้ข้อความได้ (contenteditable; บทใหม่แก้ทีหลังในหน้าบท) → `psStApply()` เขียนลง o.* และบันทึกเรื่องที่เล่าไว้ใน `o.stories` [{id,ts,text,sum,n}] (เก็บ 30 เรื่องล่าสุด, กล่องแสดง 3 เรื่องล่าสุด)
- AI ไม่เขียนข้อมูลเองเลย ทุกอย่างผ่านการติ๊กเลือกของคุณเดช
- smoke: `personal story → Rudy` (mock lifeSum เป็น POST JSON)

## เป้าหมายปีถัดไป (30 ธ.ค. 2026)
- ข้อมูล `o.goals [{id,y,t,n(วัดผลยังไง),done:0|1}]` อยู่ใน `personal__archive` เหมือนส่วนอื่น (psLoad / psMerge รู้จัก key นี้แล้ว)
- มุมมองตามปี: แสดงถึงปีหน้าเสมอ (`hi = ปีนี้+1`) · ปีในอนาคต `.ps-yr.fut` ใช้จุดและการ์ดเส้นประสีม่วง หัวการ์ด "เป้าหมายปี Y · ทำได้/ทั้งหมด"
  ปีอนาคตที่ยังไม่มีเป้า → ปุ่ม "+ ตั้งเป้าหมายปีนี้" · ปุ่ม + ของปีอนาคต → `psGoDlg(null,y)`
- ปีนี้แสดงเสมอแม้จะว่าง (ไม่ถูกรวมเป็นแถว "ไม่มีเหตุการณ์") · ปุ่ม + ของปีนี้และปีที่ผ่านมา → `psYrAdd(y)` ให้เลือก "+ เหตุการณ์" หรือ "+ เป้าหมาย"
- ช่องติ๊ก `psGoTg(id)` สลับสำเร็จ/ยังไม่สำเร็จ (ติ๊กแล้วเป็นสีเขียวและขีดฆ่า) · แตะข้อความ → `psGoDlg(id)` แก้ไข/ย้ายปี/ลบ (`psDel('goals',id)`)
- smoke: `personal goals (future years)`
