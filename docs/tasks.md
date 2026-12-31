# Tasks tab & task cards

Task rename, Tasks column headers, Tasks views.

- Rename tasks (29 Nov "กดแก้ไขชื่อหัวข้อใหญ่ได้"): tap the title on `tcCard`/`tcCard2` (`.tc-ren[data-renid]`, ✏️ hint) or ✏️ `.nd-c-ren` on Tasks-board
  cards → `taskRename(id,el)` inline input (Enter/blur = save, Esc = cancel) → updates all task arrays + other cards → `apiS editTask {id, name:
  encodeURIComponent(name), priority}` (existing GAS editTask in รหัส.gs decodes name again and defaults priority to Medium, so always send priority).
- Tasks column headers (7 Nov, Dech chose canvas page "Tasks · หัวคอลัมน์" แบบ A): `header.tcol-hd.p-high|p-med|p-low` (white, 4px top border
  `--main`, icon tile `.tcol-ic`, EN `.tcol-en` + Thai `.tcol-th` ด่วน/ปานกลาง/ไม่รีบ, big count `#nd-count-<k>`, 40px + button `.tcol-add-btn`,
  share bar `#nd-bar-<k>` + `#nd-sub-<k>` "ไม่มีวันที่ n · มีวันที่ m" + `#nd-pct-<k>` % of all Tasks-page tasks) filled in
  `renderNDColumnsFromCache` (`_ndCnt`). Old `.tcol-band*` CSS is unused. Test: test_thdr.py (seeds `khum_sess_v1` because LIFF_ID is set).
- Tasks views (7 Nov, Dech: canvas "Tasks · มุมมองแบบอื่น" — all 4): bar `#tv-barw` (`tvBarHtml`: switcher บอร์ด/รายการ/ตามเวลา/การ์ด/โฟกัส +
  search `#tv-q` → `_tvQ`, also filters the board via `tvMatch`) above `#tv-board` (old grid3) and `#tv-alt` (`tvRender`, called at the end of
  `renderNDColumnsFromCache`; view in localStorage `khum_tv_view`). Same task set as the board (`tvTasks` = noDateTasks ∩ ndShouldShow).
  List `tvListHtml` (groups foldable `khum_tv_fold`, row actions `tvActs`: ✓ / 📌 / 📅 / 2-tap 🗑) · Time `tvTimeHtml` (rows priority × buckets
  `tvBucket`: none / 1–7 d / 8–30 d / >30 d; pointer drag on ⠿ `.tv-tkh` → `editTask priority` and/or `doAssign` date tomorrow/+8/+31; can't drop
  back to "none") · Cards `tvCardHtml` (CSS columns, filter chips `_tvCardF`) · Focus `tvFocusHtml` (3 picks/day localStorage `khum_focus_v1`
  {d,ids,done,ts}, synced key `ui__focus`; pool = overdue + today + Tasks list; ✨ auto-pick). Title click → `tvOpen` (tcCard in a modal).
  `#tv-board[hidden]` needs `display:none!important` (grid3 CSS). Test: test_tv.py.
- 10 Dec: ปุ่ม **Drop** บนการ์ดงาน (ข้าง เลื่อน) → `doDrop(id)` เอาวันที่ออก งานย้ายไป noDateTasks (หน้า Tasks ไม่กำหนดวัน) · `apiS({action:'dropTaskDate',id})` → GAS `dropTaskDate_` (dashboard-extra.gs) ล้าง Action Date + End Date ใน Notion.

## เพิ่มงานย่อยหลายงานในครั้งเดียว (31 ธ.ค. 2026)
- `addSubtask(tid)` modal เป็น textarea: 1 บรรทัด = 1 งานย่อย · ตัด "-", "•", "1.", "[ ]" นำหน้า + บรรทัดว่าง (`subtaskLines`) · ปุ่มนับ "+ เพิ่ม n งานย่อย" · Enter = ขึ้นบรรทัด, ⌘/Ctrl+Enter = เพิ่ม
- หลายรายการ: แสดงในการ์ดทันที (id `tmp_`) แล้วดันเข้าคิว `khum_pending_v1` ทั้งชุด → `pqFlush` ส่งทีละอันตามลำดับ (ลำดับใน Notion = ที่พิมพ์) · รอคิวว่างแล้ว `fetchSubtasks` ใหม่
- smoke: `add many subtasks at once`
