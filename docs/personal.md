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
