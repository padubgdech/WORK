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

## ซิงก์ทริปเข้าปฏิทิน (13 ธ.ค. 2026)
- `cvTrips(B)` อ่านทริปจาก `tpLoad()` (localStorage `rudy_trips_v1` / sync key `trip__all`; เรียก `tpPull` ถ้าไม่ได้ดึงมาเกิน 15 วินาที — เมื่อได้ข้อมูลใหม่ tpPull จะ `renderCal()` ถ้าหน้าปฏิทินเปิดอยู่)
  - แต่ละทริปเป็นแถบสีทริป `{kind:'trip', cat:'trip'}` ตั้งแต่ start ถึง end
  - การจองที่มีวันที่ (`t.book`) เป็นจุด `{kind:'tbook'}` พร้อมไอคอนตาม TP_BOOK
- กันซ้ำใน `cvBuild`:
  - นัดทั้งวันจาก Google Calendar ที่ชื่อตรง/คล้ายชื่อทริป และวันทับกัน (กรณีเคยกด "ลงปฏิทิน" `tpToCal`) จะไม่แสดง ใช้แถบทริปแทน
  - การจองที่วันและเวลาตรงกับนัดใน Google Calendar ใช้นัดจาก Google แทน
- แตะแถบทริปหรือการจอง → `cvOpenTrip(id)`: ช่วงวัน, จำนวนวัน, อีกกี่วัน/วันที่เท่าไร, เส้นทาง, รายการจอง + ปุ่ม "เปิดหน้าทริป" `cvGoTrip` (ตั้ง cur แล้วไปแท็บทริป)
- ทุกที่ที่เรียก `cvOpenItem` ใช้ kind ของรายการแล้ว (เดิมเขียนตายตัวเป็น 'event'): จุดในเดือน, รายการ, ป๊อปอัปวัน, การ์ด "ถัดไป"/"ทริปถัดไป"
- smoke: `calendar shows trips` (เดือน · รายการ · ไทม์ไลน์ + ป๊อปอัป)
