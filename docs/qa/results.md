# QA results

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
