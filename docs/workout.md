# Workout tab + Fitbit / iPhone health sync

Workout `wo*` and the separate GAS project "KHUMTONE Health" (`gas/health-sync.gs`).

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
- Sub-nav restyle (4 Dec, Dech chose canvas page "Workout · เมนูย่อย" แบบ B): `.wo-nav` dark capsule, line SVG icons `WO_NAVIC` (no emoji), active = white chip + dark text + purple icon; phone: floating, inactive = icon only (aria-label keeps the name).
- ALL Fitbit metrics (4 Dec "ดึงให้ได้มากที่สุดเอาทุกค่า"): probed every data type in the 3 granted scopes on Dech's Fitbit Air (`hsProbe`).
  Has data: steps, distance, total-calories, active-energy-burned, active-minutes (by level), active-zone-minutes, floors, sedentary-period,
  heart-rate (daily avg/max/min), time-in-heart-rate-zone, swim-lengths, daily-resting-heart-rate, daily-heart-rate-variability (+deep RMSSD,
  non-REM bpm), daily-oxygen-saturation, daily-respiratory-rate, daily-sleep-temperature-derivations, sleep (summary.stagesSummary), exercise,
  activity-level / oxygen-saturation / heart-rate-variability (intraday — NOT stored). Empty: altitude, weight, body-fat, vo2 (still pulled if they appear).
  Errors: core-body-temperature/height 503, skin-temperature-sensors 400 (skipped).
  GOTCHAS: sleep intervals have NO civil times → the `civil_end_time` filter returns nothing; `hsListSince_` pages without a filter (newest first)
  and stops at `from`. dailyRollUp over 90 days of heart-rate = 503 → `hsDaily_` splits into 14-day chunks (`hsDailyPart_`).
  Storage: `health__fitbit` days (90 d, trimmed to <48k) {steps,km,kcal,akcal,floors,sed(min),am{l,m,v},azm{f,c,p,t},hrd{a,x,n},hrz{l,m,v,p}(min),swim,
  weight,fat,vo2,hr,hrv,hrvd,hrs,spo2{a,l,h},br,temp{n,b,dv},sleep(h),sl{m,bed,aw,dp,rem,lt,fa,st,en}} + `last`; exercises moved to `health__fitbit_ex`
  {ex:[…≤250]} (frontend reads both; `x.fitbitEx`). Insight: `woSleepCard` (stacked deep/REM/light/awake bars `WO_SLC`, last-night summary) and
  `woWatchCard` (tiles `WO_WM`: latest value + range average + sparkline; tiles without data hidden). Test: test_fbx.py, sim /tmp/hs_sim.js.
- Overview REBUILT (4 Dec, Dech chose canvas "Workout · ภาพรวมใหม่" แบบ E = B+C+D + "อยากให้มีการวิเคราะห์" + "ให้มีบอกใน webapp กดดูได้"): `woHomeHtml` → bento `.woe`
  (4 cols / 2 ≤1180 / 1 ≤760). Old home kept as `woHomeHtmlOld` (unused). Line icons `WO_IC` + `woI`/`woTile` (category colours `WO_CAT`).
  `woRefDay` = today if it has data else Fitbit `last` (stale → `.woe-banner`). Cards: readiness `woReady(ref)` (own formula: sleep (h-3)/4.5 ×0.9 if deep<10% w.4,
  HRV vs 14-day base 0.75+(r-1)*2.5 w.35, RHR 0.8-diff*0.08 w.25 → score/label/tip/lv) · rings steps / `woMinOf` (max of logs & Fitbit active min m+v) /
  active kcal vs `goal.kcal` (default 500) + start (`woStartBest` = program by readiness `woBestProg`) / log / health buttons + week mini rings ·
  timeline `woTimeline(o,_woTD)` (sleep + wake from Fitbit, logs by time, "ตอนนี้" next step; ‹ › `woTDay`) · `woSleep7` stacked + analysis · RHR / HRV cards
  with sparkline + analysis (`woAna` rows [g|y|r|b,label,text]) · Rudy weekly summary `woAiCard`/`woAiRun` (askRudy English prompt with 7 compact rows →
  JSON {summary,good,warn,tips} Thai; cache localStorage `wo_ai_v1`) · `woSuggest` (programs sorted by readiness level + walk card) · weekly minutes bars ·
  other watch values. Info: every metric has ⓘ `woInfoBtn(k)` → `woInfo(k)` modal from `WO_INFO` (what, user's value, colour scale with marker, low/high
  effects, tip, not-medical note); also on Insight tiles. Header on home shows only the sync chip (log buttons moved into the rings card). Test: test_woe.py.
- **Insight redesign B+D (4 Dec 2026)** — `woInsightHtml` (old kept as `woInsightHtmlOld`): top bar (stale chip + 7/30/90 `woSetHN`) →
  `woInsHero` (Rudy report via askRudy, cache `wo_ai_ins_v1` per n) → `woSection` ×5 (steps/sleep/min/rhr/hrv from `WO_MX`: headline, this vs previous
  period `.woi-cmp`, analysis, SVG chart `woChartSvg` with goal/avg/band; viewBox 380 wide on phones) → `woCalendar` (colour calendar, metric toggle
  `_woCalM`/localStorage `wo_calm`, weekday best/worst) + `woCorr` (4 correlations over 90 days, ≥4 days/group) → `woBestWorst` → watch card → history.
  CSS `.woi-*`, `.woe-s4`. Test: test_woins.py (in /home/claude/t, reuses test_woe.py mock).
- **Watch tiles status colours (4 Dec 2026)** — `WO_WJ[id]={use,why,j(v,base)}` → level g/y/r/n (`WO_LVC`/`WO_LVL`: ปกติ/ควรสังเกต/ผิดปกติ/ข้อมูล),
  `woRel_` for metrics judged against the user's own period average (hrv, hrd, hrs, kcal, akcal); fixed thresholds otherwise (spo2 95/92, br 12–20,
  temp ±0.5/1, azm 22, am 30/15, km 5/3, floors 10/5, sed 8/10 h, vo2 40/35, fat 25/30). Cumulative metrics show "วันนี้ยังไม่จบ" (n) for today.
  Tile: top border + tint `.wo-wm.lv-*`, status line `.wo-wm-st`, "ไว้ดู:" `.wo-wm-u` + why `.wo-wm-n`; spark bars coloured per day; legend `.wo-wm-leg`.
- **Insight layout A (4 Dec 2026, Dech picked mockup A, keeping the old watch tiles)** — `.woi-L` grid: left `<aside class="woi-side">` = `woWatchCard(dh,n,1)`
  (grp=1 → tiles ordered by `WO_WG` groups, 2 columns); right `.woe.woi.woi-main` = hero → 5 `woSection` as half-width cards (chart 150px) + best/worst
  (half) → calendar + correlations → history. ≤1180px: aside stacks on top; ≤900px: right cards full width. Mockups: canvas page "Workout · Insight กระชับ (แถบซ้าย)" (gen/insl_mock.py).
- **Overview merged into Insight (4 Dec 2026)** — the "ภาพรวม" view is removed from `woNav`; `_woView` 'home' (old localStorage) maps to 'insight', which is now
  the default. `woHomeHtml` still exists but is unused. Top of Insight = `woOvTop(o,end,n)` (mockup B: dark card, readiness ring from `woReady`, sentence =
  cached Rudy period report `wo_ai_ins_v1[n]` or `R.tip`, KPIs ก้าว/ออกกำลัง/นอน/ชีพจรพัก/HRV, buttons "ให้ Rudy สรุป n วัน" + ขยาย/ย่อ). Expanded state
  (`_woOvX`, localStorage `wo_ovx`) adds readiness factors, activity rings + "เริ่มออกกำลัง", and program cards (`woSuggest(o,ref,R,1)` raw mode).
  Then `woTlCard` (timeline with day ‹ › nav, full width) above the steps section. `woInsHero` is no longer used.
  ≤1180px the watch-tile aside moves below the main column (`order:2`).
- **Weight/fat from the Xiaomi scale (4 Dec 2026)** — Xiaomi Home → Apple Health → iPhone Shortcut → KHUMTONE Health web app. `hsApple_` now accepts
  `s` (steps), `w` (weight kg) and `f` (body fat %, 0–1 fractions converted) as "yyyy-MM-dd=value" lines (Buddhist year ok; a bare number = today),
  parsed by `hsParseVals_`/`hsParseFat_`, stored in `health__apple.days[d].weight/fat`. Frontend: `woFb(d)` overlays Apple weight/fat on Fitbit (flags
  `_wap/_fap` → tile shows "📱 เครื่องชั่ง"); `woH` weight order = manual → Apple → Fitbit; watch card's day list includes Apple weight days.
- **Watch tiles: detail + drag order (5 Dec 2026)** — every `.wo-wm` tile has `data-id`, opens `woWmOpen(id,n)` (modal `.wo-wmm`, 7/30/90 days ending at the
  metric's latest date: big value + status, `woChartSvg` with per-day status colours (`M.pc`) and decimal ticks (`M.tf`), avg/min/max/vs previous period,
  linear-trend per week with good direction `WO_WMDIR`, status-day counts, use/why). Drag handle ⠿ (`woWmDrag`, pointer events, touch-action:none,
  auto-scroll) reorders; order in localStorage `wo_wm_order` {ids,ts} synced via `nxPutKey('workout__wmorder')`, pulled in `woPull`; "รีเซ็ตลำดับ" link.
- **Weight & fat trend card (5 Dec 2026)** — `woBodyCard()` sits next to the timeline (`woTlCard` now half width, `.woi-tl`/`.woi-body` span 2). Modes เดือน
  (calendar month, daily) / ปี (12 monthly averages) with ‹ › navigation (`_woBR` {m,off}, localStorage `wo_body_r`). Dual-axis SVG `woDualSvg`
  (weight left, fat right), stats latest + change first→last (weight, fat, fat mass, lean mass) and a one-line analysis. Data `woBodyDays()` = fitbit
  days + `health__body` + apple (Xiaomi wins). GAS: `health__body` {days:{d:{w,f,s}}} kept 800 days via `hsBodyMerge_` (called from `hsSyncFitbit`
  and `hsApple_`); `hsBodyBackfill()` (run once) pulls 365 days of Fitbit weight/body-fat.
- **Manual "อัปเดต" button (5 Dec 2026)** — top bar `.wo-sync` → `woSyncNow()` fetches `WO_HS_URL?sync=1` (KHUMTONE Health web app, deployment v6) →
  `hsSyncNow_()` runs `hsSyncFitbit(3)` (~13 s, 60 s cooldown via CacheService `hs_now`, returns only {ok,last,err}) → then forces `woPull`.
  Top bars merged: `_woTopX` (stale chip + sync + 7/30/90) is rendered inside `.wo-acts` by `renderWorkout`.
- **Source icons (5 Dec 2026)** — `WO_SRCI` {fb Fitbit watch, ap iPhone, sc Xiaomi scale, me manual} → `woSrcI(k,full)` (12px line SVG + tooltip),
  `woSrcIs(arr)` (unique set), `woSrcLeg()` legend in the watch card header, `woSeriesSrc(o,key,days)` for trend sections. Shown on watch tiles,
  detail modal (with name), trend section headers, weight card, overview KPIs, timeline items and history list. `woSrcTag` now uses the icons.
- **Tiles show today + average (mockup A, 5 Dec 2026)** — `.wo-wm-2` two columns (date/วันนี้ value | เฉลี่ย n วัน) + `woWmDiff()` pill
  (▲/▼ diff and % vs average; `.up` green = good direction per `WO_WMDIR`, `.dn` red, grey when near/neutral; "วันนี้ยังไม่จบ" for partial cumulative days).
- **Calendar mockup A (5 Dec 2026)** — `woCalendar` rewritten: one colour per metric shaded light→dark by value (rhr inverted: darker = lower = better),
  ✓ when the day meets the goal (sleep 7 h, steps/min from `o.goal`, HRV ≥97% of avg, RHR ≤ avg+1), today = dashed outline (not judged),
  summary `.woi-sum` (avg/day, goal days, best streak, missing days) and weekday average bars `.woi-wk` (Mon–Sun) with a best/worst tip.

### Calendar units + category badge (mockup B, 5 Dec 2026)
- `woCalendar`: cell values use short units via `CU` (ชม./ก้าว with k ≥10k/นาที→ชม. ≥60/ms/bpm, units in `<u>` smaller).
- Goal days show the metric's category icon (`CI`: sleep/steps/run/hrv/heart via `woI`) top-left in `.ok` instead of ✓; legend shows icon = goal. Mobile: icon 9px.

### Correlations card "อะไรส่งผลกับร่างกายคุณ" (mockup C, 5 Dec 2026)
- `woCorr` = table: ถ้าวันนั้น… / วันที่ทำ / วันที่ไม่ทำ / ผล (▲ ดีขึ้น / ▼ แย่ลง / ≈ ไม่ต่าง). 14 pairs in array `T` [icon, cat, condition label, outcome label, cond(d), value(d), kind]; kinds in `K` (format, higher-is-better, "no difference" threshold).
- Pairs: exercise 30+ → deep sleep / next-day RHR / next-day HRV; 10k steps → sleep hrs / deep; sleep <6h → next HRV; sleep 7h+ → steps / exercise min; bedtime after midnight → RHR / deep; bedtime before 23:00 → HRV; sitting 10h+ (`sed`) → sleep; Sat–Sun → steps / sleep.
- Needs ≥4 days in both groups; others go in a collapsed `<details>` "ยังเทียบไม่ได้" with counts. Sorted by relative effect, "≈" last.
- Layout: grid rows; container query (`.woi-crs` ≤600px, i.e. the half-width card and mobile) stacks values under the name.
- Grouped by condition (5 Dec): rows grouped under a header per "ถ้าวันนั้น…" (`.woi-crg`/`.woi-crgh` with ▲ ดีขึ้น n / ▼ แย่ลง n summary pills); rows show only the outcome. Group order = order of its strongest row.
- Outcome rows carry a small metric icon (sleep/hrv/heart/steps/run by kind via `oi`).

### Split into 2 top tabs (5 Dec 2026, Dech: "ให้ WORKOUT เป็น HEALTH INSIGHT และ WORKOUT เพิ่มอีก TAB")
- Tab `workout` is now labelled **Health Insight** (Insight view); new tab `training` = **Workout** (ท่า & โปรแกรม / lib view). Tab ids kept so saved order/rename/last-tab still work.
- One `#wo` element: `woMount(p)` (called from `goTab`) moves it into `#page-workout` or `#page-training` and sets `_woView` ('insight'/'lib'). `woPage()` = whichever of the two pages is shown (used by pull/re-render checks). `woSetView(v)` now switches top tab. The in-page Insight/ท่า nav (`woNav`) is no longer rendered.

### Evolt 360 body scans (5 Dec 2026, mockup A + detail tiles)
- Card `woEvCard()` (full width, after `woBodyCard` in Health Insight): BWI ring + Bio Age + sparkline · stacked Lean/fat bars per scan (`woEvStack`, last 10) + 3 KPIs vs previous · body map `woEvBody` (toggle ไขมัน/กล้าม `_woEvM`, localStorage `wo_ev_m`; deltas vs first scan). Below: "รายละเอียดผลสแกน" = 20 watch-style tiles from spec `WO_EVM` (groups ภาพรวม / กล้ามเนื้อ / ไขมัน / น้ำ & พลังงาน; status from Evolt Optimal/High/Under + own rules for BWI, Bio Age, ICF/ECF %, abdomen); click → `woEvOpen(k)` modal with every scan.
- Data: localStorage `wo_evolt_v1` + sync key `health__evolt` {scans:[...],ts} (pulled in `woPull`, newer ts wins). Scan record: d,t,w,age,lbm,fm,vfl,smm,pro,min,vfa,tbw,fp,bmr,tee,bwi,bio,abd,whr,sub/subp,vfm/vfmp,icf/icfp,ecf/ecfp,la/ra/tr/ll/rl=[lean,fat,leanSt,fatSt],st{},rg{},cal,prot.
- Upload: "⤒ อัปโหลด PDF" (multiple) → pdf.js 3.11.174 lazy-loaded from cdnjs → `woEvLines` (group text items into rows by y) → `woEvParse` (regex: "x / Status [lo - hi]" sequence = lbm,fm,vfl,smm,pro,min,vfa,tbw,laL,laF,raL,raF,trL,trF,whr,llL,llF,rlL,rlF; "x [ p% ]" 4 items assigned by % (ICF largest, VFM smallest, ECF ≈ 100−ICF)). Verified on 7 real PDFs = pdftotext values. Merge key = date+time.
- Body figure: `img/body/{hd,tr,la,ra,ll,rl,lines}.png` (alpha masks cut from Dech's generated illustration) layered with CSS mask-image; mirror view (left of picture = left side). Masks need http(s) (file:// blocks them) — tests serve via http.server.

### Values on bars + chart-type toggle + drag order (5 Dec 2026)
- Generic helpers: `woOrd(name)/woOrdSet/woOrdApply/woOrdReset` (localStorage `wo_ord_<name>`, sync key `workout__ord_<name>`, pulled in `woPull` for `ev`,`sec`), `woSortDrag(e,sel,name)` (pointer drag among siblings, then re-render), `woHandle(sel,name)` (⠿), chart prefs `woCk(k,def)/woCkSet` (localStorage `wo_ck`), `woCkSeg(k,cur)` แท่ง/เส้น toggle.
- Evolt tiles: `woEvMini` draws bars with the value above each bar (last scan bold) or a line with labelled dots (`woCk('ev')`, toggle in "รายละเอียดผลสแกน" header). Drag ⠿ → custom order (group headings hidden while a custom order exists; "รีเซ็ตลำดับ").
- Section cards (steps/sleep/min/rhr/hrv): per-card แท่ง/เส้น toggle (`woCk('s_<key>')` overrides `M.kind`), ⠿ to reorder (`woOrdApply('sec',…)`), `woChartSvg` prints values (all points when ≤14 days, else max/min/latest; `M.lbl===false` disables, `M.vl` custom format).
- Icons (5 Dec): emoji replaced by minimal line icons — `WO_ICM` maps metric key → [WO_IC icon, WO_CAT colour]; `woMI(k,size,iconSize)` renders the tinted tile (watch tiles, Evolt tiles, both modals, watch card title). New WO_IC icons: scale, bone, egg, cell, drops, ruler, hglass, layers, target, area, star, user, body, pin, pct, gauge, blob, hrup, cal. Insight tips/Rudy lines use `.woi-ii` inline icons instead of 💡🎯✅⚠️.
- Watch tiles: bars get value labels (`.wo-spark.lbl`, `woFxK` compact format) when ≤14 bars; tooltip shows % vs previous day. Evolt pills show % change vs previous scan (`woEvPill(...,base)`); bar tooltips show % too. Section charts label every point up to 31 days.
- % vs previous bar: `woPcRow(vals,dir)` row under Evolt mini charts (bar & line) and labelled watch-tile bars; green/red by good direction (Evolt m[5], watch `WO_WMDIR`), grey when direction-neutral.

### Annual health check-up card (5 Dec 2026, mockup A + B tiles)
- `woCkCard()` after `woEvCard()`: view toggle สรุป (A) / ไทล์ทุกค่า (B) (`wo_ck_view`), year buttons (`_woCkY`), "เพิ่มผลปีใหม่" → `woCkAdd()` modal (how-to: send photos of the booklet to Claude).
- A: summary (normal count + bar + doctor summary), "ต้องดูแล" rows, doctor advice checklist (`wo_ck_done`, local only), all groups (`WO_CKG`) with rows `woCkRow`: value, % vs previous year, range bar (`woCkBar`), status, and explanation ไว้ดู / สูงไป / ต่ำไป — plain labels, no arrows (side that applies is red). B: watch-style tiles `woCkTile` with per-year bars.
- Spec `WO_CKS` [key, group, th, en, unit, kind(range|max|min|bp|neg|pos|ok|info), lo, hi, use, high, low]; status `woCkLv`, side `woCkSide`.
- Data: localStorage `wo_chk_v1` + sync key `health__checkup` {years:[{d,y,place,doctor,v:{key:value},cbc,ua,summary[],advice[[icon,cat,text,why]]}],ts}. **Adding a year = Claude reads Dech's photos and runs `woCkMerge({...})` in the live dashboard tab** (same shape as 2568 record). 2568 (10 Nov 2025, Phyathai Phaholyothin) imported 5 Dec 2026.

### Scale fat % calibrated to Evolt (5 Dec 2026)
- `woFatOffset(B)`: pairs each Evolt scan with the nearest scale fat reading ≤10 days away; offset = median(Evolt − scale) (median resists outliers like 17 Aug +3.5). With 4 pairs on 5 Dec → +1.9%. Recomputed automatically when scans/readings change.
- `woBodyCard`: fat series = scale + offset (toggle `_woFA`, localStorage `wo_fadj`); `woDualSvg(...,opt)` draws raw scale line faint dashed (`opt.raw`), Evolt diamonds (`opt.ev`), and a dashed least-squares trend of the visible fat series (`opt.trend`, `woLinFit`). Stats show adjusted fat with "ดิบ x" under it.
- `woFatTrend`: 90-day regression of adjusted fat % and fat mass (kg/month) + ETA to Evolt fat-mass upper range (latest `rg.fm[1]`, 13.3 kg); link opens `woFadjInfo()` modal listing pairs + use adjusted/raw.

### Timeline items clickable (5 Dec 2026)
- `woTimeline` collects detail payloads in `_woTlD` (sleep / wake / ex); item boxes get `.clk` + › and call `woTlOpen(i)`.
- `woTlOpen`: sleep → total, start–end, stage bar + 4 stage boxes (% vs normal), rows vs 30-day average (`woTlAvg`, `woTlRow`), fall-asleep, efficiency; wake → RHR, HRV, SpO2 (range), breathing, skin temp Δ (`f.temp.dv`), deep-sleep HR vs 30-day avg; exercise → start–end (`woAddMin`), minutes, kcal, kcal/min, distance, pace/speed, steps, avg HR, compared with same-name logs in the previous 60 days. `woExtLogs` now keeps Fitbit `steps`/`hr`.

### Readiness formula tuned toward Fitbit Daily Readiness (5 Dec 2026) — superseded 13 Dec (see below)
- Fitbit's Readiness score is NOT in the Google Health API (checked the 50 data types) → `woReady` imitates it: personal 30-day mean±SD (`woStat`) → HRV z (35%), sleep = 0.65·last night + 0.35·prev 3 nights (30%, deep <12% penalty), RHR z (20%), yesterday's exercise minutes vs 28-day avg (15%, `out.load`). Combined as weighted geometric mean ^1.35 (one bad factor pulls the score down hard). Bands like Fitbit: <30 ต่ำ/ควรพัก, 30–64 ปานกลาง, ≥65 ดี (`lv` 1/2/3). Info text + scale in WO_INFO.ready updated. On 5 Dec Fitbit showed 10 while the old formula gave 76.
- 8 Dec 2026: stretched charts (`svg.woi-svg`, preserveAspectRatio=none) get `woFixSvgs()` (MutationObserver on #wo/#page-training/#overlay): <text>, <circle> and `path.wo-mk` markers are moved into an HTML overlay (`.wo-svgw` with `.wo-svl/.wo-svd/.wo-svm`) so numbers and dots keep normal proportions; lines stay in SVG (non-scaling stroke).

### Stale-data banner + Fitbit Readiness logging/calibration (8 Dec 2026)
- `woFresh()`/`woFreshHtml()` at the top of Health Insight: Fitbit stale if last day with steps/hr/sleep is ≥2 days old (or yesterday after 10:00) → red banner + "↻ อัปเดต"; Xiaomi (last `s:'xiaomi'` body day) ≥3 days and Evolt ≥35 days → soft yellow rows, "ซ่อนวันนี้" (`wo_fresh_hide`). Each row says which source, last date, how to fix.
- Fitbit Readiness can't be pulled → "+ Fitbit" chip under the readiness ring opens `woFbrDlg()` to log the app's score per date (localStorage `wo_fbready`, sync `health__fbready`, pulled in woPull). `woReady` now wraps `woReady0`: with ≥5 logged days it fits `fitbit ≈ a + b·ours` (`woFbrCal`, slope 0.2–4) and rescales the score (R.raw keeps the uncalibrated one, R.fb the logged value). The dialog lists logged days with ours before/after calibration.

### Warning-sign alerts (8 Dec 2026)
- `woAlerts(ref)` (baseline = days 4–33 back via `woBase3`): RHR ≥ mean+max(3,SD) on each of the last 3 days; HRV ≤ mean−max(12%,SD) 3 days; skin temp Δ ≥ max(0.5, own mean+max(0.4,2SD)) (|Δ|≥5 ignored as bad data; or 2 days ≥ threshold−0.2); breathing ≥ mean+max(1.5,2SD); SpO2 < 93% or < 94% two days. `woAlertHtml(end)` = first block in Health Insight; ≥2 signals or weight ≥3 → red "อาจกำลังจะป่วย หรือพักไม่พอ" with rest advice; dismiss per day+signal set (`wo_alert_hide`).
- 8 Dec (mockup D): the separate alert card is gone — `woOvTop` shows signal chips under the KPIs (`woSigChips`: HR/HRV/skin temp/breathing/SpO2, red when `woAlerts` flags it; KPI tile gets `.al` outline) and "ดูรายละเอียด" → `woSigOpen(ref)` (last 3 days vs personal normal + advice). "ให้ Rudy สรุป n วัน" button/AI text removed from the overview card (woInsAiRun code left unused).
- Signal detail modal shows 'วิธีแก้/ปรับ' for each flagged signal (`WO_SIGFIX`: common causes, 3–5 steps, when to see a doctor) plus personal context from `woSigCtx` (avg sleep last 3 nights < 7 h, yesterday's exercise > 1.5× usual, bedtime after midnight) — 8 Dec 2026.
- 8 Dec 2026: overview ring fix on iPhone — `.woi-ovg` mobile columns `112px minmax(0,1fr)` (spanning rows made the auto column huge, so the title wrapped word-by-word and the ring drifted away from its number); `.woi-ovr>div` centred (`left:50%`); `.woi-sig` spans the full row. Smoke test checks the number is centred in the ring.

## Workout tab — layout A "โค้ชวันนี้ + แผน 7 วัน" (8 Dec 2026, canvas page "Workout · วางแผนออกกำลัง (ใหม่)", board WT1)
- `woLibHtml(o)` now starts with `wpCoach(o)` + `wpWeek(o)`, then the old library + programs grid (program cards are draggable → `wpPDS`).
- Plan store: localStorage `wo_plan_v1` `{_ts, d:{date:[{id,k:'prog'|'walk'|'run'|'bike'|'rest',pid?,min}]}}`, sync key `workout__plan` (pulled in `woPull`, newer `_ts` wins). Kept 120 days.
- **Coach card** `wpCoach`: readiness ring (`woReady(woRefDay)`), reasons (readiness, last night's sleep, `woAlerts` with w≥2 → forces light day). If today has a planned item not done → "วันนี้ตามแผน" + warning when `wpLevel(item)` > readiness level (suggests `woBestProg` instead). Otherwise suggests `woBestProg` for the level (+ brisk walk to reach the step goal on light days). Buttons: เริ่มเลย (`woPlay` / `woLogDlg`) and วางแผน/แก้แผนวันนี้ (`wpAddDlg`).
- **Week** `wpWeek`: Mon–Sun (`woWeekStart`, ‹ › = `wpNav`), progress bar done minutes (`woMinOf`, Fitbit AZM included) vs goal `goal.min×goal.days` (150) and planned minutes. Each day: readiness dot, items with status from `wpStatus` — matched against that day's logs (program = `prog` log with same `progId` from finishing it in the player; walk/run/bike = same kind or Fitbit `fit`, ≥60% of planned minutes → `done`, less → `part`, past & none → `miss`) plus unplanned logs ≥5 min as dashed "extra". Fitbit-matched items show ⌚.
- Interactions: "+ เพิ่ม" → `wpAddDlg(d)` (programs / walk-run-bike with minutes / rest, current items with ลบ); tap item → `wpItemDlg` (start, log manually, edit, delete); desktop drag items between days and programs onto days (`wpDS`/`wpDrop`). Phone: days scroll horizontally (42% width, snap).

## Workout tab — red/black theme "B ปรับ" (8 Dec 2026 evening, canvas page "Workout · ธีมแดง + ภาพหน้าปก", board WR2b)
- `woLibHtml` = `wrHero` + (`wrToday` | `wrStats`) + `wrBadges` + `wpWeek` + `wrProgs` + `wrLib`. Old layout kept as `woLibHtmlOld` (unused). `#wo.wo-red` scopes the dark theme; `body.pg-training` (set in `goTab`) makes the page dark and hides `#phdr` (the hero replaces the title). The top log toolbar isn't shown on this tab ("+ บันทึก" lives in the today card).
- Hero: `img/wo-hero.jpg` (Dech's Gemini image), headline = minutes left to the weekly goal (`goal.min×goal.days`), streak `wrStreak` (consecutive days with ≥5 active min via `woMinOf`, counting from today or yesterday), week minutes `wrWeekDone`, readiness.
- Today checklist `wrToday`: today's plan items (`wpStatus`), unplanned logs ≥5 min (Fitbit ⌚), recommended program if nothing planned (`woBestProg` by readiness level, alerts force light), brisk walk to reach the step goal (auto-done when steps reached), stretch before bed if last night <6.5 h. First not-done actionable item gets `.wr-nx` + เริ่ม. Manual ticks (rest / stretch) → localStorage `wo_todo_tick_v1` (7 days). (Don't use class `.nx` — it belongs to the Note tab.)
- Stats `wrStats` with `_wrPer` d/w/m (`wrRange`, `wrAgg`): active kcal, steps (avg/day for w/m), active minutes, resting HR (lower = good), sleep, workouts count — each vs the previous equal period.
- Badges `wrBadges`: streak tiers 3/7/14/30/60, workout count tiers 10/25/50/100/200, 10k-step days (90 d), 5 km run (best `logs.dist`), weeks ≥150 min (last 12), 7 h sleep nights (last 7).
- Exercise photos: `img/ex/<slug>.jpg` (480×640, from Dech's folder "Documents/WORK OUT", 31 photos). `WO_PACK1` = [slug, name, desc, cat, type, sec, reps, sets]; `woPack1(o)` runs once (`o.pack1`, synced) — adds missing exercises, gives Squat/Plank/Push-up their photos, sets `cat` on everything. `woExImgU` allows `img/ex/*.jpg` besides Drive URLs. Categories `WO_CATS` (bw, legs, back, chest, arms, sh, cardio) = filter chips (`_wrCat`).

## Weekly split + weight log + how-to (8 Dec 2026 night)
- Dech's split: **Wed หลัง + อก, Fri ช่วงล่าง, Sun HIIT 20 นาที, other days Bodyweight**. `woPack2(o)` (once, `o.pack2`, synced) creates those 4 programs from the photo exercises and sets the weekly template `wpLoad().tpl={weekday 0–6:[item]}` with `tplFrom` = this week's Monday.
- Template logic: `wpItems(P,d)` = `P.d[d]` if that date was edited, else the template item for that weekday (dates ≥ tplFrom). Any edit/drag/delete on a date first copies the template into `P.d[d]` (`wpMat`). Empty arrays are kept (= "nothing that day"). Editor: "⚙ ตารางประจำสัปดาห์" in the week card → `wpTplDlg`/`wpTplSave` (program / rest / brisk walk 30 min per weekday).
- **Weight log:** "เริ่ม" on a program (today list, program cards, plan item) opens `wrSess(pid)` — per exercise: photo, last session's sets, rows kg × reps (time exercises: seconds), ✓ per set, + / − set, "วิธีเล่น", "โหมดจับเวลา" (old `woPlay`). Draft kept in localStorage `wo_sess_v1` (same day + program) until saved/discarded. Saved sets = those ticked ✓ or edited (`ed`). Save → `o.lifts.push({id,date,ex,pg,sets:[{w,r}|{s}]})` + a `prog` log (minutes) so the plan/today item turns done; toast 🏆 on a new best.
- Progress: best per session = estimated 1RM (Epley `w×(1+r/30)`) when weight > 0, else max reps / seconds (`wrBest`). Card "ความก้าวหน้า (90 วัน)" (`wrProg`) lists recent exercises with last best, sparkline and % vs first session; tap → exercise view.
- **Exercise view** `wrExView(id)` (library cards open this): photo, category + muscles, how-to steps and ข้อควรระวัง from `WO_GUIDE[name]` (34 exercises: {m,s[],c[]}), progress (latest / best / % vs first, sparkline, last 6 sessions), "+ บันทึกเซ็ต" (single-exercise session) and "แก้ไขท่า" (`woExDlg`). Renamed exercises lose their guide (keyed by name).
- `o.lifts` synced in `workout__all` (730 days).
- **Layout A "Bento" (8 Dec night, canvas page "Workout · เลย์เอาต์ใหม่", board WL1):** `woLibHtml` = row 1 `.wb-r1` (hero | stats) · row 2 `.wb-r2` (`wrTodayA` | side: `wrProg` + `wrBadges`) · `wpWeek` · `wrProgs` · `wrLib`. `wrTodayA` shows today's program from the plan/template (or `woBestProg` "แนะนำ" if none, or a rest-day card) as exercise rows (photo, sets×reps, last best → tap opens `wrExView`), buttons เริ่ม + บันทึกน้ำหนัก (`wrSess`) / จับเวลา (`woPlay`) / เปลี่ยนแผน, then "อื่น ๆ วันนี้" (Fitbit sessions, planned cardio, step goal, stretch tick). Old `wrToday` kept but unused. Icons are outline-only on this page (tiles transparent with red stroke, badges outline circles, no emoji in hero/cheer).
- **Tap an exercise = quick log (8 Dec night):** `wrExView(id)` now opens `wrSess(null,id)` directly. The single-exercise view (`wrSessRender` with `S.one`) shows photo + category/muscles + ครั้งก่อน/ดีที่สุด, then "บันทึกวันนี้" set rows (prefilled from the last session) with บันทึก / ยกเลิก / แก้ไขท่า, then ความก้าวหน้า (`wrExProgHtml`: latest, best, % vs first, sparkline, last 6) and a collapsed "วิธีเล่น & ข้อควรระวัง — ดูเพิ่ม" (`wrExGuideHtml`, `<details>`). From a program session the "วิธีเล่น" link still opens the info view (`wrExView(id,1)`, guide expanded) with "← กลับไปบันทึก".
- 8 Dec night: on the Workout page (`body.pg-training`) the top bar is dark too (brand light, settings/avatar dark, desktop tab capsule dark), the "+ เพิ่มงาน" button is hidden, the Rudy "R" button turns red, and `meta[name=theme-color]` switches to #0e0607 (set in `goTab`).
- 8 Dec night: desktop balance — `#wo.wo-red` max-width 1320px centred; rows `.wb-r1/.wb-r2` 1.6fr : 1fr; hero 300px tall; stats card fills the hero's height (grid `align-content:space-evenly`); smaller badge/exercise thumbnails.
- **Set logging = design D (8 Dec night, canvas page "Workout · หน้าบันทึกเซ็ต (4 แบบ)", board LG4):** `wrSessRender` rewritten. One set at a time: header (photo, ท่า n/N, last session's sets, ⓘ → `wrExView(id,1)` guide), set dots, done chips (tap = edit that set), steppers − / + (`wrAdj`; weight step 1 / 2.5 / 5 kg via `wrStep`, reps ±1, timed ±5 s), feel ง่าย / พอดี / หนักมาก (`wrFeel`, stored as `f` 1–3, default 2), big "เสร็จเซ็ต → เริ่มพัก" (`wrSetDone`) → rest countdown (`S.rest`, program `rest` seconds or 90; +30 วิ, skip; vibrates and toasts at 0; `wrRestTick`). After the last set: next-time suggestion `wrSugg` (all sets ≤ พอดี → +2.5 kg, or +1–2 reps for bodyweight, +5 s for timed; any หนักมาก → keep weight) and "ท่าถัดไป →" / "บันทึกการออกกำลัง" / "+ เพิ่มอีกเซ็ต". Program sessions show an exercise thumbnail strip (`wrGoEx`). Footer: n/N sets, โหมดจับเวลา, จบ & บันทึก, ทิ้ง. Single-exercise mode also shows progress + collapsed guide below.
- Values always start from the previous session's sets (numbers, not blanks; new exercises start from the program's reps/sec) — the user only adjusts up/down. Only sets marked done are saved; each saved set keeps `f`.
- 8 Dec night: set-logging numbers are now inputs (`.wf-num`, tap to type, Enter/blur → `wrSetVal`) between the − / + buttons. Planned next: two-step "start / end position" photos per exercise (Dech will generate them from prompts; folder `Documents/WORK OUT/STEPS`, files `<exercise> 1.png` = start, `<exercise> 2.png` = end).

## รูปหุ่นจำลองท่าเริ่ม→ท่าสุด (9 ธ.ค. 2026)
- ไฟล์ `img/ex/steps/<slug>-1.jpg` (ท่าเริ่ม) / `-2.jpg` (ท่าสุด), 480×640. slug = ชื่อท่าตัวเล็ก คั่นด้วย `-` (เช่น `Lat Pulldown` → `lat-pulldown`).
- ต้นฉบับ: Mac `Documents/WORK OUT/model` (`NN <Exercise> 1|2.png` + ชุดแรกชื่อไทย). รูปแนวนอนเติมพื้นด้านบน, Face Pull 2 ตัดครึ่งขวา.
- `WO_STEPS` (รายชื่อ slug ที่มีรูป) → `wrStepSlug(x)` / `wrStepsHtml(x)`: แสดงในหัว "วิธีเล่น & ข้อควรระวัง" และคู่รูปเล็ก `.wf-pair` ในหัวหน้าบันทึกเซ็ต (แตะ = เปิดวิธีเล่น).
- เพิ่มท่าใหม่: ใส่ 2 ไฟล์ใน `img/ex/steps/` + เพิ่ม slug ใน `WO_STEPS`.
- ค้าง: Back Extension 1 ยังไม่ใช่ท่าก้มลง (Dech กำลังทำรูปใหม่).

## แผนที่กล้ามเนื้อ `#wmm` (9 ธ.ค. 2026)
- การ์ดอยู่หลังแผนสัปดาห์ (`wmmHtml` ใน `woLibHtml`). รูปพื้น `img/wo-musclemap.jpg` (low-poly ที่ Dech เลือก, ต้นฉบับ 1448×1086) + `WMM_P` = เส้นขอบแต่ละมัด (SVG path, พิกัดรูปต้นฉบับ) ตัดอัตโนมัติด้วย OpenCV: threshold เทา>95 → connected components → แมปเลขชิ้น→มัด → findContours/approxPolyDP. เปลี่ยนรูปใหม่ = ต้องตัดเส้นใหม่.
- แตะมัด → `wmmPick(m)`: มัดนั้นเป็นสีแดงเรือง `#ff2d3a` (`.wmm-m.on`, ทับบนรูป), แผงขวา/ล่างบอกท่าที่ "เน้น" และ "ช่วยเสริม" จากคลังท่า, แตะท่า = เปิดบันทึก (`wrExView`).
- ท่า→กล้ามเนื้อ: `WMM_EX` ('primary|secondary' ตามชื่อท่า), ท่าที่ผู้ใช้เพิ่มเองใช้ `WMM_CAT` ตามหมวด. มัดที่เล่นใน 7 วัน (จาก `o.lifts`) = สีแดงเข้ม `.tr` + "เล่นล่าสุด X วันก่อน".
- แผนสัปดาห์บนมือถือ: ทุกครั้งที่ render หน้า Workout จะเลื่อนแนวนอนให้วันนี้อยู่ช่องแรก (`wpScrollToday`).
- ท่าเริ่ม/ท่าสุด แสดงเป็นภาพเคลื่อนไหว (`.wst-an`: ซ้อน 2 รูป crossfade 2.6 วิ วนซ้ำ) ทั้งในวิธีเล่นและรูปเล็กหัวหน้าบันทึก · แตะ = สลับเป็นภาพแยก · prefers-reduced-motion = ภาพแยก.
- รูปคนจริงท่า bodyweight เดิม: `WO_PACK3` (ชื่อท่า→img/ex/<slug>.jpg) ใส่ให้เฉพาะท่าที่ยังไม่มีรูป. มีแล้ว: Jumping Jack, Lunges · รอ: High Knees.

## Health Insight — ผลตรวจตา `woEyeCard()` (9 ธ.ค. 2026)
- รูปแบบเดียวกับผลตรวจสุขภาพประจำปี: `woCkCard()` แยกเป็น renderer ทั่วไป `woCkCardX(C)` (config: D.years, S spec, G groups, title, add, cur/selFn, view/viewFn, isDone/doneFn, cls, cmp, sumT, nx, extra). ตรวจตาใช้ spec `WO_EYS` (ค่าแยก `key_r`/`key_l`) + กลุ่ม `WO_EYG`, view `wo_ey_view`, ติ๊ก `wo_eye_done`, แถบแผนแพทย์ `woEyeHead`.
- kind ใหม่ใน `woCkLv/woCkSide/woCkRng/woCkBar`: `va` (20/x: ≤25 ปกติ, ≤60 ควรดูแล) และ `abs` (|ค่า| ≤ lo ปกติ, ≤ hi ควรดูแล — ค่าสายตา).
- Data: localStorage `wo_eye_v1` + sync key `health__eye` {exams:[{d,y,place,doctor,plan,v:{},summary[],advice[]}],ts}. **เพิ่มผล = Claude อ่านรูปแล้วรัน `woEyeMerge({...})` ในแท็บแดชบอร์ดจริง** — ห้ามใส่ข้อมูลสุขภาพจริงในโค้ด/ไฟล์ทดสอบ (repo สาธารณะ). 9 ธ.ค. 2026 (รามาธิบดี, ก่อนเลสิก) นำเข้าแล้ว.
- กดแถว/ไทล์ใดก็ได้ในการ์ดผลตรวจ (ทั้งตรวจสุขภาพประจำปีและตรวจตา) → `woCkInfo(el)` เปิดรายละเอียด: ค่าของคุณ + แถบช่วงปกติ, คืออะไร, ทำไมสูง/ต่ำ (ฝั่งที่ตรงกับค่าจะไฮไลต์แดง), ส่งผลอะไร, ดูแล/รักษา, ควรหลีกเลี่ยง, ควรพบแพทย์เมื่อ, ประวัติค่าทุกครั้ง. เนื้อหา `WO_CKI[key]` (ค่าตา key_r/_l ใช้ key ฐาน) = [what, hi, lo, effect, care, avoid, doctor]. `_woCkReg[cls]` เก็บ spec/ข้อมูลที่ render ล่าสุด. เพิ่มค่าใหม่ใน spec → เพิ่ม `WO_CKI` ด้วย.
- **Mobile layout A (12 Dec 2026, canvas page "Workout มือถือ · Bodyweight บนสุด", board BW1).**
  - Below 760px, the hero + stats row (`.wb-r1`) is hidden behind a slim strip `wrSlim` (streak · week minutes/goal · readiness). Tap the strip to toggle with `wrHeroTg`, which sets `body.wr-hero-open` and localStorage `wo_hero_open`. Today's card `wrTodayA` is therefore the first card.
- **Learned exercise order.**
  - `wrSetDone` records `S.ord`, the order in which each exercise got its first done set.
  - `wrSessSave` stores `o.ordLog` as `[{pg,d,ids}]` (kept in `woSyncObj`, last 60).
  - `wrOrdLearn` averages the normalised position over the last 8 sessions of that program. `wrOrdItems` applies the order when the mode is `auto` (localStorage `wo_ord_mode`) and there are ≥2 sessions.
  - Today's card shows numbered rows (`.wb-no`, first = `.f`) with the tag "เรียงตามที่คุณเล่นจริง · n ครั้งล่าสุด". The `wrOrdToggle` button switches to program order (ตามโปรแกรม) and back.
  - `wrSess` starts sessions in the same order.

## ยอดยกรวม แบบ Hevy (`wl*`, 12 ธ.ค. 2026 — mockup LF แบบ A)
- **ปริมาณยก (volume)** = Σ น้ำหนัก × ครั้ง ของทุกเซ็ตใน `o.lifts`. ถ้าเป็นท่า bodyweight (w=0) จะประมาณจากน้ำหนักตัวด้วย `wlBw()` (ค่าล่าสุดจาก `woH`, ถ้าไม่มีใช้ 70) × ค่าตัวคูณในตาราง `WL_BWF` (push-up 0.64, pull-up 1.0, dip 0.9, squat 0.7, plank 0, ...). ตัวที่คำนวณคือ `wlRecKg`.
- `wlAgg(o,a,b)` → {kg, sets, reps, push, plank, days, km (ระยะทางจาก Fitbit), akcal (kcal จากการขยับ)}.
- ตัวเปรียบเทียบ `WL_CMP` (20 กก. ถังน้ำ → 42,000 กก. เครื่องบิน) ผ่าน `wlCmp(kg)` → {txt,ic}. ถ้าคูณได้ไม่ถึง 1.5 ใช้คำว่า "1 คัน". `wlNext(kg)` = ต้องยกอีกเท่าไรจะถึงระดับถัดไป. รูปประกอบเป็น SVG ในตาราง `WL_ILL`.
- **การ์ดหลังเล่นเสร็จ** `wlDone(D)` (`#wl-ov`): `wrSessSave` เรียกเมื่อ kg>0 แทน toast แบบเดิม. แสดงนาที/เซ็ต/ครั้ง, สถิติใหม่ (PR) และระดับถัดไป. ปุ่ม "แชร์สตอรี่" `wlShare()` วาด canvas ขนาด 1080×1920 แล้วส่งให้ `navigator.share` (ถ้าแชร์ไม่ได้จะดาวน์โหลด PNG แทน). `wlDone` จะปิดการ์ดเก่าก่อนเปิดใหม่เสมอ.
- **การ์ดสรุป** `wlSumHtml(o)` อยู่บนสุดของ `.wb-side` (ใน `woLibHtml`). สลับช่วงด้วย `wlPer('week'|'month'|'all')` (`_wlPer`): มียอดรวม, ตัวเปรียบเทียบ, % เทียบกับช่วงก่อน, กราฟแท่ง (สัปดาห์ 7 แท่ง / เดือนเป็นรายวัน / ทั้งหมด 6 เดือน), และช่องเล็ก push-up, plank, ระยะเดิน Fitbit (`WL_KM`), kcal เทียบเป็นข้าวมันไก่ (จานละ 600 kcal). ลูป Fitbit ย้อนหลังได้ไม่เกิน 400 วัน.
- smoke: `workout lifted total`.

## บันทึกเซ็ตด้วยรูปผ่าน Rudy (LINE) — 12 ธ.ค. 2026
- **วิธีใช้:** ส่งรูปเครื่องเล่น ดัมเบล หรือบาร์ ให้ Rudy ใน LINE → Rudy บันทึก**เซ็ตถัดไปที่ยังไม่ได้ทำ**ของท่านั้นในเซสชันวันนี้ แล้วตอบว่าเป็นเซ็ตที่เท่าไร พร้อมบอกเซ็ตต่อไปและเวลาพัก
  - พิมพ์ "12" / "50 กิโล" / "หนักมาก" = แก้เซ็ตล่าสุด · "ยกเลิกเซ็ต" = ยกเลิกเซ็ตล่าสุด · "จบ" = จบเซสชัน
  - พิมพ์บอกเซ็ตเองโดยไม่ส่งรูปก็ได้
- **Sync:** เซสชันที่กำลังเล่น (`wo_sess_v1`) ซิงก์ผ่าน key `workout__sess`
  - `wrSessKeep` → `wrSessPush` (หน่วง 1.2 วิ)
  - จบหรือทิ้งเซสชัน → `wrSessEnd` ส่ง `{none:1}` และเก็บเวลาไว้ใน localStorage `wo_sess_end` กันไม่ให้ดึงเซสชันเก่ากลับมา
  - `wrSessAdopt` รับเซสชันที่ ts ใหม่กว่า มาจาก `woPull` และจาก `wrSessPoll` (ทุก 6 วิ ระหว่างที่หน้าบันทึกเปิดอยู่)
- **ฝั่งแอป:**
  - แถบ `.wr-live` "กำลังเล่นอยู่" อยู่บนสุดของแถบ Workout → `wrSessOpen()`
  - เซ็ตที่มาจาก Rudy มี `rd:1` ชิปขึ้น 📷 (class `rd`)
  - `wrSess()` จะใช้เซสชันของ Rudy วันนี้ต่อ (มี `rudy:1` และมีเซ็ตที่ทำแล้ว) และเพิ่มท่าที่ขาดเข้าไป
  - แถบท่า (strip) แสดงแม้ไม่ได้เล่นตามโปรแกรม ถ้ามีหลายท่า
- **Rudy สั่งจบ:** เซสชันจะมี `fin:1` และ `min` → ตอนเปิดแอปครั้งถัดไป `wrSessAdopt` จะเรียก `wrSessSave` ให้เอง และขึ้นการ์ดสรุปยอดยก
  - `rec.sid = S.t0` กันบันทึกซ้ำเมื่อเปิดหลายเครื่อง
- **ท่าใหม่จาก Rudy:** อยู่ใน `S.newEx` → ตอนรับเซสชัน แอปจะเพิ่มเข้า `o.ex` (desc "เพิ่มจาก Rudy")
- **GAS** (`gas/rudy-agent.gs`, ฟังก์ชัน `rw*`):
  - เครื่องมือ: `log_workout_set`, `edit_last_set`, `undo_last_set`, `finish_workout`, `get_workout_session`
  - ถ้ายังไม่มีเซสชัน: เริ่มจากโปรแกรมในแผนวันนี้ (`workout__plan`) ที่มีท่านั้น ถ้าไม่มีใช้โปรแกรมไหนก็ได้ที่มีท่านั้น ถ้าไม่มีอีกเริ่มเป็นท่าเดี่ยว · ใช้ลำดับท่าที่เรียนรู้ไว้ (`ordLog`) · ค่าตั้งต้นของเซ็ตเอามาจากครั้งก่อน
  - ใส่บริบทออกกำลังไว้ในคำสั่งระบบ (`rwPromptCtx_`) เฉพาะเมื่อส่งรูป ข้อความสั้นไม่เกิน 20 ตัวอักษร หรือมีคำเกี่ยวกับยิม
  - `rwTest()` = ดูสรุปเซสชัน (อ่านอย่างเดียว)
- smoke: `rudy workout session` / `rudy workout finish`

### Readiness แบบ Google Health (13 ธ.ค. 2026) — แทนสูตรวันที่ 5 ธ.ค.
- แอป Google Health (Daily readiness) ใช้ 3 ปัจจัย คือ HRV · การนอนช่วงหลัง · ชีพจรพัก และให้ป้าย Good/Fair/Poor → `woReady0` เปลี่ยนเป็นโมเดลบวกตรงๆ: `63 + 1.0×(HRV % จากปกติ) − 1.5×(ชีพจรพัก − ปกติ)` และหักเรื่องการนอนเฉพาะเมื่อนอนช่วงหลัง (คืนล่าสุด 65% + 3 คืนก่อน 35%) เฉลี่ยต่ำกว่า 5.5 ชม. (−6/ชม.) หรือหลับลึก <12% (−2) · ไม่มีปัจจัยภาระออกกำลังแล้ว (Google ไม่ใช้)
- ค่าปกติใช้ `woBase` = median 30 วันก่อนหน้า (ต้องมี ≥3 ค่า) และตัดค่าที่ห่างจาก median 7 ค่าล่าสุดเกิน 35% · ป้ายปัจจัย `WO_RG` ดี/พอใช้/ต่ำ:
  - HRV: ≥ +7% = ดี · ≤ −15% = ต่ำ
  - ชีพจรพัก: ≤ ค่าปกติ = ดี · ≥ +2 = ต่ำ
  - การนอน: ช่วงหลังเฉลี่ย ≥ 5.75 ชม. = ดี · ≥ 4.75 ชม. = พอใช้
- ค่าคงที่ได้จากเทียบกับคะแนนในแอปจริงของคุณเดช 7 วัน (6–13 ธ.ค.): คลาดเฉลี่ย ~2 คะแนน (สูตรเดิมคลาด ~9 และวันที่ HRV พุ่งได้ 68 ขณะที่แอปให้ 90) · ไม่ได้เก็บตัวเลขจริงไว้ใน repo
- `woFbrCal` (ปรับสเกลจากคะแนนที่กรอก) ทนค่าแปลกขึ้น: ตัดวันที่ห่างจากเส้นเกิน 20 คะแนน ต้องเหลือ ≥5 วัน ความชัน 0.5–2 และใช้เฉพาะเมื่อทำให้คลาดน้อยลงจริง
- smoke: `readiness (Google-style)` (ข้อมูลสังเคราะห์ แทน woFb ชั่วคราว)

## เปลี่ยนโปรแกรมวันนี้ (31 ธ.ค. 2026 — "เปลี่ยนได้ เช่นวันนี้จากที่ body weight เป็นอก")
- ปุ่ม "⇄ เปลี่ยน" `.wb-sw` ใต้ชื่อโปรแกรมในการ์ดวันนี้ (`wrTodayA`, มีทั้งวันโปรแกรมและวันพัก) → `wrSwDlg`
- เลือกโปรแกรมที่มี / วันพัก → `wrSwSet(pid|'rest')`: แก้เฉพาะวันนี้ `wpMat(P,TODAY_STR)` (ลบ prog/rest เดิม ใส่อันใหม่) · ตารางประจำสัปดาห์ `P.tpl` ไม่เปลี่ยน
- "สร้างโปรแกรมตามส่วน" `wrSwPart(cat)`: อก/หลัง/ช่วงล่าง/แขน/ไหล่ จากท่าในคลังที่ `x.cat` ตรง (สูงสุด 6 ท่า, 12 ครั้ง×3 หรือ 45 วิ×3, พัก 90 วิ) → เพิ่มใน o.progs ชื่อเป็นชื่อส่วน แล้วตั้งเป็นวันนี้ · ซ่อนปุ่มถ้ามีโปรแกรมชื่อนั้นแล้ว
- smoke: `workout switch today program`

## บันทึกน้ำหนัก: เซ็ตถัดไปใช้ค่าของเซ็ตที่เพิ่งเสร็จ (31 ธ.ค. 2026)
- `wrSetDone`: หลังกด "เสร็จเซ็ต" เซ็ตถัดๆ ไปที่ยังไม่เสร็จและยังไม่ได้แก้เอง (`!dn && !ed`) จะได้ w (และ r/s ถ้ามี) ของเซ็ตนั้น · เซ็ตที่ปรับเองแล้วไม่ถูกทับ
- smoke: `next set copies previous weight`

## modal ล็อกพื้นหลัง (31 ธ.ค. 2026 — ทุก modal)
- MutationObserver ดู class `open` ของ #overlay → body `position:fixed` + `top:-scrollY` (iOS Safari) · ปิดแล้วคืนตำแหน่งเลื่อน · `html.modal-lock`
- `.modal{overscroll-behavior:contain}` · touchmove บน overlay ถูกกันถ้าไม่มีกล่องที่เลื่อนได้จริงใต้นิ้ว (กรอบสั้นเลื่อนไม่ได้ = ล็อก)
- smoke: `modal locks background scroll`

## เวลาเริ่ม–จบของแต่ละท่า (31 ธ.ค. 2026)
- `wrT0(e)` ตั้ง `e.t0` ตอนแตะท่าครั้งแรก (wrAdj / wrSetVal / wrSetDone) · ถ้ากดเสร็จเลยโดยไม่ปรับค่า = เวลาที่ท่าก่อนหน้าจบ (หรือเวลาเริ่มเซสชันถ้าเป็นท่าแรกภายใน 15 นาที)
- `wrSetDone` จด `st.t` และ `e.t1` · `wrSessSave` เก็บ `t0/t1` ในแต่ละ lift
- แสดง: การ์ดวันนี้ใต้ชื่อท่า `wrTodaySpan` (เซสชันที่กำลังเล่น = สีแดง "กำลังเล่น" / บันทึกแล้ว = สีเขียว "07:12–07:20 · 8 นาที") · ในหน้าบันทึกต่อจากจุดเซ็ต `.wf-tm` · แตะค้างจุดเซ็ตเห็นเวลาเสร็จ (title)
- บันทึกก่อน 31 ธ.ค. ไม่มีเวลา (ไม่แสดง)
- smoke: `exercise start/end times`
- (31 ธ.ค. 07:15) รูปแบบเวลาเป็น "เริ่ม 06:52 · เสร็จ 07:11 (19 นาที)" / "เริ่ม 07:12 · กำลังเล่น 3 นาที" · ท่าที่ไม่มี e.t0 แต่มีเวลาเซ็ต (st.t) ใช้เวลาเซ็ตแรก–ล่าสุดแทน
- แถบ "กำลังเล่นอยู่" (`wrLiveHtml`): แสดง "เริ่ม HH:MM" ของเซสชัน (d.t0) + เวลาพักที่เหลือ `.wrl-r` (อัปเดตทุกวินาที, แถบสีลดลงตามเวลา, หมดแล้วเป็นสีเขียว "พักครบแล้ว · ไปเซ็ตถัดไป") · smoke `live bar shows rest left`
- (31 ธ.ค. 07:24) `closeModal` ในแท็บ Workout (body.pg-training) เรียก `renderWorkout` (หน่วง 40ms) → แถบ "กำลังเล่นอยู่"/เวลาท่าขึ้นทันทีหลังปิดหน้าบันทึก ไม่ต้องเปิดแอปใหม่ · smoke `live bar appears after closing session`
- ท่าที่มีเซ็ตเสร็จก่อนระบบจดเวลา (เซ็ตไม่มี st.t): `e.t0=-1` = ไม่รู้เวลาเริ่ม → แสดงแค่ "เสร็จ HH:MM" (ไม่แสดงเริ่ม=เสร็จ 1 นาทีแบบผิดๆ)
- (31 ธ.ค. 07:28) `wrTodaySpan(o,id,plan)`: "เสร็จ HH:MM" แสดงเฉพาะเมื่อทำครบจำนวนเซ็ตตามแผน (it.sets) · ยังไม่ครบ = "เริ่ม 07:22 · ทำแล้ว 1/3 เซ็ต · ล่าสุด 07:23" (สีแดง) ทั้งจากเซสชันที่กำลังเล่นและ lift ที่บันทึกแล้ว · smoke `finish time only after last set`

## รายละเอียดความสำเร็จ (31 ธ.ค. 2026)
- การ์ดในกล่อง "ความสำเร็จ" (`wrBadges`) เป็นปุ่ม → `wrBadgeDlg(i)`:
  0 ต่อเนื่อง (ตอนนี้/ดีที่สุดใน 365 วัน, ระดับ 3–60 วัน, ปฏิทิน 30 วัน) · 1 จำนวนครั้ง (ระดับ 10–200, รายการล่าสุด 12) · 2 10,000 ก้าว (กราฟ 30 วัน + เส้นเป้า, วันที่ทำได้)
  3 วิ่ง (ไกลสุด, ระดับ 1/3/5/10/21 กม., รายการ) · 4 150 นาที/สัปดาห์ (กราฟ 12 สัปดาห์) · 5 นอน 7 ชม. (กราฟ 14 คืน)
- helper `wrBars` (แท่ง + เส้นเป้าประ), `wrTiers` (ระดับ + แถบไปยังระดับถัดไป), `wrDD` (วันที่ไทยสั้น) · smoke `achievement detail dialogs`

## มัดกล้ามเนื้อในรายการท่า (31 ธ.ค. 2026 — canvas "Workout · แสดงมัดกล้ามเนื้อแต่ละท่า" แบบ B)
- การ์ดวันนี้ (`wrTodayA`) แต่ละแถว: รูปท่าห่อด้วย `.wb-thw` + หุ่นจิ๋ว `.wb-mb` มุมขวาล่าง (`wmbBadge` → `wmbSvg`: หุ่นแบบง่าย WMB_F/WMB_B, หน้าหรือหลังตามมัดหลัก `wmbSide`, หลัก = #ff3b47, รอง = แดงจาง) · ชื่อมัดหลัก ≤2 ต่อท้ายจำนวนครั้ง `.wb-mn` (`wmbName`, ชื่อย่อ WMB_S)
- แตะหุ่น หรือแตะค้างที่รูป 450ms (`wmbPD`, กัน click ที่ตามมา) → `wmbDlg`: แผนที่กล้ามเนื้อ low-poly เดิม (img/wo-musclemap.jpg + WMM_P) ไฮไลต์มัดหลัก/รอง + รายชื่อเต็ม + ปุ่มไปหน้าวิธีเล่น/บันทึก
- ข้อมูลมัด = `wmmOf(x)` (WMM_EX ตามชื่อท่า / WMM_CAT ตามหมวด) · smoke `muscle mini badge`

## สิ้นสุดวันนี้ + สรุปเทียบครั้งก่อน (31 ธ.ค. 2026 — canvas "Workout · ปุ่มสิ้นสุดวันนี้" แบบ A ตาราง)
- การ์ดวันนี้: มีเซสชันวันนี้ที่ทำแล้ว ≥1 เซ็ต → ปุ่มขาวใหญ่ `.wr-end` "⏹ สิ้นสุดวันนี้" → `wrEndDay()` → `wrSumDlg('pre')` (พรีวิวก่อนบันทึก: แก้ไข = กลับหน้าบันทึก / บันทึก = `wrSumSave` → `wrSessSave(1)` แบบเงียบ ไม่เปิดการ์ดสตอรี่ wlDone)
- ในหน้าบันทึก ปุ่ม "จบ & บันทึก" และ "จบ & ดูสรุป" ก็ไปที่สรุปเดียวกัน (ซิงก์จาก Rudy `r.fin` ยังเรียก `wrSessSave()` ตรงเหมือนเดิม)
- บันทึกแล้ว (มี lifts วันนี้ และไม่มีเซสชันค้าง) → ปุ่ม "📊 ดูสรุปวันนี้" → `wrSumDlg('saved')` (ข้อมูลจาก o.lifts) + ปุ่ม "การ์ดสตอรี่" (`wrSumStory` → wlDone)
- `wrSumData`: 4 ตัวเลข เวลา (เทียบ log โปรแกรมเดียวกันครั้งก่อน) · ยกรวม kg (`wlRecKg`, % เทียบครั้งก่อนของโปรแกรม; ไม่มีโปรแกรม = รวมบันทึกล่าสุดของแต่ละท่า) · เซ็ต ทำ/แผน · ดีขึ้น n ท่า
- รายท่า: เซ็ตที่ดีที่สุด (`wrTop`, กก.×(1+ครั้ง/30)) เทียบบันทึกล่าสุดก่อนวันนี้ของท่านั้น ±1% = เท่าเดิม · `wrDelta` แสดง ±กก. (ถ้าน้ำหนักเปลี่ยน) ไม่งั้น ±ครั้ง/วินาที · PR = ดีกว่าทุกครั้งที่ผ่านมา · ไม่มีประวัติ = "ครั้งแรก"
- smoke: `end workout summary vs last time`

## Health Insight แท็บย่อยบนมือถือ (2 ม.ค. 2027)
- หน้ายาว ~8,000px บนมือถือ → แบ่ง 4 กลุ่ม (`woInsightHtml`): ภาพรวม (fresh, hero, ไทม์ไลน์, ดีที่สุด/แย่ที่สุด) · กิจกรรม (ก้าว, นาทีออกกำลัง, ปฏิทิน, ประวัติ) · นอน·หัวใจ (นอน, RHR, HRV, ความสัมพันธ์) · ตัวชี้วัด·ผลตรวจ (การ์ดนาฬิกา aside, น้ำหนัก, Evolt, ผลตรวจประจำปี, ตา)
- กลุ่ม = `.woi-g{display:contents}` + `data-g` · <760px ซ่อนกลุ่มอื่นตาม class `hg-*` บน `.woi-L` · แถบ `.woi-hg` sticky · `woHGSet` สลับโดยไม่ render ใหม่ · จำใน `wo_hg` · คอมเห็นครบเหมือนเดิม (แถบซ่อน)
- smoke: `health insight sub-tabs`

## แผนครั้งหน้า (2 ม.ค. 2027 — mockup D)
- หน้าสรุป (`wrSumDlg`) มีส่วน "ครั้งหน้าลองแบบนี้": `wrNextSug` (double progression) — มีน้ำหนัก: ครบทุกเซ็ตและถึงครั้งเป้า (program item reps || x.reps || 10) → +2.5 กก. (<10 กก. → +1) ไม่งั้นน้ำหนักเดิม +1 ครั้ง · ไม่ครบเซ็ต = ทำซ้ำเหมือนวันนี้ · BW +1 ครั้ง · จับเวลา +5 วิ
- ติ๊ก = บันทึกลง `o.next[exId]={w,r,s,at}` (pre: ตอนกดบันทึก `wrSumSave`; saved: ปุ่ม "ใช้แผนครั้งหน้า") · ไม่ติ๊ก = ลบของเดิม
- `wrSess` เซสชันใหม่: `wrNextFill` ใส่ค่าจาก o.next ให้ทุกเซ็ต (`e.nx=true`) · smoke: `workout next-time plan`
