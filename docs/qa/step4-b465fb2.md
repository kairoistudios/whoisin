# Who Is In v1 step 4 at b465fb2

Goal: verify step 4 (commitments, existing-contract checks, and the tier engine) plus migration `0004_tier_position_partial_unique` on the live dev and demo previews at commit `b465fb2`, reading D1 back after every write.

## Verdict

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 16 | 0 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 6 | 0 | 0 | 0 | 1 |

All step 4 checks passed on dev and demo. **0 failures.**

## Run metadata

| Field | Value |
|---|---|
| Repo | `kairoistudios/whoisin` |
| Deployed commit | `b465fb29aa0cf114687bb647949da819c9ac16ba` (PR #21) |
| dev Worker version | `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f` (from the deploy handoff; not independently read) |
| demo Worker version | `e3f3bbfa-b682-44f2-9a58-18579fe01b9a` (from the deploy handoff; not independently read) |
| D1 | `whoisin-dev` `6bb94ac0-3d5a-470f-8032-b533302c8425`, `whoisin-demo` `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` |
| Started | 2027-01-01T19:41:28Z UTC / 01/01/2027, 14:41:28 EST |
| Finished | 2027-01-01T19:50:19Z UTC / 01/01/2027, 14:50:19 EST |
| Data | Synthetic only. Seed users plus `qa-b465fb2` rows. |
| Sessions | 5 known-hash magic-link verification rows inserted on dev (`platform`, `admin`, `avery`, `blake`, `casey`), verified through `GET /api/auth/magic-link/verify`. All 5 returned 302 to `/` with the expected "Signed in as" name. |
| GitHub | Read-only. No code edits, no deploys. |
| Demo | Read-only GETs, signed-out POST redirect checks, and D1 reads only. No writes, no bursts. |
| Browser | Headless Google Chrome via playwright-core. |
| Evidence | `/workspace/qa-whoisin/evidenceb46/` (`browser.json`, `demo.json`) |

## Deploy claims

| Claim | Expected | Measured | Status |
|---|---|---|---|
| `d1_migrations` has 5 rows | 0000 to 0004 | dev: 5 rows (`0000_init_schema.sql` through `0004_tier_position_partial_unique.sql`). demo: same 5 rows. | Confirmed |
| Partial unique index on `tiers` | `tiers_offer_position_unique` with `WHERE "tiers"."deleted_at" is null` | Present verbatim on both dev and demo, alongside `commitments_offer_household_unique` (`WHERE "commitments"."status" in ('open', 'locked')`). | Confirmed |
| Seed counts unchanged | Same baseline counts | Demo: vendors 3, vendor_users 3, vendor_applications 3, offers 1, tiers 2, users 7, communities 1, memberships 3, households 2, commitments 2, tier_snapshots 1, existing_contract_checks 2, cancellations 1, audit_logs 1. Dev matches baseline plus prior `qa-*` leftovers. | Confirmed |
| FK check clean | 0 rows | `PRAGMA foreign_key_check`: 0 rows on dev and demo before and after the run. | Confirmed |

Note on immutability: only `signature_records` and `audit_logs` have `no_update` / `no_delete` triggers in D1. `tier_snapshots` has no delete trigger, so synthetic `qa-b465fb2` snapshots were deleted during cleanup.

## Routes and intents tested

Commitment actions live on `POST /communities/:communityId/offers/:offerId` with `intent` in `check`, `commit`, `lock`, `cancel`, `withdraw`.

## TierSnapshot evidence (check 2, dev)

Synthetic offer `01MB9CFK5R1EC9P99CJ3VHS9R1` ("qa-b465fb2 main open") with tiers:
- Tier 0 (`01MB9CFYK5TFRAR645WM8ENR3C`): 0–1 households, 4500 USD
- Tier 1 (`01MB9CFYMCP08QTQSF7C6EB6JA`): 2+ households, 3500 USD

| Step | Action | Snapshot ID | Tier | Locked count | Reason | Caused by commitment | Effective from (UTC) |
|---|---|---|---|---:|---|---|---|
| 2a | Avery soft commit (`open`) | `01MB9CHYPNA4GPKTS4AVFRX27R` | Tier 0 | 0 | `commitment_locked` | `01MB9CHYPN47W5YK8FGQR1C73W` | 2027-01-01T19:45:16.501Z |
| 2b | Avery locks soft commitment | `01MB9CJ431X2P5G9WESSYVC2RS` | Tier 0 | 1 | `commitment_locked` | `01MB9CHYPN47W5YK8FGQR1C73W` | 2027-01-01T19:45:22.017Z |
| 2c | Blake hard commit (crosses threshold) | `01MB9CJ8RB0ZE6CHGKGX5X2RTV` | **Tier 1** | **2** | `commitment_locked` | `01MB9CJ8RBBGM7K3T5S2YF924X` | 2027-01-01T19:45:26.795Z |
| 2d | Blake cancels (drops tier) | `01MB9CJBK0FMG91E5K6QTS801X` | **Tier 0** | **1** | `commitment_canceled` | `01MB9CJ8RBBGM7K3T5S2YF924X` | 2027-01-01T19:45:29.696Z |
| 2e | Avery cancels | `01MB9CJE5KAESZSSZEP557RK35` | Tier 0 | 0 | `commitment_canceled` | `01MB9CHYPN47W5YK8FGQR1C73W` | 2027-01-01T19:45:32.339Z |
| 4b | Blake re-commits (fresh upload check) | `01MB9CJKHQHCPT27FW92EEN9E0` | Tier 0 | 1 | `commitment_locked` | `01MB9CJKHQGD1YWPTVX22GSTEJ` | 2027-01-01T19:45:37.847Z |

## Concurrency results (check 10, dev)

Synthetic offer `01MB9CFS7C6MW55HA5P037W4M7` ("qa-b465fb2 concurrency"), tiers 0–1 (Tier 0, `01MB9CG5DF7R3NWVVEHC48JTRP`) and 2+ (Tier 1, `01MB9CG5ERPT3TEH413Y1F3KFJ`):

- **Parallel same-household commits:** Fired 2 simultaneous `POST intent=commit` requests for Avery using 2 distinct fresh checks. Responses: `200 "Commitment saved."` and `400 "This household already has an active commitment on the offer."`. D1 held **1** active row (`01MB9CQAT1YZTA9W1XD04B0ZBV`).
- **Parallel cross-household locks:** With both Avery and Blake holding `open` soft commitments, fired 2 simultaneous `POST intent=lock` requests. Both returned `200 "Commitment locked."` (`19:48:19.446Z` and `19:48:19.451Z`). D1 held both commitments as `locked`, and `tier_snapshots` recorded count `1` at Tier 0 (`01MB9CQHBPNGNGF48BZ45SD37P`) followed by count `2` at Tier 1 (`01MB9CQHBVC16QF6E9Y35BSF4A`).

## Browser hydration, console, and CSP (check 11 & demo)

| Environment | Role | Page | Flow / Check | Hydrated | Console errors | CSP violations |
|---|---|---|---|---|---|---|
| dev | Blake Homeowner | `/communities/01SYNC0MMVNTY0000000000001/offers/01MB9CFTPY5HZNRG4M61W2V5ZD` | Save check -> Soft commit -> Lock in (Avery already locked at count 1) | Yes: React fiber present, `window` marker survived, 0 document reloads, 3 `.data` POSTs; UI updated to `Locked households: 2. Tier 1: 2+ · 3500 USD per_visit · QA tier1` | 0 | 0 |
| demo | signed out | `/` | Page load | React fiber present | 0 | 0 |
| demo | signed out | `/sign-in` | Page load | React fiber present | 0 | 0 |
| demo | signed out | `/join/example-oaks?token=example-oaks-invite` | Page load | React fiber present | 0 | 0 |

## dev results

| ID | Check | Result | Evidence |
|---|---|---|---|
| D-0 | Deploy claims (migrations, indexes, FK, baseline) | PASS | 5 migrations (0000–0004), partial unique indexes on `tiers` and `commitments`, FK check 0 rows. |
| D-1 | Commits only on `open` offers | PASS | On `draft` (`01MB9CFMRZH0MFGG1EFAQS26ZJ`), `closed` (`01MB9CFP6ASAWVTVB3XF7H8E57`), and `withdrawn` (`01MB9CFQM2V8ATXCFYNE8405BM`) offers, Avery POST `check`, `soft`, and `hard` all returned `404 Not found` with full security headers. D1 commitment counts unchanged (draft 0, closed 2, withdrawn 2). |
| D-2 | Lock raises count/tier, cancel lowers count/tier, snapshots written | PASS | Count progressed 0 -> 1 -> 2 (Tier 0 -> Tier 1) with `commitment_locked` snapshots, then 2 -> 1 -> 0 (Tier 1 -> Tier 0) with `commitment_canceled` snapshots. See snapshot table. |
| D-3 | One active commitment per household | PASS | Second commit while `open`: `400 "This household already has an active commitment on the offer."`. Second commit while `locked`: same `400`. D1 stayed at 1 active row. |
| D-4 | Re-commit after cancel creates new row and requires fresh check | PASS | Reusing canceled check `01MB9CHNSW3BJE3T5T14FAZ2JD`: `400 "Each commitment needs its own existing-contract check."`. Fresh upload check (`01MB9CJH01DMF1Q0Y0R2NXNEF3`) + hard commit: `200 "Commitment saved."`. New row `01MB9CJKHQGD1YWPTVX22GSTEJ` created while old row `01MB9CJ8RBBGM7K3T5S2YF924X` stayed `canceled`. |
| D-5 | No commitment without existing-contract check | PASS | Missing check ID: `400 "Invalid input: expected string, received undefined"`. Bogus check ID: `400 "An existing-contract check is required before any commitment."`. Another household's check ID: same `400`. D1: 0 commitments. |
| D-6 | Closing or withdrawing an offer moves `open` commitments to `withdrawn` | PASS | On both `offerClose` (closed by Alex Admin) and `offerWithdraw` (withdrawn by Pat Platform), Blake's `open` soft commitment moved to `withdrawn` while Avery's `locked` hard commitment stayed `locked`. Matches PR #21 stated intent ("Closing or withdrawing an offer marks remaining `open` commitments `withdrawn`. Locked commitments stay locked until the household cancels."). |
| D-7 | Draft tier replacement soft-deletes old rows without index collision | PASS | Replaced 2 draft tiers (5000 / 4000 USD) on `offerMain` with 2 new tiers (4500 / 3500 USD) at the same positions 0 and 1: `200 "Tier schedule saved."`. D1 held 4 rows: 2 old rows with `deleted_at = 2027-01-01T19:44:10.815Z` and 2 new rows with `deleted_at = null`. |
| D-8 | Pending category blocks offer creation and opening | PASS | Created pending category `01MB9CF54CTWJCVR4ATAJ91M8Q`. Creating an offer with it: `400 "Offers must use a platform-approved category."`, 0 rows created. Opening a draft offer whose category is `pending`: `400 "Offers must use a platform-approved category."`, offer stayed `draft`. |
| D-9a | Homeowner acting on another household's commitment | PASS | Avery POST `cancel`, `lock`, `withdraw` on Blake's `01MB9CJKHQGD1YWPTVX22GSTEJ`: all `404 Not found`. D1 unchanged. |
| D-9b | Cross-community commit | PASS | Avery POST `check` and `commit` on `qa-b465fb2-offer-b` in `qa-b465fb2-community-b`: both `404 Not found`. D1 unchanged. |
| D-9c | Non-homeowners committing | PASS | On `offerMain` (all GET 200): Casey Vendor POST `check`, `soft`, `hard` -> `404 Not found`; Alex Admin -> `403 Forbidden`; Pat Platform -> `403 Forbidden`. D1 unchanged. |
| D-9d | Malformed or missing form fields | PASS | 11 malformed/missing cases (unknown/missing `intent`, missing/bad `kind`, bad `startDate`, bad `method`, invalid/array `answersJson`, upload missing key / bad sha256, lock missing `commitmentId`): all `400`, zero 500s. D1 unchanged (`[10, 10, 9]` before and after). |
| D-10 | Concurrency sanity | PASS | Parallel same-household commits -> 1 active row. Parallel cross-household locks -> count 2, Tier 1, consistent snapshots. |
| D-11 | Browser commit/lock flow + error headers | PASS | Hydrated flow worked with 0 console errors and 0 CSP violations; D1 verified. All 400/403/404 error responses carried full security headers (nonce CSP, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS). |
| D-12 | Soft commitment withdraw | PASS | Avery soft commit + `POST intent=withdraw`: `200 "Commitment withdrawn."`, status moved `open` -> `withdrawn`, no snapshot added. |
| D-13 | Magic-link email delivery | BLOCKED | Mail not configured. Sessions created via known-hash verification rows. |

## demo results (read-only)

| ID | Check | Result | Evidence |
|---|---|---|---|
| M-1 | Signed-out POST redirects for commitment intents | PASS | `POST` with `intent` in `check`, `commit`, `lock`, `cancel`, `withdraw` on `/communities/01SYNC0MMVNTY0000000000001/offers/01SYN0FFERLAWN000000000001`: all 5 returned `302` to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Foffers%2F01SYN0FFERLAWN000000000001` with `nosniff`, `Cache-Control: no-store`, and nonce CSP. |
| M-2 | Migration 0004 and partial unique index | PASS | 5 migrations (0000–0004); `tiers_offer_position_unique` partial on `deleted_at IS NULL`. |
| M-3 | Seed counts unchanged | PASS | Before and after: vendors 3, vendor_users 3, vendor_applications 3, offers 1, tiers 2, users 7, communities 1, memberships 3, households 2, commitments 2, tier_snapshots 1, checks 2, cancellations 1, audit_logs 1. |
| M-4 | FK check | PASS | `PRAGMA foreign_key_check`: 0 rows before and after. |
| M-5 | Static assets and favicon | PASS | 34 of 34 static files returned 200 with correct `Content-Type` and `nosniff`, including `/favicon.ico` (`image/vnd.microsoft.icon`). |
| M-6 | Signed-out browser console and CSP | PASS | `/`, `/sign-in`, and `/join/example-oaks?token=example-oaks-invite`: 0 console errors, 0 page errors, 0 CSP violations, React fiber present. |
| M-7 | Signed-in checks | NOT RUN | not run: demo is read-only |

## Observations

- On an offer that has 0 prior `tier_snapshots` rows, the very first **soft** (`open`) commitment triggers a recount batch that inserts an initial snapshot with `locked_household_count = 0` and `reason = "commitment_locked"` (observed on `offerMain`, `offerConc`, and `offerBrowser`). Subsequent soft commits when a snapshot already exists do not insert a snapshot. Count and tier are accurate (0, Tier 0), though the reason string says `commitment_locked` on an unlocked soft commit. Not scored as a failure.

## Failures

0 failures.

## Not verified / blocked

- Magic-link email delivery: blocked, mail not configured.
- Worker versions were taken from the deploy handoff and not read independently.
- Demo signed-in checks: not run, demo is read-only.

## Synthetic rows

Created on dev:
- 5 `verifications` rows (`qa-b465fb2-ver-platform`, `-admin`, `-avery`, `-blake`, `-casey`), consumed by sign-in.
- 5 `sessions` rows for those seed users.
- 1 community (`qa-b465fb2-community-b`).
- 1 category (`01MB9CF54CTWJCVR4ATAJ91M8Q`, `qa-b465fb2 pending cat`).
- 8 offers (`qa-b465fb2-offer-b` plus 7 created via admin routes).
- 17 `tiers` rows (including the 2 soft-deleted draft rows).
- 13 `existing_contract_checks` rows.
- 12 `commitments` rows.
- 14 `tier_snapshots` rows.
- 57 append-only `audit_logs` rows.

Cleaned up on dev: 5 sessions, 14 tier_snapshots, 12 commitments, 13 existing_contract_checks, 17 tiers, 8 offers, 1 category, and 1 community. Verification rows were already consumed by sign-in.

Left behind on dev: only the 57 append-only `audit_logs` rows. Zero synthetic users, communities, offers, tiers, commitments, checks, or snapshots remain. Earlier `qa-*` leftovers were not touched. Dev after cleanup: `PRAGMA foreign_key_check` = 0 rows, exact baseline counts restored. Nothing was written to demo.
