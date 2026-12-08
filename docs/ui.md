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
