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
