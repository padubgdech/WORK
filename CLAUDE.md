# KHUMTONE WORK — dashboard (LINE LIFF)

Personal task dashboard for Dech (KHUMTONE). Thai UI. Read this before changing anything.

## Where things live
- **Frontend:** `index.html` (single file) → GitHub Pages `https://padubgdech.github.io/WORK/`. Push to `main` = deploy (1–2 min).
- **Backend:** Google Apps Script project **"LINE"** in padungdech.w@gmail.com
  (`https://script.google.com/home/projects/1Zo3gE2KB_EJj9gnEuxZ4tJS9j1piswQyI-pQYUOaJ_7FUd7LbZh8YyLe/edit`).
  It is also the Rudy LINE bot (webhook in `doPost`, triggers `processMessage` every minute, `morningRoutine`, `eveningReview`).
- **Dashboard deployment:** the one whose URL contains `AKfycbzUocf5...FrnjvFc4eHA` (same as `GAS` in index.html).
  When deploying: Manage deployments → pick THAT deployment → pencil → Version: New version. Never "New deployment" (URL would change).
  Other active deployments (versions 183–188, 19, 20, 64) belong to the LINE bot — don't touch.
- **Data:** Notion database (Tasks), properties: Task (title), Priority, Status, Action Date, End Date, Note, Repeat (select Daily/Weekly/Monthly), Pinned (checkbox).
- `gas/*.gs` in this repo = copies of the files added to the GAS project (keep in sync).

## GAS files added by Claude (already installed)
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
- Note tab (`renderNotes`, localStorage `rudy_notes`): cards + detail panel restyled to Apple frosted single colour (design "การ์ด 5" on the canvas,
  29 Oct). Per-note colour picker removed from the panel (n.color still stored, just unused). Selected card = blue ring (`.note-card.sel`).
  Rich text (30 Oct): `#nd-body` is a contenteditable + `noteToolbar()` (B I U S H, lists, 6 colours, ไฮไลต์, Tx). Saves `n.html`
  (via `noteSanitize` allow-list: b/i/u/s/br/div/p/ul/ol/li/span/h3, only color/background/bold styles) + plain `n.body`.
  Old notes without `html` render body with `\n`→`<br>` (`noteHtmlOf`).
  Inline editing (30 Oct, Dech: "แก้ใน NOTE ได้เลย แสดงแบบเต็ม"): no side panel any more — every card shows the full note and is
  editable in place (title `#nttl-<id>`, body `#nbody-<id>`, toolbar only on the focused card). Autosave 600 ms after typing +
  on blur/tab hide/unload (`noteAutoSave`/`noteFlush`). Delete = trash icon in card header. `renderNotes(focusId)`.
  Compact cards (30 Oct): smaller padding/fonts/toolbar. Resizable (31 Oct): `.note-grid` is flex-wrap; each card width = `n.w`
  (default 240) and optional fixed height `n.h` (body scrolls). Drag `.note-grip` (bottom-right) / arrow keys → `noteSaveSize`
  autosaves; double-click grip = reset. Phone: width forced 100%, only height resizes.
- Note tab REBUILT as Notion-style (5 Nov, Dech chose mockup "แบบ 1" on the canvas page "Note แบบ Notion", NT1-Sidebar): `#nx`, all code
  prefixed `nx` (`nxRender`; `renderNotes()` now just calls it; old card functions kept as `renderNotesOld`, unused). Sidebar = sections
  (localStorage `rudy_nb_sec_v1`, seeded ทั่วไป `s_general` / KHUMTONE / STILL FOREST / PETZATO; ⋯ menu = rename, colour, 2-tap delete →
  pages move to ทั่วไป) with page tree (subpages via `parent`, max depth 5) + search. Pages ARE `rudy_notes` entries (+ `sec`, `parent`,
  `cover`, `font`), so Main quick notes and Rudy-chat notes show up under ทั่วไป. Page: cover colour, section icon, breadcrumb, sticky
  toolbar (font IBM Plex/Sarabun/Noto Serif Thai/Mitr per page, move section, B I U S, 6 text colours, highlight, Tx, + ตาราง, + เช็กลิสต์,
  2-tap ลบหน้า incl. subpages), title + body contenteditable, autosave 700 ms (`nxFlush`, `nxSanitize` allows tables/todo/nx-link).
  Slash menu (`nxSlashCheck`, `NX_BLOCKS`: table, todo, h2, h3, ul, ol, quote, hr, page) filtered by typed text, ↑↓ Enter Esc.
  Tables: floating `#nx-ttools` (+row/+col/del row/del col/del table) under the table; Tab moves cells (adds a row at the end).
  Resize (5 Nov): drag a cell's right edge = column width, bottom edge = row height (`nxEdge`, pointer events, 6px / 12px touch) →
  inline width+min-width / height px on cells (kept by `nxSanitize`). Header colour: `NX_HEAD` swatches in `#nx-ttools` → `nxTable('head',c)`.
  Todo = `ul.nx-todo > li[data-done]`, click the box to toggle. Subpage = `a.nx-link[data-page]` (text refreshed to the page title on render).
  Full-page (5 Nov, "ให้เต็มหน้า คล้ายแบบ 1"): `goTab` toggles `body.nx-full` → hides `#phdr`, no padding/border, `.nx` = 100vh − 60px.
  Format bar `#nx-tb` = floating dark bubble above a text selection on desktop (`nxBubble` on selectionchange), sticky row while
  typing on phone (+ ตาราง / + เช็กลิสต์ there). Page options moved to ⋯ (`nxOpts` → `#nx-opts`: font, section, cover, delete).
  New pages get cover `NX_COVERS[1]`. Phone: list view ↔ page view (`_nxMob`, back button). Test: scratchpad test_nx.py.
  More (5 Nov "ทำฟังชันต่อ"): markdown shortcuts at line start (`nxMdCheck`: # ## - * 1. [] > ---) · slash menu icons/groups (`NX_IC`, `g`)
  · status pills `span.nx-tag[data-c=y|g|b|r|p|n]` (`/สถานะ`, click → `#nx-tagpop` text/colour/presets/delete) · page icon `n.icon`
  (`NX_ICONS`, ⋯ menu) · favourites `n.fav` (☆ in the crumb row, "หน้าโปรด" list in sidebar) · fold children `n.fold` (`nxFold`) ·
  drag & drop rows `.nx-pgrow` (desktop HTML5 DnD: before/after a page = same parent, onto a section row = move to its root; order `n.ord`,
  `nxSortKids`) · trash localStorage `rudy_nb_trash_v1` [{note,at}] 30 days (`nxTrashAdd/nxRestore/nxPurge`, view `_nxView='trash'`;
  Main quick-note deletes go there too). Test: scratchpad test_nx3.py.
  Media/links/tasks (5 Nov): images `/รูป`, paste or drop → `nxUploadImage` (shrinkImage 1600 + existing `uploadImagePost` → Drive
  lh3 url; fallback data URL) → `img.nx-img` (sanitizer allows only lh3/drive or data:image src; dblclick halves width). Web links
  `a.nx-ext` (`nxLinkAsk` / bubble 🔗 / pasted URL; click → `#nx-linkpop` open/edit/remove). Checklist line → `#nx-todotool`
  "＋ ส่งเป็นงานใน Tasks" → `api addTask` (note "จาก Note: <page>") + `li[data-task]`. Reorder without drag: ⋯ ↑↓ for pages
  (`nxMovePage`) and sections (`nxSecMove`). Backup JSON download (`nxBackup`) / import-merge (`nxRestoreFile`, newer updatedAt wins).
  Test: scratchpad test_nx4.py.
  Cover/icon images (5 Nov "ให้สามารถเพื่มรูปได้"): cover hover buttons `.nx-cov-acts` (top-right) → `nxPickCover` (1800px → Drive) →
  `n.coverImg` + `n.coverPos` (0–100 %, "↕ จัดตำแหน่ง" = drag `#nx-cover.repos`); icon is a button → `#nx-iconpop` (upload `n.iconImg`
  256px, emoji `n.icon`, Aa = section initials). Phone format bar shows only while title/body focused (`.nx-tb.mob-on`). Test: test_nx5.py.
  SYNC (5 Nov): no new GAS — reuses note-html-sync `saveNoteHtml`/`getNoteHtml` as a key→text store (49k/key, newer ts wins).
  Keys: `nx__idx` = {pages:{id:ts}, dead:{id:ts} (60 d), secs, secsTs}, `nx_<pageId>` = page JSON (data: images stripped).
  `nxSync()`: read idx → merge with local (`rudy_nb_synced` = ids known at last sync → missing locally = deleted → dead) → push newer
  local pages → pull newer remote pages (skip the page being typed) → kill dead ones (into local trash) → write merged idx.
  `notesSave`/`nxSecsSave` are wrapped to call `nxSyncSoon(4s)`; also on load (+3.5 s), Note tab open, tab visible. Section seeding
  writes localStorage directly so a fresh device never overrides real sections (`rudy_nb_sec_ts`). Status button `#nx-sync` in the
  sidebar footer (click = sync now). Old GAS without noteHtml flag → `_nxSync.off`. Test: scratchpad test_sync.py (2 devices).
  Block drag (5 Nov): hover a top-level block in `#nx-body` → `#nx-grip` ⋮⋮ (desktop) → drag → `#nx-dropline`; `nxNormalizeTop` wraps loose
  text runs into divs first. Main quick notes: section `<select>` (`pinQnSec`). Rudy chat note search: AI type `find` (prompt rule) or
  chip `🔎 ค้น Note` (mode `find`, no AI) → `rcFindNotes` (title ×3, body ×1) → history item `{found:{q,total,items}}` → `rcOpenNote`. Test: test_nx6.py.
  Side peek (5 Nov, from Dech's Notion screenshot): clicking a subpage link/list item → `nxPeekOpen` (≥1100px; else full open) →
  `.nx-split`: left = parent read-only `nxStaticHtml` (`_nxPeek` = parent id), right = normal editor for the subpage + bar » (`nxPeekClose`)
  / ⤢ (`nxOpen` full). `nxOpen`/`nxBack` clear `_nxPeek`. Link/list/sidebar icons: `nxPgIcon` (emoji or `iconImg`) / `nxPgIcon2` (+doc icon);
  `a.nx-link` innerHTML rebuilt on render, sanitizer flattens it to text. Hover card `#nx-hover` (350 ms). Test: test_nx7.py.
  Image paste (5 Nov "control v วางรูป"): `nxClipImages(clipboardData)` (items kind=file, then files) used by `nxPaste` and `pinNotePaste`
  (pin task notes, quick notes, task-card `nta-` editor) → `pinPasteImage` (shrink 1280 → Drive → <img>, dispatches input → autosave).
  `noteSanitize` now keeps IMG with lh3/drive/data:image src. Copy/paste of an lh3 <img> between notes works via text/html. Test: test_paste.py.
  Drag fix (5 Nov "ทำไมการลากวาง page เป็นการ copy"): sidebar row drags use type `application/x-nx-page` (not text/plain); `#nx-body`
  ondragover/ondrop refuse page drags (`nxIsPageDrag`) so the browser never inserts a copy; `a.nx-link`/`a.nx-sublink` draggable=false
  and `nxBodyDragStart` blocks dragging links/tags inside the body. Test: test_dragcopy.py.
  Quick-note title (5 Nov "พิมเปลี่ยนชื่อ note ได้"): header "📝 NOTE" → input `.pin-qn-ttl#pqt-<id>` (= `n.title`, same as the Note-tab page
  title; autosave 700 ms/blur, Enter → body). Colour dots moved to the footer row `.pin-qn-ft` (next to หัวข้อ). Test: test_qnt.py.
  Delete pages anywhere (5 Nov "กดลบ page ได้"): trash button `.nx-pg-del` on sidebar rows and bottom subpage list (`nxDelBtn`, 2 taps);
  hover bar `#nx-linkbar` over inline subpage links (เปิด / ลบลิงก์ `nxLinkUnlink` / ลบหน้า). `nxDeletePageId(id)` = shared delete (with
  subpages, into trash) and also strips `a.nx-link` pointing at deleted pages from other pages. Test: test_del.py.
  Notion-trip blocks (6 Nov, from Dech's Notion page TAIWAN, "เพิ่มฟีเจอร์ให้ Note"): columns `div.nx-cols[data-n=2|3] > div.nx-column`
  (class is nx-column because `.nx-col` = colour swatch buttons!) · link card `div.nx-card[data-href,data-t,data-p,data-note]` contenteditable=false,
  saved EMPTY, inner (google s2 favicon, title default `nxUrlTitle`, host, price chip) rebuilt by `nxCardFill` on render/paste; click → `#nx-cardpop`
  (`nxCardPop/Save/Del`); pasted URL → chip `#nx-cardoffer` → `nxLinkToCard` · table `data-sum="1"` → live `tfoot` Σ row (`nxSumTable/nxSumAll/nxSumSoon`,
  column summed when >½ of non-empty cells are one number `nxNum`; tfoot is never saved — sanitizer drops TFOOT); toggle = "Σ รวม" in `#nx-ttools`;
  `/ค่าใช้จ่าย` inserts a sum table · timeline `div.nx-tl > .nx-tl-i > .nx-tl-t + .nx-tl-b > .nx-tl-h + .nx-tl-d` (`nxTlKey` Enter: time→title→desc,
  Enter on empty desc = new item prefilled with previous end time `nxTlNext`). Toolbar `#nx-btools` (`nxBlockTools`/`nxBlk`: +col/del col/unwrap,
  +slot/sort by time/del slot/del timeline). Sanitizer keeps only `NX_DIVC` classes on DIVs. Test: scratchpad test_nxblk.py.
  Font size (6 Nov "ปรับขนาดตัวอักษร เล็ก/กลาง/ใหญ่"): 3 buttons ก ก ก `.nx-fsb[data-fs=s|m|l]` in `#nx-tb` → `nxSize(z)` (execCommand fontSize 7 as marker →
  `span.nx-fs-s` 13px / unwrap for medium (16px default) / `span.nx-fs-l` 21px; nested size spans removed); sanitizer keeps those classes; active size
  marked in `nxTbState`. Test: test_fs.py.
  Dashboard blocks (7 Nov, from a Notion "Home Dashboard" image, Dech: "ให้ tab note สามารถทำแบบนี้ได้"): `/กล่องสี` `div.nx-panel[data-c]` (`NX_PANEL`
  peach/mint/lilac/sky/sand/rose/none; editable inside, panel tools in `#nx-btools`: colour dots `nxPanelSet` + เลิกกล่อง `nxPanelUnwrap`) ·
  widgets `div.nx-w[data-w=kb|gal|met][data-j=JSON]` contenteditable=false, saved EMPTY (sanitizer keeps only data-w/data-j, JSON <40k), drawn by
  `nxWFill` on render/paste (read-only `.ro` outside #nx-body): board `nxKbHtml` (cols {id,t,c NX_WCOL} + cards {id,col,t,d,tag,img}; pointer drag ⠿ between
  columns; popups `nxKbCard/nxKbCol/nxKbAddCol`), gallery `nxGalHtml` (items {t,d,tags,img}), metrics `nxMetHtml` (rows {t,v,max,u}, bar = v/max).
  Shared edit popup `#nx-wpop` (`nxWPop` fields text/area/num/select/color/img; images → `uploadImagePost` Drive lh3 only, `nxWImg` filters src).
  `/แม่แบบ Dashboard` (k 'dash') inserts the whole layout + turns on page option "เต็มความกว้าง" (`n.wide` → `.nx-doc.wide` 1240px, `nxSetWide`,
  checkbox in ⋯). Test: test_nxw.py, test_dash.py.
  7 Nov later ("UX UI ไม่เหมือน ให้แนบรูปได้"): widget view-tab header `.nxw-vt` (`NX_WVIEW`), list widget `lst` (`nxLstHtml`: 74×56 thumb + title + sub +
  status chip `NX_WST` plan/doing/done/wait/stop; `nxLstItem/nxLstAdd`) used by the template's ปฏิทินคอนเทนต์; quick images: click the picture area
  (gallery/list) or 📷 `.nxw-cam` (board card) → `nxWImgPick`, or drag an image file onto any `[data-wid]` tile (capture-phase drop handlers) →
  `nxWImgFile` (900px → Drive). Gallery item = div with image button + body button. Panels got a soft circle decoration. Test: test_nxw2.py.
  Item actions (7 Nov "ให้กดลบได้"): hover/focus bar `.nxw-acts` on every tile (`nxWActs`: ↑↓ list/metrics, ‹› gallery, 🗑 2-tap; board card = 📷 + 🗑)
  → `nxWItemAct`; block delete `.nxw-delb` "🗑 ลบบล็อก" (2-tap, `nxWDelBlock`) in the view-tab header; always visible on touch (`hover:none`).
  New items left empty (Esc / click away) are removed (`nxWNewCleanup` → `_nxWP.cancel`, run by `nxWPClose` unless saved/deleted). Metric rows are
  `div.nxmet-w` > button. Test: test_nxw3.py (23 checks).
  Roadmap / checklist for the Note page: `NOTE-CHECKLIST.md` (tick items there when done).
- Trip tab (5 Nov, from a travel-dashboard image Dech sent): tab `trip` between Calendar and Tasks → `#page-trip > #tp`, `renderTrip()`,
  all code prefixed `tp`. Data localStorage `rudy_trips_v1` {trips:[{id,name,start,end,transport,calAdded,stops:[{id,name,country,date,
  days,places,desc,icon,color,lat,lng}],exp:[{id,cat,who,amt,note,at}],pack:[{id,t,done}]}],cur,ts}; synced whole as key `trip__all`
  via `nxPutKey`/`nxGetKeys` (newer ts wins; `tpPush` 3 s after a change, `tpPull` on render ≥15 s apart).
  Layout 3 columns (≤1180: map below, ≤760: timeline → map → left cards): left = ทริปถัดไป (countdown/day n of N, duration,
  transport picker, start/middle/end route) + ค่าใช้จ่าย (total, category chips `TP_CATS` filter with sums, sort, add form, delete) +
  ของที่ต้องเตรียม (checklist, comma-separated add); middle = "คุณมีอีก N ที่ที่จะไป" stop cards (`TP_SOFT` colours, icon, range,
  country, desc, places/days) → click = `tpStopDlg` (Nominatim place search → lat/lng, date, days, places, desc, icon, 2-tap delete);
  right = Leaflet 1.9.4 (unpkg, lazy) + OSM tiles, numbered markers, red route via OSRM demo server for car/bus (sessionStorage cache),
  dashed straight line otherwise; hover a card highlights its marker. Empty state offers trips from calendar multi-day all-day events
  (`getRangeEvents` next 180 days). "📅 ลงปฏิทิน" → `addAllDayEvent`. `.tp-map` has z-index:0/isolation so Leaflet stays under the
  phone tab bar. Test: scratchpad test_trip.py (mocks leaflet/tiles/nominatim/osrm), test_trip2.py.
  Map v2 (5 Nov "แผนที่ชื่อภาษาไทย + ปุ่มเปลี่ยนเป็นอังกฤษ"): MapLibre GL 4.7.1 (unpkg) + OpenFreeMap vector style `liberty` (free, no
  key). `tpApplyLang` rewrites every symbol layer's text-field to coalesce(name:th|name:en …); toggle `.tp-lang` ไทย/EN on the map,
  saved in localStorage `tp_map_lang` (default th). Markers = `maplibregl.Marker` buttons (`_tpMk`), route = geojson line layer
  `tp-route` (`tpRouteGeo`, OSRM for car/bus, dashed otherwise). No WebGL / style fails (12 s guard or error) → `tpMapDrawLeaflet`
  (old Leaflet + OSM raster, local-language labels). Test: test_trip3.py (swiftshader, mocked style).
  Spots (5 Nov "เพิ่มสถานที่เพื่อปักหมุดในวันนั้นๆ"): `stop.spots=[{id,name,date,lat?,lng?}]` edited in the stop dialog (working copy
  `window._tpSpots`, `tpSpotRender`; search `tpSpotSearch` = Nominatim biased by viewbox ±0.6° around the stop; Enter = name only, no pin;
  date select = stop's days `tpSpotDays`). "กี่สถานที่" input removed: `places = spots.length` (`tpSpotCount` falls back to old `places`).
  Card shows spot chips; map draws small `.tp-mk.sp` pins (`tpSpotPts`, label "1.2 name · วันที่ n (date) — city", click = stop dialog) in both
  MapLibre and Leaflet, included in fitBounds. Test: test_spots.py.
  Suggestions (5 Nov, Dech chose canvas page "Trip · แนะนำที่เที่ยว" แบบ 1+2 + "กดปักหมุดใน map ได้"):
  (1) stop dialog box `#tps-rb` "Rudy แนะนำใน <city>" (`tpRudyBoxHtml`/`tpRudyAsk`/`tpRudyRender`/`tpRudyAdd`): askRudy prompt (English)
  → JSON array [{name,th,type,why,day}], categories `TP_RCATS`, sessionStorage cache `tp_rudy_<city|ctry|cat|days>`; "+ ปักหมุด" geocodes
  `name` with Nominatim (bounded viewbox ±0.8° around `_tpGeo`, then "name, city") → `tpSpotAdd` (no hit = name only). (2) map tools
  `.tp-mtools` (`tpMapTools(el,eng)` called in both engines; engine adapter `_tpE` = `tpEngML`/`tpEngLF`: addMk/rm/center/zoom/fly/fit/onClick):
  "✨ ที่น่าสนใจ" (`tpSugToggle`/`tpSugLoad`; cats `TP_SUG_CATS`: see = Wikipedia geosearch th (+en if <8) 10 km, food/cafe/view = Overpass
  `overpass-api.de` POST; cache sessionStorage `tp_sug_*`; dashed `.tp-mk.sug` markers, map fits them clear of the panel) and "📍 ปักเอง"
  (`tpPinToggle`, crosshair, click → `tpPinAt` temp marker + Nominatim reverse for the name). Panel `#tp-mpan` (`tpPan`, events don't reach
  the map): list → item (image, Wikipedia link, stop select = nearest stop or "＋ เมืองใหม่" → opens stop dialog with coords, day buttons
  `tpPanDays`) → `tpPanSave` adds the spot WITHOUT redrawing the map (re-renders only `.tp-mid`, adds a `.tp-mk.sp` marker). Panel max 58 % of map;
  phone map grows to 540px while the panel is open.
  Expense day (5 Nov "ให้สามารถเลือกวันได้"): `exp[].date` = trip day YYYY-MM-DD | 'pre' (ก่อนเดินทาง) | none; form select `.tp-exf-d` (`tpExpDaySel`,
  default `tpExpDefDay`: last used → today if in trip → 'pre' before the trip; no trip start → date input); row chip select `.tp-ex-d` →
  `tpExpSetDay`; sort "ตามวัน" groups rows with daily subtotals `.tp-ex-g`. Test: test_expday.py.
  Practical pack (5 Nov "เช็คหน้า trip … ปรับเลย"): trip dialog = งบ `t.budget`, currency `t.cur` (`TP_CURS`) + `t.rate` (บาท/หน่วย, "↻ ดึงอัตรา"
  = open.er-api.com/v6/latest/<CUR>; saving re-converts foreign expenses). Expenses: currency select `.tp-exf-c` → `oa`/`oc` kept, `amt` in THB;
  budget bar `tpBudgetHtml` (warn ≥85 %, over = red, per-day allowance during the trip); "ใครจ่ายเท่าไร" `tpSplitHtml` (equal split + settle-up moves);
  tap a row title → `tpExpEdit`. Day plan card `.tp-day` (`tpDayHtml`, `_tpDay`, tabs per trip day + "ไม่ระบุ"): city of the day, Open-Meteo weather
  (`tpWeather`, only ≤15 days ahead), bookings that day, spots sorted by `time` (time input, done checkbox `spot.done`, "นำทาง" = Google Maps dir link),
  "🗺 ดูวันนี้บนแผนที่" dims other days' pins (`tpDayDim`, spot markers carry `data-day`) and fits the day. Bookings card `.tp-book` (`t.book`
  [{id,type TP_BOOK,title,date,time,code,link,note}], `tpBookDlg`, code chip copies). Pack: "＋ ชุดพื้นฐาน" `TP_PACK0`, clear done, progress bar.
  Head: "📋 คัดลอกแผน" → `tpPlanText` (bookings + day-by-day + budget) to clipboard. Stop dialog spot rows got a time input. Test: test_tpx.py.
  5 Nov later: day labels are date-first ("14 พ.ย. · วันที่ 2", tabs = date bold / วันที่ n small). Rail layer "🚇 รถไฟฟ้า" (map tools, localStorage
  `tp_rail`, default on): MapLibre adds `tpr-rail` (dashed grey, class rail) / `tpr-metro(-c)` (class transit or subclass subway/light_rail/
  monorail/tram, coloured by subclass) / `tpr-sta(-c)` (poi class railway, labels via tpApplyLang) from the style's first vector source
  (`tpRailML`); Leaflet = OpenRailwayMap raster overlay (`tpRailLF`). OMT has no line colours, so lines are coloured by type, not by operator line.
  Stop dialog mini map `#tps-mapw` (`tpDlgMap(row?)`, MapLibre if loaded+WebGL else Leaflet): "📍 ปักบนแผนที่" = tap adds a spot (reverse-geocoded
  name); row number button / "📍 ปัก" = tap sets/moves that spot's coords (`tpDlgMapTap`). Closed on save/reopen (`tpDlgMapClose`). Test: test_rail.py.
  Hotel per stop (5 Nov "ใส่ที่พักได้ด้วยแสดงบนแผนที่"): `s.hotel={name,lat?,lng?,addr?}`; dialog field `#tps-h` (`tpHotelHtml`, Nominatim search
  `tpHotelSearch`/`tpHotelPick`, "📍 ปัก" = mini map mode `{hotel:true}`, working copy `window._tpHotel`); 🏨 markers `.tp-mk.ht` (`tpHotelPts`/
  `tpHotelEl`, both engines, in fitBounds); timeline card line `.tp-st-ht`; day plan row `.tp-day-ht` with "กลับที่พัก" Google Maps link;
  main-map panel button "🏨 เป็นที่พัก" (`tpPanSave(true)`); plan text "🏨 พัก … (n วัน)" on the stop's first day. Test: test_hotel.py.
  Real metro lines (5 Nov "ไม่มีรถไฟในตัวเมือง"): vector tiles showed nothing in the city, so `tpMetroGeo` fetches OSM route relations
  subway/light_rail/monorail/tram + stations via Overpass (20 km around each stop, sequential, cache `_tpMetroMem` + sessionStorage `tp_metro_v1_*`)
  with the line's real `colour`; MapLibre layers `tpr-osm-line(-c)`/`tpr-osm-sta(-c)` (`tpMetroML`, click line = toast name), Leaflet group
  `_tpMetroLF` (`tpMetroLF`, tooltips) + faint OpenRailwayMap. Toggle = same 🚇 button. Test: test_metro.py.
  POI layer (6 Nov, canvas "Trip · ที่น่าเที่ยวบนแผนที่" แบบ 1 + icon style A from "Trip · ไอคอนที่น่าเที่ยว"): button "🏛 ที่น่าเที่ยว" REPLACED
  "✨ ที่น่าสนใจ" (tpSug* code kept, unused). Overpass 12 km around each stop (`tpPoiOne`, notable = wikidata; viewpoints/markets by name;
  cache `tp_poi_v1_*`), 6 categories `TP_POI` (view/museum/temple/food/park/shop: label, colour, white line-icon SVG) via `tpPoiCatOf`;
  `tpPoiDraw` draws only in-view POIs as solid circles `.tp-poi` (score-ordered greedy declutter 44px → "+n" badge, click badge group = zoom in;
  top 3 bigger below z13; labels ≥ z13.3; ✓ = already a spot) and redraws on moveend (engine adapters got project/bounds/onMove).
  Chips `#tp-poicats` (top of map, bottom on phone) filter by category. Click → existing panel `tpPan({item})` + nearest metro station
  "🚇 X · เดิน n นาที" (`tpPoiNearSta`, from metro cache) + Wikipedia REST summary image/extract. localStorage `tp_poi` (default on).
  Names: Thai → English → local (also `tpLangExpr` for our layers). Test: test_poi.py.
  Live (6 Nov): overpass-api.de is SLOW (metro ≈50 s, POI ≈57 s) and returns 429 when >2 requests run at once; kumi mirror was slower.
  So: all metro/POI Overpass calls go through one queue `tpOvp` (retry ×3 on 429/504/remark), POI query uses a bbox (±0.08°/±0.09°) not
  `around`, results cached in IndexedDB `khum_trip_cache` 30 days (`tpCacheGet/Set`; empty results never cached). While OSM loads, fast
  Wikipedia geosearch POIs (`tpPoiWiki`, category guessed from the title `tpPoiGuessCat`) show at once; `tpPoiMerge` lets OSM replace them.
  Status pill `.tp-poi-st` in the chips row.
  Booking ↔ expense (6 Nov "ใส่การจองแต่ไม่มีราคา … ให้พิมพ์ราคาห้องพักเอง"): `exp.bk` = booking id (AI save sets it; old rows match by note=title,
  `tpBkExp`). Booking dialog has ราคา `#tpb-p` (+ currency `#tpb-u` when trip has `cur`) → `tpBkSetPrice` creates/updates the linked expense
  (cat via `TP_AI_CAT`, date 'pre' before the trip). Expense card shows "การจองที่ยังไม่ใส่ราคา" `.tp-bkp` (`tpBkPending`: not check-out
  `b.co`/title "เช็กเอาต์…", not type other, not `b.noPrice`) with a price input + บันทึก / × (= no cost). Booking rows show a price chip
  `.tp-bk-pr`; deleting a booking deletes its linked expense. Test: test_bkp.py.
  Hotel stay range + cross-links (11 Nov "ที่พักระบุวันที่พักได้ · ใบจองลิงก์ไป plan และค่าใช้จ่าย"): hotel bookings have `b.end` (check-out, `b.endTime`);
  old AI data with a separate check-out booking (`co`, title "เช็กเอาต์ <title>") is read via `tpBkEnd`/`tpBkCoOf` (kept in sync when edited). AI save now
  sets `end` instead of creating a check-out booking. Booking dialog: type hotel → `tpStayFields('tpb')` เช็กอิน/เช็กเอาต์ + nights + avg/night
  (`tpStayCalc`) instead of date/time; links `.tp-lnk` "🗓 ดูในแผนรายวัน" (`tpGoDay`) / "💰 ค่าใช้จ่าย" (`tpGoExp`). Expense dialog: cat hotel → stay fields
  (`exp.d1/d2`); saving with dates and no booking creates a linked hotel booking (`x.bk`); with a booking updates its dates/title; link "📄 เปิดใบจอง".
  Expense rows show the stay range + "📄 ใบจอง" chip; booking rows show the range and a clickable price → expense. Day plan `.tp-day-stay`:
  every night "🏨 พักที่ X คืนที่ i/N" + price/nights, check-out day "🧳 เช็กเอาต์ X time"; stop.hotel lines with the same name are hidden. Test: test_stay.py.
  (Trip tests' `setup` in test_trip.py now seeds `khum_sess_v1` because login is on.)
  Day flow (11 Nov "นอนเมืองนี้ check out เช้าแล้วเที่ยวอีกเมือง · ที่เที่ยวมีเวลาเริ่ม/จบ · ลบ Rudy แนะนำ · map กรองรายวัน"): `stop.days` = nights
  (dialog label "นอนกี่คืน" + hint `#tps-nt` `tpStopNightHint`: nights, check-out morning = date+days, next stop). `tpNightInfo(t,d)` = where you sleep
  night d (hotel booking range first, else stop.hotel of the latest stop covering d); `tpDayFlow` = am (night d-1) / items (spots by time + non-hotel
  bookings) / pm. Day plan = `tpFlowHtml`: เช้า 🧳 เช็กเอาต์ (or 🏨 ออกจากที่พัก if same) → timeline → "➜ เดินทางไป <city>" when the city changes →
  คืนนี้ 🌙 นอนที่ X (or dashed "ยังไม่ได้ใส่ที่พัก"). Spots have `end` (stop dialog row + day plan: two time inputs, duration `tpDur`).
  Rudy box removed from the stop dialog (`tpRudyBoxHtml` kept, unused). Map day filter `#tp-mdays` above the map (`tpMapDaysHtml`, `_tpMapDay`,
  `tpMapDaySel` also switches the day plan; day-plan "🗺 ดูวันนี้บนแผนที่" = same filter): markers carry `span[data-kind=st|sp|ht]` →
  `tpMapDayApply` hides others (`.off`), renumbers spots in day order, hides the trip route (`eng.mainRoute`), draws am hotel → spots → pm hotel
  (`eng.dayLine`, layer `tp-day` / Leaflet polyline) and fits it; strip shows the ordered list `.tp-mdays-l`. Test: test_flow.py.
  Print / PDF (11 Nov, Dech chose canvas page "Trip · สรุปพิมพ์ PDF" แบบ A = 1 day per A4 page): head button "🖨 พิมพ์ / PDF" → `tpPrintDlg`
  (day chips `_tpPr.days`, options map/bk/ex/note saved in localStorage `tp_print_opt`) → `tpPrintGo` builds `#tp-print` (`tpPrintPage` from
  `tpDayFlow`: big day number colour `TP_PCOL`, Thai date `tpThaiDate`, timeline am → bookings/spots (start–end, ☐) → "➜ เดินทางไป" → คืนนี้,
  static map `tpStaticMap` = OSM tile <img>s + SVG route/pins (far am/pm hotel >30 km dropped), footer ใช้จ่ายวันนี้ + lined note box), waits for
  tiles (≤6 s), `body.tp-printing` + window.print(); `@media print` hides everything else, `@page A4 margin 0`, `.tp-pp` 210×296.5mm.
  LINE in-app browser can't print → dialog shows link `?openExternalBrowser=1&tpprint=1` → external browser logs in, `tpPrintBoot` opens Trip + dialog.
  Test: test_print.py (note: pg.evaluate of an expression ending in a function CALLS it — that was a fake "double print").
  Zone explorer (6 Nov "พิมพ์ประเทศ/จังหวัดใน map ให้เลือก zone พร้อมรายละเอียด"): map tool "🔎 ประเทศ / จังหวัด" → `tpZoneOpen` (panel `#tp-mpan`)
  → `tpZoneSearch` = 2 Nominatim queries (plain + 'จังหวัด<q>' for Thai text / featuretype=state otherwise), ranked country > province > city
  → `tpZoneShow(r)`: boundary via Nominatim lookup polygon_geojson (threshold 0.005) drawn by engine `shape(geojson)` (ML layers `tp-zone-f/-l`,
  Leaflet L.geoJSON), map fits bbox clear of the panel (`tpZonePad`); Wikipedia summary + photo via Wikidata sitelinks (th first, flags/maps
  skipped as cover); Wikidata SPARQL `tpSparql` (cache IDB `tp_zone_v2_<QID>`): sub-zones P150 (Thai/English labels, coords, population,
  sorted by population) + facts (capital P36, languages P37, currency ISO P38/P498 + live rate open.er-api, driving side P1622, calling code
  P474, population P1082, flag P41, plugs P2853, emergency P2852/P1329). restcountries.com is unreachable from Dech's browser → not used.
  Click a sub-zone chip → `tpZoneSub` (drill down; ‹ back via `_tpZStack`); "＋ เพิ่มเป็นจุดหมายในทริป" → `tpZoneAdd` opens the stop dialog
  prefilled (name, country, coords). Verified live: ญี่ปุ่น (47 prefectures, JPY rate, NEMA plugs, 110/119) → โอซากะ; เชียงใหม่ (25 อำเภอ).
  Declutter (6 Nov, checked live on Taipei: 375 OSM + Wikipedia POIs): cache key v2, place_of_worship needs `wikipedia`, Christian/Muslim/Jewish
  worship places skipped unless tourism, places with neither name:th/name:en nor wikipedia skipped; max pins 30 / 45 (z≥13) / 90 (z≥15),
  gap 54/44 px, labels only on the top 25 below z15.
  AI booking reader (5 Nov, Dech chose canvas page "Trip · AI อ่านใบจอง" แบบ 1–3): GAS `gas/dashboard-ai.gs` (installed 6 Nov, deployment **version 196**; live test OK ~4.5 s, key found in CONFIG.GEMINI_API_KEY) —
  POST `?action=readBooking` {image dataURL, ctx} → Gemini 2.5 Flash (inline image, responseMimeType JSON) → {ok, items:[{type,title,date,time,
  endDate,endTime,from,to,code,people,price,currency,address,note,uncertain}]}; key = Script Property `GEMINI_API_KEY` else any CONFIG key named
  *gemini*. Routed from `handleDashboardPost_` (dashboard-upload.gs, also updated → paste the new version too). Frontend: bookings card button
  "📷 อ่านใบจอง" → `tpAiDlg` (drop/paste/pick many images, queue 2 at a time `tpAiPump`, editable item cards, yellow = uncertain, per-day preview
  `tpAiSum`) → `tpAiSave` (bookings + hotel check-out booking, expenses with THB/oa/oc, sets `stop.hotel` + Nominatim geocode `tpAiGeo`, dedupe by
  title+date+code, image uploaded to Drive = booking link). Rudy chat: chip / 📷 button / paste image → `rcAiFiles` → history item `{ai:{items}}`
  (`rcAiHtml`, บันทึกทั้งหมด / แก้ก่อน → modal). Without the GAS file the reader says it must be installed first. Test: test_ai.py. Test: test_sug.py (Leaflet, mocks askRudy/wiki/overpass/reverse), test_sug_ml.py (MapLibre).
- Rudy chat (3 Nov, design "แชท Rudy 1" on the canvas): floating `#rudy-fab` bottom-right (mobile: above tab bar) → `#rudy-chat` panel.
  No new GAS code: `askRudy` (existing, Gemini 2.5 Flash) only classifies/extracts → JSON {type task|event|note|query|chat, name, date,
  startTime, endTime, priority, location, note, queryDate, reply}. Confirm card (ยืนยัน/แก้ไข) then calls existing `addTask`
  (name/date/endDate/priority/note) or `addCalendarEvent` (name[+ " @ location"], date, startTime, endTime). Notes go to `rudy_notes`
  locally (📝 chip skips AI). Queries are answered from dashboard data (`rcSummary`), not Gemini. Prompt is English to keep the
  GET URL short (prompt is double-encoded). History in localStorage `rudy_chat_v1` (last 60).
  All-day / multi-day events (3 Nov): Gemini returns `allDay` + `endDate`; card shows range; confirm → new GAS action
  `addAllDayEvent` (dashboard-extra.gs: name, date, endDate inclusive → CalendarApp.getDefaultCalendar().createAllDayEvent).
  Events without a clock time are all-day. Greeting is computed live in `rcRender` (not stored).
- Calendar tab rebuilt (3 Nov, from Dech's mockup "Rudy Calendar — Multi-day Mockups", A+C+D): views เดือน / รายการ / ไทม์ไลน์
  (`calView`, localStorage `cal_view`). Data: one call `getRangeEvents` (dashboard-extra.gs: from,to → events {id,title,allDay,date,
  endDate inclusive,startTime,endTime,location}) cached per grid range in `calMonthCache` (`calInvalidate()`), plus tasks from
  `allActiveTasks` (actionDate–endDate, colour by priority). Spans = tasks + all-day events (bars, lanes via `cvLanes`); dots = timed
  events. Month: Mon-first weeks, bar label full on today's segment ("· 1–7 พ.ย. · วันที่ 3/7"), "ต่อ · วันที่ a–b" otherwise.
  Agenda: mini calendar + "ช่วงยาวเดือนนี้" progress + list (multi-day all-day events = block with inner timed events).
  Timeline: rows งาน / ทริป / นัดหมาย, today line, 3 summary cards. Clicks: bar → task popup (tcCard) / event popup (cancel);
  day → day popup (+ งาน / + นัดหมาย → Rudy chat in event mode). Old per-day functions (loadCalDay, cellChips…) are now unused.
- Rename tasks (29 Nov "กดแก้ไขชื่อหัวข้อใหญ่ได้"): tap the title on `tcCard`/`tcCard2` (`.tc-ren[data-renid]`, ✏️ hint) or ✏️ `.nd-c-ren` on Tasks-board
  cards → `taskRename(id,el)` inline input (Enter/blur = save, Esc = cancel) → updates all task arrays + other cards → `apiS editTask {id, name:
  encodeURIComponent(name), priority}` (existing GAS editTask in รหัส.gs decodes name again and defaults priority to Medium, so always send priority).
- Tab bar settings (5 Nov, Dech: "ให้มี setting ปรับหัวข้อตรงนี้"): gear `.tabset-btn` in `.topbar-r` (all widths) → `tabsDlg()` modal: reorder
  (drag ⋮⋮ / ↑↓), show/hide (Main can't be hidden), rename (empty = default; also renames `tabMeta[k].title`), คืนค่าเดิม. localStorage
  `khum_tabs_v1` {order,hide,names,ts}; `tabsApply()` reorders the `.tabs` DOM on load (before `restoreLastTab`, which skips hidden tabs);
  synced as key `ui__tabs` (`nxPutKey` on save, `tabsPull` 4.5 s after load, newer ts wins). Test: scratchpad test_tabs.py.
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
- Journal tab (7 Nov, from a Notion "Daily Journal" screenshot, Dech: "เพิ่ม tab Journal work"): tab `journal` after Note → `#page-journal > #jr`,
  `renderJournal()`, prefix `jr`. Data localStorage `rudy_journal_v1` {entries:[{id,date,title,body(plain),mood,tags,at,upd}], quotes:[], rem:[{id,t,done}], ts}
  synced whole as key `journal__all` (`jrPush` 3 s after `jrSave`, `jrPull` on render ≥15 s, newer ts wins). Moods `JR_MOODS` (6, colour + pastel card bg),
  tags `JR_TAGS` + custom. Main = "My Journals" grouped ตามเดือน/ตามสัปดาห์/ตามอารมณ์ (`_jrView`, localStorage `jr_view`) + search; cards → `jrEdit` modal
  (date, title, mood radios, body textarea, tags, 2-tap delete). Side: Mood Board SVG donut per month (`jrDonut`, legend click = filter `_jrMoodF`),
  Daily Quotes (quote of the day = day index % n), Daily Reminders checklist. Header: entries this month + writing streak `jrStreak`. Test: test_jr.py.
- Workout tab (4 Dec, Dech: canvas page "Workout · แท็บออกกำลังกาย" — "เอาหมดทุกหน้า … ท่าออกกำลังผู้ใช้ add เอง เพิ่มรูปเองได้"): tab `workout` after Journal →
  `#page-workout > #wo`, `renderWorkout()`, prefix `wo`. Data localStorage `rudy_workout_v1` {ex,progs,logs,health,goal,ts} (seeded with 6 exercises +
  2 programs, all editable/deletable), synced as key `workout__all` (`woPush` 3 s after `woSave`, `woPull` ≥15 s; only last 180 days of logs/health are
  synced — older stay local and are merged back on pull). Views (dark pill nav `.wo-nav`, localStorage `wo_view`; on phones it floats above the tab bar):
  home (A: week ring + dots, metric cards → `woHealthDlg`, program cards ▶ / ✎, today's logs, dark chart `woChartCard` สัปดาห์/เดือน/ปี `_woRange`,
  last run + monthly km bar) · insight (C: big chart, daily-goal rings `goal.min`, steps/HR/sleep 7-day bars, history with 2-tap delete) · lib
  (exercise library `woExDlg`: name, desc, own photo → shrinkImage 900 + `uploadImagePost` (Drive lh3 only, `woImg`) or pictogram `woFig`
  squat/plank/jack/run, type time|reps, sec/reps/sets; programs `woProgDlg`: name, card colour `WO_COLS`, rest sec, ordered items with per-item
  sec/reps/sets ↑↓×). Player (B) = fixed `#wo-play` (`woPlay` expands sets into steps; `woTick` 250 ms countdown, reps = count-up + "✓ เสร็จท่านี้",
  rest phase between steps, beeps/vibrate 3-2-1 `woBeep`, wake lock, ⏮/ข้าม/+10 วิ, keyboard space/←/→, side list on desktop, 2-tap quit) →
  `woFinish` summary (min, kcal≈min×6, stars) → log kind 'prog'. Manual logs: `woLogDlg` run/walk/bike (km + time → speed/pace/kcal by weight)
  and `woHealthDlg` (steps, sleep, resting HR, water, weight for today); goals `woGoalDlg`. Phase 2 (not done): iPhone Shortcut → GAS daily health
  sync, Rudy LINE reminders. Test: test_wo.py.
- Fitbit + iPhone → Workout (4 Dec, Dech: "เชื่อมต่อ" Fitbit + Apple Health steps). SEPARATE Apps Script project **"KHUMTONE Health"**
  (script id 1xjuIqzUb41389Em_V_9bSDsSVJjYAPWdH7cIbAldpAfXL_lutD3bldzF, code = `gas/health-sync.gs`) — does NOT touch the LINE bot project.
  Linked to GCP project `ee-padungdechw` ("Earth Engine Default Project", number 888695193441; account hit the project-creation limit) with
  Google Health API enabled, Google Auth Platform app "KHUMTONE Health" External + **In production** (unverified, 100-user cap; refresh token
  doesn't expire weekly). ScriptApp token is REJECTED by health.googleapis.com (403 DISALLOWED_OAUTH_SCOPES — token must carry only
  googlehealth.* scopes) → own OAuth: Web client "KHUMTONE Health GAS" (redirect https://script.google.com/macros/d/<scriptId>/usercallback),
  Script Properties HS_CLIENT_ID / HS_CLIENT_SECRET (Dech pasted), HS_REFRESH (from `hsAuthStart` → link in log → `hsAuthCallback`), APPLE_KEY,
  NOTE_HTML_SHEET_ID. Trigger `hsSyncAll` every 2 h (last 4 days). `hsBackfill` = 60 days, `hsCheck` = log, `hsDebug` = raw API dump.
  Data: dailyRollUp steps(countSum)/distance(millimetersSum)/total-calories(kcalSum)/weight; list daily-resting-heart-rate, sleep (filter
  civil_end_time, summary.minutesAsleep), exercise (metricsSummary distanceMillimeters/caloriesKcal, activeDuration "123s"). Device = "Fitbit Air".
  Writes keys `health__fitbit` {days:{d:{steps,km,kcal,weight,hr,sleep}},ex:[{id,date,at,kind,name,dur,min,dist,kcal}],err,at} and `health__apple`
  {days:{d:{steps}},at} straight into the note-html Sheet (dashboard reads them via getNoteHtml).
  iPhone: web app (Execute as me, Anyone) https://script.google.com/macros/s/AKfycbyVoUdZQ3Prc2SGDJZ0SltB38C9-BwCJg3_UlPXb1tiNg51iAuMrYQX9W0L7gTFMMox/exec
  POST form k=<APPLE_KEY> s="yyyy-MM-dd=steps" lines (Buddhist year auto -543) ← iOS Shortcut (Find Health Samples Steps last 3 days group by day).
  Frontend: `woPull` also reads both keys → localStorage `rudy_workout_ext_v1`; `woH(o,d)` merge (manual wins; steps = max(Fitbit, iPhone), never
  summed); Fitbit exercises injected as logs `fb_<id>` (`ext`, stripped in woSave/woSyncObj, hide = `o.exHide`); chip `woSyncChip`, ⌚/📱 tags. Test: test_ext.py.
  Insight health range (4 Dec "ย้อนหลัง 30 วัน"): `.wo-hn` 7/30/90 วัน (`_woHN`, localStorage `wo_hn`, `woSetHN`) for steps/HR/sleep bars + averages; HR bars scaled from min. Test: test_hn.py.
- Scopes added in appsscript.json: spreadsheets, drive (user authorized).

- LINE login (3 Nov code, installed + enforced 7 Nov — see Pending 1): `gas/dashboard-auth.gs` + frontend `authBoot/authLogin/authLost` (index.html, top of script).
  Once per device: LIFF ID token → `?action=authLine` → GAS verifies at api.line.me/oauth2/v2.1/verify (client_id = Script Property
  `AUTH_LIFF_CHANNEL`), sub must be in `AUTH_OWNER_SUBS` → session key (64 chars, stored hashed as Script Property `ses_<sha256>`,
  30 days, auto-renewed when <7 days left, CacheService 10 min) → localStorage `khum_sess_v1` → every request sends `_s`.
  Guard = `authGuard_(e)` first line of doGet; uploadImage guarded inside `handleDashboardPost_`; webhook POST (no ?action) untouched.
  `AUTH_ENFORCE`=1 enforces; 0/missing = open (rollout + emergency unlock). Editor functions: `authStartSetup` (15-min window: first LINE
  login becomes owner), `authEnable`, `authDisable`, `authLogoutAll`, `authInfo`. Frontend: `LIFF_ID=''` = auth off (legacy).
  On `{auth:false}` reads re-login then retry; writes stay in the queue (state 'auth', tries not counted). Relogin on expired ID token
  max once per 2 min (sessionStorage `khum_relogin`) — avoids redirect loop. Lock screen `#auth-lock`. Test: scratchpad test_auth.py / gas_auth_sim.js.
  Rollout: (1) LIFF app (endpoint https://padubgdech.github.io/WORK/, scope openid) → (2) install file + doGet hook + set AUTH_LIFF_CHANNEL
  → deploy new version → (3) set LIFF_ID in index.html, push → (4) run authStartSetup, Dech logs in → (5) authEnable.
  NOTE: once enforced, anything else calling the dashboard deployment's doGet without a session breaks (only the dashboard is known to).

## Pending
1. Security: LINE login is LIVE and ENFORCED since 7 Nov 2026 10:22 (AUTH_ENFORCE=1, 1 owner = Dech). LIFF app "KHUMTONE WORK Dashboard"
   `2010672874-XBO6g9Zh` (Full, scope openid, add-friend off) in LINE Login channel "KHUMTONE Login" 2010672874 (provider KHUMTONE BOT,
   status Developing → only channel admins/testers can log in, which is fine). AUTH_LIFF_CHANNEL=2010672874 (`authSetChannel`). doGet hook =
   `if (typeof authGuard_ === 'function') {…}` first line of doGet; guard line in dashboard-upload `handleDashboardPost_`; deployed v197.
   Emergency unlock: run `authDisable` in the editor. Add another device: just log in with the same LINE account (same sub per provider).
   Secrets DONE 7 Nov: CONFIG.LINE_ACCESS_TOKEN / LINE_CHANNEL_SECRET / GEMINI_API_KEY / NOTION_TOKEN = `secretProp_('KEY')` (Script Properties,
   cached per execution; helper + `moveSecretsToProps`/`checkSecrets` at the end of รหัส.gs); 3 extra hard-coded Notion tokens (`var token = …`
   ~line 1871/1901/1934) → `CONFIG.NOTION_TOKEN`. Old values still exist in GAS version history + the pinned LINE-bot deployments →
   real fix = rotate (re-issue) the tokens in LINE/Notion/Google consoles, update the Script Properties, and update the bot webhook deployment.
   LINE_CHANNEL_SECRET value is only 11 chars (a placeholder, apparently unused).
2. Separate HR/employee app: profile "แก้ไขข้อมูล" opens the first-login modal (only "ออกจากระบบ", no ✕, save button stuck on "กำลังบันทึก..."). Location of that code unknown — ask Dech.

## Working notes (learned the hard way)
- Dech's machine is a **Mac**: in the Apps Script editor use `cmd+…` (cmd+a, cmd+z, cmd+f, cmd+s). Ctrl shortcuts get typed as text.
- Typing into the Monaco editor: write code with **no leading indentation** and **no `/* */` block comments** (auto-indent/doc-comment completion corrupt it). Keys like `Page_Down` may get typed literally — scroll with the mouse or jump with cmd+f instead.
- Always screenshot after creating a file/clicking a menu before select-all+delete — once the "new file" menu hadn't opened and cmd+a wiped `รหัส.gs` (undone before save).
- GAS project has a 200-version limit; old versions were pruned on 22 Oct 2026. Deleting versions = user does it (permanent delete).
- Easiest way to put a whole GAS file into the editor: push `gas/*.gs` to GitHub, then in the editor tab `await fetch('https://raw.githubusercontent.com/padubgdech/WORK/<commit>/gas/<file>')` and `pushEditOperations` it into the model (works, CORS ok).
- Easiest way to put code into the editor: Claude in Chrome `javascript_tool` → `monaco.editor.getModels()` (uri `file_N.js`) → `model.pushEditOperations(...)`, then cmd+s. No typing/indent problems. Reading code back through the tool gets blocked ("Cookie/query string data") — return booleans/line numbers instead.
- OAuth consent opens in a popup Claude can't control → ask Dech to click Allow.
- Frontend tests: headless Playwright with a mocked GAS (`script.google.com` route returning JSONP). Check phone width 390px (single column + bottom tab bar below 760px).
- Frontend architecture: JSONP `api()` for reads; `apiS()` = write queue with retry (localStorage `khum_pending_v1`); note sync; subtasks auto-load queue; `loadMainData()` (flag `USE_MAIN_DATA`).
