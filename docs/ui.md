# Shared UI — tab bar settings

Tab bar order/hide/rename.

- New tabs missing from a saved order are inserted after their default left neighbour (5 Dec, for `training`).
- Tab bar settings (5 Nov, Dech: "ให้มี setting ปรับหัวข้อตรงนี้"): gear `.tabset-btn` in `.topbar-r` (all widths) → `tabsDlg()` modal: reorder
  (drag ⋮⋮ / ↑↓), show/hide (Main can't be hidden), rename (empty = default; also renames `tabMeta[k].title`), คืนค่าเดิม. localStorage
  `khum_tabs_v1` {order,hide,names,ts}; `tabsApply()` reorders the `.tabs` DOM on load (before `restoreLastTab`, which skips hidden tabs);
  synced as key `ui__tabs` (`nxPutKey` on save, `tabsPull` 4.5 s after load, newer ts wins). Test: scratchpad test_tabs.py.

### Home-screen app (PWA) — 8 Dec 2026
- `manifest.json` (standalone, start_url ./, theme #111) + `img/app/icon-{180,192,512}.png` + maskable 512; iOS meta: apple-touch-icon 180 PNG, apple-mobile-web-app-capable, status bar default, title "KHUMTONE"; viewport-fit=cover (bottom tab bar already pads env(safe-area-inset-bottom)).
- Install on iPhone: open https://padubgdech.github.io/WORK/ in **Safari** → Share → Add to Home Screen. A home-screen app has its own storage → LINE login once more inside it (LIFF login redirect). Native App Store app (Capacitor + HealthKit) not done — would need Apple Developer account.

## Mobile bottom bar — layout A (8 Dec 2026, canvas page "มือถือ · แถบแท็บด้านล่าง", mockup TB1)
- Below 760px the bar shows the **first 4 visible tabs** (in the ตั้งค่าแถบเมนู order) plus **"เพิ่มเติม"**. The ones beyond the first 4 get class `.tab.mx` (hidden on mobile only) and appear in the `#tb-sheet` slide-up grid (`#tb-bd` backdrop). If ≤5 tabs are visible, all show and there's no "เพิ่มเติม".
- Choose the 4: reorder in tab settings ("จัดแถบล่าง" in the sheet opens `tabsDlg`).
- Line icons `TAB_ML` + `tabMl(k,size,cls)` injected as `svg.tab-ml` (mobile only; desktop keeps the original icons). Short Thai labels `TAB_TH` → `data-sh`, rendered via `::after` (the text node gets font-size 0 on mobile); a custom tab name overrides it.
- Functions: `tabsMobInit` (called at end of `tabsApply`), `tabsMob` (assign mx / more highlight; called at end of `goTab`), `tabsMore(on)`, `tabsMoreFill`, `tabsMoreGo(k)`. The "เพิ่มเติม" button turns purple when the active tab is inside the sheet. `body.tbm-open` hides `#rudy-fab`.

## Minimal line icons across the whole site (8 Dec 2026)
- `EM_SVG` (emoji → SVG path; `@x` = alias to another key, `@WO:key` = reuse `WO_IC`) + `EM_DOT` (🔴🟡🟢🔵 → coloured dot). Trip's `TP_SVG` keys are reused automatically.
- `emStart` runs `emFix(document.body)` once, then a MutationObserver (`emQueue`, batched per animation frame) converts any emoji text node that code puts on the page into `<svg class="em-i">` (1.05em, currentColor). So new code can keep writing emoji in strings — they render as line icons. Emoji not in the table are left as-is.
- Skipped (`EM_SKIP`): `#page-workout`, `#page-training`, `#wo` (Health Insight/Workout have their own icons), anything inside `[contenteditable="true"]` or `.note-view-body` (text Dech types), `input/textarea/select/option`, `.em-keep`.
- Desktop top tab bar now uses the same line icons as the mobile bar (`.tab-ml`, 15px, `order:-1`); the old filled icons stay in the DOM (hidden) because tab settings copy them.
- To add an icon: add `'emoji':'<path …/>'` to `EM_SVG`.

## Fast phone start (8 Dec 2026)
- `sw.js` (service worker, registered at the end of index.html on https/localhost):
  - index.html is served **from cache instantly**, and the newest copy is fetched in the background. If it differs, the page gets `sw-updated` → black pill "มีเวอร์ชันใหม่ · แตะเพื่อโหลด" (`#sw-upd`) at the top. So after a push, the first open shows the old version plus that pill.
  - Same-origin images/json and Google Fonts are cache-first (`khum-rt-v1`). GAS/Notion/LINE requests are not touched.
  - To force-clear: bump `CACHE` / `RT` names in sw.js.
- Main data cache: `loadMainData` saves the last `getMainData` reply to localStorage `khum_main_v1` ({date,ts,d}). On open, if it's today's and <12h old, `mdApply(d,true)` renders it immediately; the live reply then re-renders. (Notes sync only runs on the live reply.)
- Google Fonts CSS loads non-blocking (`media="print" onload`), plus preconnect.

## Layout test 8 Dec 2026 (Playwright, 390px + 1440px, all 10 tabs, mocked GAS)
- No JS errors, no horizontal overflow on any tab.
- Fixed: mobile `.page` padding-bottom 84px (R button no longer covers the last card), task-card buttons min 32px tall, Journal reminder checkboxes 26px.
- Still small: the "วัน" date button on task cards (inline style, 21px), Health Insight chart toggles (30×20) and drag handles.

## 8 Dec 2026 — phone polish + automated test
- **Rudy on phone:** floating `#rudy-fab` hidden below 760px; round black "R" button `.rc-hdr` in the top bar + "คุยกับ Rudy" item at the end of the "เพิ่มเติม" sheet. Desktop keeps the floating pill.
- **Swipe task cards (Main, phone):** `swStart/swMove/swEnd` (document touch listeners, passive). Right >30% width → clicks the card's `.act-done`; left >30% → clicks `.act-move` (date dialog). Ignored inside inputs/contenteditable/subtasks. `.tc.sw-r/.sw-l/.sw-go` show the green "เสร็จ ✓" / amber "เลื่อนวัน" label. `#page-main .tc{touch-action:pan-y}`.
- **Offline bar:** `netUpd()` → `#net-bar` pill at top "ออฟไลน์ · รอส่ง N รายการ — จะส่งเมื่อมีเน็ต" (N from `khum_pending_v1`); on `online` → toast + `pqFlush`. `#pq-pill` moved above the bottom bar on phone.
- **Health Insight toolbar (phone):** `.wo-acts` grid — row 1: ↻ icon + 7/30/90 segment full width; row 2: two equal buttons "วิ่ง/เดิน/ปั่น" and "สุขภาพวันนี้" (`.wo-hx2` hides the word บันทึก on phone, `.wo-hx` hides "อัปเดต").
- **Smoke test:** `python3 tests/smoke.py` (mock GAS) — script syntax, every tab at 390 + 1440px (JS errors, horizontal overflow, page shows), bottom bar/more sheet/Rudy button/swipe/offline. Screenshots in `tests/out/` (git-ignored).
  - Runs automatically before every `git push` (`.githooks/pre-push`, enabled by `git config core.hooksPath .githooks` in the clone), and on GitHub Actions (`.github/workflows/smoke.yml`, screenshots uploaded as an artifact). GitHub Pages still deploys from the branch, so the Action reports but doesn't block.
- **8 Dec 2026 (later): sw.js switched to network-first** for the page (`khum-v2`): always fetches the newest index.html, falls back to the cached copy if the network takes >3.5 s or is offline. Reason: cache-first + GitHub Pages' CDN cache (≈10 min) meant Dech kept seeing old versions after a push. The "มีเวอร์ชันใหม่" pill is now unused (no more `sw-updated` messages). Only `/`, `/index.html` navigations are handled (other in-scope navigations go to the network).
- **8 Dec 2026 night — LINE-style bottom bar (phone):** the bar is a floating capsule (12px from the sides, 10px above the safe area, radius 34px, translucent white + blur, shadow); the active tab gets an inner capsule background instead of the purple icon pill. On the Workout page (`body.pg-training`) it switches to a dark translucent capsule. Body bottom padding 92px; "เพิ่มเติม" sheet and `#pq-pill` sit above it. CSS block "แถบล่างแบบ LINE" (overrides the earlier mobile `.tabs` rules with !important).
- 8 Dec night: home-screen app icon = KHUM TONE wordmark (Dech's Logo_KHUM_TONE_Final_REC-01) centred on white, 84% width (maskable 66%). Files `img/app/icon-{180,192,512}.png`, `icon-512-maskable.png`, referenced with `?v=2` to bust caches. iOS keeps the old icon until the shortcut is removed and re-added.

## แถบล่างตอนเลื่อนขึ้น (คอม) — แบบ D (13 ธ.ค. 2026, canvas หน้า "แถบเมนูล่างตอนเลื่อนขึ้น" DK4)
- `#sbar` (nav ลอยกลางล่าง) แสดงเฉพาะจอ >760px (มือถือมีแถบล่างของตัวเองอยู่แล้ว)
  - โผล่เมื่อเลื่อนขึ้น (เลื่อนเกิน 6px) และหน้าเลื่อนลงมาเกิน 260px · ซ่อนเมื่อเลื่อนลง หรือกลับใกล้บนสุด · `sbScroll` (rAF)
- ซ้าย: แท็บที่ไม่ได้ซ่อน 6 แท็บแรกตามลำดับในตั้งค่าแถบเมนู (ไอคอน `tabMl`, ชื่อเป็น tooltip) · แท็บที่เหลืออยู่ในปุ่ม ⋯ → popup `#sb-mp`
- กลาง: สารบัญหน้า `SB_SEC[tab]` = [selector, ชื่อ, ข้อความที่ต้องอยู่ใน 40 ตัวอักษรแรก] — ตอนนี้มีหน้า workout (Health Insight) · training · trip · personal
  - `sbFindSecs` หา element ที่มองเห็นได้แล้วเรียงตามตำแหน่ง · ต้องมีอย่างน้อย 2 หัวข้อจึงจะแสดง
  - `sbActive` ไฮไลต์หัวข้อสุดท้ายที่ผ่านเส้น 35% ของจอ (ถ้าเลื่อนถึงท้ายหน้าเลือกหัวข้อสุดท้าย) · `sbJump(i)` เลื่อนแบบ smooth ไปที่หัวข้อ − 84px
- ขวา: ขึ้นบนสุด (`sbTop`) + เพิ่มงาน (`openAdd`)
- พื้นหลัง: กระจกใส `rgba(255,255,255,.28)` + blur 22px saturate 1.9 สีจึงเปลี่ยนตามสิ่งที่อยู่ด้านหลัง
  - `sbTone()` ตรวจสีพื้นหลังจริงใต้แถบ (`elementFromPoint` แล้วไล่หา background ที่ทึบ) ถ้าเข้ม (luminance <0.45) ใส่ class `.dk` = กระจกดำ ตัวอักษรขาว เช่นหน้า Workout ธีมดำ
- เพิ่มสารบัญให้หน้าใหม่: เพิ่ม entry ใน `SB_SEC`
- smoke: `scroll-up bottom bar`
- **13 ธ.ค. บ่าย (Dech: "ให้ขึ้นตลอดแต่สามารถกดซ่อนได้"):** แถบขึ้นตลอดบนคอม (ไม่ซ่อนตามการเลื่อนแล้ว)
  - ปุ่ม ⌄ `.sb-hide` → `sbSetHidden(true)` → เหลือปุ่มเล็ก "เมนู" `#sb-pill` ไว้เปิดกลับ · จำค่าไว้ใน localStorage `sb_hide`
  - ตอนแถบเปิดอยู่ body มี class `sb-on` → `.page` เว้นด้านล่าง 96px ไม่ให้แถบบังการ์ดสุดท้าย
  - `goTab` ถูกห่อให้สร้างแถบใหม่หลังเปลี่ยนแท็บ (250ms และอีกครั้งที่ 1.5s ถ้าหัวข้อยังไม่มา)
  - smoke: `bottom bar (always on + hide)`
