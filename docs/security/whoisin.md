# Who Is In security findings register

Owner: security-bot. Original audit date: 2027-01-01. Re-verification date: 2027-01-01.

## Scope and target

| Field | Value |
| --- | --- |
| Repo | `kairoistudios/whoisin` (public) |
| Original code audit SHA | `de6edf6a5588d2c69684e51524cba01cd350a83d` (step 5: contracts + click-to-sign, PR #27) |
| Re-verification SHA | `4fff01974bdbbd282f2a5f551636558b8ceac0c2` (PR #35, migration 0006) |
| `main` at re-verification | `4fff01974bdbbd282f2a5f551636558b8ceac0c2` |
| Live deploys at re-verification | Dev: `https://whoisin-dev.johnny-f67.workers.dev`, Worker version `cf90becb-7c60-4060-8d23-d1f515e963c6`, tag `4fff019`. Demo: `https://whoisin-demo.johnny-f67.workers.dev`, Worker version `1a41e7cf-b21b-43a9-93c4-453c6670ca02`, tag `de6edf6`. |
| Architecture | `docs/architecture/who-is-in-architecture.md` at `c61a602`, especially §15 Security boundaries |
| Also read | `docs/scope/`, `docs/deploy/`, `docs/qa/`, PR #35 diff from `de6edf6`, migration `drizzle/0006_signature_unique_signed_freeze.sql`, `tests/security-findings.test.ts` |
| Live method | Dev only. Read-only and rejected-request probes. Magic-link burst used `security-probe@example.com` only: 6 sequential requests plus one concurrent pair (8 total). No contract signed, no file uploaded, no real mailbox used. Demo was not re-probed for mutation; Worker tag and D1 migration list were read. |
| Local method | `npm test` on `4fff019`: 15 files, 99 tests passed. Throwaway local tests confirmed unique-index rejection, signed-to-ended status change, and the remaining community offer-list path. Those tests were not committed. |

R2 is not enabled on the Cloudflare account (API 10042). No `FILES` binding exists on either Worker. Canonical contract text currently lives in D1.

## Verdict

**`4fff019` build open: 0 Critical, 1 High, 1 Medium, 5 Low, 6 Info.**

The `4fff019` build is not clear of open Critical/High. WI-02 remains open and blocks treating that build as security-cleared. WI-06 remains open and non-blocking while R2 is deferred. Demo stays on `de6edf6` with WI-01 and WI-02 open until it is promoted. Demo and dev seed data are synthetic, so open Medium findings do not independently block those environments. Pilot remains gated on the remaining High fix, R2 private-file controls, mail configuration, and the open compliance items below.

## Findings table

| ID | Severity | Title | Status | Blocking for dev/demo |
| --- | --- | --- | --- | --- |
| WI-01 | High | Signature records are not unique per contract and signer role | Closed (verified live) | no on `4fff019` dev; yes on demo (`de6edf6`) |
| WI-02 | High | Vendor offer reads skip community approval | Open | yes |
| WI-03 | Medium | Signed contract body and hash are mutable in D1 | Closed (verified live) | no |
| WI-04 | Medium | Magic-link rate limiter is check-then-act | Closed (verified live) | no |
| WI-05 | Medium | Session tokens are stored in D1 in recoverable form | Closed (verified live) | no |
| WI-06 | Medium | Private R2 controls are absent; upload keys are client-supplied | Open | no |
| WI-07 | Medium | Template SHA-256 can be stored without matching body | Closed (code-verified) | no |
| WI-08 | Low | App CSRF check allows a missing Origin header | Open | no |
| WI-09 | Low | Magic-link errors distinguish allowlist policy from success | Open | no |
| WI-10 | Low | Disallowed methods return a generic 405 body that says Unexpected Server Error | Open | no |
| WI-11 | Low | Community admin can read every household contract | Open | no |
| WI-12 | Low | Security-relevant auth events are not written to the audit log | Open | no |
| WI-13 | Info | Stripe Connect is unimplemented; no webhook surface | Open | no |
| WI-14 | Info | D1 database IDs are committed in Wrangler config | Open | no |
| WI-15 | Info | `npm audit` reports toolchain advisories; runtime app packages are clean | Open | no |
| WI-16 | Info | `upload_source_maps` is true; live `.map` URLs return 404 | Open | no |
| WI-17 | Info | In-house e-signature legal sufficiency is not verified | Open | no |
| WI-18 | Info | Synthetic demo invite token is documented in the public README | Open | no |

## Findings

### WI-01 — Signature records are not unique per contract and signer role

**Severity:** High. **Status:** Closed (verified live) on `4fff019` dev. Demo remains on `de6edf6` without this fix. **Blocking for dev/demo:** no on current dev; yes on demo until promotion.

**Root cause:** `app/db/schema.ts` `signatureRecords` (and `drizzle/0000_init_schema.sql`) indexes `contract_id` but has no unique constraint on `(contract_id, signer_role)`. `signContract` in `app/lib/contracts.server.ts` reads for an existing role signature, then inserts, then updates `contracts.status`. Those steps are not one transaction. D1 serializes statements, not the check-then-insert sequence across concurrent Worker invocations.

**Blast radius:** Two immutable `signature_records` rows can exist for one homeowner signature on one contract. The audit trail then has conflicting signer timestamps. Sequential replay is rejected (`This contract is already signed.`). Concurrent replay is not closed at the database.

**Evidence:** Code-verified. A throwaway local insert of a second homeowner signature on the seeded signed contract succeeded; the table then held 2 rows for that contract. Sequential `signContract` on the already signed seeded contract returned 400. Live double-sign was not attempted.

**Fix:** Add a unique index on `(contract_id, signer_role)`. Perform signature insert and status transition in one D1 `batch()`. Treat a unique-constraint failure as already signed.

**Regression check (qa-bot):** On a fresh unsigned contract, two overlapping sign POSTs from the owning homeowner must leave exactly one `signature_records` row and status `signed`. A later sign POST must return 400 and write no second signature or `contract.sign` audit row.

### WI-02 — Vendor offer reads skip community approval

**Severity:** High. **Status:** Open. **Blocking for dev/demo:** yes.

**Root cause:** Architecture §9 limits vendor offer access to communities where `VendorCommunityApproval` is approved. `listOffersForVendor` in `app/lib/offers.server.ts` returns every non-deleted offer for the vendor id after `vendor.read` only. `GET /vendors/:vendorId` renders those titles, statuses, and `community_id` values. `getOfferForActor` returns a draft offer to a vendor user when community approval is missing (`if (!approved && offer.status !== "draft") notFound()`). Open-offer reads still 404 without approval. Contract reads correctly require community approval.

**Blast radius:** A vendor user can list offer titles and statuses for communities that have not approved that vendor, including draft and open rows. Draft offer content is readable through `getOfferForActor` if a caller uses that function without the later approval check in `getOfferCommitmentView`. Homeowner contract bodies were not exposed by this path in the reviewed routes.

**Evidence:** Code-verified. Throwaway local test: after setting the seeded lawn vendor's community approval to `pending`, `getOfferForActor` returned the draft (`allowed:draft`) and denied the open seeded offer (`denied:404`); `listOffersForVendor` still returned both the open seeded offer and the draft, each with `communityId` `01SYNC0MMVNTY0000000000001`. Live vendor sessions were not created.

**Fix:** Require `isVendorApprovedForCommunity` (or platform team) on every vendor-facing offer read, including `listOffersForCommunity`. A vendor user who also holds an approved community membership must not see that vendor's non-open offers unless the community approval is approved. Keep deny-by-default.

**Regression check (qa-bot):** Signed in as a vendor whose community approval is pending or revoked, `GET /vendors/:vendorId` must omit that community's offers, and `GET /communities/:communityId/offers/:offerId` for draft and open offers must return 404. Repeat the community offers list as the same vendor after granting that user an approved membership: draft titles for the unapproved vendor must stay hidden. After approval, the vendor may read only that vendor's offers in the approved community.

**Re-verification (2027-01-01, `4fff019`):** `listOffersForVendor` and `getOfferForActor` now require approved `VendorCommunityApproval` through `authorize("offer.read")`, including drafts. Contract read, contract list, and `getOfferCommitmentView` already required that approval. `listOffersForCommunity` still returns a vendor's non-open offers when the same user also has an approved community membership, and it does not check community approval. Throwaway local test: after setting the lawn vendor approval to `pending` and adding an approved membership for that vendor user, `listOffersForCommunity` returned the open seeded offer and a draft; `listOffersForVendor` returned none; `getOfferForActor` on the draft returned 404. The community offers page renders title, status, and commitment modes. WI-02 stays Open. Demo still runs `de6edf6`.

### WI-03 — Signed contract body and hash are mutable in D1

**Severity:** Medium. **Status:** Closed (verified live) on `4fff019` dev. Demo remains on `de6edf6` without this fix. **Blocking for dev/demo:** no.

**Root cause:** Architecture requires append-only signature records and an immutable rendered contract. Triggers in `drizzle/0001_immutability_triggers.sql` protect `signature_records` and `audit_logs` only. `contracts.rendered_body`, `contracts.sha256`, and `contracts.status` have no immutability trigger. `persistRenderedBody` refuses updates when status is `signed` or `ended`, but `scripts/seed.sql` upserts the seeded signed contract, including body, hash, and status.

**Blast radius:** A D1 writer, including a seed re-run, can change signed contract text after the signature hash was recorded. `getContractForActor` does not recompute SHA-256 on read, so a mismatch is not detected at view time. Signing does recompute and compare before insert.

**Evidence:** Code-verified. Seed `ON CONFLICT DO UPDATE` lists `rendered_body`, `sha256`, and `status` for contract `01SYNC0NTRACT0000000000001`. Deploy notes already recorded a seed/signature hash drift on an earlier seed revision.

**Fix:** Add triggers that reject updates to `rendered_body` and `sha256` once status is `signed` or `ended`. Stop seed upserts from rewriting signed contract content. On read and download, recompute SHA-256 and refuse to serve a mismatch.

**Regression check (qa-bot):** After a contract is signed, a direct D1 `UPDATE` of `rendered_body` or `sha256` must abort. Reloading the seed must leave the signed body and hash unchanged. View and download must fail closed if the stored hash does not match the body.

### WI-04 — Magic-link rate limiter is check-then-act

**Severity:** Medium. **Status:** Closed (verified live) on `4fff019` dev. Demo remains on `de6edf6` without this fix. **Blocking for dev/demo:** no.

**Root cause:** `consumeMagicLinkRateLimit` / `hitBucket` in `app/lib/rate-limit.server.ts` reads the bucket, then updates `count`. Concurrent requests can both observe `count < limit` and both proceed. Limits are 5 per email and 20 per IP in 15 minutes.

**Blast radius:** Parallel magic-link requests can exceed the configured caps. Sequential enforcement works. Live allowlist currently blocks send before mail, which reduces mailbox impact on dev/demo.

**Evidence:** Live-measured sequential limit on dev: requests 1–5 to `POST /api/auth/sign-in/magic-link` for `security-probe@example.com` returned 403 (empty allowlist); request 6 returned 429. Code-verified race on the read/update path. Parallel live burst was not run.

**Fix:** Increment with a single conditional SQL statement (`UPDATE ... SET count = count + 1 WHERE count < limit`) or a D1 batch, and treat zero changed rows as 429.

**Regression check (qa-bot):** Six sequential requests for one unused `@example.com` address must yield 429 on the sixth. A concurrent pair at the limit boundary must not both succeed.

### WI-05 — Session tokens are stored in D1 in recoverable form

**Severity:** Medium. **Status:** Closed (verified live) on `4fff019` dev. Demo remains on `de6edf6` without this fix. **Blocking for dev/demo:** no.

**Root cause:** Better Auth default session creation writes `sessions.token` (`generateId(32)` in the installed `better-auth@1.7.32` adapter). The app does not enable session-token hashing. Magic-link tokens are hashed (`storeToken: "hashed"` in `app/lib/auth.server.ts`); session tokens are not.

**Blast radius:** Read access to D1 `sessions` yields bearer session tokens until expiry (library default 7 days). Cookie flags remain HttpOnly, Secure on deployed envs, SameSite=Lax.

**Evidence:** Code-verified against schema `sessions.token` and Better Auth session creation. Live Set-Cookie on a completed login was not collected (login was not performed).

**Fix:** Hash session tokens at rest, or store only a keyed hash and compare on lookup. Keep cookie flags unchanged.

**Regression check (qa-bot):** After sign-in, the `sessions.token` column must not equal the cookie value. A stolen database row must not authenticate.

### WI-06 — Private R2 controls are absent; upload keys are client-supplied

**Severity:** Medium. **Status:** Open. **Blocking for dev/demo:** no. Pilot file-storage gate remains open.

**Root cause:** Architecture §6 requires a private bucket, Worker-only access, community-prefixed unguessable keys, PDF type checks, and a size cap. Johnny deferred R2 on 2027-01-01. Contract bytes are served from D1 through an authorized document route. `createExistingContractCheck` stores client-supplied `uploadR2Key` and `uploadSha256` with no object fetch, type check, or size check (`app/lib/commitment-schemas.ts`, `app/lib/commitments.server.ts`). Resident import stores normalized rows in D1 and a placeholder key; original CSV is not uploaded.

**Blast radius:** Today there is no public bucket and guessed object URLs 404. When R2 is enabled, the current upload-key field would accept an arbitrary key string unless replaced with a server-issued upload. Contract download currently depends on D1 authz, which held for signed-out probes.

**Evidence:** Live: R2 list API returned 10042 (R2 not enabled). Worker settings show no R2 binding. Signed-out `GET` of contract document URLs on both envs returned 302 to sign-in with no contract body. Guessed paths under `/files/`, `/r2/`, and `/<community>/contracts/` returned 404. Code-verified client-supplied upload key.

**Fix:** Keep buckets private with no `r2.dev` URL. Issue server-side keys prefixed by `community_id`. Accept uploads only through an authorized Worker route with PDF allowlist and size cap. Bind downloads to `authorize` plus a short-lived, single-object URL or proxied stream. Stop accepting client-chosen object keys.

**Regression check (qa-bot):** After R2 is enabled, unauthenticated and cross-community document URLs must 302/404 with no object bytes. Upload of a non-PDF or oversize file must 400. A client-supplied key for another community must be rejected.

**Re-verification (2027-01-01, `4fff019`):** Server-issued keys and the validator landed. The live existing-contract check still stores a client hash and does not receive file bytes, so the validator is not on the live path. R2 remains disabled. WI-06 stays Open and non-blocking while R2 is deferred.

### WI-07 — Template SHA-256 can be stored without matching body

**Severity:** Medium. **Status:** Closed (code-verified) on `4fff019`. Demo remains on `de6edf6` without this fix. **Blocking for dev/demo:** no.

**Root cause:** `createContractTemplate` in `app/lib/offers.server.ts` hashes the body only when `body` is non-empty. Otherwise it stores the caller-supplied `sha256`. The platform templates form requires a hash field and allows an empty body, in which case the placeholder body is stored.

**Blast radius:** Platform team can persist a template whose recorded hash does not match stored text. Rendered contracts hash the rendered body at creation, so this is a template-integrity gap rather than a direct signature forgery. Future R2 template fetch keyed by the recorded hash would be unsafe.

**Evidence:** Code-verified. Throwaway local create with empty body and hash `aa…aa` stored that hash beside the placeholder body.

**Fix:** Always compute SHA-256 from the stored body on the server. Ignore client hash, or reject a mismatch.

**Regression check (qa-bot):** Creating a template with a hash that does not match the body must either store the server hash or return 400. The templates list must show a hash that matches `sha256(body)`.

### WI-08 — App CSRF check allows a missing Origin header

**Severity:** Low. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** `assertSameOrigin` in `app/lib/http.server.ts` returns when `Origin` is absent. Cross-origin `Origin` values are rejected. Session cookies use SameSite=Lax, which blocks most browser cross-site POSTs.

**Blast radius:** Non-browser clients can omit Origin. Browser CSRF against Lax cookies is largely mitigated. Better Auth magic-link POST uses its own origin middleware.

**Evidence:** Code-verified. Live magic-link POST without Origin reached allowlist/rate-limit handling (403/429), which shows the app route does not require Origin. Cross-origin verify `callbackURL` was rejected with `INVALID_CALLBACK_URL`.

**Fix:** Reject state-changing requests that lack both `Origin` and `Referer`, or require a CSRF token on cookie-authenticated POSTs.

**Regression check (qa-bot):** A signed-in contract-sign POST with no Origin and no Referer must 403 and write no signature. Same-origin browser POST must still succeed.

### WI-09 — Magic-link errors distinguish allowlist policy from success

**Severity:** Low. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** Architecture §15 asks for generic magic-link responses so the endpoint does not reveal whether an email exists. `requestMagicLink` returns one success string, but `assertRecipientAllowed` throws distinct 403 messages for an empty allowlist versus a recipient not on the list. Rate limit returns 429. Invalid email returns 400.

**Blast radius:** On current dev/demo, `EMAIL_ALLOWED_RECIPIENTS` is empty, so known and unknown addresses both receive the same empty-allowlist 403. After the allowlist is populated, a 403 versus 200 split reveals allowlist membership. Account existence is still not distinguished on the success path.

**Evidence:** Live: `nobody-not-a-user@example.com` and `avery.homeowner@example.com` both returned the same empty-allowlist 403 on dev. Code-verified distinct not-allowed message.

**Fix:** Return the same generic 200 body for allowlist rejection, unknown mail failure, and success. Keep 429 for rate limit. Log the real reason server-side without the raw address if policy requires.

**Regression check (qa-bot):** With a non-empty allowlist, a listed address and an unlisted address must return the same status and body. Rate-limit 429 may stay distinct.

### WI-10 — Disallowed methods return a generic 405 body that says Unexpected Server Error

**Severity:** Low. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** React Router maps unsupported methods on `GET /api/health` to 405 with JSON `{"message":"Unexpected Server Error"}`.

**Blast radius:** Status is correctly 405. The body overstates a server fault. No stack trace or secret was observed.

**Evidence:** Live PUT, DELETE, PATCH, and POST on `/api/health` returned 405 on both envs. TRACE returned a Cloudflare 405 HTML page.

**Fix:** Return 405 with a method-not-allowed message. Keep error bodies free of internals.

**Regression check (qa-bot):** `POST /api/health` returns 405 and a body that does not say Unexpected Server Error. Response still carries security headers.

### WI-11 — Community admin can read every household contract

**Severity:** Low. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** Architecture §9 grants homeowners their own household contracts and does not list contract read for admins. `authorizeContractRead` in `app/lib/contracts.server.ts` allows `membership.role === "admin"` to read and download any contract in the community. Signing remains household-only after `de6edf6`.

**Blast radius:** Same-community admin sees other households' contract text, names, emails, and addresses. This is not cross-community. QA treated admin read as intended.

**Evidence:** Code-verified. Existing tests expect admin `getContractForActor` to succeed and `canSign` to be false. QA retest at `de6edf6` recorded admin read 200 and sign 403.

**Fix:** Either amend architecture to grant admin contract read, or restrict admin read to metadata needed for payment recording.

**Regression check (qa-bot):** If architecture stays strict, admin `GET` of another household's contract and document must 404. If architecture is amended, keep sign 403 for admin.

### WI-12 — Security-relevant auth events are not written to the audit log

**Severity:** Low. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** `writeAuditLog` covers membership decisions, resident import, offers, commitments, contract view/download/sign, vendor review, and invite rotation. Magic-link request, successful verify, failed verify, and sign-out are not audited. There is no application route that updates or deletes `audit_logs`; SQL triggers reject UPDATE and DELETE.

**Blast radius:** Sign-in abuse and session end are reconstructable only from D1 auth tables and platform logs. Non-platform roles cannot erase audit rows through the app.

**Evidence:** Code-verified. No route reads or mutates `audit_logs` except the vendor-invite issuer lookup.

**Fix:** Append audit rows for magic-link request (email hashed or omitted), verify success/failure, and sign-out. Keep triggers.

**Regression check (qa-bot):** A magic-link request and a sign-out each add one audit row. Homeowner and admin sessions have no route that deletes audit rows. Direct D1 DELETE on `audit_logs` still aborts.

### WI-13 — Stripe Connect is unimplemented; no webhook surface

**Severity:** Info. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** Payments are a later build step. Schema has unused `stripe_account_id` and `stripe_ref` columns. README names `PAYMENTS_STRIPE_ENABLED`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET`. No flag, Stripe client, or webhook route exists in application code.

**Blast radius:** No payment processing and no webhook forgery surface on current deploys. Flag cannot be toggled by a client because it is not implemented.

**Evidence:** Live `/api/stripe/webhook`, `/stripe/webhook`, and `/api/payments` returned 404 on both envs. Worker secret names are only `BETTER_AUTH_SECRET`. Wrangler vars contain no Stripe flag. Repo history scan found no Stripe live keys.

**Fix:** When payments land, keep the flag server-side and off by default, verify webhook signatures, and store secrets only as Wrangler secrets.

**Regression check (qa-bot):** Dev and demo Worker vars/secrets contain no Stripe keys. Webhook POST without a valid signature returns 400 and writes nothing. Client requests cannot enable the flag.

### WI-14 — D1 database IDs are committed in Wrangler config

**Severity:** Info. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** `wrangler.jsonc` contains the live `whoisin-dev` and `whoisin-demo` D1 database IDs. README previously described placeholders. Database IDs are not API tokens. Account ID is not in the file.

**Blast radius:** IDs identify resources. Access still requires Cloudflare credentials. No Wrangler API token is committed.

**Evidence:** File read at `de6edf6`. History scan found no `.dev.vars` or `.env` commit.

**Fix:** Keep tokens and `BETTER_AUTH_SECRET` out of git. Database IDs may stay if Johnny accepts public resource identifiers; otherwise restore placeholders in the committed file and inject IDs at deploy.

**Regression check (qa-bot):** `git grep` of the release SHA finds no `BETTER_AUTH_SECRET` value, Resend key, or Cloudflare API token.

### WI-15 — `npm audit` reports toolchain advisories; runtime app packages are clean

**Severity:** Info. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** `npm audit` on the lockfile reports 8 issues: 4 high in `ws` via Wrangler/miniflare/`@cloudflare/vite-plugin` (dev/deploy toolchain), and 4 moderate in nested `esbuild` via `drizzle-kit`. Direct runtime dependencies (`better-auth`, `drizzle-orm`, `react`, `react-router`, `zod`, `isbot`) have no advisory in this audit. `better-auth` lists `drizzle-kit` as an optional peer; the Worker bundle does not import it.

**Blast radius:** Dev-server and local toolchain risk. Production Worker runtime is not shown to ship `ws` or the nested `esbuild`.

**Evidence:** `npm audit` and `npm audit --omit=dev` on 2027-01-01. `npm ls --omit=dev` runtime tree listed above.

**Fix:** Upgrade Wrangler/`ws` and drizzle-kit when patched releases exist that do not force unrelated downgrades. Re-run audit before pilot.

**Regression check (qa-bot):** `npm audit --omit=dev` shows no high advisory in packages imported by `workers/app.ts` or `app/`. Record remaining toolchain advisories separately.

### WI-16 — `upload_source_maps` is true; live `.map` URLs return 404

**Severity:** Info. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** `wrangler.jsonc` sets `"upload_source_maps": true`. Deploy ledger states source maps were not uploaded.

**Blast radius:** If maps were published, original TypeScript could be retrieved. Current live asset map URLs 404.

**Evidence:** Live `GET /assets/entry.client-BkrExZr6.js.map` returned 404 on both envs. JS assets returned 200 with `nosniff`.

**Fix:** Set `upload_source_maps` to false for public Workers unless maps are access-controlled.

**Regression check (qa-bot):** Hashed `.js.map` URLs return 404. Worker script download is not anonymously available.

### WI-17 — In-house e-signature legal sufficiency is not verified

**Severity:** Info. **Status:** Open. **Blocking for dev/demo:** no. Blocks real contracts.

**Root cause:** Architecture §7 and scope require lawyer review before real homeowners sign. Consent copy is marked pending legal review. This register does not conclude ESIGN/UETA sufficiency.

**Blast radius:** Demo placeholder contracts only. Real signatures must not start on this implementation without legal review.

**Evidence:** `CONSENT_TEXT` and contract render banner state pending legal review. Scope lists legal questions as not verified.

**Fix:** Complete lawyer review. Keep placeholder banners until then.

**Regression check (qa-bot):** Demo contract pages still show the pending-legal-review banner. No real homeowner PII is present.

### WI-18 — Synthetic demo invite token is documented in the public README

**Severity:** Info. **Status:** Open. **Blocking for dev/demo:** no.

**Root cause:** README publishes the seeded Example Oaks invite path and token for local and demo use. The token is stored hashed in D1. It is a synthetic fixture, not a production secret.

**Blast radius:** Anyone can open the demo join page for the synthetic community. Enrollment still requires sign-in and resident match or admin approval. Production invites must use unguessable rotatable tokens and must not be committed.

**Evidence:** README Setup section. Live join with the documented synthetic token returned 200. Live join with a wrong token returned 404.

**Fix:** Keep production invite tokens out of the repo. Rotate the demo token if the demo later holds any non-synthetic data.

**Regression check (qa-bot):** Repo search finds no production invite token. Demo join with a wrong token returns 404.

## Re-verification (2027-01-01)

| Field | Value |
| --- | --- |
| SHA | `4fff01974bdbbd282f2a5f551636558b8ceac0c2` |
| Dev URL | `https://whoisin-dev.johnny-f67.workers.dev` |
| Dev Worker version | `cf90becb-7c60-4060-8d23-d1f515e963c6` |
| Dev Worker tag | `4fff01974bdbbd282f2a5f551636558b8ceac0c2` |
| Demo | Still `de6edf6`, version `1a41e7cf-b21b-43a9-93c4-453c6670ca02`. Demo D1 migrations stop at `0005_contracts_d1_body.sql`. |
| Date | 2027-01-01 |

Dev is serving `4fff019`: Cloudflare deployment `c37d1b94-0882-472e-8d73-9c14dd0312bf` at 100%, annotation tag matches the SHA. Dev D1 has 7 migrations, including `0006_signature_unique_signed_freeze.sql`. Unique index `signature_records_contract_role_unique` and trigger `contracts_signed_content_immutable` are present. Signature rows: 6, with no duplicate `(contract_id, signer_role)`. Sessions: 7 rows, all token values length 64.

`npm test` on this SHA: 99 passed. Live dev headers and signed-out redirects matched the original audit. Sequential magic-link requests 1–5 returned 403 (empty allowlist); request 6 returned 429. The concurrent pair after the cap both returned 429. External verify `callbackURL` returned `INVALID_CALLBACK_URL`.

| ID | Result |
| --- | --- |
| WI-01 | Closed (verified live). Unique index is on dev D1. `signContract` writes signature, status, and audit in one batch and maps unique failure to 400. Repo test covers concurrent double sign. Live double-sign was not attempted. |
| WI-02 | Open. Vendor list and offer detail now require community approval. `listOffersForCommunity` still lists a vendor's draft offers to a dual-role vendor without that approval. |
| WI-03 | Closed (verified live). Trigger is on dev D1. Local check: signed-to-ended status update succeeds; body update aborts. Seed skips signed/ended rows. View, download, and sign recompute SHA-256. |
| WI-04 | Closed (verified live). Rate limit uses one `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`. Live sequential cap held. Repo test covers a concurrent pair at the email limit. |
| WI-05 | Closed (verified live). Adapter hashes session tokens on create, find, update, delete, and consume. Lookup hashes the cookie token; no plaintext fallback on read. Live dev session tokens are length 64. Repo test: stored hash cannot authenticate. `listSessions` by user id returns hashed tokens, which are not bearer cookies. |
| WI-06 | Open. Client upload keys are ignored and replaced with `{communityId}/existing-contracts/{checkId}.pdf`. Validator exists for PDF MIME, `%PDF` magic, and 10 MB, but the live check path still accepts a hash with no file bytes. Private bucket, authorized upload/download, and validator-on-upload remain undone while R2 is deferred. |
| WI-07 | Closed (code-verified). Template body is required. Server stores `sha256(body)` and ignores the client hash. Live template create was not performed. |

Migration 0006 does not block a status-only update on a signed row. Session wipe is the intended cutover; later sign-ins created the 7 hashed session rows observed on dev.

No new WI id was added. The remaining community-list gap stays under WI-02.

## Controls verified

- Deny-by-default `authorize()` for anonymous and disabled actors. Platform team is global except `contract.sign`, which requires an approved household membership.
- Contract sign is limited to the owning approved homeowner household (`decideContractSignAccess`). Platform, admin, and vendor sign attempts are 403 in unit tests and in the `de6edf6` QA retest. Other households get 404.
- Contract read and document download require session plus `authorizeContractRead`. Signed-out live requests 302 to `/sign-in` with no contract body.
- Cross-community contract URL with a foreign `communityId` still requires sign-in; loader also checks `contract.communityId`.
- `signature_records` and `audit_logs` UPDATE/DELETE are blocked by triggers.
- Signing pins server-side SHA-256 of stored rendered body, requires consent checkbox and consent text version, and records server timestamps, IP, and user agent. Client hash must match.
- Sequential double-sign returns 400.
- Magic-link tokens: 32-character alphabet from Better Auth, 15-minute expiry, hashed at rest, single-use consume.
- Magic-link callback URLs outside the app origin are rejected (`INVALID_CALLBACK_URL`), including protocol-relative values.
- Session cookies: Better Auth defaults HttpOnly, SameSite=Lax; Secure cookies enabled when `ENVIRONMENT !== "local"`.
- Live security headers on HTML and API: CSP with per-request nonce, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS, `Permissions-Policy`. `/sign-in` and API responses send `Cache-Control: no-store`. Static JS sends `nosniff` and `application/javascript`.
- No `Access-Control-Allow-Origin` on health or asset responses with a foreign Origin.
- Parameterized Drizzle queries; no string-built SQL in app routes. Health uses `SELECT 1`.
- React text rendering for contract body, names, and consent. No `dangerouslySetInnerHTML`.
- Error boundary does not render stack traces. Malformed magic-link JSON returns `{"message":"Invalid request."}`.
- Seed and README describe synthetic names, `example.com` / `example.test` emails, and fake street addresses. Resident import `consent_status` defaults to `not_verified`.
- No committed live secrets found in history reachable from `de6edf6`. `.dev.vars` is gitignored. Worker secrets list is only `BETTER_AUTH_SECRET`.
- Stripe is off by absence. No Stripe secrets on either Worker.
- Unauthenticated probes of platform, admin, enroll, vendor apply, and contract routes redirect to sign-in.
- Repo unit tests: 71 passed at this SHA.

## Compliance open items

- **O.C.G.A. 14-3-1605 resident-data consent:** Architecture and scope flag Georgia limits on commercial use of a nonprofit HOA member list without board consent. `ResidentImport.consent_status` defaults to `not_verified`. This audit does **not** treat the item as satisfied and does **not** make a legal conclusion. Johnny / counsel must record board consent (or an equivalent verified basis) before real resident lists are imported for auto-approval.
- **E-signature legal review:** WI-17. Lawyer review before real contracts.
- **Other scope legal questions (not verified):** Georgia Buying Services Act, TCPA consent for calls/texts, money transmission, vendor pricing coordination, other states.
- **Demo/dev data:** Current seed is synthetic. QA left additional synthetic signed contracts on dev because signature rows are append-only. No real PII was observed in seed files. Live D1 row contents were not dumped in this audit.

## Johnny decisions

1. Accept or reject WI-11 (admin contract read) by amending architecture or restricting the code.
2. Keep or remove committed D1 database IDs (WI-14). No secret rotation is required from this audit; no live secret was found in git.
3. Compliance: O.C.G.A. 14-3-1605 consent remains unverified. Do not import real HOA member lists until that is recorded.
4. R2 remains deferred. WI-06 must be closed before private files or real uploaded contracts exist.
5. Magic-link mail is still unconfigured (`EMAIL_ALLOWED_RECIPIENTS` empty). Rate limiting works; delivery does not.
6. Open High findings WI-01 and WI-02 blocked treating `de6edf6` as security-cleared. After `4fff019` on dev, WI-01 is closed on dev and WI-02 remains open. Demo stays on `de6edf6` with WI-01 and WI-02 open until promotion.
7. WI-02 still needs the community offers list to apply the same vendor community-approval check.
