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
