# KHUMTONE WORK — dashboard (LINE LIFF)

Personal task dashboard for Dech (KHUMTONE). Thai UI. Read this before changing anything.

## Where things live
- **Frontend:** `index.html` (single file) → GitHub Pages `https://padubgdech.github.io/WORK/`. Push to `main` = deploy (1–2 min).
- **Backend:** Google Apps Script project **"LINE"** in padungdech.w@gmail.com
  (`https://script.google.com/home/projects/1Zo3gE2KB_EJj9gnEuxZ4tJS9j1piswQyI-pQYUOaJ_7FUd7LbZh8YyLe/edit`).
  It is also the Rudy LINE bot (webhook in `doPost`, triggers `processMessage` every minute, `morningRoutine`, `eveningReview`).
- **Dashboard deployment:** the one whose URL contains `AKfycbzUocf5...FrnjvFc4eHA` (same as `GAS` in index.html).
  When deploying: Manage deployments → pick THAT deployment → pencil → Version: New version. Never "New deployment" (URL would change).
  The RUDY LINE channel's webhook ALSO points to this deployment (checked 12 Dec 2026 in LINE Developers → RUDY → Messaging API), so `doPost`
  changes go live with it. Other active deployments (versions 183–188, 19, 20, 64) are old — don't touch.
- **Data:** Notion database (Tasks), properties: Task (title), Priority, Status, Action Date, End Date, Note, Repeat (select Daily/Weekly/Monthly), Pinned (checkbox).
- `gas/*.gs` in this repo = copies of the files added to the GAS project (keep in sync).

## Docs per tab — read ONLY the one(s) for the task
Detailed notes live in `docs/`. Dech usually does NOT name the tab — infer it from his words/screenshot (Thai keywords below, or the
active tab in a screenshot), open only that doc, and ask only if it's genuinely unclear. Thai cues: ปักหมุด/โน้ตหน้าแรก/to-do → main ·
โน้ต/หน้า/page/ตาราง → note · ทริป/แผนที่/ที่พัก/ค่าใช้จ่ายเดินทาง → trip · ปฏิทิน/นัด → calendar · งาน/การ์ดงาน/บอร์ด → tasks ·
ออกกำลัง/วิ่ง/ก้าว/นาฬิกา/Fitbit/Health Insight → workout · แชต Rudy → rudy-chat · แจ้งเตือน/เตือน/ปลุก/กระดิ่ง → notify · ประวัติชีวิต/personal/บทชีวิต → personal · ทบทวน/สรุป/history/ประวัติงาน → review · ล็อกอิน/รหัส → auth.
| Area | Doc | Code prefix in index.html |
|---|---|---|
| GAS actions in the LINE project (getMainData, notes sync, upload, repeat/pin, deployments v196–198) | `docs/backend.md` | — |
| Main tab: pinned band, task notes, quick notes, to-do, drag, resize | `docs/main.md` | `pin*` |
| Note tab (Notion-style) + sync | `docs/note.md` | `nx*` |
| Trip tab | `docs/trip.md` | `tp*` |
| Calendar tab | `docs/calendar.md` | `cv*`, `cal*` |
| Tasks tab + task cards (rename, headers, views) | `docs/tasks.md` | `tv*`, `nd*`, `tc*` |
| Health Insight tab (`workout`) + Workout tab (`training`) + Fitbit/iPhone (separate GAS project "KHUMTONE Health") | `docs/workout.md` | `wo*`, `hs*` (GAS) |
| Rudy chat panel | `docs/rudy-chat.md` | `rc*` |
| Notifications: bell, LINE reminders, iPhone alarms (rudy-notify.gs) | `docs/notify.md` | `ntf*` |
| Personal tab (MY LIFE ARCHIVE: life chapters, durations, awards) | `docs/personal.md` | `ps*` |
| ทบทวน tab (key `summary`; History merged in 13 Dec): bento stats, sleep×tasks, Rudy summary, done-task history | `docs/review.md` | `rv*` |
| Tab bar settings | `docs/ui.md` | `tabs*` |
| LINE login, auth guard, secrets | `docs/auth-security.md` | `auth*` |
When adding a feature: write its notes in that tab's doc (not here). Add a row above only for a new tab/area.
Shared frontend core (all tabs): JSONP `api()` reads, `apiS()` write queue, `nxPutKey`/`nxGetKeys` key→text sync store (note-html Sheet, 49k/key, newer ts wins),
`showModal`/`closeModal`, `shrinkImage` + `uploadImagePost` (Drive lh3), session `khum_sess_v1` (LINE login enforced — tests must seed it).

## Pending
1. Security: rotate the old LINE/Notion/Gemini tokens (still in GAS version history) — details in `docs/auth-security.md`. Emergency unlock: run `authDisable`.
2. Separate HR/employee app: profile "แก้ไขข้อมูล" opens the first-login modal (only "ออกจากระบบ", no ✕, save button stuck on "กำลังบันทึก..."). Location of that code unknown — ask Dech.
3. Workout phase 2: Rudy LINE workout reminders — partly done 2 Jan 2027 via timeline/routine reminders (`tl` type in rudy-notify.gs, see docs/notify.md). Fitbit Air last synced to Google 24 Nov 2026 (Dech must sync the app); iPhone Shortcut set-up is on Dech's side.

## Working notes (learned the hard way)
- Dech's machine is a **Mac**: in the Apps Script editor use `cmd+…` (cmd+a, cmd+z, cmd+f, cmd+s). Ctrl shortcuts get typed as text.
- Typing into the Monaco editor: write code with **no leading indentation** and **no `/* */` block comments** (auto-indent/doc-comment completion corrupt it). Keys like `Page_Down` may get typed literally — scroll with the mouse or jump with cmd+f instead.
- Always screenshot after creating a file/clicking a menu before select-all+delete — once the "new file" menu hadn't opened and cmd+a wiped `รหัส.gs` (undone before save).
- GAS project has a 200-version limit; old versions were pruned on 22 Oct 2026. Deleting versions = user does it (permanent delete).
- Easiest way to put a whole GAS file into the editor: push `gas/*.gs` to GitHub, then in the editor tab `await fetch('https://raw.githubusercontent.com/padubgdech/WORK/<commit>/gas/<file>')` and `pushEditOperations` it into the model (works, CORS ok).
- Easiest way to put code into the editor: Claude in Chrome `javascript_tool` → `monaco.editor.getModels()` (uri `file_N.js`) → `model.pushEditOperations(...)`, then cmd+s. No typing/indent problems. Reading code back through the tool gets blocked ("Cookie/query string data") — return booleans/line numbers instead.
- OAuth consent opens in a popup Claude can't control → ask Dech to click Allow.
- **Before every push run `python3 tests/smoke.py`** (also enforced by `.githooks/pre-push` — run `git config core.hooksPath .githooks` in a fresh clone). Add checks there for new features.
- Frontend tests: headless Playwright with a mocked GAS (`script.google.com` route returning JSONP). Check phone width 390px (single column + bottom tab bar below 760px).
- Frontend architecture: JSONP `api()` for reads; `apiS()` = write queue with retry (localStorage `khum_pending_v1`); note sync; subtasks auto-load queue; `loadMainData()` (flag `USE_MAIN_DATA`).
