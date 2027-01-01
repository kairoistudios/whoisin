# Who Is In release ledger

Owner: deploy-bot. Updated 2027-01-01 12:37 PM ET.

## Status

Who Is In v1 step 1 is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`. Both environments are `qa-passed`. qa-bot passed dev 22/22 and demo 11/11 (read-only) at 12:37 PM ET on 2027-01-01. Health checks passed on both live URLs at 12:33 PM ET on 2027-01-01.

R2 is deferred by Johnny's decision on 2027-01-01. No R2 bucket exists, no Worker has an R2 binding, and R2 and paid plans were not enabled. PR #2 removed the R2 bindings, so each Worker binds only `DB` (D1) and `ENVIRONMENT`.

Prod/pilot is not deployed. No domain swap happens without Johnny's explicit approval. No custom domains are attached.

## Environments

| Env | State | Commit | Worker | Version ID | Deployment ID | Live URL | D1 | R2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dev | qa-passed | `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` | `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` (version 1) | `21430370-0e34-4b24-a45e-eb79e07e219d` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | qa-passed | `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` | `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` (version 1) | `f3650d50-8d75-45e6-a1ce-c7304e93e19b` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| prod / pilot | not deployed | none | none | none | none | none | none | deferred (Johnny, 2027-01-01) |

States used by this ledger: `staged`, `qa-passed`, `approved`, `shipped`, `rolled-back`.

Deployed at 12:32 PM ET (dev) and 12:33 PM ET (demo) on 2027-01-01. Each deployment serves its version at 100%. workers.dev is enabled on both Workers, with preview URLs disabled. The custom domains list is empty for both.

## Bindings (Versions API)

| Worker | Version ID | Bindings |
| --- | --- | --- |
| `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `ENVIRONMENT` (plain text, `dev`), static assets |
| `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `ENVIRONMENT` (plain text, `demo`), static assets |

Compatibility date `2026-12-31`, flag `nodejs_compat`. Static asset `_headers` rule `/assets/*` sets `Cache-Control: public, max-age=31536000, immutable`. Source maps were not uploaded.

## Database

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

Checked 2027-01-01 12:33:06 PM ET.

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

- A version is `staged` after it is deployed and its health checks pass. Both environments are `qa-passed` at `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`. Neither is `approved` for prod, and prod/pilot is not deployed.
- No version is promoted to prod without its staging and QA gate recorded here.
- No prod domain swap happens without Johnny's explicit approval.
- No paid Cloudflare service is enabled without Johnny's explicit approval.

## Rollback

There is no earlier known-good version for `whoisin-dev` or `whoisin-demo`. Each Worker has one version, version 1. A rollback target does not exist until a later version is deployed.

Once a prior good version exists, roll back with wrangler:

```bash
npx wrangler versions list --name whoisin-dev
npx wrangler rollback <LAST_KNOWN_GOOD_VERSION_ID> --name whoisin-dev --message "Rollback dev to <sha>"
```

Cloudflare API fallback:

```http
GET /accounts/{account_id}/workers/scripts/whoisin-dev/versions

POST /accounts/{account_id}/workers/scripts/whoisin-dev/deployments
Content-Type: application/json

{
  "strategy": "percentage",
  "versions": [{ "version_id": "<LAST_KNOWN_GOOD_VERSION_ID>", "percentage": 100 }],
  "annotations": { "workers/message": "Rollback dev to <sha>" }
}

GET /accounts/{account_id}/workers/scripts/whoisin-dev/deployments
```

Use `whoisin-demo` for the demo Worker. After a rollback, re-run `GET /api/health`, `GET /`, and one unknown route, then record the restored version and set the replaced version to `rolled-back`. A Worker rollback does not undo D1 migrations. Do not delete Workers or D1 databases as part of a rollback.

## History

- 2027-01-01 12:02 PM ET: deploy of `bbd2ba25f811566c332b789ec8ba08989f68b8fa` stopped because R2 was not enabled (HTTP 403, code 10042, "Please enable R2 through the Cloudflare Dashboard.").
- 2027-01-01 12:25 PM ET: Johnny decided to deploy step 1 without R2. Created D1 `whoisin-dev` (`6bb94ac0-3d5a-470f-8032-b533302c8425`) and `whoisin-demo` (`db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`).
- 2027-01-01 12:33 PM ET: deployed `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` to `dev` and `demo`. Both `staged`.
- 2027-01-01 12:37 PM ET: qa-bot passed dev (22/22) and demo (11/11, read-only). Both `qa-passed`.
