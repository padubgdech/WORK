# Notifications (แจ้งเตือน) — design B (timeline) + C (alarms / one combined LINE message), 12 Dec 2026

**GAS `gas/rudy-notify.gs`** (LINE project):
- Trigger **`ntfTick` every 5 min** (install: run `ntfSetup`). It collects everything that is due and sends **one** LINE push
  (`pushToSelf(text, quick)` → `ntfMsg_` adds quick-reply buttons that send text back to Rudy). It also logs to `ntf_log` (the bell)
  and adds the text to `rudy_hist`, so replies such as "เตือนอีก 10 นาที" or "เลื่อนทั้งหมด 1 ชม." are understood by the agent.
- Types:
  - `ev`: calendar event starts within `lead` minutes (+30 if it has a location and `travel` is on).
  - `task`: at `task.time`, tasks whose End Date (or Action Date) is today and not done.
  - `rem`: custom reminders (`ntf_rem`, repeat daily/weekdays/weekly/monthly).
  - `trip`: flight check-in (24 h before a `flight` booking in `trip__all`) and items not packed (19:00 the day before `start`).
- Quiet hours (default 22:00–07:00): items are held in `ntf_q` and sent when the quiet period ends. Calendar events still go out.
- Dedupe: `ntf_sent` keys, pruned after 3 days. Kill switch: Script Property `NTF_OFF=1`.
- Alarms (`ntf_alarm`): the iPhone Shortcut **"Rudy Alarms"** calls `GET ?action=ntfAlarms&k=<NTF_ALARM_KEY>`, which returns
  `{alarms:[{time,label,repeat}]}` for alarms that are on, not yet sent, and due within 30 h, then marks them sent. `authGuard_` lets
  this request through via `ntfAlarmKeyOk_`. The key is created by `ntfAlarmKey_()`. The dashboard shows the URL (action `ntfShortcut`) —
  never paste it into code or chat. Automation runs at 21:00. For alarms that are urgent the same day, `sc.html` opens
  `shortcuts://run-shortcut?name=Rudy%20Alarms`.
- API (route in dashboard-extra.gs; `/^ntf/` actions): `ntfGet` (settings, log, unread, today/tomorrow timeline, rems, alarms),
  `ntfCount`, `ntfRead`, `ntfSet` (s=JSON partial), `ntfRem` (add: t,d,hm,rep · op=del,id), `ntfAlarm` (add: hm,d,rep,label ·
  op=on/del), `ntfShortcut` (returns k).
- Rudy agent tools: `set_reminder`, `cancel_reminder`, `set_alarm` (returns `sendNow` + link to sc.html), `cancel_alarm`.
  Current reminders and alarms are listed in the system prompt (`rudyNtfText_`).

**Frontend (`ntf*` in index.html):**
- Bell `.ntf-bell` in `.topbar-r` (badge `#ntf-badge`, polls `ntfCount` every 5 min).
- Panel `#ntf-ov` (right drop-down on desktop, bottom sheet below 760px):
  - Tabs วันนี้ / พรุ่งนี้ (timeline `.ntf-tl`, `.past` / `.nx`) / ประวัติ (`.ntf-li`, marks read). Quick add-reminder form at the bottom.
  - ⏰ view: alarms with toggle/delete, add form, and the Shortcut set-up steps with a copy-URL button.
  - ⚙︎ view: B-style cards with chips per type, plus quiet-hours selects.
- `sc.html` = "send alarms to iPhone now" page.

**12 Dec evening additions:**
- **`wo` type (exercise).** At `wo.time` (default 18:00): if today's `workout__plan` has non-rest items and there is no log ≥5 min in
  `workout__all` and no Fitbit session, send a reminder. Also once a day at 09:00: Fitbit not synced for ≥2 days (based on the newest
  `health__fitbit.days` entry). Settings card shows time chips and the Fitbit chip; the timeline shows "เช็กแผนออกกำลังกาย".
- **LINE quota saver.**
  - `doPost` stores `pending_reply` (replyToken) for text and image messages.
  - `processMessage` moves it into the global `_replyTok`.
  - `pushToSelf` first tries `ntfTryReply_` (Reply API, free). If the token has expired, it falls back to push.
  - Monthly stats go in `ntf_reply_stats`.
  - Action `ntfQuota` returns `{limit, used, reply}`. The usage comes from LINE's `/v2/bot/message/quota` + `/quota/consumption`.
  - The settings view shows a usage bar (`#ntf-quota`).

**2 Jan 2027 — `tl` type (timeline blocks + routines).**
- `ntfTlItems_` reads `ui__fplan` (`sched[day]` blocks with stored name `n`, routines `rtd[day] || rt || NTF_RT0_`). Fires in
  `[start − lead, start + 10 min)`, dedupe key `tl:<day>:<b:id|r:id>:<start>`. Settings `tl:{on,lead:0|5|10,rt}` (card in ⚙︎ view).
- Not held by quiet hours (user scheduled it). Shown in the bell timeline via `ntfUpcoming_`.
