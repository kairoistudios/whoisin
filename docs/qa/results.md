# QA results

## Latest run (step 5 retest)

[Who Is In v1 step 5 retest at de6edf6](step5-retest-de6edf6.md), finished 2027-01-01T20:26:01Z UTC / 01/01/2027, 15:26:01 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 18 | 0 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 7 | 0 | 0 | 0 | 1 |

The previous platform signing failure is fixed. The platform team, community admin and vendor can read contracts but get 403 on signing, with no signature or audit row written; another household gets 404. The owning homeowner signs successfully, and the signature SHA-256 matches the stored contract. After a cancel, the sign form is hidden and signing returns 400. All step 5 regressions passed with no 500 responses. Two signed synthetic contracts and the rows they depend on remain on dev because signatures are append-only. Demo was checked read-only.

## Latest run (step 5)

[Who Is In v1 step 5 at 3731652](step5-3731652.md), finished 2027-01-01T20:12:05Z UTC / 01/01/2027, 15:12:05 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **FAIL** | 15 | 1 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 7 | 0 | 0 | 0 | 1 |

1 failure: Pat Platform signed Blake Homeowner's contract through `POST /communities/01SYNC0MMVNTY0000000000001/contracts/01MB9DV9ZWY0NX1DH6313RVAE1` (`200 "Contract signed."`). The signature is stored as `signer_role = homeowner` by Pat Platform, and Blake can no longer sign. Contracts are created only on lock, one per commitment, with template id and version frozen. New signatures' SHA-256 matches `contracts.rendered_body`. A second sign returns 400. `signature_records` is immutable at the DB level. Admin can read but not sign, and another household gets 404. Migration 0005 is applied on both databases. Assets, console, and CSP regressions passed. Three signed synthetic contracts and the rows they reference stay on dev because `signature_records` is append-only. Demo was checked read-only.

## Latest run (step 4)

[Who Is In v1 step 4 at b465fb2](step4-b465fb2.md), finished 2027-01-01T19:50:19Z UTC / 01/01/2027, 14:50:19 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 16 | 0 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 6 | 0 | 0 | 0 | 1 |

All step 4 checks passed on dev and demo (0 failures). Migration `0004_tier_position_partial_unique` and partial unique indexes are present on both databases. Draft tier replacement soft-deletes old rows, pending categories block offer creation and opening, locking/canceling updates counts/tiers and writes `TierSnapshot` rows, concurrency checks stayed consistent, and browser commit/lock flow hydrated with 0 console errors and 0 CSP violations. Magic-link email delivery is still blocked because mail is not configured. Demo was checked read-only.

## Latest run (step 3 retest 2)

[Who Is In v1 step 3 retest 2 at d64b6d3](step3-retest2-d64b6d3.md), finished 2027-01-01T19:21:31Z UTC / 01/01/2027, 14:21:31 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 18 | 0 | 0 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 9 | 0 | 0 | 0 | 1 |

The previous asset failure is fixed. On both environments, 34 of 34 static files, including `/favicon.ico`, return 200, the correct `Content-Type`, and `nosniff`. Non-asset responses keep the full header set. Hydration ran with 0 console errors, apart from the deliberately aborted sign-in POST, and 0 CSP violations. The short step 3 and step 2 smoke tests passed on dev. Demo was checked read-only.

## Latest run (step 3 retest)

[Who Is In v1 step 3 retest at 7c14144](step3-retest-7c14144.md), finished 2027-01-01T19:08:02Z UTC / 01/01/2027, 14:08:02 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **FAIL** | 17 | 1 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **FAIL** | 5 | 1 | 0 | 0 | 1 |

The currency fix works: a tier save with `currency_N` left out returns 400 and writes nothing. The step 3 suite and step 2 smoke passed, and hydration ran on every page checked with 0 CSP violations. Both environments fail because `/assets/*` responses have no `X-Content-Type-Options: nosniff`, although the MIME types are now correct. Magic-link email delivery is still blocked because mail is not configured. Demo was checked read-only.

## Latest run (step 3)

[Who Is In v1 step 3 at 198b154](step3-198b154.md), finished 2027-01-01T18:50Z UTC / 01/01/2027, 13:50 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **FAIL** | 23 | 1 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 6 | 0 | 0 | 0 | 1 |

Dev fails because a tier save with the currency field left out is accepted and stored as USD (POST `/communities/01SYNC0MMVNTY0000000000001/admin/offers/01MB993SZYKHP1TQ2C3K8P7BRK`, platform, 200 "Tier schedule saved."). Role denials, offer visibility, vendor review and status transitions passed. `/assets/*.js` is served as `text/plain` on both environments, so client scripts do not load (not scored). Magic-link email delivery is still blocked because mail is not configured. Demo was checked read-only.

## Latest run (step 2 retest)

[Who Is In v1 step 2 retest at 37df7a7](step2-retest-37df7a7.md), finished 2027-01-01T18:22:58Z UTC / 01/01/2027, 13:22:58 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 24 | 0 | 1 | 1 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 10 | 0 | 1 | 0 | 8 |

Both prior dev failures are fixed. Non-admin approval requests return 403 and community B approvals return 404 to a community A member. Magic-link email delivery is still blocked because mail is not configured. Demo was checked read-only.

## Latest run (step 2)

[Who Is In v1 step 2 at 46519d1](step2-46519d1.md), finished 2027-01-01T18:04:28Z UTC / 01/01/2027, 13:04:28 EST.

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **FAIL** | 17 | 2 | 1 | 1 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 8 | 0 | 1 | 0 | 8 |

Dev fails because authorization denials on the approval queue return HTTP 500 instead of 403. Access is still denied. Magic-link email delivery is blocked because mail is not configured. Demo was checked read-only.

## Latest run

[Who Is In v1 step 1 at ff217e2](step1-ff217e2.md), finished 2027-01-01T17:36:51.270Z UTC / 01/01/2027, 12:36:51 EST.

| Environment | URL | Verdict | Passed | Failed |
|---|---|---|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 22 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 11 | 0 |

Demo was checked read-only. All synthetic QA rows on dev were deleted. R2 was not tested because it is deferred.
