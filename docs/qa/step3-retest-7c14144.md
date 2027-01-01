# Who Is In v1 step 3 retest at 7c14144

Goal: retest step 3 (vendors and offers) on the live dev and demo previews after the PR #16 currency fix, rerun the full step 3 suite, check asset MIME types, and prove browser hydration with console and CSP capture.

## Verdict

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **FAIL** | 17 | 1 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **FAIL** | 5 | 1 | 0 | 0 | 1 |

The currency fix works. A tier save with `currency_N` left out now returns 400 "currency must be a 3-letter ISO 4217 code." and writes nothing. The full step 3 suite and the step 2 smoke passed. Hydration ran on every page checked, with 0 CSP violations.

Both environments fail one check: `/assets/*` responses carry no `X-Content-Type-Options: nosniff`. The MIME types are now correct (`application/javascript`, `text/css`).

## Run metadata

| Field | Value |
|---|---|
| Repo | `kairoistudios/whoisin` |
| Deployed commit | `7c141444473efbe0394e69e17b13edff45769bcc` (PR #16) |
| dev Worker version | `5f897e86-d758-49d9-8523-3733661d64b9` (from the deploy handoff; not independently read) |
| demo Worker version | `60a26620-347d-4fb6-8583-2a450cfbfc7a` (from the deploy handoff; not independently read) |
| D1 | `whoisin-dev` `6bb94ac0-3d5a-470f-8032-b533302c8425`, `whoisin-demo` `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` |
| Started | 2027-01-01T19:02:19Z UTC / 01/01/2027, 14:02:19 EST |
| Finished | 2027-01-01T19:08:02Z UTC / 01/01/2027, 14:08:02 EST |
| Data | Synthetic only. Seed users plus `qa-7c14144-*` rows with `@example.test` addresses. |
| Sessions | 10 known-hash magic-link verification rows inserted on dev, then `GET /api/auth/magic-link/verify?token=qa-7c14144-token-<role>&callbackURL=/`. All 10 returned 302 to `/` with the expected "Signed in as" name. |
| GitHub | Read-only. No code edits, no deploys. |
| Demo | Read-only GETs and D1 reads only. No writes, no bursts. The one sign-in form submit in the demo browser was aborted inside the browser before it reached the server. |
| Headless browser | Google Chrome via playwright-core, headless. |
| Evidence | `/workspace/qa-whoisin/evidence7c/` (`hydration.json`, `console-load.json`, response headers and bodies) |

## Prior failures and fix claims

| Item | Prior result at 198b154 | Expected now | Retest result | Status |
|---|---|---|---|---|
| Tier save with `currency_N` left out | 200 "Tier schedule saved.", 2 tiers written as USD | 400 "currency must be a 3-letter ISO 4217 code.", no D1 change | 400 "currency must be a 3-letter ISO 4217 code." Draft offer `01MB9A4P5Q23QGFZNVZM5JMS8T` still had 0 tiers. Response carried `no-store`, nonce CSP, `nosniff`. | Fixed |
| `/assets/*.js` served as `text/plain` | text/plain, Chrome refused module scripts | JavaScript MIME type | dev: 20 `.js` files `application/javascript`. demo: 7 `.js` files `application/javascript`. Hydration ran. | Fixed |
| `/assets/*.css` | not recorded last run | `text/css` | dev and demo `root-DVV9QdAh.css`: `text/css` | Pass |
| `nosniff` on `/assets/*` | not recorded last run | `nosniff` | Missing on every asset response, dev and demo. | **Fail** |

## Failure

### F1. `/assets/*` responses have no `nosniff` header

- URLs: every referenced asset, for example `GET https://whoisin-dev.johnny-f67.workers.dev/assets/entry.client-BkrExZr6.js` and `GET https://whoisin-demo.johnny-f67.workers.dev/assets/root-DVV9QdAh.css`
- Role: signed out
- Status: 200
- D1 effect: none (GET)
- Measured: `Content-Type: application/javascript` (JS) or `text/css` (CSS), `Cache-Control: public, max-age=31536000, immutable`, `cf-cache-status: HIT`. No `X-Content-Type-Options` header. 21 of 21 dev assets and 8 of 8 demo assets.
- Expected: `X-Content-Type-Options: nosniff` on each asset.
- Likely cause: Workers Static Assets serve `/assets/*` directly, so the Worker's `withSecurityHeaders` never runs on them. `public/_headers` sets only `Cache-Control` for `/assets/*`. This is from the PR #16 description, not verified in config.
- Minimal repro: `curl -sD - -o /dev/null https://whoisin-dev.johnny-f67.workers.dev/assets/entry.client-BkrExZr6.js` and look for `x-content-type-options`. Repeat on demo.

## Currency retest (check 1)

Exact repro from the 198b154 run, against draft offer `01MB9A4P5Q23QGFZNVZM5JMS8T` ("qa-7c14144 draft tiers"), platform session:

`POST /communities/01SYNC0MMVNTY0000000000001/admin/offers/01MB9A4P5Q23QGFZNVZM5JMS8T` with `intent=tiers`, `tierCount=2`, `position_0=0`, `minHouseholds_0=0`, `maxHouseholds_0=1`, `priceCents_0=4500`, `priceUnit_0=per_visit`, `serviceLevel_0=QA`, `position_1=1`, `minHouseholds_1=2`, `maxHouseholds_1=`, `priceCents_1=3500`, `priceUnit_1=per_visit`, `serviceLevel_1=QA`. No `currency_0`, no `currency_1`.

Result: 400, "currency must be a 3-letter ISO 4217 code." D1: no tiers for the offer. Later, with only `currency_0` omitted, also 400 with the same message, and the saved tiers stayed 4700 / 3700.

## Assets (check 3)

| Environment | Files referenced by pages | `.js` Content-Type | `.css` Content-Type | `nosniff` |
|---|---|---|---|---|
| dev | 21 (20 js, 1 css), from signed-out and signed-in pages | `application/javascript` on all 20 | `text/css` | absent on all 21 |
| demo | 8 (7 js, 1 css), from signed-out pages | `application/javascript` on all 7 | `text/css` | absent on all 8 |

## Hydration and console (check 4)

Method: headless Chrome loads the page, waits for network idle, then performs a client-side interaction. A marker is set on `window` before the interaction. Hydration is proven when all of these hold: the URL changes, the marker survives (no full document reload), 0 document requests happen during the interaction, and the browser sends a React Router `.data` request instead. React fiber keys on the DOM were also present on every page.

| Environment | Role | Page | Interaction | Result | Evidence | Console errors | CSP violations |
|---|---|---|---|---|---|---|---|
| dev | signed out | `/sign-in` | Submit "Email me a sign-in link". The POST was intercepted and aborted in the browser, so nothing reached the server. | PASS | `fetch POST /sign-in.data`, 0 document requests, marker kept | 1, caused by the aborted request (`net::ERR_FAILED` on `/sign-in.data`). Load only: 1, `/favicon.ico` 404. | 0 |
| dev | signed out | `/join/example-oaks?token=example-oaks-invite` | Click Link "Back" | PASS | `GET /_root.data`, 0 document requests, marker kept, URL `/` | 1 after navigation to `/`: `/favicon.ico` 404 | 0 |
| dev | signed out | invite page | Submit GET form "Sign in to continue" | PASS | `GET /sign-in.data?next=%2Fenroll%2F...`, 0 document requests, marker kept | 0 | 0 |
| demo | signed out | `/sign-in` | Same intercepted submit as dev | PASS | `fetch POST /sign-in.data`, aborted before the server, 0 document requests, marker kept | 1, caused by the abort. Load only: 1, `/favicon.ico` 404. | 0 |
| demo | signed out | invite page | Click Link "Back" | PASS | `GET /_root.data`, marker kept | 1 after navigation to `/`: `/favicon.ico` 404 | 0 |
| demo | signed out | invite page | Submit GET form "Sign in to continue" | PASS | `GET /sign-in.data?next=...`, marker kept | 0 | 0 |
| dev | Casey Vendor | `/vendors/01SYNVEND0RBIZ000000000001` | Click offer Link "Example Oaks lawn visits" | PASS | `GET .../offers/01SYN0FFERLAWN000000000001.data`, marker kept | 0 | 0 |
| dev | Avery | `/communities/A/offers/01SYN0FFERLAWN000000000001` | Click Link "Back to offers" | PASS | `GET .../offers.data`, marker kept | 0 | 0 |
| dev | Avery | `/communities/A/offers` | Click Link "Example Oaks lawn visits" | PASS | offer `.data` request, marker kept | 0 | 0 |
| dev | Avery | `/communities/A` | Click Link "Offers" | PASS | `GET .../offers.data`, marker kept | 0 | 0 |
| dev | Alex Admin | `/communities/A` | Click Link "Offers" | PASS | `GET .../offers.data`, marker kept | 0 | 0 |

Load-only console on `/` and the invite page: 0 errors on dev and demo. Every page loaded 4 JS assets. No page errors. No CSP console messages.

The `/sign-in` page has no link, only its POST form. To avoid a write, especially on demo, the browser aborted that POST before it reached the network. The client-side `fetch POST /sign-in.data` still proves the hydrated form handler ran. An unhydrated form would have sent a document POST.

## dev results

| ID | Check | Result | Evidence |
|---|---|---|---|
| D-1 | Missing currency rejected | PASS | 400 "currency must be a 3-letter ISO 4217 code." No tiers written. |
| D-2a | Tier validation | PASS | Overlap 200 "Tier household ranges must not overlap." Gap 200 "Tier household ranges must not leave gaps." First tier at 1: 200 "The first tier must start at 0 households." Open-ended not last: 200 "Only the last tier may be open-ended." Cents 45.5: 400 "Invalid input: expected int, received number". Empty currency: 400 ISO message. Mixed USD/EUR: 200 "Every tier on an offer must use the same currency." Valid set and valid edit on draft: 200 "Tier schedule saved." Rejected saves left tiers at 4700 / 3700. |
| D-2b | Tier edits limited to draft, platform only | PASS | Edit on open, closed, withdrawn: 400 "Tier schedules can be edited only while the offer is draft." Admin 403, homeowner 403, vendor 404. D1 unchanged. |
| D-2c | Status transitions | PASS | draft to open (platform, admin A, admin B on B), open to closed (admin A), open to withdrawn (platform): 200. Disallowed: draft to closed/withdrawn/draft, open to open/draft, closed to open/withdrawn/closed, withdrawn to open/closed/draft: 200 with "Offer cannot move from X to Y.", status unchanged. Unknown status 400. D1 matched. |
| D-2d | Vendor review | PASS | Applicant POST `/vendors/apply`: 302 to `/vendors/01MB9A5F9ZK8D0P38CAC2PZ1D1`. Vendor `pending`, application `submitted`, page "Platform review: pending." Admin, homeowner, vendor GET and POST `/platform/vendors`: 403, still pending. Pending vendor community request: 400 "The platform team must approve the vendor first." Platform approve: 200 "Application approved." D1 vendor `approved`, application `approved`. |
| D-2e | Invite claim | PASS | Platform created invite: 200. Invitee GET invite 200, POST claim 302 to `/vendors/01MB9A5W9SX9QBW4G3XXC11JMC`. D1 vendor `approved`, application `preapproved_invite` `approved`. Wrong email: 403 "Sign in with the invited email address." Reuse: 400 "This invite has already been used." |
| D-2f | Admin own-community approval | PASS | Invite vendor requested A and B: both `pending`. Admin A on B and admin B on A: 404 GET and POST, still `pending`. Admin A approved on A, admin B approved on B: 200 "Vendor approved." `decided_by` the respective admin membership. |
| D-2g | Denials, GET and POST | PASS | Homeowner GET and POST admin offers new: 403. Vendor A vs vendor B profile GET, `.data`, profile POST, community-request POST: 404. Riley GET Casey's seeded offer: 404. Admin A on B admin offer, `.data`, offer page, list, new: 404. Admin A POST transition, tiers, create in B: 404. Admin B GET A draft, POST transition on A open offer: 404. Platform tiers on B offer through A path: 404. |
| D-2h | No denied write changed D1 | PASS | Vendors, offers, tiers, approvals unchanged after denied writes. |
| D-2i | Homeowner visibility | PASS | Avery and Blake lists, page and `.data`: only the seeded open offer and the QA open offer. Draft, closed, withdrawn: absent from lists, 404 on detail page and `.data`. Community B open offer and list: 404 page and `.data`. Admin A list shows all A statuses. |
| D-2j | Remaining role matrix rows | PASS | Apply: Avery and Alex POST 302, pending vendors created. Blake mismatched email: 400. Profile: homeowner and admin GET/POST vendor A 404. Casey own 200, platform 200. Categories, templates, invites: platform 200, others 403 on GET and POST. Platform created category and template. |
| D-2k | Headers | PASS | 17 signed-out and 16 signed-in responses (200, 302, 403, 404) carry nonce CSP with `frame-ancestors 'none'`, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS. Nonces all distinct. |
| D-2l | Step 2 smoke | PASS | API sign-in avery: 403 empty-allowlist message. Form sign-in blake: 200 with the same error. Token reuse: 302 to `/?error=INVALID_TOKEN`, no cookie set. Approval queue: admin 200, Avery 403, Blake 403, Casey 404, signed out 302 to sign-in. Sign-out (Dana): 302 to `/`, cookies cleared, `/vendors/apply` then 302 to sign-in. |
| D-3 | Assets | **FAIL** | MIME types correct. `nosniff` missing on all 21. See F1. |
| D-4a | Hydration signed out | PASS | `/sign-in` and invite page hydrated. See hydration table. |
| D-4b | Hydration signed in | PASS | Vendor page, offer detail, offers list, community page hydrated. |
| D-4c | Console and CSP | PASS | 0 CSP violations. Console errors only `/favicon.ico` 404 and the deliberately aborted sign-in POST. |
| D-5 | Magic-link email delivery | BLOCKED | Mail not configured. |

## demo results (read-only)

| ID | Check | Result | Evidence |
|---|---|---|---|
| M-1 | Signed-out redirects | PASS | 302 to `/sign-in?next=<path>` on all 13 new step 3 routes and `/platform`. `/qa-7c14144-missing` 404. |
| M-2 | Headers | PASS | Full header set on all 17 signed-out responses. 17 of 17 distinct nonces. |
| M-3 | Assets | **FAIL** | MIME types correct. `nosniff` missing on all 8. See F1. |
| M-4 | Signed-out hydration, console, CSP | PASS | `/sign-in` and invite page hydrated. 0 CSP violations. Console errors only favicon 404 and the aborted POST. |
| M-5 | Seed vendor counts | PASS | vendors 3, vendor_users 3, vendor_applications 3. |
| M-6 | FK check | PASS | `PRAGMA foreign_key_check`: 0 rows. |
| M-7 | Signed-in checks | NOT RUN | not run: demo is read-only |

Demo after the run: users 7, communities 1, memberships 3, offers 1, tiers 2, sessions 0, verifications 0, audit_logs 1, rate limits 0. Unchanged. Migrations 0000 to 0003 on both environments.

## Observations

- `/favicon.ico` returns 404 and logs a console error on `/sign-in` and on `/`. Known cosmetic issue, not scored.
- Schedule-rule and status errors still return HTTP 200 with the message on the page. They are rejections and D1 is unchanged.

## Not verified / blocked

- Magic-link email delivery: blocked, mail not configured.
- Worker versions were taken from the deploy handoff, not read independently.
- Demo signed-in checks: not run, demo is read-only.
- Demo asset list covers only files referenced by signed-out pages.

## Synthetic rows

Created on dev:

| Table | Rows |
|---|---|
| users | `qa-7c14144-user-applicant`, `qa-7c14144-user-invitee`, `qa-7c14144-user-adminb` |
| communities | `qa-7c14144-community-b` |
| memberships | `qa-7c14144-memb-adminb` |
| verifications | 10 rows `qa-7c14144-ver-*`, consumed by sign-in |
| sessions | 10 |
| magic_link_rate_limits | 4 rows from the sign-in refusal smoke (avery, blake, 2 IP rows) |
| vendors | `01MB9A5F9ZK8D0P38CAC2PZ1D1` QA 7c14144 Request Co, `01MB9A5W9SX9QBW4G3XXC11JMC` QA 7c14144 Invite Co, `01MB9A5FT6D0HZ9Y2PKGTVP4WB` qa-7c14144 Homeowner Applied Co, `01MB9A5G1HSM5NHMB9S4XF8G85` qa-7c14144 Admin Applied Co |
| vendor_users, vendor_applications | 4 each |
| vendor_community_approvals | `01MB9A64FQ4ZQ89Q1GRM0K0M25` (A), `01MB9A64X3F1K05Q9TQ4P4DZJD` (B) |
| offers | `01MB9A4P5Q23QGFZNVZM5JMS8T`, `01MB9A4PEZBVS8W027ASCBZT63`, `01MB9A4PX7CFF8HC39K759J5KH`, `01MB9A4QBBH9AS5GZNN02G7887`, `01MB9A6KKCD6M08D1WCKB3SGGM` |
| tiers | 8 rows on those offers |
| categories | `01MB9A830AKPXA66FQ0A8N0CWF` qa-7c14144 category |
| contract_templates | `01MB9A8425X1VBZXBCTX9TKWKB` |
| audit_logs | 30 rows written by the app (append-only) |

Cleaned up: 9 sessions (Dana's was removed by sign-out), 4 rate-limit rows, 8 tiers, 5 offers, 2 vendor community approvals, 4 vendor_users, 4 vendor_applications, 4 vendors, 1 template, 1 category, 1 membership.

Left behind on dev, blocked by foreign keys from append-only `audit_logs`:
- users `qa-7c14144-user-applicant`, `qa-7c14144-user-invitee`, `qa-7c14144-user-adminb`
- community `qa-7c14144-community-b`
- 30 `audit_logs` rows from this run

Earlier `qa-*` leftovers were not touched. Dev after cleanup: vendors 3, vendor_users 3, vendor_applications 3, offers 1, tiers 2, sessions 0, verifications 0, rate limits 0. FK check 0 rows. Nothing was written to demo.
