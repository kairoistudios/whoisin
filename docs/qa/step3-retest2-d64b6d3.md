# Who Is In v1 step 3 retest 2 at d64b6d3

Goal: retest the missing `nosniff` header on static assets and the favicon on the live dev and demo previews at commit `d64b6d3`, repeat the browser hydration checks, and run short step 3 and step 2 smoke tests.

## Verdict

| Environment | URL | Verdict | Passed | Failed | Blocked | Not verified | Not run |
|---|---|---|---:|---:|---:|---:|---:|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **PASS** | 18 | 0 | 0 | 0 | 0 |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **PASS** | 9 | 0 | 0 | 0 | 1 |

The previous asset failure is fixed on both environments. Every static file returned 200, the correct `Content-Type`, and `X-Content-Type-Options: nosniff`. 0 failures.

## Run metadata

| Field | Value |
|---|---|
| Repo | `kairoistudios/whoisin` |
| Deployed commit | `d64b6d336c4a6ea0ecf11c099bb6190597db9901` (PR #18) |
| dev Worker version | `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa` (from the deploy handoff; not independently read) |
| demo Worker version | `bcd8a294-ee1b-45e1-b511-b161a291c7bb` (from the deploy handoff; not independently read) |
| D1 | `whoisin-dev` `6bb94ac0-3d5a-470f-8032-b533302c8425`, `whoisin-demo` `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` |
| Started | 2027-01-01T19:18:26Z UTC / 01/01/2027, 14:18:26 EST |
| Finished | 2027-01-01T19:21:31Z UTC / 01/01/2027, 14:21:31 EST |
| Data | Synthetic only. Seed users plus `qa-d64b6d3` rows. |
| Sessions | 4 known-hash magic-link verification rows inserted on dev, then opened through `/api/auth/magic-link/verify`. Platform, Alex Admin, Avery and Casey all got 302 and the expected "Signed in as" name. |
| GitHub | Read-only. No code edits, no deploys. |
| Demo | Read-only sequential GETs and D1 reads only. No writes, no bursts. |
| Browser | Headless Google Chrome via playwright-core. |
| Evidence | `/workspace/qa-whoisin/evidenced64/` |

## Previous failures

| Item | Previous result | Retest result | Status |
|---|---|---|---|
| `nosniff` missing on `/assets/*`, dev (7c14144) | 0 of 21 assets had `nosniff` | 34 of 34 static files, including favicon, have `nosniff` | Fixed |
| `nosniff` missing on `/assets/*`, demo (7c14144) | 0 of 8 assets had `nosniff` | 34 of 34 static files, including favicon, have `nosniff` | Fixed |
| `/favicon.ico` 404 (cosmetic observation) | 404 and a console error | 200 `image/vnd.microsoft.icon` on both | Fixed |
| Missing tier currency (198b154) | Fixed at 7c14144 | Still 400, no D1 change | Still fixed |

## Diff scope

PR #18 changes 5 files:
- `public/_headers`: adds `X-Content-Type-Options: nosniff` for `/*`.
- `public/favicon.ico`: new file.
- `app/root.tsx`: adds one `<link rel="icon" href="/favicon.ico" sizes="32x32">`.
- `tests/security-headers.test.ts` and `tests/static-headers.test.ts`: tests.

Comparing the previous deploy `7c14144` with `d64b6d3` also shows the QA docs commit from PR #17 (`docs/qa/results.md`, `docs/qa/step3-retest-7c14144.md`). No application logic changed, so the short smoke tests were run instead of the full suite.

## Assets and favicon

Collected from the HTML of the signed-out pages on both environments and the signed-in pages on dev, then from references inside the returned JavaScript, including the route manifest. That is why demo has more files than in the last run, which counted only files named directly in the HTML.

| Environment | All static files OK | JavaScript | CSS | `/favicon.ico` |
|---|---|---|---|---|
| dev | 34 of 34 | 32 of 32: 200, `application/javascript`, `nosniff` | 1 of 1: 200, `text/css`, `nosniff` | 200, `image/vnd.microsoft.icon`, `nosniff`, 206 bytes, ICO header `00000100` |
| demo | 34 of 34 | 32 of 32: 200, `application/javascript`, `nosniff` | 1 of 1: 200, `text/css`, `nosniff` | 200, `image/vnd.microsoft.icon`, `nosniff`, 206 bytes, ICO header `00000100` |

All `/assets/*` files keep `Cache-Control: public, max-age=31536000, immutable`. The favicon has `Cache-Control: public, max-age=0, must-revalidate`. The static files requested by the browser during the hydration runs were all in this set: 11 on dev and 7 on demo, each with 200 and `nosniff`. The browser capture did not record a separate favicon response; the favicon was checked directly.

## Hydration and console

Same interactions as the previous run. Hydration is proven by a client-side navigation: the browser sends a React Router `.data` request, no document request occurs, and a marker set on `window` survives.

| Environment | Role | Page | Interaction | Hydrated | Console errors | CSP violations |
|---|---|---|---|---|---|---|
| dev | signed out | `/sign-in` | Submit sign-in form; POST aborted in the browser | Yes, `fetch POST /sign-in.data` | 0 | 0 |
| dev | signed out | `/join/example-oaks?token=example-oaks-invite` | Click "Back" | Yes, `GET /_root.data` | 0 | 0 |
| dev | signed out | invite page | Submit "Sign in to continue" | Yes, `GET /sign-in.data?next=...` | 0 | 0 |
| dev | Casey Vendor | `/vendors/01SYNVEND0RBIZ000000000001` | Click offer link | Yes, offer `.data` | 0 | 0 |
| dev | Avery | `/communities/01SYNC0MMVNTY0000000000001/offers/01SYN0FFERLAWN000000000001` | Click "Back to offers" | Yes, offers `.data` | 0 | 0 |
| dev | Avery | `/communities/01SYNC0MMVNTY0000000000001/offers` | Click offer link | Yes, offer `.data` | 0 | 0 |
| dev | Avery | `/communities/01SYNC0MMVNTY0000000000001` | Click "Offers" | Yes, offers `.data` | 0 | 0 |
| dev | Alex Admin | `/communities/01SYNC0MMVNTY0000000000001` | Click "Offers" | Yes, offers `.data` | 0 | 0 |
| demo | signed out | `/sign-in` | Submit sign-in form; POST aborted in the browser | Yes, `fetch POST /sign-in.data` | 0 | 0 |
| demo | signed out | `/join/example-oaks?token=example-oaks-invite` | Click "Back" | Yes, `GET /_root.data` | 0 | 0 |
| demo | signed out | invite page | Submit "Sign in to continue" | Yes, `GET /sign-in.data?next=...` | 0 | 0 |

Self-inflicted, not scored: on `/sign-in` in both environments, the browser aborted `POST /sign-in.data` so that nothing reached the server. Chrome logged one `Failed to load resource: net::ERR_FAILED` for that request in each environment. Before the interaction, `/sign-in` had 0 console errors. No page errors occurred.

## dev results

Community A is `01SYNC0MMVNTY0000000000001`. The main QA offer is `01MB9B31CEHVC7EBT6J3VG4VHK` ("qa-d64b6d3 to open"). The second is `01MB9B31PXC11T658A4FHKS0K3` ("qa-d64b6d3 draft only").

| ID | Check | Result | Evidence |
|---|---|---|---|
| D-1 | Diff limited to headers and static files | PASS | See "Diff scope". |
| D-2 | Static files | PASS | 34 of 34 returned 200, correct `Content-Type`, and `nosniff`. |
| D-3 | Favicon | PASS | 200, `image/vnd.microsoft.icon`, `nosniff`. |
| D-4 | Full header set on non-asset responses | PASS | 39 of 39 responses: 19 signed out and 20 signed in, including 200, 302, 403, 404 and `.data`. Each had nonce CSP with `default-src 'self'` and `frame-ancestors 'none'`, `X-Frame-Options: DENY`, a single `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and HSTS. 39 distinct nonces. Cache behavior unchanged from the last run. |
| D-5 | Hydration, console and CSP | PASS | 8 of 8 browser runs hydrated, with 0 console errors and 0 CSP violations, excluding the deliberate abort. |
| D-6 | Magic-link sign-in | PASS | 4 sessions created through the real verify route. |
| S3-1 | Save a valid tier schedule | PASS | Platform POST tiers to the draft offer: 200 "Tier schedule saved." D1: 2 tiers, 4500 USD and 3500 USD. |
| S3-2 | Missing currency still returns 400 | PASS | Both currency fields omitted, before any tiers: 400 "currency must be a 3-letter ISO 4217 code." Empty currency: same 400. No tiers written. After the valid save, omitting only `currency_0`: same 400, and the 2 existing tiers kept their IDs and prices. |
| S3-3 | Status transition | PASS | Alex Admin, draft to open: 200 "Offer open." D1 status changed from `draft` to `open`. |
| S3-4 | Homeowner 403 on offer creation | PASS | Avery GET and POST `/communities/A/admin/offers/new`: 403 "Forbidden". No offer created. |
| S3-5 | Cross-community 404 | PASS | Alex Admin of A, on `/communities/qa-d64b6d3-community-b`: GET admin offers new, GET admin offer, GET admin offer `.data`, POST transition to closed, POST create offer: all 404. Platform POST transition through the B path: 404. D1 unchanged. |
| S3-6 | Homeowner open-offer visibility | PASS | Avery list page and `.data`: 200, shows the seeded open offer and the QA open offer; the draft is absent. Seeded and QA open detail: 200 on page and `.data`. Draft detail: 404 on page and `.data`, title not returned. Community B list: 404. |
| S2-1 | Non-admin 403 on approval queue | PASS | Avery GET `/communities/A/admin/approvals` and its `.data`: 403. Alex Admin: 200. |
| S2-2 | Sign-out | PASS | Casey POST `/sign-out`: 302 to `/`, session cookies cleared. Reusing the old cookie on `/vendors/apply`: 302 to `/sign-in?next=%2Fvendors%2Fapply`. Casey's session row was gone from D1. |
| D-7 | Signed-out redirects | PASS | 14 of 14 protected routes tested signed out returned 302 to `/sign-in?next=...`. |
| D-8 | FK check | PASS | `PRAGMA foreign_key_check`: 0 rows before and after. |
| D-9 | Seed counts and migrations | PASS | Vendors, vendor_users and vendor_applications: 3/3/3. Migrations 0000 to 0003. |
| D-10 | Create synthetic offers through the app | PASS | Platform POST created 2 offers: 302 to each admin offer page. D1: both `draft`. |

## demo results (read-only)

| ID | Check | Result | Evidence |
|---|---|---|---|
| M-1 | Static files | PASS | 34 of 34 returned 200, correct `Content-Type`, and `nosniff`. |
| M-2 | Favicon | PASS | 200, `image/vnd.microsoft.icon`, `nosniff`. |
| M-3 | Full header set on non-asset responses | PASS | 19 of 19 signed-out responses, including the 404 page and `/api/health`. 19 distinct nonces. |
| M-4 | Hydration and console, `/sign-in` | PASS | Hydrated. 0 console errors excluding the deliberate abort. 0 CSP violations. |
| M-5 | Hydration and console, invite page | PASS | Both interactions hydrated. 0 console errors, 0 CSP violations. |
| M-6 | Signed-out redirects | PASS | 14 of 14 protected routes returned 302 to `/sign-in?next=...`. |
| M-7 | FK check | PASS | `PRAGMA foreign_key_check`: 0 rows before and after. |
| M-8 | Seed counts unchanged | PASS | Before and after: vendors 3, vendor_users 3, vendor_applications 3, vendor_community_approvals 1, offers 1, tiers 2, users 7, communities 1, memberships 3, sessions 0, verifications 0, audit_logs 1, categories 2, contract_templates 1. |
| M-9 | Migrations | PASS | 0000 to 0003. |
| M-10 | Signed-in checks | NOT RUN | not run: demo is read-only |

## Failures

0 failures.

## Not verified

- The full step 3 suite and the rest of step 2 were not rerun, because the diff only touches headers, static files, tests and docs.
- Worker versions were taken from the deploy handoff and not read independently.
- Signed-in checks on demo were not run, because demo is read-only.
- Magic-link email delivery was not tested. Sessions came from inserted known-hash tokens.

## Synthetic rows

Created on dev:
- 4 `verifications` rows, `qa-d64b6d3-ver-platform`, `-admin`, `-avery`, `-casey`, consumed by sign-in.
- 4 `sessions` rows for those seed users.
- Community `qa-d64b6d3-community-b`.
- Offers `01MB9B31CEHVC7EBT6J3VG4VHK` and `01MB9B31PXC11T658A4FHKS0K3`.
- Tiers `01MB9B3ES5SF4TPDBVHXGDEBGV` and `01MB9B3ETH84HND8YCVMAS97KK`.
- 4 append-only `audit_logs` rows: 2 `offer.created`, 1 `offer.tiers_saved`, 1 `offer.open`.

Cleaned up: the 3 remaining sessions (the fourth ended at sign-out), 2 tiers, 2 offers and 1 community. The verification rows were already consumed.

Left behind: only the 4 append-only `audit_logs` rows. No synthetic user or community from this run remains. Earlier `qa-*` leftovers were not touched. Nothing was written to demo.

## Static file list

The same 34 files were returned by both environments, with identical status, content type and `nosniff` values.

| File | Status | Content-Type | X-Content-Type-Options |
|---|---:|---|---|
| `/assets/api.auth._-l0sNRNKZ.js` | 200 | application/javascript | nosniff |
| `/assets/api.health-l0sNRNKZ.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId-zrKXm3Rd.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.admin.approvals-BoDe7FzE.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.admin.offers._offerId-TowTflKD.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.admin.offers.new-Cn80Eh1V.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.admin.vendors-C1kbIodK.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.concerns-DdeXqmak.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.offers-CUnHfVHv.js` | 200 | application/javascript | nosniff |
| `/assets/communities._communityId.offers._offerId-s1S9lzhD.js` | 200 | application/javascript | nosniff |
| `/assets/enroll._communityId-CfUyoJo6.js` | 200 | application/javascript | nosniff |
| `/assets/entry.client-BkrExZr6.js` | 200 | application/javascript | nosniff |
| `/assets/home-CtDtAGdr.js` | 200 | application/javascript | nosniff |
| `/assets/join._slug-CF2trY2N.js` | 200 | application/javascript | nosniff |
| `/assets/jsx-runtime-Dt11rIJV.js` | 200 | application/javascript | nosniff |
| `/assets/lookup-DVoveU2e.js` | 200 | application/javascript | nosniff |
| `/assets/manifest-8cf66c25.js` | 200 | application/javascript | nosniff |
| `/assets/pending-CDhYPpp1.js` | 200 | application/javascript | nosniff |
| `/assets/platform-Ocnu1vKX.js` | 200 | application/javascript | nosniff |
| `/assets/platform.categories-DB8YTkQ9.js` | 200 | application/javascript | nosniff |
| `/assets/platform.communities._communityId-PpAynhzh.js` | 200 | application/javascript | nosniff |
| `/assets/platform.communities.new-lCVIml_R.js` | 200 | application/javascript | nosniff |
| `/assets/platform.templates-CAfQe6l8.js` | 200 | application/javascript | nosniff |
| `/assets/platform.vendors-CnmsKEY7.js` | 200 | application/javascript | nosniff |
| `/assets/platform.vendors.invites.new-bqAuKh9O.js` | 200 | application/javascript | nosniff |
| `/assets/root-CsLLWCyk.js` | 200 | application/javascript | nosniff |
| `/assets/root-DVV9QdAh.css` | 200 | text/css | nosniff |
| `/assets/sign-in-9FnNbVxj.js` | 200 | application/javascript | nosniff |
| `/assets/sign-out-C2-Qe4sS.js` | 200 | application/javascript | nosniff |
| `/assets/vendors._vendorId-BqzYBiEY.js` | 200 | application/javascript | nosniff |
| `/assets/vendors.apply-BSg2Wm5o.js` | 200 | application/javascript | nosniff |
| `/assets/vendors.invite._token-B2KzBJMK.js` | 200 | application/javascript | nosniff |
| `/assets/verify-DLRdaIn0.js` | 200 | application/javascript | nosniff |
| `/favicon.ico` | 200 | image/vnd.microsoft.icon | nosniff |
