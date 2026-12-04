# Note tab (Notion-style)

Note tab `nx*`, its sync (keys `nx__idx`, `nx_<id>`), blocks and widgets. Roadmap: NOTE-CHECKLIST.md.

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
