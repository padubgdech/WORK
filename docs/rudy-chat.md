# Rudy chat (floating)

Floating Rudy chat panel `rc*`.

- Rudy chat (3 Nov, design "แชท Rudy 1" on the canvas): floating `#rudy-fab` bottom-right (mobile: above tab bar) → `#rudy-chat` panel.
  No new GAS code: `askRudy` (existing, Gemini 2.5 Flash) only classifies/extracts → JSON {type task|event|note|query|chat, name, date,
  startTime, endTime, priority, location, note, queryDate, reply}. Confirm card (ยืนยัน/แก้ไข) then calls existing `addTask`
  (name/date/endDate/priority/note) or `addCalendarEvent` (name[+ " @ location"], date, startTime, endTime). Notes go to `rudy_notes`
  locally (📝 chip skips AI). Queries are answered from dashboard data (`rcSummary`), not Gemini. Prompt is English to keep the
  GET URL short (prompt is double-encoded). History in localStorage `rudy_chat_v1` (last 60).
  All-day / multi-day events (3 Nov): Gemini returns `allDay` + `endDate`; card shows range; confirm → new GAS action
  `addAllDayEvent` (dashboard-extra.gs: name, date, endDate inclusive → CalendarApp.getDefaultCalendar().createAllDayEvent).
  Events without a clock time are all-day. Greeting is computed live in `rcRender` (not stored).

- **Model chain (12 Dec 2026):** new `gas/gemini-chain.gs` → `geminiGenerate_(payload)` tries `gemini-4-hydrogen` → `gemini-3.8-flash` →
  `gemini-3.5-flash-lite` (free tier: 20/20/500 per day). Quota/5xx/404/slow (>25 s) → model skipped via Script Property `gemskip_<model>`
  (daily 429 → until Pacific midnight ≈ 15:00 TH; per-minute 429 → 65 s). Last model always tried. Thinking models get
  `thinkingConfig.thinkingLevel:'low'` (retried without it on a 400 about thinking). `askGemini` (รหัส.gs — Rudy LINE + `askRudy`) and
  `aiReadBooking_` both use it. Editor tools: `gemListModels`, `gemStatus`, `gemResetSkips`, `gemTest`. Last model used: property `gem_last`.
  Frontend: `api()` timeout 65 s for `askRudy`; Rudy panel / workout / trip suggestion timers 70 s.
- **Rudy agent (12 Dec 2026):** `gas/rudy-agent.gs` — Gemini function calling. Tools: `get_tasks` (date/overdue/active/completed + query),
  `get_events` (range), `add_task` (date/endDate/priority/note/repeat/pin), `update_task` (done/move/clear_dates/priority/name/pinned),
  `add_event` (timed or all-day), `search_my_data` / `read_my_data` (note-html Sheet = all synced keys: notes nx_*, journal, trip, workout, health; HTML stripped).
  No delete tools. Every request gets a snapshot (today/overdue tasks with ids + today's events) from `getMainData_` cache. Up to 5 tool rounds;
  model pinned after the first reply (thought signatures). Routing: short/simple → Lite first; long/question/multi-command → Hydrogen first (`rudyComplex_`).
  Shared history web+LINE in Script Property `rudy_hist` (10 turns). Internal calls run with `_dxInternal_=true` (passes `authGuard_`), then `dxMainDirty_()` after writes.
  Web: route `rudyAgent` (dashboard-extra.gs) → `{agent:1, ok, reply, acts:[{ok,label}], model, wrote}`; frontend `rcAgent` for free text (chips งาน/นัดหมาย keep
  the old confirm card via `rcLegacy`); falls back to `rcLegacy` if `!r.agent||!r.ok`. Bubble shows action rows (`.rc-act`, `.bad` = failed) + model label; `rcAgentRefresh` reloads data.
  LINE: `processMessage` calls `rudyAgentLine_(userMessage)` just before `detectIntent`; null → old flow. Kill switch: Script Property `RUDY_AGENT_OFF=1`.
- **Memory / LINE images / AI briefs (12 Dec 2026, rudy-agent.gs):**
  - Long-term memory: Script Property `rudy_mem` `[{id,t,ts}]` (≤8.5 KB), tools `remember(fact)` / `forget(id)`, injected into every system prompt; no passwords/account numbers/health.
  - LINE images: `doPost` stores `pending_message = "[[IMG:<messageId>]]"` for image messages (needs the LINE webhook deployment updated); `processMessage`
    sends that straight to `rudyAgentLine_` right after the pending props are deleted (before help/menu/review handlers). Image fetched from
    `api-data.line.me/v2/bot/message/<id>/content`, sent as `inline_data`, always Hydrogen-first. Without a caption Rudy summarises + proposes and asks; history keeps the extracted data so "ทำเลย" works next message.
  - Briefs: `rudyBriefPush_('morning'|'evening')` at the top of `morningRoutine` / `eveningReview` (before the existing Flex). One Gemini call with real data
    (today/overdue/next 7 days/events, or done/open/tomorrow), pushed to LINE and added to `rudy_hist` so "เลื่อนตามที่แนะนำ" works. Off switch `RUDY_BRIEF_OFF=1`. Test: `rudyBriefTest`.

- 12 ธ.ค. 2026: ส่งรูปเครื่องเล่น/น้ำหนักใน LINE → บันทึกเซ็ตถัดไปของเซสชันออกกำลัง (เครื่องมือ log_workout_set ฯลฯ) — รายละเอียดใน docs/workout.md
