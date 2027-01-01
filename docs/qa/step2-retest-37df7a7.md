# Who Is In v1 step 2 retest at 37df7a7

Goal: retest step 2 (magic-link auth and community enrollment) on the live dev and demo previews after the PR #11 guard fix, confirm each claimed fix live, and rerun the full step 2 suite to show nothing regressed.

## Verdict

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 24 | 0 | 1 | 1 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 10 | 0 | 1 | 0 | 8 |

Both prior dev failures now pass. Non-admin approval requests return 403, and community B's approval queue returns 404 to a community A member. No new failures.

## Run metadata

| Field | Value |
|---|---|
| Repo | `kairoistudios/whoisin` |
| Deployed commit | `37df7a74f54ed0ac991c9c39d1647fd32cd44f7d` (PR #11 merge; includes PR #9 seed upsert, merge `cf77124cd58b44328c8730dc0b65168716372823`) |
| dev Worker version | `ebe1d343-6366-4ee6-a24a-14f79adf7604` (from the deploy handoff; not independently read) |
| demo Worker version | `15c8d628-3c6c-40a0-82f4-1323e38c6080` (from the deploy handoff; not independently read) |
| D1 | `whoisin-dev` `6bb94ac0-3d5a-470f-8032-b533302c8425`, `whoisin-demo` `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` |
| Started | 2027-01-01T18:21:08Z UTC / 01/01/2027, 13:21:08 EST |
| Finished | 2027-01-01T18:22:58Z UTC / 01/01/2027, 13:22:58 EST |
| Data | Synthetic only. Seed users plus `qa-37df7a7-*` rows with `@example.test` addresses. |
| Mail | Still not configured. Delivery blocked. |

## Prior failures and fix claims

| Item | Prior result at 46519d1 | Expected now | Retest result | Status |
|---|---|---|---|---|
| Non-admin GET approval queue | 500 | 403 | Blake, match user, and pending nomatch user: 403 "Forbidden / You do not have access to this page." `.data` also 403. | Fixed |
| Non-admin POST reject pending membership | 500 | 403, row stays `pending` | Blake POST and nomatch POST: 403. D1 row `01MB97SD10PXZGVAT4QVTY5ND8` stayed `pending`, `decided_by` null. | Fixed |
| Community B approvals, requested by community A member | 500 | 404 | Avery GET B approvals: 404. Avery GET B approvals `.data`: 404. Alex Admin of A GET B approvals: 404. Avery POST and admin POST on B approvals: 404. | Fixed |
| `/platform` for signed-in non-platform user | 500 (observed last run, not scored) | 403 | Avery, Blake, Alex Admin: 403. Pat Platform: 200. Anonymous: 302 to sign-in. | Fixed |
| Malformed JSON to `POST /api/auth/sign-in/magic-link` | 500 (observed last run, not scored) | 400, no token row | dev and demo: 400 `{"message":"Invalid request."}`. JSON array body: 400 same message. dev and demo `verifications` 0 rows, demo rate-limit rows 0. | Fixed |
| Admin GET approval queue | 200 | 200 | Alex Admin: 200, lists "QA Nomatch Person". | Still passes |
| Security headers on error responses | Present on 500s last run | Present on 403, 404, 400 | Every 403, 404, and 400 response in this run carries nonce CSP with `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS, and `Cache-Control: no-store`. No 500 occurred. | Pass |
| Admin approvals route enforces community scope | Skipped scope check | 404 outside scope | B approvals returns 404, the same as B's community page, for A members and the A admin. | Fixed |

## dev results

| ID | Check | Result | Evidence |
|---|---|---|---|
| D-a1 | Security headers on `/`, `/sign-in`, invite page, `/api/health`, `/api/auth/get-session`, 404s | PASS | Full header set present. 16 responses, 16 distinct nonces. HTML carries the header nonce. |
| D-a2 | `Cache-Control: no-store` on auth, session, API routes | PASS | `no-store` on `/sign-in`, `/verify`, `/sign-out`, API routes, protected-route redirects, signed-in pages, and error responses. |
| D-b | Sign-in request for verified seed address | PASS (observed refusal) | Form POST `avery.homeowner@example.com`: 200 with error "This environment only sends magic links to verified destination addresses, and EMAIL_ALLOWED_RECIPIENTS is empty. Ask the platform team to add and verify the address." API POST `blake.homeowner@example.com`: 403, same message. `verifications` stayed 0. |
| D-b2 | Magic-link email delivery | BLOCKED | Mail not configured. |
| D-c | Unverified recipient refused | PASS | API POST `qa-37df7a7-unverified@example.test`: 403, empty-allowlist message. Form POST `qa-37df7a7-unverified2@example.test`: 200 page with same error. |
| D-d1 | Magic link signs in once | PASS | Inserted `qa-37df7a7-ver-avery`, identifier `magic-link:bT5kjVCA0SWc760RvHiq2RGEtIO6svDYWmeVtahBWAs`, expiry 18:37Z. `GET /api/auth/magic-link/verify?token=qa-37df7a7-token-avery&callbackURL=/` at 18:21:47Z: 302 to `/`, sets `__Secure-better-auth.session_token` (`HttpOnly; Secure; SameSite=Lax; Max-Age=604800`). `/` showed "Signed in as Avery Homeowner". |
| D-d2 | Second use refused | PASS | Same URL again: 302 to `/sign-in?error=INVALID_TOKEN`, no cookie set. |
| D-d3 | Expired token refused | PASS | `qa-37df7a7-ver-expired`, identifier `magic-link:4_6ZeUu913z8tLgFF6L9cvBchpD7efReMJsilo85MQs`, expiry 17:00Z: 302 to `/sign-in?error=INVALID_TOKEN`, no cookie set. |
| D-d4 | App writes a 15-minute expiry | NOT VERIFIED | The app issues no token while the allowlist is empty. |
| D-e1 | 5 per email per 15 minutes, 6th refused | PASS | `qa-37df7a7-rl-email@example.test`, from 18:22:27Z. #1 to #5: 403. #6, #7: 429 "Too many magic-link requests. Try again later." Form POST after: 200 page with the 429 message. D1 email bucket count 5. cf-ray #1 `a7338cac89b10c3d-IAD`, #6 `a7338cb239ae1100-IAD`. |
| D-e2 | 20 per IP per 15 minutes, 21st refused | PASS | 30 requests on one keep-alive connection (curl: 1 connect, 29 reuses), distinct `qa-37df7a7-rl-ip-N@example.test`. #1 to #20: 403. #21 to #30: 429. All cf-ray values end in `-6064-IAD`, for example `a7338cb3fdae6064-IAD`. D1 IP bucket `ip:2a09:bac1:76c0:218::5de:43` count 20. Separate connections earlier used other egress IPs with count 1 each. |
| D-f1 | Invite page renders | PASS | `/join/example-oaks?token=example-oaks-invite`: 200, "Join Example Oaks". |
| D-f2 | Bad invite token refused | PASS | Bad token: 404. No token: 404. Payload carries "Invite link is invalid." |
| D-g1 | Resident match auto-approves | PASS | `qa-37df7a7-user-match` POST `/enroll/01SYNC0MMVNTY0000000000001` (`QA Match Resident`, `910 QA Example Street`, `agreed=yes`): 302 to the community, page 200 "Example Oaks". Membership `01MB97SCPSZ7641F6XPQ4KWT5W`: `approved`, `auto_match`, matched `qa-37df7a7-resident-match`. |
| D-g2 | No match goes to approval queue | PASS | `qa-37df7a7-user-nomatch` POST (`QA Nomatch Person`, `911 QA Example Street`): 302 to `/pending`. Membership `01MB97SD10PXZGVAT4QVTY5ND8`: `pending`. Community page 302 to `/pending`. `/pending` shows "Example Oaks is waiting for administrator approval." |
| D-h1 | Community A member cannot read community B | PASS | Inserted `qa-37df7a7-community-b`. Avery GET B: 404. B concerns: 404. B `.data`: 404. Match user GET B: 404. Control GET A as Avery: 200. Nonexistent community: 404. |
| D-h2 | Community A member cannot read community B approval queue | PASS | Avery GET B approvals: 404 "Not found". Admin of A: 404. |
| D-h3 | Community scope on approvals POST | PASS | Avery POST and admin-of-A POST reject on B approvals: 404. Pending row unchanged. |
| D-i1 | Non-admin cannot reach approval queue | PASS | Blake, match, nomatch GET: 403 "Forbidden". |
| D-i2 | Non-admin POST decision refused | PASS | Blake and nomatch POST reject: 403. Row stayed `pending`. |
| D-i3 | Admin can reach approval queue | PASS | Alex Admin GET: 200, "Approval queue", lists QA Nomatch Person. Platform user: 200. Anonymous: 302 to sign-in. |
| D-p | `/platform` refuses non-platform users | PASS | Avery, Blake, Alex Admin: 403. Pat Platform: 200 "Platform team". Anonymous: 302 to `/sign-in?next=%2Fplatform`. |
| D-m | Malformed JSON returns 400 | PASS | Truncated JSON body: 400 `{"message":"Invalid request."}`. Array body: 400. Invalid email: 400 "Invalid email address". No `verifications` rows. |
| D-s | Security headers on error responses | PASS | 403 (approvals, platform), 404 (B, B approvals, bad invite, unknown path), 400 (malformed JSON, invalid email) all carry the full header set with a nonce. No 500 response occurred in this run. |
| D-j | Sign-out clears session | PASS | Blake POST `/sign-out`: 302 to `/`, cookie cleared with `Max-Age=0`, jar empty. Old cookie replay: `get-session` `null`, `/` shows sign-in link, community page 302 to sign-in. Tampered signature: `null`. |
| D-k | Unauthenticated protected routes refused | PASS | `/pending`, community page, approvals, enroll, `/platform`, concerns: 302 to `/sign-in?next=<path>`. |

Dev counts: 24 passed, 0 failed, 1 blocked (D-b2), 1 not verified (D-d4).

## demo results

Demo was read-only. No D1 writes, no sign-in POSTs for real addresses, no bursts.

| ID | Check | Result | Evidence |
|---|---|---|---|
| M-a1 | Security headers | PASS | Full header set on all sampled routes. 16 responses, 16 distinct nonces. |
| M-a2 | `Cache-Control: no-store` | PASS | `no-store` on auth routes, API routes, redirects, and the 400 responses. |
| M-f1 | Invite page renders | PASS | 200, "Join Example Oaks". |
| M-f2 | Bad invite token refused | PASS | Bad token 404, no token 404, unknown slug 404. |
| M-k | Unauthenticated protected routes refused | PASS | `/pending`, community, approvals, enroll, concerns: 302 to `/sign-in?next=<path>`. `/platform`: 302 to `/sign-in?next=%2Fplatform`. Unauthenticated POST approvals: 302 to sign-in. Unauthenticated POST `/platform/communities/new`: 302 to sign-in. Unknown magic-link token: 302 to `/?error=INVALID_TOKEN`, no cookie. |
| M-m | Malformed JSON returns 400 | PASS | Code at 37df7a7 parses a clone in `readJsonObject` and returns 400 before `requestMagicLink`, so nothing is written. Truncated JSON: 400 `{"message":"Invalid request."}`. Array: 400. Invalid email: 400, rejected by schema before the rate limit. Demo `verifications` 0 and `magic_link_rate_limits` 0 afterward. |
| M-mig | Migration 0003 applied | PASS | `d1_migrations` lists 0000 to 0003. |
| M-s | Seed counts unchanged after upsert | PASS | users 5, communities 1, households 2, memberships 3, resident_records 2, resident_imports 1, audit_logs 1, and every other seed table at its step 1 count. All 5 users `email_verified = 1`. |
| M-h | Invite hash matches | PASS | `eb8a9f854c6fcc428fe18630227c5f650aff39f1090f3f2bfe326527637bb727` = SHA-256 hex of `example-oaks-invite`. |
| M-fk | Foreign key check clean | PASS | `PRAGMA foreign_key_check` returned 0 rows on demo and on dev. |
| M-b | Sign-in request | NOT RUN | Not run: demo is read-only; same code and migrations verified. Writes rate-limit rows. |
| M-c | Unverified recipient refusal | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-d | Magic-link single use and expiry | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-e | Rate limits | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-g | Enrollment | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-h2 | Cross-community isolation and scope | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-i | Admin guard, signed-in | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-j | Sign-out invalidates session | NOT RUN | Not run: demo is read-only; same code and migrations verified. |
| M-b2 | Magic-link email delivery | BLOCKED | Mail not configured. |

Demo final read: sessions 0, verifications 0, rate-limit rows 0, users 5, memberships 3, households 2, audit rows 1. Unchanged.

## Failures

0 failures. No repro steps are required.

## Not verified and blocked

- Magic-link email delivery on dev and demo: blocked, mail not configured.
- The 15-minute expiry written by the app: not verified, because no token is issued while the allowlist is empty.
- Worker version IDs: taken from the deploy handoff.
- Demo signed-in checks: not run, demo is read-only.
- A 500 error response did not occur, so headers on 500 were not observed this run.

## Synthetic rows on dev

| Table | IDs | Created by | Cleaned |
|---|---|---|---|
| `users` | `qa-37df7a7-user-match`, `qa-37df7a7-user-nomatch` | QA insert | Left. Audit rows reference them. |
| `communities` | `qa-37df7a7-community-b` | QA insert | Deleted |
| `resident_imports` | `qa-37df7a7-import` | QA insert | Deleted |
| `resident_records` | `qa-37df7a7-resident-match` | QA insert | Deleted |
| `verifications` | 7 `qa-37df7a7-ver-*` rows | QA insert | Consumed by verify, 0 left |
| `sessions` | 6 rows: Avery, match, nomatch, admin, Blake, platform | magic-link verify | Deleted (Blake's by sign-out) |
| `memberships` | `01MB97SCPSZ7641F6XPQ4KWT5W`, `01MB97SD10PXZGVAT4QVTY5ND8` | enrollment | Deleted |
| `households` | `01MB97SCNEXCZEPVHR7YHE97PX`, `01MB97SCZRNMYYKV1QDB2CKZD2` | enrollment | Deleted |
| `magic_link_rate_limits` | 45 rows | app | Deleted |
| `audit_logs` | `01MB97SCQQKJVGB4VMASYVJET3` (`membership.auto_match`), `01MB97SD1XSWDT3C8MH9EE6PA3` (`membership.pending`) | enrollment | Left, append-only |

Left behind on dev from this run: 2 `qa-37df7a7` users and 2 append-only audit rows. Deleting the users failed with a foreign key error because the audit rows reference them.

Earlier leftovers, left as instructed and not touched: users `qa-46519d1-user-match` and `qa-46519d1-user-nomatch`, and audit rows `01MB96NJT0XQESNHSGQ049YF0C` and `01MB96NK4JW08PZAKJ5G04RVPX`. The foreign key from immutable audit rows to these users is by design.

Final dev state: users 9 (5 seed + 4 QA leftovers), sessions 0, verifications 0, rate limits 0, memberships 3, households 2, communities 1, audit rows 5.

Nothing was written to demo.
