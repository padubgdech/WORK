# Trip tab

Trip tab `tp*`: map, stops/spots/hotels, expenses, bookings + AI reader, day flow, print.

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

### Arrival time for bookings (5 Dec 2026)
- Booking dialog (non-hotel) has "เวลาออก" + "เวลาถึง" (`tpb-a` → `b.arr`; `b.arrD` if AI import says a different arrival date). Old bookings: `tpBkArr(b)` falls back to parsing "ถึง … HH:MM" from the note.
- Shown as "08:45 → 10:20" in the booking list and text export (`tpBkTimes`), and "· ถึง 10:20" in the day plan + print view. AI import (`tpAi…`) stores `endTime` of flights/trains into `arr`.

### Add place/activity straight from the day plan (5 Dec 2026)
- Day plan (`tpDayHtml`) has "+ เพิ่มสถานที่ / กิจกรรมวันนี้" → `tpDayAddDlg(d)`: search (Nominatim, biased to the selected city) or plain name, time slot chips `TP_SLOTS` (เช้า/กลางวัน/บ่าย/เย็น/ค่ำ) or custom start–end, "จะทำอะไร" → `spot.note`, city select (default = city of that day / last city before it; picking a search result auto-selects the nearest city). Saves `{name,date:d,lat?,lng?,time?,end?,note?}` into that stop's `spots` (`tpDaSave`); creates a stop if the trip has none.
- Old button became "แก้ที่เที่ยวใน <city>" (opens stop dialog). Spot rows show `note`; day header lists cities from that day's spots when no stop covers the day.
- Day tabs (day plan, map day strip, print, panorama) show the Thai weekday: `tpWd(d)` → "ศุกร์ · วันที่ 1" (Sat/Sun red) — 5 Dec 2026.
- 5 Dec 2026: Trip dialogs use minimal line icons — `TP_SVG` (emoji → SVG path) + `tpIco(emoji,size,stroke)`; stop icons are still stored as the emoji (`s.icon`) but drawn as SVG on stop cards and in the picker; pin/moon/luggage/hotel in the stop dialog likewise.
- Stop dialog dates: "วันที่ถึง" + "อยู่ถึงวันที่ (คืนสุดท้าย)" `tps-e` + "กี่คืน" kept in sync by `tpStaySync` (last night = arrive + nights − 1; checkout next morning). Saved value is still `stop.days`.
- Stop cards: date column shows the stay range ("20–25 / ธ.ค.", or "30 ธ.ค. ถึง 2 ม.ค." across months); the right-hand date was removed; footer "N คืน" with line icons (5 Dec 2026).
- 9 Dec: stop card (แบบ E) — สถานที่เป็นไทม์ไลน์แนวตั้ง `tpStTlHtml(s)`: เรียงวัน+เวลา, ไม่มีเวลาไว้ท้าย (—), หลายวัน = หัววันที่, จุดส้ม = ไฮไลต์ (/พระอาทิตย์ตก|จุดชมวิว|ไฮไลต์/), done = จุดทึบ, ลิงก์ "นำทาง" (Google Maps), เกิน 5 = "ดูทั้งวัน" (`_tpStExp`, `tpStExp`). การ์ด `.tp-st-c` เปลี่ยนจาก button เป็น div role=button (มีลิงก์ข้างใน) · คำอธิบาย 1 บรรทัด.
- 9 Dec: แตะ "งบ ฿…" ในการ์ดค่าใช้จ่าย → แก้งบในที่ (`tpBudEdit`: Enter/ออกจากช่อง = บันทึก, Esc = ยกเลิก, 0 = ลบงบ).
- 10 Dec: หน้าพิมพ์/PDF — `.tp-pp` เป็น flex column (footer อยู่ในหน้า ไม่ absolute) · `tpPrFit(box)` วัดหลังสร้าง: ล้น → โหมดกระชับ `.cmp` → ยังล้นก็ย้ายแถวที่เหลือไปหน้า "(ต่อ)" (ไม่มีแผนที่/สรุป, footer ไว้หน้าสุดท้าย) แล้วเลขหน้าใหม่ · รายละเอียดเพิ่ม: แถบสรุปวัน (เริ่ม/ถึง/ที่เที่ยว/การจอง + ยังไม่จอง/คืนนี้), คำอธิบายเมือง, ช่วงเวลา+ระยะเวลา (ถึงรายการถัดไป), ป้าย ยังไม่จอง/จองแล้ว, ไฮไลต์ส้ม, กล่อง "เบอร์โทรวันนี้" (`tpPrPhones` ดึงเบอร์จาก desc/โน้ต), ที่อยู่ที่พัก · จุดเที่ยวที่ซ้ำกับการจอง (เวลาเดียวกัน+ชื่อคล้าย) แสดงครั้งเดียว.
- 10 Dec: แผนที่ในหน้าพิมพ์ใหญ่ขึ้น — กว้าง 310px, สูงตามจำนวนแถว 340–600px (`nR*56`).
- 10 Dec: หน้าพิมพ์ — ถ้าคอลัมน์ขวา (แผนที่+เบอร์โทร) ยาวเกินหน้า `tpPrFit` วาดแผนที่ใหม่ให้เตี้ยลง (ขั้นต่ำ 200px; pts เก็บใน data-pts).
