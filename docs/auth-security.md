# LINE login, scopes & security

Auth guard, LIFF login, secrets. Pending security item details.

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

## Pending (security detail)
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
