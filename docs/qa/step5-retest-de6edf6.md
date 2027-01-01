# Who Is In v1 step 5 retest at de6edf6

Goal: retest step 5 (contracts and in-house click-to-sign) after the signing authorization fix in PR #27, on the live dev and demo previews at commit `de6edf6`, reading D1 back after every write.

## Verdict

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 18 | 0 | 1 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 7 | 0 | 0 | 0 | 1 |

**0 failures.** The previous failure is fixed: Pat Platform, Alex Admin and Casey Vendor can read a contract but get 403 when they try to sign, and the owning homeowner can still sign afterward.

## Run metadata

| Field | Value |
|---|---|
| Repo | `kairoistudios/whoisin` |
| Deployed commit | `de6edf6a5588d2c69684e51524cba01cd350a83d` (PR #27, merge commit) |
| dev Worker version | `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`, confirmed from the Cloudflare deployments API (deployment `868dbc3c-9de8-4a6a-9ccf-f89d23f63c87`, 2027-01-01T20:20:22Z / 15:20:22 EST, 100%) |
| demo Worker version | `1a41e7cf-b21b-43a9-93c4-453c6670ca02`, confirmed from the Cloudflare deployments API (deployment `08bc57a2-da30-42de-9bb5-b432fafefca5`, 2027-01-01T20:20:34Z / 15:20:34 EST, 100%) |
| D1 | `whoisin-dev` `6bb94ac0-3d5a-470f-8032-b533302c8425`, `whoisin-demo` `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` |
| Started | 2027-01-01T20:21:59Z UTC / 01/01/2027, 15:21:59 EST |
| Finished | 2027-01-01T20:26:01Z UTC / 01/01/2027, 15:26:01 EST |
| Data | Synthetic only. Seed users plus `qa-de6edf6` rows and fresh commitments and contracts. Earlier leftovers and the two ignored signatures were not changed. |
| Sessions | 5 known-hash magic-link verification rows on dev (`qa-de6edf6-ver-platform`, `-admin`, `-avery`, `-blake`, `-casey`). All 5 returned 302 to `/` and showed the expected signed-in user. |
| GitHub | Read-only. No code edits, no deploys. |
| Demo | Read-only GETs, signed-out POST redirect checks, and D1 reads only. No writes. |
| Browser | Headless Google Chrome via playwright-core. |
| Evidence | `/workspace/qa-whoisin/evidence-de6/` |

## Routes

- Contract view and click-to-sign: `GET` and `POST /communities/:communityId/contracts/:contractId`, with `consent`, `consentTextVersion`, `contractSha256`.
- Contract document: `GET /communities/:communityId/contracts/:contractId/document`.
- Templates: `GET` and `POST /platform/templates`.
- Commitments: `POST /communities/:communityId/offers/:offerId`.

## Deploy claims

| Claim | Expected | Measured | Status |
|---|---|---|---|
| Live versions match the handoff | dev `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`, demo `1a41e7cf-b21b-43a9-93c4-453c6670ca02` | Both match, 100% of traffic. Checked before testing. | Confirmed |
| No new migration | 0000 through 0005 | Both databases have 6 migrations, 0000 through `0005_contracts_d1_body.sql`. | Confirmed |
| FK check clean | 0 rows | 0 rows on dev and demo before and after. | Confirmed |

## Authorization readback (dev)

Fresh contract `01MB9EQW5QAEZ64RX9DAY5A66Z`, owned by Avery Homeowner, on offer `01MB9EQ7DXR3DNWJP9XZZ5MWF4` ("qa-de6edf6 main"). Each sign POST sent valid consent and the correct SHA-256 `f19e1352774bf0554e251ee84fe41c0cae72a6e8f2025821fe3c43fc91f1a738`.

| Actor | View | Document | Sign form shown | Sign POST |
|---|---|---|---|---|
| Pat Platform | 200 | 200 | No | 403 Forbidden |
| Alex Admin | 200 | 200 | No | 403 Forbidden |
| Casey Vendor | 200 | 200 | No | 403 Forbidden |
| Blake Homeowner (other household) | 404 | 404 | No | 404 Not found |
| Signed out | 302 to sign-in | 302 to sign-in | No | 302 to sign-in |
| Avery Homeowner (owner), afterward | 200 | 200 | Yes, before signing | 200 "Contract signed." |

| Point | signature_records | audit_logs | contract.sign audit rows | Contract status |
|---|---:|---:|---:|---|
| Before the denied sign POSTs | 4 | 200 | 3 | awaiting_signature |
| After the 4 denied POSTs and 8 malformed owner POSTs | 4 | 200 | 3 | awaiting_signature |
| After Avery signed | 5 | 204 (+2 from Blake's hard commit in between) | 4 | signed |

## Contract and signature evidence (dev)

Synthetic template `01MB9EPPGN72MGXJ851AME8CD8`, initially version 3733.

| Step | Action | Commitment | Contract | Result |
|---|---|---|---|---|
| 1a | Avery soft commit | `01MB9EQNXX6H0V98NTSD8761CS` open | none | No "View contract" link |
| 1b | Avery locks | same, locked | `01MB9EQW5QAEZ64RX9DAY5A66Z` | awaiting_signature, template version 3733 |
| 1c | Synthetic template changed in D1 to version 3734 and V2 body | same | same | Contract kept version 3733, V1 body and original hash |
| 1d | Blake hard commit | `01MB9ERK9YZDYYVC8V9PY73A03` locked | `01MB9ERKJJRA95RYN29GEXEC4G` | New contract used version 3734 and V2 body |
| 2 | Avery signs | Avery's first commitment | `01MB9EQW5QAEZ64RX9DAY5A66Z` | signed |
| 3 | Blake cancels | `01MB9ERK9YZDYYVC8V9PY73A03` canceled | `01MB9ERKJJRA95RYN29GEXEC4G` | Sign form hidden; sign POST 400 |
| 4 | Blake re-commits with a fresh check | `01MB9ESE7PPMHP2F8W5K8BCCZ4` locked | new `01MB9ESEFPBJ1GRTTRS2205A40` | awaiting_signature; Blake then signed it in the browser |
| 5 | Blake browser commit and lock on second offer | `01MB9EVQW54TQTDYH1WXXEQ4S8` locked | `01MB9EVRWGTDGGXB5TQB7MPDG6` | awaiting_signature, left unsigned |

| Signature | Contract | signer_role | signer_user_id | signature SHA-256 = computed SHA-256 of `rendered_body` |
|---|---|---|---|---|
| `01MB9ERRM4Q2VDR4BJBV7R1HXV` | `01MB9EQW5QAEZ64RX9DAY5A66Z` | homeowner | `01SYN0WNERAAAA000000000001` (Avery) | `f19e1352774bf0554e251ee84fe41c0cae72a6e8f2025821fe3c43fc91f1a738` |
| `01MB9ESYATNFANHHP6SMAKR5YS` | `01MB9ESEFPBJ1GRTTRS2205A40` | homeowner | `01SYN0WNERBBBB000000000002` (Blake) | `c36a7c79d04bc6bb7a5fd9cb217c715f3ff87604f9b0cfe0afe575f0d64024d1` |

Both signatures are `in_house` with consent version `v1-pending-legal-review`. No commitment has more than one contract.

## dev results

| ID | Check | Result | Evidence |
|---|---|---|---|
| D-0 | Live versions, migrations, FK | PASS | See deploy claims. |
| D-1 | Contract only after lock, one per commitment, template frozen | PASS | No contract while Avery's soft commitment was open; lock created one. After the template changed, the existing contract kept version 3733 and its hash on the view and document. Blake's later hard commit created one contract with version 3734. |
| D-2 | Owner signs; signature identifies the signer and matches the body hash | PASS | Avery: `200 "Contract signed."`. Signature has `signer_role=homeowner` and Avery's user id. Independently computed SHA-256 matches the signature, `contracts.sha256`, document body hash and `X-Contract-SHA256`. Same for Blake's browser signature. |
| D-3 | Sign once, second sign rejected | PASS | Avery second sign: `400 "This contract is already signed."`. One signature remains; sign form hidden afterward. |
| D-4 | `SignatureRecord` append-only | PASS | DELETE, PUT and PATCH by Avery and DELETE by Pat returned 400. Direct UPDATE and DELETE of the new signature failed with "signature_records is immutable: SQLITE_CONSTRAINT_TRIGGER". Triggers exist on both databases. Rows unchanged. |
| D-5 | Signing writes `contract.sign` audit | PASS | `01MB9ERRNXFSTRQ1QESQ2KGYMP` (Avery) and `01MB9ESYCVFQDCNJEYG45EP6CB` (Blake), with matching signature id and hash. |
| D-6 | Contract view and document routes | PASS | View 200. Document 200, `text/plain; charset=utf-8`, attachment. Unknown contract: 404 on both. |
| D-7 | `/platform/templates` role access | PASS | Pat GET 200 and POST created the synthetic template. Alex, Avery, Blake and Casey GET 403. Alex and Avery POST 403, no rows written. Signed-out GET and POST 302. Invalid version: 400. |
| D-8 | Community admin reads but cannot sign | PASS | Alex view and document 200, no sign form; sign POST 403. |
| D-9 | Authorization on every new route, including the previous platform signing failure | PASS | See authorization table. Other household 404 on view, document and sign. Contract under another community id: 404. Eight missing, malformed, wrong-hash or cross-origin sign POSTs: all 400. |
| D-10 | Re-commit after cancel creates a new contract | PASS | Reusing Blake's old check: `400 "Each commitment needs its own existing-contract check."`. Fresh check and hard commit created new commitment `01MB9ESE7PPMHP2F8W5K8BCCZ4` and new contract `01MB9ESEFPBJ1GRTTRS2205A40`. |
| D-11 | Signing does not change the tier count | PASS | Main offer snapshots before and after Avery's sign: 3 rows, latest count 2, Tier 1. Before and after Blake's browser sign: 5 rows, latest count 2. |
| D-12 | Legal copy is a marked placeholder | PASS (noted) | Page shows "PENDING LEGAL REVIEW. Placeholder contract copy. This is not a real contract and is not for real homeowners." |
| D-13 | Static assets and nosniff | PASS | 36 of 36 static assets returned 200 with correct `Content-Type` and nosniff, including `/favicon.ico`. |
| D-14 | Browser: commit, lock, view contract, sign | PASS | Blake on the second offer saved a check, soft committed, locked and opened "View contract". On the main offer Blake opened the recommitted contract and signed; status changed to "signed" and the form disappeared. Blake's canceled contract showed no sign button and no consent checkbox. Pat's `/platform/templates` loaded. All hydrated; 0 console errors, 0 page errors, 0 CSP violations. Both flows kept the `window` marker with 0 document reloads. |
| D-15 | Smoke of earlier steps | PASS | 13 signed-in pages returned 200: home, community, offers list, seeded offer, admin approvals, admin vendors, new offer, platform, platform vendors, platform categories, vendor page, lookup, and seeded contract. `/api/health` 200. |
| D-16 | Magic-link email delivery | BLOCKED | Mail not configured. Sessions came from known-hash verification rows. |
| D-17 | Canceled commitment cannot be signed | PASS | Blake's contract showed the sign form before cancel. After cancel, GET returned 200 with the form hidden. POST with the valid SHA-256 returned `400 "Only a locked commitment can be signed."`. Before and after: signature_records 5, audit_logs 209, contract.sign 4, snapshots 5; contract unchanged. |
| D-18 | No 500 responses | PASS | 0 responses with status 5xx in 80 logged HTTP requests, the route and asset checks, and the browser flows. |

Tested responses carried the expected security headers.

## Failures

0 failures.

## demo results (read-only)

| ID | Check | Result | Evidence |
|---|---|---|---|
| M-1 | Routes render or redirect signed out | PASS | `/` and `/sign-in` 200. `/api/health` 200 with demo environment and `d1.ok=true`. |
| M-2 | Auth denials | PASS | Signed-out GET and POST `/platform/templates`, GET seeded contract view and document, and POST sign: all 302 to `/sign-in?next=...` with nosniff, `no-store` and CSP. |
| M-3 | Template page | PASS | Signed-out request redirects to sign-in. |
| M-4 | Seeded contract | PASS | Signed-out view and document redirect to sign-in. D1 seeded contract is `signed`; computed SHA-256 of its body matches `contracts.sha256`. The old seed signature hash was ignored as instructed. |
| M-5 | Migrations | PASS | 6 migrations, 0000 through 0005. Signature immutability triggers present. |
| M-6 | Seed counts and FK | PASS | Unchanged before and after: users 7, communities 1, offers 1, tiers 2, commitments 2, contracts 1, signature_records 1, contract_templates 1, audit_logs 1, sessions 0. FK check 0 rows. |
| M-7 | Assets, console, CSP | PASS | 36 of 36 assets 200 with correct `Content-Type` and nosniff. 7 browser page loads, including signed-out redirects: 0 console errors, 0 page errors, 0 CSP violations. |
| M-8 | Signed-in checks | NOT RUN | not run: demo is read-only |

## Observations (not scored)

- The canceled contract itself stays `awaiting_signature` in D1, consistent with PR #24's note that voiding or ending contracts on cancellation is step 6. The sign form is now hidden.
- PR #27 suggests wiping and reseeding remote databases to replace the old seed signature hash. That was not done; the user instructed this run to ignore those old signatures.

## Not verified / blocked

- Magic-link email delivery: blocked, mail not configured.
- Demo signed-in views: not run, demo is read-only.
- Two parallel sign posts were not run.

## Synthetic rows

Created on dev:
- 5 `verifications` rows (`qa-de6edf6-ver-*`), consumed by sign-in.
- 5 `sessions` rows.
- 1 `contract_templates` row `01MB9EPPGN72MGXJ851AME8CD8`.
- 2 offers: `01MB9EQ7DXR3DNWJP9XZZ5MWF4` ("qa-de6edf6 main") and `01MB9EQ7PJJ40BZW8TWDDKN66P` ("qa-de6edf6 browser").
- 4 `tiers`, 4 `existing_contract_checks`, 4 `commitments`, 4 `contracts`, 2 `signature_records`, 7 `tier_snapshots`.
- 42 append-only `audit_logs` rows (dev audit_logs 180 before, 222 after).

Cleaned up on dev: 5 sessions, 7 tier_snapshots, 2 unsigned contracts, 2 commitments, 2 checks, 2 tiers, and the second offer `01MB9EQ7PJJ40BZW8TWDDKN66P`.

Left behind on dev because the immutable signatures reference these rows through foreign keys:
- 2 `signature_records`: `01MB9ERRM4Q2VDR4BJBV7R1HXV`, `01MB9ESYATNFANHHP6SMAKR5YS`.
- 2 signed `contracts`: `01MB9EQW5QAEZ64RX9DAY5A66Z`, `01MB9ESEFPBJ1GRTTRS2205A40`.
- 2 `commitments`: `01MB9EQNXX6H0V98NTSD8761CS`, `01MB9ESE7PPMHP2F8W5K8BCCZ4` (both `locked`).
- 2 `existing_contract_checks`: `01MB9EQKJ3R668T986TKP0RRST`, `01MB9ESCXTHFNTV79T5ASHGP3P`.
- 2 `tiers`: `01MB9EQHZE9A3ZS83WX382TFRH`, `01MB9EQJ0ETQ2PHPEAFNE299JQ`.
- 1 offer: `01MB9EQ7DXR3DNWJP9XZZ5MWF4` ("qa-de6edf6 main", still `open`).
- 1 `contract_templates` row: `01MB9EPPGN72MGXJ851AME8CD8`.
- 42 `audit_logs` rows.

Earlier leftovers were not touched. FK check returned 0 rows after cleanup. Nothing was written to demo.
