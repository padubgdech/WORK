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
