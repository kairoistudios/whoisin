# Who Is In v1 step 1 QA: ff217e2

- Repo: `kairoistudios/whoisin`
- Deployed commit (`main`): `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`
- Started: 2027-01-01T17:35:00.898Z UTC / 01/01/2027, 12:35:00 EST
- Finished: 2027-01-01T17:36:51.270Z UTC / 01/01/2027, 12:36:51 EST
- Method: read-only GitHub connector, live HTTP GET requests, and D1 queries through the Cloudflare connector.

| Environment | URL | Worker version | D1 database | D1 database ID |
|---|---|---|---|---|
| dev | https://whoisin-dev.johnny-f67.workers.dev | `31db4679-149e-484c-895f-9af416193c72` | `whoisin-dev` | `6bb94ac0-3d5a-470f-8032-b533302c8425` |
| demo | https://whoisin-demo.johnny-f67.workers.dev | `f4daf830-3cc8-465c-94c4-258fa755db8f` | `whoisin-demo` | `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` |

## Summary

| Environment | Verdict | Passed | Failed | Total run |
|---|---|---:|---:|---:|
| dev | **PASS** | 22 | 0 | 22 |
| demo | **PASS** | 11 | 0 | 11 |

Demo received only read queries. Live write behavior on demo: not run: demo is read-only; same migration and schema objects verified.

## Case evidence

### dev

| ID | Check | Result | Evidence |
|---|---|---|---|
| HTTP-1 | GET /api/health | PASS | 200 {"ok":true,"environment":"dev","d1":{"ok":true}} |
| HTTP-2 | GET / | PASS | 200, HTML heading "Who Is In", shows environment dev |
| HTTP-3 | GET /qa-unknown-route-ff217e2 | PASS | 404, HTML "Not found. The requested page could not be found." |
| DEP-1 | Active Worker version and D1 binding | PASS | Version 31db4679-149e-484c-895f-9af416193c72 at 100%; DB bound to whoisin-dev |
| DB-1 | Migrations applied | PASS | 0000_init_schema.sql, 0001_immutability_triggers.sql, 0002_glorious_mephistopheles.sql |
| DB-2 | Tables and full schema match migrations | PASS | 77/77 definitions match: 27 tables, 46 indexes, 4 triggers |
| DB-3 | Partial unique index on active commitments | PASS | commitments_offer_household_unique on (offer_id, household_id) WHERE status in ('open', 'locked') |
| DB-4 | Append-only trigger definitions | PASS | signature_records_no_update, signature_records_no_delete, audit_logs_no_update, audit_logs_no_delete; SQL matches migration 0001 |
| DB-5 | Seed row counts | PASS | All 27 tables match scripts/seed.sql; 39 rows total |
| DB-6 | Foreign key check | PASS | PRAGMA foreign_key_check returned 0 rows; PRAGMA foreign_keys = 1 |
| WR-1 | Insert first open commitment | PASS | Success, 1 row(s) changed |
| WR-2 | Reject duplicate open commitment while one is open | PASS | HTTP 400, code 7500: UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE) |
| WR-3 | Reject duplicate locked commitment while one is open | PASS | HTTP 400, code 7500: UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE) |
| WR-4 | Reject duplicate open commitment while one is locked | PASS | HTTP 400, code 7500: UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE) |
| WR-5 | Reject duplicate locked commitment while one is locked | PASS | HTTP 400, code 7500: UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE) |
| WR-6 | Allow new open commitment after canceled | PASS | [{"id":"qa-ff217e2-commitment-1","status":"canceled","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-1"},{"id":"qa-ff217e2-commitment-2","status":"open","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-2"}] |
| WR-7 | Allow new open commitment after withdrawn | PASS | [{"id":"qa-ff217e2-commitment-1","status":"canceled","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-1"},{"id":"qa-ff217e2-commitment-2","status":"withdrawn","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-2"},{"id":"qa-ff217e2-commitment-3","status":"open","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-3"}] |
| WR-8 | Reject UPDATE on signature_records | PASS | HTTP 400, code 7500: signature_records is immutable: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER); seed row 01SYNS1GNATVRE000000000001 unchanged |
| WR-9 | Reject DELETE on signature_records | PASS | HTTP 400, code 7500: signature_records is immutable: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER); seed row 01SYNS1GNATVRE000000000001 unchanged |
| WR-10 | Reject UPDATE on audit_logs | PASS | HTTP 400, code 7500: audit_logs is append-only: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER); seed row 01SYNAVD1TLOG0000000000001 unchanged |
| WR-11 | Reject DELETE on audit_logs | PASS | HTTP 400, code 7500: audit_logs is append-only: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER); seed row 01SYNAVD1TLOG0000000000001 unchanged |
| WR-12 | Clean up synthetic dev rows | PASS | All synthetic rows deleted; 0 qa- rows remain; all 27 table counts equal seed counts; foreign key check clean |

### demo

| ID | Check | Result | Evidence |
|---|---|---|---|
| HTTP-1 | GET /api/health | PASS | 200 {"ok":true,"environment":"demo","d1":{"ok":true}} |
| HTTP-2 | GET / | PASS | 200, HTML heading "Who Is In", shows environment demo |
| HTTP-3 | GET /qa-unknown-route-ff217e2 | PASS | 404, HTML "Not found. The requested page could not be found." |
| DEP-1 | Active Worker version and D1 binding | PASS | Version f4daf830-3cc8-465c-94c4-258fa755db8f at 100%; DB bound to whoisin-demo |
| DB-1 | Migrations applied | PASS | 0000_init_schema.sql, 0001_immutability_triggers.sql, 0002_glorious_mephistopheles.sql |
| DB-2 | Tables and full schema match migrations | PASS | 77/77 definitions match: 27 tables, 46 indexes, 4 triggers |
| DB-3 | Partial unique index on active commitments | PASS | commitments_offer_household_unique on (offer_id, household_id) WHERE status in ('open', 'locked') |
| DB-4 | Append-only trigger definitions | PASS | signature_records_no_update, signature_records_no_delete, audit_logs_no_update, audit_logs_no_delete; SQL matches migration 0001 |
| DB-5 | Seed row counts | PASS | All 27 tables match scripts/seed.sql; 39 rows total |
| DB-6 | Foreign key check | PASS | PRAGMA foreign_key_check returned 0 rows; PRAGMA foreign_keys = 1 |
| DB-7 | Demo schema identical to dev | PASS | Complete sqlite_master contents, including every index and trigger definition, are identical between dev and demo |

### Demo write behavior

| Checks | Result |
|---|---|
| WR-1 to WR-12 | not run: demo is read-only; same migration and schema objects verified |

## HTTP evidence

| Environment | Time (UTC) | Time (America/New_York) | Request | Status | Content-Type | cf-ray | Body |
|---|---|---|---|---:|---|---|---|
| dev | 2027-01-01T17:35:00.898Z | 01/01/2027, 12:35:00 EST | GET https://whoisin-dev.johnny-f67.workers.dev/api/health | 200 | application/json | a733472f2a2ae4f6-IAD | `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | 2027-01-01T17:35:00.898Z | 01/01/2027, 12:35:00 EST | GET https://whoisin-dev.johnny-f67.workers.dev/ | 200 | text/html | a733472f39cc4b86-IAD | `<main><h1>Who Is In</h1><p>Group buying for homeowner communities. This preview is running in the<!-- --> <code>dev</code> environment.</p><p>Health check: <a href="/api/health">/api/health</a></p></main>` |
| dev | 2027-01-01T17:35:00.898Z | 01/01/2027, 12:35:00 EST | GET https://whoisin-dev.johnny-f67.workers.dev/qa-unknown-route-ff217e2 | 404 | text/html | a733472f3cb7b885-IAD | `<main><h1>Not found</h1><p>The requested page could not be found.</p></main>` |
| demo | 2027-01-01T17:35:00.898Z | 01/01/2027, 12:35:00 EST | GET https://whoisin-demo.johnny-f67.workers.dev/api/health | 200 | application/json | a733472f4a2ec562-IAD | `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| demo | 2027-01-01T17:35:00.898Z | 01/01/2027, 12:35:00 EST | GET https://whoisin-demo.johnny-f67.workers.dev/ | 200 | text/html | a733472f3c2139a6-IAD | `<main><h1>Who Is In</h1><p>Group buying for homeowner communities. This preview is running in the<!-- --> <code>demo</code> environment.</p><p>Health check: <a href="/api/health">/api/health</a></p></main>` |
| demo | 2027-01-01T17:35:00.898Z | 01/01/2027, 12:35:00 EST | GET https://whoisin-demo.johnny-f67.workers.dev/qa-unknown-route-ff217e2 | 404 | text/html | a733472f29f30736-IAD | `<main><h1>Not found</h1><p>The requested page could not be found.</p></main>` |

HTML bodies above are the `<main>` excerpt. All six responses came from `server: cloudflare` and included `alt-svc`, NEL, and Report-To headers. No response set a cookie. None of the six responses included `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Strict-Transport-Security`, or `Cache-Control`. This is an observation only; the step 1 requirements do not specify these headers, and `public/_headers` only sets caching for `/assets/*`.

## Migration, schema, and seed evidence

D1 read-only snapshot: dev 2027-01-01T17:35:33.152Z UTC / 01/01/2027, 12:35:33 EST; demo 2027-01-01T17:35:36.641Z UTC / 01/01/2027, 12:35:36 EST.

`SELECT * FROM d1_migrations ORDER BY id`:

| ID | Migration | dev applied_at (UTC) | demo applied_at (UTC) |
|---|---|---|---|
| 1 | 0000_init_schema.sql | 2027-01-01 17:30:41 | 2027-01-01 17:30:44 |
| 2 | 0001_immutability_triggers.sql | 2027-01-01 17:30:41 | 2027-01-01 17:30:44 |
| 3 | 0002_glorious_mephistopheles.sql | 2027-01-01 17:30:42 | 2027-01-01 17:30:45 |

The schema comparison read `SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name` and compared each definition with migrations `drizzle/0000_init_schema.sql`, `drizzle/0001_immutability_triggers.sql`, and `drizzle/0002_glorious_mephistopheles.sql`, ignoring whitespace differences. All 77 definitions matched in both databases. The 27 application tables are the same as those in `app/db/schema.ts`.

Additional SQLite and D1 objects were present identically in both databases: 28 automatic primary-key indexes, `d1_migrations`, `sqlite_sequence`, and `_cf_KV`.

Commitment statuses are `open`, `locked`, `canceled`, and `withdrawn`. `soft` commitments allow all four; `hard` commitments allow only `locked` and `canceled`.

Live index and trigger SQL, identical in dev and demo:

```sql
CREATE UNIQUE INDEX `commitments_offer_household_unique` ON `commitments` (`offer_id`,`household_id`) WHERE "commitments"."status" in ('open', 'locked');

CREATE TRIGGER audit_logs_no_delete
BEFORE DELETE ON audit_logs
BEGIN
  SELECT RAISE(ABORT, 'audit_logs is append-only');
END;

CREATE TRIGGER audit_logs_no_update
BEFORE UPDATE ON audit_logs
BEGIN
  SELECT RAISE(ABORT, 'audit_logs is append-only');
END;

CREATE TRIGGER signature_records_no_delete
BEFORE DELETE ON signature_records
BEGIN
  SELECT RAISE(ABORT, 'signature_records is immutable');
END;

CREATE TRIGGER signature_records_no_update
BEFORE UPDATE ON signature_records
BEGIN
  SELECT RAISE(ABORT, 'signature_records is immutable');
END;
```

Seed counts, measured with `SELECT count(*)` against each table before and after the dev write tests:

| Table | Expected from `scripts/seed.sql` | dev before | dev after | demo before | demo after |
|---|---:|---:|---:|---:|---:|
| admin_change_events | 1 | 1 | 1 | 1 | 1 |
| admin_concerns | 1 | 1 | 1 | 1 | 1 |
| announcements | 1 | 1 | 1 | 1 | 1 |
| audit_logs | 1 | 1 | 1 | 1 | 1 |
| cancellations | 1 | 1 | 1 | 1 | 1 |
| categories | 2 | 2 | 2 | 2 | 2 |
| commitments | 2 | 2 | 2 | 2 | 2 |
| communities | 1 | 1 | 1 | 1 | 1 |
| contract_templates | 1 | 1 | 1 | 1 | 1 |
| contracts | 1 | 1 | 1 | 1 | 1 |
| existing_contract_checks | 2 | 2 | 2 | 2 | 2 |
| households | 2 | 2 | 2 | 2 | 2 |
| memberships | 3 | 3 | 3 | 3 | 3 |
| notifications | 1 | 1 | 1 | 1 | 1 |
| offer_discussion_posts | 1 | 1 | 1 | 1 | 1 |
| offers | 1 | 1 | 1 | 1 | 1 |
| payment_records | 1 | 1 | 1 | 1 | 1 |
| resident_imports | 1 | 1 | 1 | 1 | 1 |
| resident_records | 2 | 2 | 2 | 2 | 2 |
| signature_records | 1 | 1 | 1 | 1 | 1 |
| tier_snapshots | 1 | 1 | 1 | 1 | 1 |
| tiers | 2 | 2 | 2 | 2 | 2 |
| users | 5 | 5 | 5 | 5 | 5 |
| vendor_applications | 1 | 1 | 1 | 1 | 1 |
| vendor_community_approvals | 1 | 1 | 1 | 1 | 1 |
| vendor_users | 1 | 1 | 1 | 1 | 1 |
| vendors | 1 | 1 | 1 | 1 | 1 |
| **Total** | **39** | **39** | **39** | **39** | **39** |

`PRAGMA foreign_key_check` returned no rows in both environments before testing and again after cleanup.

The committed `wrangler.jsonc` contains placeholder D1 IDs. The live Workers are bound to the actual databases listed in the run metadata, as verified through the Cloudflare API.

## Dev behavior test SQL and responses

Both seeded households already had an active commitment. To avoid changing seed data, the tests created one synthetic household. Each commitment also requires its own `existing_contract_checks` row because `commitments.existing_contract_check_id` is unique. Duplicate attempts used an unused check row so that only the active-commitment constraint could reject them.

Append-only tests used existing synthetic seed rows. Each full row was read before the UPDATE, after the UPDATE, and after the DELETE. All columns were identical at each read.

Recorded run: 2027-01-01T17:36:37.488Z UTC / 01/01/2027, 12:36:37 EST to 2027-01-01T17:36:51.270Z UTC / 01/01/2027, 12:36:51 EST.

### 1. Cleanup of first run: delete commitments

2027-01-01T17:36:37.848Z (UTC): PASS

```sql
DELETE FROM commitments WHERE id IN ('qa-ff217e2-commitment-1', 'qa-ff217e2-commitment-2', 'qa-ff217e2-commitment-3', 'qa-ff217e2-commitment-4') AND household_id='qa-ff217e2-household';
```

```json
{"ok":true,"changes":3,"written":3}
```

### 2. Cleanup of first run: delete existing-contract checks

2027-01-01T17:36:38.197Z (UTC): PASS

```sql
DELETE FROM existing_contract_checks WHERE id IN ('qa-ff217e2-check-1', 'qa-ff217e2-check-2', 'qa-ff217e2-check-3', 'qa-ff217e2-check-4') AND household_id='qa-ff217e2-household';
```

```json
{"ok":true,"changes":3,"written":3}
```

### 3. Cleanup of first run: delete household

2027-01-01T17:36:38.511Z (UTC): PASS

```sql
DELETE FROM households WHERE id='qa-ff217e2-household' AND normalized_address='qa-ff217e2 synthetic address';
```

```json
{"ok":true,"changes":1,"written":1}
```

### 4. signature_records UPDATE rejected

2027-01-01T17:36:39.135Z (UTC): PASS

```sql
UPDATE signature_records SET user_agent='qa-ff217e2-change' WHERE id='01SYNS1GNATVRE000000000001';
```

```json
{"http":400,"error":{"code":7500,"message":"signature_records is immutable: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER)"}}
```

### 5. signature_records DELETE rejected

2027-01-01T17:36:39.732Z (UTC): PASS

```sql
DELETE FROM signature_records WHERE id='01SYNS1GNATVRE000000000001';
```

```json
{"http":400,"error":{"code":7500,"message":"signature_records is immutable: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER)"}}
```

### 6. audit_logs UPDATE rejected

2027-01-01T17:36:40.607Z (UTC): PASS

```sql
UPDATE audit_logs SET action='qa-ff217e2-change' WHERE id='01SYNAVD1TLOG0000000000001';
```

```json
{"http":400,"error":{"code":7500,"message":"audit_logs is append-only: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER)"}}
```

### 7. audit_logs DELETE rejected

2027-01-01T17:36:41.239Z (UTC): PASS

```sql
DELETE FROM audit_logs WHERE id='01SYNAVD1TLOG0000000000001';
```

```json
{"http":400,"error":{"code":7500,"message":"audit_logs is append-only: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_TRIGGER)"}}
```

### 8. Create synthetic household

2027-01-01T17:36:41.864Z (UTC): PASS

```sql
INSERT INTO households (id, community_id, normalized_address, created_at) VALUES ('qa-ff217e2-household', '01SYNC0MMVNTY0000000000001', 'qa-ff217e2 synthetic address', '2027-01-01T00:00:00.000Z');
```

```json
{"ok":true,"changes":1,"written":4}
```

### 9. Create synthetic existing-contract checks

2027-01-01T17:36:42.213Z (UTC): PASS

```sql
INSERT INTO existing_contract_checks (id, community_id, offer_id, household_id, method, answers, has_existing_contract, created_at) VALUES ('qa-ff217e2-check-1', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', 'questionnaire', '{"synthetic":true}', 0, '2027-01-01T00:00:00.000Z'), ('qa-ff217e2-check-2', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', 'questionnaire', '{"synthetic":true}', 0, '2027-01-01T00:00:00.000Z'), ('qa-ff217e2-check-3', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', 'questionnaire', '{"synthetic":true}', 0, '2027-01-01T00:00:00.000Z'), ('qa-ff217e2-check-4', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', 'questionnaire', '{"synthetic":true}', 0, '2027-01-01T00:00:00.000Z');
```

```json
{"ok":true,"changes":4,"written":16}
```

### 10. Insert first open commitment

2027-01-01T17:36:42.547Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-1', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'soft', 'open', 'qa-ff217e2-check-1', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"ok":true,"changes":1,"written":6}
```

### 11. Duplicate open while open

2027-01-01T17:36:42.845Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-4', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'soft', 'open', 'qa-ff217e2-check-4', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"http":400,"error":{"code":7500,"message":"UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE)"}}
```

### 12. Duplicate locked while open

2027-01-01T17:36:43.133Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-4', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'hard', 'locked', 'qa-ff217e2-check-4', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"http":400,"error":{"code":7500,"message":"UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE)"}}
```

### 13. State: original open only

2027-01-01T17:36:43.446Z (UTC): PASS

```sql
SELECT id, status, kind, existing_contract_check_id FROM commitments WHERE household_id='qa-ff217e2-household' ORDER BY id;
```

```json
{"ok":true,"results":[{"id":"qa-ff217e2-commitment-1","status":"open","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-1"}],"changes":0,"written":0}
```

### 14. Lock first commitment

2027-01-01T17:36:43.796Z (UTC): PASS

```sql
UPDATE commitments SET status='locked', locked_at='2027-01-01T00:00:00.000Z' WHERE id='qa-ff217e2-commitment-1';
```

```json
{"ok":true,"changes":1,"written":3}
```

### 15. Duplicate open while locked

2027-01-01T17:36:44.108Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-4', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'soft', 'open', 'qa-ff217e2-check-4', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"http":400,"error":{"code":7500,"message":"UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE)"}}
```

### 16. Duplicate locked while locked

2027-01-01T17:36:44.392Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-4', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'hard', 'locked', 'qa-ff217e2-check-4', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"http":400,"error":{"code":7500,"message":"UNIQUE constraint failed: commitments.offer_id, commitments.household_id: SQLITE_CONSTRAINT (extended: SQLITE_CONSTRAINT_UNIQUE)"}}
```

### 17. State: original locked only

2027-01-01T17:36:44.703Z (UTC): PASS

```sql
SELECT id, status, kind, existing_contract_check_id FROM commitments WHERE household_id='qa-ff217e2-household' ORDER BY id;
```

```json
{"ok":true,"results":[{"id":"qa-ff217e2-commitment-1","status":"locked","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-1"}],"changes":0,"written":0}
```

### 18. Cancel first commitment

2027-01-01T17:36:45.035Z (UTC): PASS

```sql
UPDATE commitments SET status='canceled' WHERE id='qa-ff217e2-commitment-1';
```

```json
{"ok":true,"changes":1,"written":2}
```

### 19. New open after canceled

2027-01-01T17:36:45.387Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-2', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'soft', 'open', 'qa-ff217e2-check-2', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"ok":true,"changes":1,"written":6}
```

### 20. State after canceled

2027-01-01T17:36:45.710Z (UTC): PASS

```sql
SELECT id, status, kind, existing_contract_check_id FROM commitments WHERE household_id='qa-ff217e2-household' ORDER BY id;
```

```json
{"ok":true,"results":[{"id":"qa-ff217e2-commitment-1","status":"canceled","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-1"},{"id":"qa-ff217e2-commitment-2","status":"open","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-2"}],"changes":0,"written":0}
```

### 21. Withdraw second commitment

2027-01-01T17:36:46.042Z (UTC): PASS

```sql
UPDATE commitments SET status='withdrawn' WHERE id='qa-ff217e2-commitment-2';
```

```json
{"ok":true,"changes":1,"written":2}
```

### 22. New open after withdrawn

2027-01-01T17:36:46.568Z (UTC): PASS

```sql
INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, status, existing_contract_check_id, locked_at, created_at, updated_at) VALUES ('qa-ff217e2-commitment-3', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', 'qa-ff217e2-household', '01SYNMEMB0WNERA00000000001', 'soft', 'open', 'qa-ff217e2-check-3', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');
```

```json
{"ok":true,"changes":1,"written":6}
```

### 23. State after withdrawn

2027-01-01T17:36:46.879Z (UTC): PASS

```sql
SELECT id, status, kind, existing_contract_check_id FROM commitments WHERE household_id='qa-ff217e2-household' ORDER BY id;
```

```json
{"ok":true,"results":[{"id":"qa-ff217e2-commitment-1","status":"canceled","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-1"},{"id":"qa-ff217e2-commitment-2","status":"withdrawn","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-2"},{"id":"qa-ff217e2-commitment-3","status":"open","kind":"soft","existing_contract_check_id":"qa-ff217e2-check-3"}],"changes":0,"written":0}
```

### 24. Cleanup of recorded run: delete commitments

2027-01-01T17:36:47.243Z (UTC): PASS

```sql
DELETE FROM commitments WHERE id IN ('qa-ff217e2-commitment-1', 'qa-ff217e2-commitment-2', 'qa-ff217e2-commitment-3', 'qa-ff217e2-commitment-4') AND household_id='qa-ff217e2-household';
```

```json
{"ok":true,"changes":3,"written":3}
```

### 25. Cleanup of recorded run: delete existing-contract checks

2027-01-01T17:36:47.585Z (UTC): PASS

```sql
DELETE FROM existing_contract_checks WHERE id IN ('qa-ff217e2-check-1', 'qa-ff217e2-check-2', 'qa-ff217e2-check-3', 'qa-ff217e2-check-4') AND household_id='qa-ff217e2-household';
```

```json
{"ok":true,"changes":4,"written":4}
```

### 26. Cleanup of recorded run: delete household

2027-01-01T17:36:47.893Z (UTC): PASS

```sql
DELETE FROM households WHERE id='qa-ff217e2-household' AND normalized_address='qa-ff217e2 synthetic address';
```

```json
{"ok":true,"changes":1,"written":1}
```

Rejected-request responses above show the HTTP status and the error returned by Cloudflare. Cloudflare account and database paths are omitted from those error excerpts.

## Synthetic rows on dev

An initial dev write run completed its SQL but the test script returned no execution log and did not clean up. A read at 2027-01-01T17:36:17.248Z UTC / 01/01/2027, 12:36:17 EST found that run's 7 synthetic rows: 1 household, 3 existing-contract checks, and 3 commitments in states `canceled`, `withdrawn`, and `open`. The signature and audit seed rows were still present. Those 7 rows were deleted at the start of the recorded run, and the tests were rerun with full logging and cleanup in a `finally` block. The initial run's exact error responses were not retained; the evidence above comes from the recorded run.

| Table | IDs | Created | Deleted |
|---|---|---|---|
| `households` | `qa-ff217e2-household` | 1 per run, 2 total | 2 |
| `existing_contract_checks` | `qa-ff217e2-check-1`, `qa-ff217e2-check-2`, `qa-ff217e2-check-3`; recorded run also `qa-ff217e2-check-4` | 3 + 4 = 7 | 7 |
| `commitments` | `qa-ff217e2-commitment-1`, `qa-ff217e2-commitment-2`, `qa-ff217e2-commitment-3` | 3 per run, 6 total | 6 |

Rejected attempts to insert duplicate commitments, including `qa-ff217e2-commitment-4`, created no rows. No rows were inserted into `signature_records` or `audit_logs`. Synthetic rows left behind: none. The final read found 0 `qa-` rows, and only the two original seed commitments remained, with their original `locked` and `open` statuses.

## Failures

None. No reproduction steps are required.

## Not verified

- Demo write behavior: not run: demo is read-only; same migration and schema objects verified.
- R2: excluded because R2 is deferred and there is no `FILES` binding.
- Features beyond step 1, such as authentication and enrollment: not part of this scaffold.
- Seed content: all tables were checked by row count. The two dev seed commitments and the two immutable seed rows were also read directly; full content of every seed row was not compared.
