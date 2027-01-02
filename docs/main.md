# Main tab — pinned band & quick notes

Pinned tasks band, inline task notes, quick notes (text / to-do), drag order, resize.

- Frontend pinned band (design "D compact", canvas artifact "ปักหมุดงาน — 4 แบบ"): `#main-pinned` above the Main grid.
  Shows every Pinned task that is still active (`allActiveTasks`+today+overdue; done ones drop out) — dated or not (Dech: "ปักได้ทุกงาน").
  Undated: age badge (days since Notion created_time) + "วันนี้"; setting a date auto-unpins. Dated: "เริ่ม <date>" badge, stays pinned
  until × (unpin). Pin toggle on every Tasks-page card and in the add-task modal.
  Click a pinned card → `openPinDetail` popup = full `tcCard` (note, subtasks, Done/เลื่อน/ลบ) + ถอดหมุด; undated tasks show
  `pinDateBox` (flag `t._pinBox`) instead of the date bar. If the task is already in the Main lists it scrolls/highlights that card instead.
  `getTask()` also falls back to `allActiveTasks` so subtask/note actions work in the popup.
  Each pinned card has an inline note (4 Nov, Dech: "จด NOTE ย่อตรงนี้ได้"): yellow lined box `.pin-nwrap` (label "NOTE · พิมพ์ได้เลย" + save status) → `.pin-nedit#pne-<id>` contenteditable (`pinNoteHtml`),
  autosave 900 ms / blur / tab hide (`pinNoteInput`/`pinNoteFlush`) → `noteCommit` (shared with `saveNoteInline`: localStorage
  `note_html_<id>` + task arrays + pushNote). Paste = plain text. `renderPinned` skips while a pin note is focused (`_pinRenderLater`).
  Quick notes (4 Nov, Dech: "เพิ่ม tap note ใหม่" in the empty band space): `.pin-qadd` tile "+ Note ใหม่" → `pinQnNew` creates a
  `rudy_notes` entry with `main:true` (also shows in the Note tab) → `.pin-qn` sticky (light cream bg like the add tile, 3px top bar `--qc`; colour dots `PIN_QN_COLS` on hover/focus → `pinQnColor`, stored `n.bar`), editor `#pqn-<id>` autosave 800 ms
  (`pinQnInput`/`pinQnFlush`, noteSanitize), delete = 2-tap trash (`pinQnDel`, no confirm() in LINE). Band shows if pinned tasks OR
  quick notes exist; `showPage('main')` re-renders the band. (The earlier "+" inside the task note box was removed at his request.)
  Formatting (5 Nov): both pin editors show `pinToolbar()` while focused (B / I / U / 6 text colours `NRT_COLORS` / Tx) → `pinFmt`
  (execCommand, fires input → autosave; Tx with no selection turns formats off for what's typed next); `pinTbState` marks active B/I/U. Note: 21 of 25 active tasks had no date (Tasks backlog) — that's why pinning is an explicit checkbox,
  not "no date". Main sidebar NOTE notebook was removed (29 Oct) at Dech's request.
- Pinned band drag (29 Nov "ตรงนี้อยากให้ลากเลื่อนได้"): every card (task `.pin-card` + quick note `.pin-qn`) has `data-pk` (`t:<id>`/`n:<id>`) and a ⋮⋮
  `.pin-grip` (touch-action:none, visible on phones) → pointer-event drag (`_pgD`, ghost translate, `.pdl/.pdr` indicator, `pinDragEnd`) → unified order
  `pinOrderSave` localStorage `khum_pin_order_v1` {ids,ts}, synced key `ui__pinorder` (`pinOrderPull` 5.2 s after load); `pinOrderSort` puts unknown
  (new) items first. Quick-note ‹ › (`pinQnMove`) now move within the unified order; old HTML5 `pinQnDrag*` / `n.qord` kept but unused. Test: test_pdrag.py.
- Quick-note To-do (29 Nov, Dech chose canvas page "Note · To-do list" แบบ C): footer button `.pin-td-mode` ☑ To-do ↔ 📝 ข้อความ (`pinTdToggle`: text lines
  → items, stripping "- • 1. [] ☐"; back = "- item" lines). Data `n.todo=true`, `n.items=[{id,t,done,due?,task?}]`; `pinTdSave` writes `n.html` as
  `ul.nx-todo>li[data-done][data-task]` (Note tab shows it as a checklist) + `n.tdHtml` snapshot; if the html was edited in the Note tab, `pinTdItems`
  re-reads items from it (keeps due/task by text). Card (`pinTdBody`): header ring % `pinTdRing` + "เหลือ x จาก y รายการ", rows = circle tick / text (tap =
  inline edit) / 📅 due chip (`pinTdDue`, today/late colours, native date picker) / "→ Tasks" (`api addTask` name+date+note "จาก Note: title" → `task` =
  returned id or '1'; ticking a sent item → `apiS updateTask done`) / ×; "+ เพิ่มรายการ…" input (Enter, multi-line paste = many items) + ล้างที่เสร็จ.
  All mutations via `pinTdMut`. Test: test_todo.py.
  Compact (29 Nov "กระชับไม่ยาว"): ring 28px, list max-height 196px (scrolls), row actions 📅/→ Tasks/× = hover overlay `.pin-td-acts` (static on
  touch, "→" only), due chip + "✓ งาน" inline after the text (`.pin-td-tw`), "ล้างที่เสร็จ n" + mode button 📝/☑ To-do + section select in ONE footer row.
  Bug fixed: detached `innerText` has no line breaks → lines merged ("a- b"); now `pinTdHtmlText` (br/div → \n) + `pinTdSplitMerged`; one-time
  repair `pinTdRepair` (localStorage `pin_td_fix1`, 6.5 s after load) splits merged items / text lines in main notes.
- Quick-note resize (4 Dec "ให้ปรับ layout ได้ ย่อแล้วข้อมูลไม่หมด"): corner grip `.pin-rsz` (pointer drag, touch ok) → height of the content area
  `.pin-rsz-area` (todo list / text editor) = `n.pinH` px, width = grid column span `n.pinS` (1–3); footer ⤢/⤡ `.pin-full-btn` (`pinRszFull`) = `n.pinH=-1`
  show everything (`.pin-qn.full`); double-click grip = reset. Stored on the note (syncs). Colour dots / ‹ › now float above the footer on hover (no
  layout shift). Test: test_rsz.py.
- Quick-note order on the pinned band (5 Nov, "เลื่อนจัดอันดับ note ได้"): `n.qord` (pinQuickNotes sorts by it; new notes get min-1 = first);
  drag the ⋮⋮ grip `.pin-qn-grip` (desktop HTML5 DnD, `pinQnDragStart/Over/Drop`, left/right drop indicator) or ‹ › `.pin-qn-mv` in the footer
  (`pinQnMove`; always visible on touch). `pinQnOrder` bumps updatedAt so the order syncs with the notes.

## Minimal line icons (8 Dec 2026)
- Emoji/symbol icons on the Main tab replaced with stroke SVGs: `MN_IC` + `mnI(name,size)` (defined just above `goTab`). Names: pen, check, undo, cal, clock, alert, note, pin, list, todo, save, trash, expand, shrink.
- Covered: section headers (งานค้าง/วันนี้/กำลังดำเนินการ/กำลังจะถึง), task card (วัน, rename pen, Done, ยกเลิก, range "วันนี้ · เลย"), note block (Note · date, แก้ไข, บันทึก), subtasks (เสร็จ/ยกเลิก), events clock, pinned band (default quick-note icon, To-do toggle, ⤢/⤡ expand, due-date button, ปักหมุด footer), Tasks-board card buttons (📅 +วัน, ✏️, 🗑, 📌 ปัก/ถอด).
- A note's own custom icon (`n.icon`, user-chosen emoji) is kept as is.
- 12 Dec: แก้ติ๊ก to-do ในมือถือ (iOS) ไม่ได้ — iOS แตะปุ่มแล้วโฟกัสค้างที่ช่องชื่อ/ช่องเพิ่มรายการ ทำให้ `renderPinned` รอไว้ (ข้อมูลเปลี่ยนแต่จอไม่เปลี่ยน · แตะซ้ำ = กลับค่า). `pinTdAct` ปิดโฟกัสช่องเหล่านั้นก่อนทำงาน (ยกเว้น edit). smoke ทดสอบด้วยคลิกที่ไม่ย้ายโฟกัส.

## Quick note: ข้อความครบ · ปุ่มบันทึก · Done (14 ธ.ค. 2026)
Dech: "แก้ไขให้ใช้งานได้ปกติ UX UI ดีๆ TEXT ให้ครบ การกดบันทึกทำยังไง สามารถกด DONE ได้ด้วย"
- **ข้อความครบ:** `.pin-qn .pin-nedit` ไม่จำกัดความสูงแล้ว (ขยายตามเนื้อหา · ถ้าเคยลากปรับ `n.pinH` ยังใช้ค่านั้น)
  - คอม: 13px, line-height 22px · มือถือ: 14px / 24px · เส้นบรรทัดตรงกับ line-height สระไทยจึงไม่ทับเส้น
- **บันทึก:** ยังบันทึกอัตโนมัติ 800ms เหมือนเดิม
  - ระหว่างแก้ card มี class `.editing` (focusin/focusout หน่วง 250ms กันปุ่มหายก่อน click บนมือถือ) → ปุ่ม `#pqb-<id>` "บันทึก" โผล่ที่หัว card
  - กดแล้ว `pinQnSaveNow` = flush ข้อความ + ชื่อ แล้ว blur · ปุ่มเปลี่ยนเป็น "✓ บันทึกแล้ว" สีเขียว 1.8 วิ (`pinQnSv(id,'dirty'|'saved'|'idle')`)
  - ป้ายสถานะเดิม `pqs-<id>` ซ่อนแล้ว (เดิมถูกซ่อนตอน hover จึงไม่เคยเห็น)
- **Done:** ปุ่ม "✓ เสร็จ" `.pin-qn-done` (แสดงตอนไม่ได้แก้)
  - `pinQnDone` = flush ก่อน แล้วตั้ง `n.done=true, n.doneAt, n.main=false` → overlay `.pin-qn-dov` "เสร็จแล้ว · เก็บไว้ในหน้า Note" + ปุ่ม "เลิกทำ" (`pinQnUndo`) 5 วิ แล้วจึง renderPinned
  - note ยังอยู่ในแท็บ Note
- smoke: `quick note save/done`

## มุมมองโฟกัส / บอร์ด (30 ธ.ค. 2026 — Dech เลือก canvas "งานวันนี้ · มุมมองโฟกัส" แบบ A + C)
- ปุ่มสลับ `.fc-seg` ที่หัวส่วน "งานค้าง · วันนี้": **ตามหัวข้อ** (การ์ดเดิม) / **โฟกัส** / **บอร์ด** → `fcSetView` · จำใน localStorage `khum_mview`
- เมื่อไม่ใช่ "ตามหัวข้อ": `#main-od` = `fcMainHtml` และซ่อน "กำลังดำเนินการ" กับ "กำลังจะถึง" (รวมอยู่ในมุมมองนี้แล้ว)
- งานที่ดึงมา `fcTasks()` = งานค้าง + todayTasks + งานใน allActiveTasks ที่เริ่มพรุ่งนี้
- `fcBuild` แตกงานเป็นรายการ:
  - งานที่มีงานย่อย: งานย่อยถัดไปที่ยังไม่เสร็จ = รายการที่ทำได้ · งานย่อยถัดๆ ไป = ล็อก (คอลัมน์ "ต่อไป", แสดง "รอ: …")
  - งานที่ไม่มีงานย่อย: ตัวงานเอง
  - ช่องแรก: overdue/today/ongoing → วันนี้ · upcoming เริ่มพรุ่งนี้ → พรุ่งนี้ · อื่นๆ → ต่อไป
  - คะแนนเรียง: priority (H30/M15/L5) + เลยกำหนด (40 + วัน ≤30) + ครบวันนี้ 45 / พรุ่งนี้ 35 + ongoing 10 + เริ่มทำงานย่อยแล้ว 8
- แผนปรับเอง `khum_fplan_v1` + sync key `ui__fplan` (`fcPlan`/`fcPlanSave`/`fcPull`) = `{mv:{key:{b,d}}, ord:[key], prep:[{id,t,done,at}], ts}`
  - key = `taskId` หรือ `taskId:blockId` · b = today/tmr/later/wait · "พรุ่งนี้" ที่ตั้งไว้เมื่อวานจะกลับมาเป็นวันนี้เอง
  - **ไม่เปลี่ยนวันใน Notion** (เป็นแผนในแดชบอร์ดเท่านั้น)
- โฟกัส (A): Top 3 (เลขลำดับ, เหตุผล, ↑↓ `fcBump`, "พรุ่งนี้ ›") · ถ้ามีเวลาเหลือ (↑ ขึ้น Top 3 `fcTop`, ⇄ `fcMoveDlg`) · พรุ่งนี้ · เตรียมไว้ก่อน (`fcPrepAdd/Tg/Del`, ที่ติ๊กแล้วหายวันถัดไป) · รอคนอื่น · งานใหญ่ทั้งหมด (แตะ → `tvOpen`)
- บอร์ด (C): แถบ Top 3 + 4 คอลัมน์ วันนี้/พรุ่งนี้/ต่อไป/รอ · ลากการ์ด (HTML5 DnD `fcDrop`) หรือ ⇄ · มือถือเป็นแท็บทีละคอลัมน์ (`_fcBoardTab`)
- ติ๊กงานย่อย → `toggleSubtask` · ติ๊กงาน → `data-doneid` (doDone เดิม) · `rerenderTaskCard` เรียก `fcSoon()` จึงอัปเดตเมื่องานย่อยโหลดเสร็จ
- smoke: `main focus/board view`

### โฟกัส v2 (30 ธ.ค. 2026 — canvas "หน้า Focus v2" แบบ B + C, แทนโฟกัสแบบ A เดิม)
- `fcFocusHtml` = 2 คอลัมน์ `.fc-g2`:
  - ซ้าย: **คลังงาน** `.fc-lib` (sticky) + ช่องค้นหา `fcLibQ` (re-render แค่ `#fc-lib-list`) · `fcLibTasks()` = fcTasks + allActiveTasks ที่ยังไม่เสร็จ (กลุ่ม "กำลังจะถึง" = เริ่มหลังพรุ่งนี้)
    - แต่ละงาน: ลากทั้งงาน (`data-k=taskId`) · กาง/ยุบ › (`_fcFold['l:'+id]`, localStorage `khum_fc_fold`) · งานย่อยที่ยังไม่เสร็จลากรายข้อได้ (`taskId:blockId`) · ปุ่ม + = `fcFocusAdd` · ที่อยู่ในโฟกัสแล้วแสดง "ในโฟกัส"
  - ขวา: **ช่องโฟกัส** `.fc-slot` (สูงสุด `FC_MAXS`=6, ช่องว่างเส้นประอย่างน้อยจนครบ 3 หรือ n+1)
    - ทั้งงาน: แถบความคืบหน้า + งานย่อยครบ (ข้อแรกที่ยังไม่เสร็จ = "ทำตอนนี้", ที่เสร็จแล้วยุบ "✓ เสร็จแล้ว n ข้อ · ดู" `_fcFold['d:'+id]`) + "+ เพิ่มงานย่อย" · ติ๊กงานย่อย `fcSubTg` (กดซ้ำ = ยกเลิก) · ช่องติ๊กหัวการ์ด = เสร็จทั้งงาน (`data-doneid`)
    - งานย่อยข้อเดียว: ชิปชื่องานแม่ + ข้อนั้นข้อเดียว
    - ลาก ⋮⋮ เรียงลำดับ / วางทับช่องไหน = แทรกที่ช่องนั้น (`fcDropAt`) · × = `fcFocusDel` · ลากไปกล่องพรุ่งนี้ = `fcDropTmr`
  - ใต้ช่อง: พรุ่งนี้ (drop target) + เตรียมไว้ก่อน · รอคนอื่น
- ข้อมูล `plan.focus = {d, items:[key]}` (`fcFocusKeys`): วันใหม่ยกข้อที่ยังไม่เสร็จจากเมื่อวานมา แล้วเติมอัตโนมัติจากคะแนน `fcBuild` จนครบ 3 (บันทึกเมื่อโหลดงานแล้วเท่านั้น)
- มือถือ: ช่องโฟกัสก่อน → พรุ่งนี้/เตรียม → คลังงาน (ใช้ปุ่ม +, ซ่อน ⋮⋮) · แตะช่องว่าง = เลื่อนไปที่คลังงาน
- ลากใช้ HTML5 drag & drop (คอม) · งานย่อยของงานในคลังโหลดผ่าน queue (สูงสุด 40 งาน)
- smoke `main focus/board view` ทดสอบ: เติมอัตโนมัติ, + จากคลัง, ติ๊กงานย่อยในช่อง, ×, drop เข้าช่อง 1, drop ไปพรุ่งนี้

### โฟกัสบางงานย่อย + เพิ่มงานย่อยในช่อง (30 ธ.ค. 2026 21:00)
- key ช่อง: `taskId` = ทั้งงาน · `taskId:b1+b2` = เลือกบางข้อ (`fcKP`/`fcKS`) · 1 งาน = 1 ช่อง (`fcSlotOf`)
  - `fcFocusAdd` ของงานที่มีช่องอยู่แล้ว = รวมเข้าช่องเดิม (ทั้งงาน + อะไรก็ได้ = ทั้งงาน; บางข้อ + บางข้อ = รวม id)
  - ปุ่ม − บนแถวงานย่อย `fcFocusSubDel` = เอาข้อนั้นออกจากโฟกัส (งานย่อยยังอยู่ใน Notion) · ช่องทั้งงาน → เปลี่ยนเป็นบางข้อ = ข้อที่ยังไม่เสร็จที่เหลือ · เอาออกหมด = ช่องหายไป
  - ช่องบางข้อ: ป้าย "เลือก n จาก m ข้อ", ความคืบหน้านับเฉพาะข้อที่เลือก, "▸ งานย่อยอื่นของงานนี้ n ข้อ" (`_fcFold['r:'+id]`) กด + เพิ่มกลับ
  - คลังงาน: งานที่อยู่ในโฟกัสบางข้อแสดง "บางข้อ" + ปุ่ม + (= เอาทั้งงาน)
- เพิ่มงานย่อยในช่อง: ช่องพิมพ์ `.fc-sin` (Enter) → `fcSubAdd` = `apiS addSubtask` ลง Notion (เห็นในทุกหน้า) + ใส่ใน `t._subtasks` ทันทีด้วย id `tmp_…`
  - ถ้าช่องเป็นบางข้อจะใส่ tmp id ในช่องด้วย · `plan.tmp[tmpId]={n,tid}` · 1.5 วิ แล้ว `fetchSubtasks` · `fcResolveTmp` จับคู่ชื่อแทน tmp ด้วย id จริง
- `fcRefresh` ไม่ re-render ระหว่างที่มีช่องพิมพ์ใน #main-od โฟกัสอยู่

## แตะวันที่บนแถบช่วงเวลาเพื่อเปลี่ยน (30 ธ.ค. 2026)
- กล่องวันเริ่ม/วันสิ้นสุดใน `rangeBar` เป็นปุ่ม `.rdate-b[data-rdid][data-rdw=start|end]` (ทุกการ์ด tcCard ทุกหน้า) → `rdDlg` (ปุ่มลัด + date input) → `rdSave` → `doAssign` (setTaskDate)
- วันสิ้นสุดต้องไม่ก่อนวันเริ่ม · "ไม่มีวันสิ้นสุด" = ล้าง endDate · วันเริ่มใหม่หลังวันสิ้นสุด = ล้าง endDate
- ถ้างานไม่เลยกำหนดแล้ว ย้ายจาก overdueTasks ไป todayTasks ทันที (ไม่ต้องรีโหลด)
- smoke: `change start/end date from range bar`
- ช่องเพิ่มงานย่อยในช่องโฟกัสมีปุ่ม "+ เพิ่ม" `.fc-sinb` (เป็นสีม่วงเมื่อพิมพ์แล้ว) นอกจาก Enter

### ไทม์ไลน์แนวนอนเหนือช่องโฟกัส (31 ธ.ค. 2026 — canvas "หน้า Focus · ลากงานลงไทม์ไลน์" แบบ B)
- `tlRibbon()` วาดบนสุดของคอลัมน์ขวาในมุมมองโฟกัส · สลับ วันนี้/พรุ่งนี้ (`_tlDay`) · ช่วงเวลา `tlRange`: ปกติ 09–18 ขยายตามบล็อก/นัด/เวลาตอนนี้
- ข้อมูล `plan.sched[YYYY-MM-DD]=[{id,k,n,s,d}]` (k = taskId หรือ taskId:blockId, s/d = นาที) อยู่ใน khum_fplan_v1 / ui__fplan · ลบวันที่เก่ากว่า 14 วันอัตโนมัติ · 1 key อยู่ได้วันเดียว (ลงพรุ่งนี้ = ถอดจากวันนี้)
- ลากเข้า: แถวงานย่อยในช่องโฟกัส (`.fc-sb[draggable]`, key taskId:blockId) หรือรายการในคลัง → `tlOver`/`tlDrop` (ghost บอกเวลา, ค่าเริ่ม 1 ชม., snap 15 นาที)
- บล็อก `.tl-b`: pointer events `tlPD/tlPM/tlPU` ลากเลื่อน · ขอบขวา `.tl-rs` ยืด/หด · แตะเฉยๆ = `tlDlg` (เวลาเริ่ม, นานเท่าไร, เอาออก) · ซ้อนกันแยกแถว `tlLanes`
- ปุ่ม ⏱ `.fc-tm` บนแถวงานย่อย (`tlQuick`): ยังไม่ลง = หาช่องว่างถัดไป `tlFree` แล้วเปิดแก้ · ลงแล้วแสดงเวลา (สีฟ้า)
- นัดหมาย Calendar (`todayEvents` / `calCache.e[พรุ่งนี้]` โหลดเมื่อสลับ) = แถวล่างลายทาง · เส้นแดง = ตอนนี้ · `renderEvents` เรียก `fcSoon`
- ยังไม่ส่งเข้า Google Calendar / ไม่แจ้งเตือน (ต่อยอดได้)
- smoke: `focus timeline ribbon` · แก้ CSS `font:… inherit` ที่ไม่ทำงาน (shorthand ผิด) เป็น font-weight/font-size ทั้งไฟล์ · test ทริปในปฏิทินเริ่มวันนี้ (กันวันสิ้นเดือน)

## ไทม์ไลน์ 24 ชม. + กิจวัตรประจำวัน (31 ธ.ค. 2026 14:55)
- แถบไทม์ไลน์เหนือช่องโฟกัสแสดง 00–24 เสมอ (`tlRange` = 0/24, `.tl-tr` min-width 1920px = 80px/ชม., เลื่อนแนวนอน) · เปิดครั้งแรกเลื่อนไปที่ "ตอนนี้ −1.5 ชม." (พรุ่งนี้ = 07:00) แล้วจำตำแหน่งต่อวัน (`_tlSL`, `tlScroll`)
- แถวบนสุด = กิจวัตร (`.tl-rt`, top 18px) · งานเริ่มที่ top 50px · ค่าเริ่มต้น `TL_RT0`: นอน 21:00–05:00 · ออกกำลังกาย 05:30–07:30 · อ่านหนังสือ 08:00–09:00
- ข้อมูลใน focus plan (`ui__fplan`): `plan.rt` = ค่าเริ่มต้นทุกวัน · `plan.rtd[YYYY-MM-DD]` = สำเนาทั้งชุดของวันที่ปรับ (ลบเกิน 14 วัน)
- บล็อกข้ามเที่ยงคืน (นอน) แสดงส่วนต่อ 00:00–05:00 ของวันถัดไปเป็นเส้นประ (`.cy`, แตะ = แก้ของคืนก่อน)
- ลากบล็อก = เลื่อน / ลากขอบขวา = ยืด → บันทึกเฉพาะวันนั้น · แตะ = `tlRtDlg` (เริ่ม/ถึง · บันทึกเฉพาะวันนี้ · ใช้ทุกวัน · ไม่มีวันนี้ · คืนค่าเริ่มต้น)
- ปุ่ม "⚙ กิจวัตร" = `tlRtEdit` แก้ค่าเริ่มต้นทุกวัน (เพิ่ม/ลบ) — บันทึกแล้วล้างการปรับเฉพาะวันตั้งแต่วันนี้
- ไอคอนตามหัวข้อ `tlRtIc` เดาจากชื่อ (`TL_ICK` regex → `TL_IC` เส้นแบบไทม์ไลน์ Health): นอน=พระจันทร์ · ออกกำลัง=สายฟ้า · อ่าน=หนังสือ · เรียน · สมาธิ/ตื่น=พระอาทิตย์ · กิน · ทำงาน · เดินทาง · เดิน · ครอบครัว · อื่น ๆ=นาฬิกา
- `tlFree` (หาช่องว่างให้ ⏱) เลี่ยงช่วงกิจวัตรด้วย · smoke: `timeline 24h + daily routine`
- **แบบ A แบ่งแถว (31 ธ.ค. 15:15)** แทนการเลื่อนข้าง: คอม 2 แถว (ช่วงเช้า 00–12 / บ่าย–ค่ำ 12–24) · มือถือ <760px 4 แถว ๆ ละ 6 ชม. (`tlRows`) · แต่ละแถว = `.tl-tr[data-h0][data-h1]` · ฟังก์ชันลาก/วาง/ซูมเรียก `tlSetR(tr)` ก่อนคำนวณ (TL_H0/TL_H1 = ของแถวนั้น) · บล็อกข้ามขอบแถวแสดงในทั้งสองแถว (ตัดขอบ) · กิจวัตร = แถบสีพื้นหลังเต็มความสูงแถว (ไม่มีแถวแยกแล้ว) งานเริ่ม top 38px · วาดใหม่เมื่อข้าม 760px (`_tlBp`) · `tlScroll`/`.tl-sc` ไม่ใช้แล้ว
- ตรวจ 2 ม.ค. 2027: ป้ายกิจวัตรในบล็อกแคบ (<140px) เรียงแนวตั้ง `.nr` (ไอคอน / ชื่อ / เวลา) · แคบมาก (<34px) เหลือไอคอน `.xs` · ข้อความ "ยังไม่ได้ลงเวลา" อยู่เหนือเส้น "ตอนนี้"
- **ย่อ/ขยายไทม์ไลน์ (2 ม.ค. 2027)**: ปุ่ม "ทั้งวัน ▾ / ย่อ ▴" (`tlColSet`) · ย่อ = แถวเดียวของเวลาปัจจุบัน (พรุ่งนี้ = แถวเช้า) + ‹ › (`tlOffSet`, `_tlOff`) · ค่าเริ่มต้นมือถือ = ย่อ, คอม = ขยาย · จำใน `khum_tlx` ('1'/'0') · smoke ตั้ง `khum_tlx='0'` ใน init script (เทสต์อื่นเห็นทุกแถว) + เทสต์ `timeline collapse`
- พื้นที่แตะบนมือถือ: ปุ่ม "วัน" (`.tc-dt`), เสร็จ/ลบ งานย่อย, หุ่นจิ๋ว `.wb-mb` ขยายด้วย `::before` โปร่งใส (หน้าตาเดิม) · `.fc-seg`/`.st-add-row` สูงขึ้น

## ปิดวัน + กิจวัตรติ๊กเอง (2 ม.ค. 2027)
- **กิจวัตรติ๊กเอง** (`tlRtKind`/`tlRtSt`): นอน = เวลาหลับจริง Fitbit (`woFb(วันถัดไป).sl.st`, ตรงเวลา = ช้าไม่เกิน 45 นาที) · ออกกำลัง = Workout logs (รวม Fitbit) ≥10 นาที หรือติ๊ก · อื่น ๆ = ติ๊กเองในกล่องกิจวัตร (`plan.rtk[วัน][id]`, `tlRtMark`)
- บนไทม์ไลน์: ✓/⚠/✗ (`.tl-rst`) + 🔥n ต่อเนื่อง (`tlRtStreak`, แคช 30 วิ) · แถบน้ำเงินบาง `.tl-slp` = ช่วงหลับจริง (`tlSlpHtml`) · อ่าน Fitbit ผ่าน `tlFxd` (แคช 4 วิ กัน parse ซ้ำ)
- **ปิดวัน** (`dayCloseDlg`, ปุ่ม 🌙 บนหัวไทม์ไลน์วันนี้ — หลัง 17:00 ปุ่มเข้ม): นับบล็อกเวลา / ช่องโฟกัส / กิจวัตร (นอน = เมื่อคืน) เทียบเมื่อวาน · เลือกของค้างย้ายไปพรุ่งนี้ (บล็อก → sched พรุ่งนี้เวลาเดิม, โฟกัส → `P.mv[k]={b:'tmr'}`) · บันทึก `plan.days[วัน]={b,f,r,mv,at}`
- `tlFindT` = `fcFindT` || `getTask` (fcLibTasks ไม่มีงานที่เสร็จแล้ว → เดิม tlDone ไม่เคยขึ้น ✓ ให้งานที่เสร็จ)
- แท็บทบทวน: การ์ด `rvPlanCard` "ปิดวัน · แผน vs ทำจริง" (แท่ง 14 วัน + เฉลี่ย)
- smoke: `routine auto-check + close day`
- **2 ม.ค. 2027:** เอาคอลัมน์ขวาของหน้า Main (นัดหมายวันนี้ / RUDY บอก) ออก — `#page-main .grid2` เหลือคอลัมน์เดียว · การ์ดงาน `.tc-grid3` / `.timed-grid` ในหน้า Main = 4 ต่อแถว (≤1280px 3, ≤1100px 2, ≤760px 1) · `renderEvents` และการเรียก askRudy สรุปสัปดาห์ข้ามถ้าไม่มี element

## ปักหมุดแบบ A "กระดาษโน้ตเรียบ" + งานย่อยในโน้ต (2 ม.ค. 2027)
- สไตล์ (`#main-pinned …` ท้าย `<style>`): พื้นขาว เส้นบาง ไม่มีพื้นเหลือง/เส้นบรรทัด · แถบสีบนโน้ตแสดงเฉพาะถ้าเลือกสีที่ไม่ใช่ค่าเริ่มต้น (`.qc0`) · ปุ่มรอง (สี/เลื่อน/หัวข้อ/บันทึก/ลบ) โผล่ตอนชี้หรือกำลังแก้ (เฉพาะจอที่มี hover) · หัวข้อนับรวมงาน+โน้ต (`.pin-cnt`)
- งานย่อยในโน้ต: `note.subs=[{t,b,n,tn,d,hl}]` ใน rudy_notes (sync ไปกับโน้ต) · `psHtml` แถว: ติ๊ก (`psToggle` → `toggleSubtask` จริง) · แตะชื่อ = สีเน้น ไม่มี→เหลือง→ม่วง→เขียว (`psHl`) · × เอาออก (`psDel`)
- ใส่งานย่อย: ลาก `.st-item` (draggable, `text/khsub` = tid|bid) ไปวางบนโน้ต (`psDrop`) หรือบน "+ โน้ตใหม่" (สร้างโน้ตใหม่) · มือถือ: ปุ่มหมุด `.st-pin` บนแถวงานย่อย → `psPick` เลือกโน้ต / โน้ตใหม่
- smoke: `pinned notes with subtasks`
- ไม่มีหมุด/โน้ตเลย → แถบเล็ก `.pin-empty` มีปุ่ม "+ โน้ตใหม่" (รับวางงานย่อยได้) แทนการซ่อนทั้งแถบ · โน้ตที่ลบ (`pinQnDel`) ไปอยู่ แท็บ Note → ถังขยะ
- **แบบ C "เรียงตามเวลาวันนี้" (2 ม.ค. 2027 17:03)** แทนแถวงานย่อยเดิมในโน้ต (`psHtml`): ซ้าย = เวลา + ความยาว (จากบล็อกไทม์ไลน์ key `tid:bid` ผ่าน `tlAt` — ตัวเดียวกับแท็บโฟกัส) + "· โฟกัส" ถ้าอยู่ในช่องโฟกัส (`psInFocus`) · ไม่มีเวลา = "ไม่ระบุ / + เลือกเวลา" ท้ายรายการ · ขวา = หัวข้อใหญ่ (งานแม่ + เลยกำหนด `psLate`) → ติ๊ก + ชื่องานย่อย (สีเน้น) → โน้ตของงานย่อย `sub.nt` (contenteditable `.psc-nt`, บันทึกเองหลังหยุดพิมพ์ 0.9 วิ / คลิกออก)
- เลือกเวลา `psTime` → ชิป ตอนนี้ / 09 / 13 / 15 / 18 / 20 + กำหนดเอง + ความยาว 30–120 น. + ☑ ใส่ช่องโฟกัสวันนี้ → `tlAdd` + `fcFocusAdd` · "ล้างเวลา" ลบบล็อก · แท็บโฟกัสแสดง 📝 โน้ตใต้งานย่อย (`psNoteOf`, `.fc-snt`) · โน้ตที่มีงานย่อยกว้าง 2 ช่องบนจอ ≥1000px (`.has-subs`)
