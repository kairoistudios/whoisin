# Who Is In release ledger

Owner: deploy-bot. Updated 2027-01-01 12:59 PM ET. Draft, not committed.

## Status

Who Is In v1 step 2 (auth and enrollment) is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `46519d1a6d5df7627f0a57a3148120c9e8d91529`. Both environments are `staged` for step 2. Health checks passed on both live URLs at 12:57 PM ET on 2027-01-01.

Step 1, `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`, is `qa-passed` and is the rollback target for both environments. qa-bot passed dev 22/22 and demo 11/11 (read-only) at 12:37 PM ET on 2027-01-01. Health checks passed on both live URLs at 12:33 PM ET on 2027-01-01.

R2 is deferred by Johnny's decision on 2027-01-01. No R2 bucket exists, no Worker has an R2 binding, and R2 and paid plans were not enabled. PR #2 removed the R2 bindings. Step 2 Workers bind `DB` (D1), `EMAIL` (send_email), the environment vars, and the `BETTER_AUTH_SECRET` secret.

Magic-link email is not yet configured. It is waiting on Johnny's decision on the sending domain and the recipient allowlist. `MAIL_FROM` is `noreply@example.test` and `EMAIL_ALLOWED_RECIPIENTS` is empty, as in `wrangler.jsonc`. No sending domain was onboarded, no DNS was changed, Email Routing was not enabled, and no address was verified. `RESEND_API_KEY` is not set. No magic-link send was attempted.

Prod/pilot is not deployed. No domain swap happens without Johnny's explicit approval. No custom domains are attached.

## Environments

| Env | Step | State | Commit | Worker | Version ID | Deployment ID | Live URL | D1 | R2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dev | 2 | staged | `46519d1a6d5df7627f0a57a3148120c9e8d91529` | `whoisin-dev` | `f158dc99-0195-4cab-b6dd-054317d91241` (version 2) | `233fc1ff-288e-423a-8403-298fdac4b95c` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 2 | staged | `46519d1a6d5df7627f0a57a3148120c9e8d91529` | `whoisin-demo` | `38a3cc33-5858-4b52-bea9-34325c8ee45b` (version 2) | `1670b09c-0c8c-4f3a-b1e0-4b2973f11267` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 1 | qa-passed (rollback target) | `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` | `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` (version 1) | `21430370-0e34-4b24-a45e-eb79e07e219d` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 1 | qa-passed (rollback target) | `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` | `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` (version 1) | `f3650d50-8d75-45e6-a1ce-c7304e93e19b` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| prod / pilot | none | not deployed | none | none | none | none | none | none | deferred (Johnny, 2027-01-01) |

States used by this ledger: `staged`, `qa-passed`, `approved`, `shipped`, `rolled-back`.

Step 2 deployed at 12:56 PM ET (dev) and 12:57 PM ET (demo) on 2027-01-01. Step 1 deployed at 12:32 PM ET (dev) and 12:33 PM ET (demo). Each deployment serves its version at 100%. workers.dev is enabled on both Workers, with preview URLs disabled. The custom domains list is empty for both.

## Bindings (Versions API)

| Worker | Version ID | Bindings |
| --- | --- | --- |
| `whoisin-dev` | `f158dc99-0195-4cab-b6dd-054317d91241` (step 2) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, value not recorded), static assets |
| `whoisin-demo` | `38a3cc33-5858-4b52-bea9-34325c8ee45b` (step 2) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, value not recorded), static assets |
| `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` (step 1) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `ENVIRONMENT` (plain text, `dev`), static assets |
| `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` (step 1) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `ENVIRONMENT` (plain text, `demo`), static assets |

Each step 2 `BETTER_AUTH_SECRET` was generated separately (48 random bytes, base64) and set as a `secret_text` binding in the version upload. `RESEND_API_KEY` is not set.

Compatibility date `2026-12-31`, flag `nodejs_compat`. Static asset `_headers` rule `/assets/*` sets `Cache-Control: public, max-age=31536000, immutable`. Source maps were not uploaded.

## Database

### Step 2 (`46519d1`)

Migration `0003_auth_enrollment.sql` was applied to each database and recorded in `d1_migrations` (4 rows). It adds `accounts`, `sessions`, `verifications`, and `magic_link_rate_limits`, and adds `email_verified`, `image`, and `updated_at` to `users`.

`scripts/seed.sql` changed since step 1. Its inserts use `INSERT OR IGNORE`, so re-running it does not duplicate rows, but it also does not update rows that already exist. The seed was re-run, then two guarded updates applied the new seed values to the existing synthetic rows: `users.email_verified = 1` for the 5 synthetic users (5 rows per database), and `communities.invite_token_hash` for `example-oaks` from `synthetic-invite-token-hash` to the SHA-256 of `example-oaks-invite` (1 row per database). Both updates only matched the old values.

Both databases have the same result after step 2:

- 31 application tables plus `d1_migrations`. New tables `accounts`, `sessions`, `verifications`, and `magic_link_rate_limits` have 0 rows.
- All 5 synthetic users have `email_verified = 1` and `updated_at = created_at`.
- `PRAGMA foreign_key_check` returned no rows.
- Existing seed counts are unchanged: `users` 5, `communities` 1, `households` 2, `memberships` 3, `commitments` 2.

### Step 1 (`ff217e2`)

Migrations `0000_init_schema.sql`, `0001_immutability_triggers.sql`, and `0002_glorious_mephistopheles.sql` were applied in order, then `scripts/seed.sql`, to each database through the D1 query API. Applied migrations are recorded in `d1_migrations`.

Both databases have the same result:

- 27 application tables plus `d1_migrations` (3 rows).
- 4 triggers: `signature_records_no_update`, `signature_records_no_delete`, `audit_logs_no_update`, `audit_logs_no_delete`.
- `commitments_offer_household_unique` is the partial unique index from 0002 (`WHERE status in ('open', 'locked')`).
- `PRAGMA foreign_key_check` returned no rows.

Row counts, identical in dev and demo:

| Table | Rows |
| --- | --- |
| admin_change_events | 1 |
| admin_concerns | 1 |
| announcements | 1 |
| audit_logs | 1 |
| cancellations | 1 |
| categories | 2 |
| commitments | 2 |
| communities | 1 |
| contract_templates | 1 |
| contracts | 1 |
| d1_migrations | 3 |
| existing_contract_checks | 2 |
| households | 2 |
| memberships | 3 |
| notifications | 1 |
| offer_discussion_posts | 1 |
| offers | 1 |
| payment_records | 1 |
| resident_imports | 1 |
| resident_records | 2 |
| signature_records | 1 |
| tier_snapshots | 1 |
| tiers | 2 |
| users | 5 |
| vendor_applications | 1 |
| vendor_community_approvals | 1 |
| vendor_users | 1 |
| vendors | 1 |

## Health checks

### Step 2 (`46519d1`), checked 2027-01-01 12:57:18 PM ET

| Env | Request | Status | Result |
| --- | --- | --- | --- |
| dev | `GET /api/health` | 200 | `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | `GET /` | 200 | HTML, title `Who Is In` |
| dev | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| dev | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In`, renders without sign-in |
| dev | `GET /this-route-does-not-exist-deploy-check` | 404 | HTML, `Not found` |
| demo | `GET /api/health` | 200 | `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| demo | `GET /` | 200 | HTML, title `Who Is In` |
| demo | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| demo | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In`, renders without sign-in |
| demo | `GET /this-route-does-not-exist-deploy-check` | 404 | HTML, `Not found` |

On dev, `GET /join/example-oaks?token=wrong` returned 404.

Right after each deploy, a few responses still came from step 1: dev `GET /` and `GET /sign-in` at 12:56:51 PM ET (the latter 404), and demo `GET /this-route-does-not-exist-deploy-check` at 12:57:20 PM ET. Those responses used step 1 asset names and had no security headers. Later requests to the same URLs returned step 2. The checks above are from after that.

### Step 2 security headers on `GET /sign-in`, both envs

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'nonce-<per-request>'; style-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'`. All 5 script tags carry the response nonce. |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Cache-Control` | `no-store` |

### Step 1 (`ff217e2`), checked 2027-01-01 12:33:06 PM ET

| Env | Request | Status | Body |
| --- | --- | --- | --- |
| dev | `GET /api/health` | 200 | `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | `GET /` | 200 | HTML, title `Who Is In` |
| dev | `GET /this-route-does-not-exist-deploy-check` | 404 | HTML, `Not found` |
| demo | `GET /api/health` | 200 | `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| demo | `GET /` | 200 | HTML, title `Who Is In` |
| demo | `GET /this-route-does-not-exist-deploy-check` | 404 | HTML, `Not found` |

## QA

qa-bot results for `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`, reported 2027-01-01 12:37 PM ET. Details are in `docs/qa/`.

| Env | Result | Notes |
| --- | --- | --- |
| dev | PASS, 22/22 | Health 200. Migrations 0000-0002. 77 schema objects match (27 tables, 46 indexes, 4 triggers). Seed counts match. FK check clean. Duplicate active `open`/`locked` commitments are rejected, and re-commit works after `canceled` and `withdrawn`. UPDATE and DELETE are rejected on `signature_records` and `audit_logs`. Synthetic test rows were deleted. |
| demo | PASS, 11/11 (read-only) | Same health, migrations, schema, seed counts and FK results as dev. Write behavior was not run on demo. |

Observation, not a failure: neither environment sends security headers. Step 1 does not require them. R2 was not tested because it is deferred.

## Release gate

- A version is `staged` after it is deployed and its health checks pass. Step 2 is `staged` at `46519d1a6d5df7627f0a57a3148120c9e8d91529` on both environments and has not been through QA. Step 1 is `qa-passed` at `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`. Nothing is `approved` for prod, and prod/pilot is not deployed.
- No version is promoted to prod without its staging and QA gate recorded here.
- No prod domain swap happens without Johnny's explicit approval.
- No paid Cloudflare service is enabled without Johnny's explicit approval.

## Rollback

Rollback targets are the step 1 versions, `qa-passed` at `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`:

| Env | Worker | Rollback version ID |
| --- | --- | --- |
| dev | `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` |
| demo | `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` |

A Worker rollback does not undo migration 0003. 0003 only adds tables and columns, so step 1 code is expected to run against the migrated schema, but that has not been verified.

Once a prior good version exists, roll back with wrangler:

```bash
npx wrangler versions list --name whoisin-dev
npx wrangler rollback 31db4679-149e-484c-895f-9af416193c72 --name whoisin-dev --message "Rollback dev to ff217e2"
```

Cloudflare API fallback:

```http
GET /accounts/{account_id}/workers/scripts/whoisin-dev/versions

POST /accounts/{account_id}/workers/scripts/whoisin-dev/deployments
Content-Type: application/json

{
  "strategy": "percentage",
  "versions": [{ "version_id": "31db4679-149e-484c-895f-9af416193c72", "percentage": 100 }],
  "annotations": { "workers/message": "Rollback dev to ff217e2" }
}

GET /accounts/{account_id}/workers/scripts/whoisin-dev/deployments
```

Use `whoisin-demo` and `f4daf830-3cc8-465c-94c4-258fa755db8f` for the demo Worker. After a rollback, re-run `GET /api/health`, `GET /`, and one unknown route, then record the restored version and set the replaced version to `rolled-back`. A Worker rollback does not undo D1 migrations. Do not delete Workers or D1 databases as part of a rollback.

## History

- 2027-01-01 12:02 PM ET: deploy of `bbd2ba25f811566c332b789ec8ba08989f68b8fa` stopped because R2 was not enabled (HTTP 403, code 10042, "Please enable R2 through the Cloudflare Dashboard.").
- 2027-01-01 12:25 PM ET: Johnny decided to deploy step 1 without R2. Created D1 `whoisin-dev` (`6bb94ac0-3d5a-470f-8032-b533302c8425`) and `whoisin-demo` (`db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`).
- 2027-01-01 12:33 PM ET: deployed `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` to `dev` and `demo`. Both `staged`.
- 2027-01-01 12:37 PM ET: qa-bot passed dev (22/22) and demo (11/11, read-only). Both `qa-passed`.
- 2027-01-01 12:57 PM ET: deployed step 2 `46519d1a6d5df7627f0a57a3148120c9e8d91529` to `dev` and `demo`. Applied migration 0003 and reconciled the seed. Both `staged`. Step 1 `ff217e2` stays `qa-passed` and is the rollback target. Magic-link email is not configured, pending Johnny's sending domain and recipient allowlist.
