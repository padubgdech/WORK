# Calendar tab

Calendar views month/agenda/timeline.

- Calendar tab rebuilt (3 Nov, from Dech's mockup "Rudy Calendar — Multi-day Mockups", A+C+D): views เดือน / รายการ / ไทม์ไลน์
  (`calView`, localStorage `cal_view`). Data: one call `getRangeEvents` (dashboard-extra.gs: from,to → events {id,title,allDay,date,
  endDate inclusive,startTime,endTime,location}) cached per grid range in `calMonthCache` (`calInvalidate()`), plus tasks from
  `allActiveTasks` (actionDate–endDate, colour by priority). Spans = tasks + all-day events (bars, lanes via `cvLanes`); dots = timed
  events. Month: Mon-first weeks, bar label full on today's segment ("· 1–7 พ.ย. · วันที่ 3/7"), "ต่อ · วันที่ a–b" otherwise.
  Agenda: mini calendar + "ช่วงยาวเดือนนี้" progress + list (multi-day all-day events = block with inner timed events).
  Timeline: rows งาน / ทริป / นัดหมาย, today line, 3 summary cards. Clicks: bar → task popup (tcCard) / event popup (cancel);
  day → day popup (+ งาน / + นัดหมาย → Rudy chat in event mode). Old per-day functions (loadCalDay, cellChips…) are now unused.
- **Fast open (8 Dec 2026):** events per grid range are kept in localStorage `cal_ev_v1` (8 newest ranges) and all active tasks in `cal_tasks_v1`.
  `renderCal` draws from memory/localStorage at once and refreshes in the background (`calFetch`, one live fetch per range per session — `_calLive`;
  concurrent callers queue on `_calBusy[key]`); re-renders only if the data changed. `calPrefetch()` runs 2.5 s after live main data: fetches this
  month + next month. After a live fetch the neighbouring months are prefetched. `calInvalidate()` also clears `_calLive`.
