# ⚠️ ลบแล้ว (14 ธ.ค. 2026)
Dech สั่ง "ลบแท็บ Journal ถาวร" — โค้ด jr* / CSS / แท็บ / #page-journal ถูกลบออกจาก index.html ทั้งหมด (`goTab('journal')` ส่งไปหน้า main)
ข้อมูลเดิมยังอยู่: localStorage `rudy_journal_v1` และ sync key `journal__all` (ไม่ได้ลบ) — ถ้าจะเอากลับดูโค้ดได้จาก git ก่อน commit นี้

# Journal tab

Journal `jr*`.

- Journal tab (7 Nov, from a Notion "Daily Journal" screenshot, Dech: "เพิ่ม tab Journal work"): tab `journal` after Note → `#page-journal > #jr`,
  `renderJournal()`, prefix `jr`. Data localStorage `rudy_journal_v1` {entries:[{id,date,title,body(plain),mood,tags,at,upd}], quotes:[], rem:[{id,t,done}], ts}
  synced whole as key `journal__all` (`jrPush` 3 s after `jrSave`, `jrPull` on render ≥15 s, newer ts wins). Moods `JR_MOODS` (6, colour + pastel card bg),
  tags `JR_TAGS` + custom. Main = "My Journals" grouped ตามเดือน/ตามสัปดาห์/ตามอารมณ์ (`_jrView`, localStorage `jr_view`) + search; cards → `jrEdit` modal
  (date, title, mood radios, body textarea, tags, 2-tap delete). Side: Mood Board SVG donut per month (`jrDonut`, legend click = filter `_jrMoodF`),
  Daily Quotes (quote of the day = day index % n), Daily Reminders checklist. Header: entries this month + writing streak `jrStreak`. Test: test_jr.py.
