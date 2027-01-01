# Who Is In release ledger

Owner: deploy-bot. Updated 2027-01-01 4:18 PM ET.

## Status

Who Is In security fixes WI-01 to WI-07 are deployed to `dev` only, from `kairoistudios/whoisin` `main` at `4fff01974bdbbd282f2a5f551636558b8ceac0c2` (PR #35). `dev` is `staged` at `4fff019`: version `cf90becb-7c60-4060-8d23-d1f515e963c6` (version 11), deployment `c37d1b94-0882-472e-8d73-9c14dd0312bf`, deployed at 4:17 PM ET on 2027-01-01. Migration 0006 was applied to dev and all checks passed. No rollback was needed. `demo` stays on `de6edf6` and is waiting for orchestrator's promotion gate; neither its Worker nor its D1 database was changed. The rollback target for dev is `de6edf6`, version `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`.

Who Is In step 5 signing authorization fix is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `de6edf6a5588d2c69684e51524cba01cd350a83d` (PR #27). Both environments are `qa-passed` at `de6edf6`: dev `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` (version 10), demo `1a41e7cf-b21b-43a9-93c4-453c6670ca02` (version 10). Deployed at 3:20 PM ET on 2027-01-01. All checks passed. No rollback was needed. qa-bot passed the retest at 3:26 PM ET: dev 18 pass, 0 fail, 1 blocked (magic-link email); demo 7 read-only pass. `de6edf6` is now the last `qa-passed` version and the rollback target for future deploys.

`3731652` is superseded by `de6edf6`. It failed QA on dev: platform_team could sign a homeowner's contract (200 instead of 403). demo passed its 7 read-only checks.

Previous deployment: Who Is In step 5 (contracts and click-to-sign) is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `3731652912c268ee027df6def0bf6a5a17e4683a` (PR #24). Both environments are `staged` at `3731652`: dev `2c1c56b9-c6a8-4079-ad75-a4103ad14907` (version 9), demo `b1c7383e-6553-4c90-9eff-136f4d721294` (version 9). Deployed at 3:02 PM ET on 2027-01-01. Migration 0005 was applied and all checks passed. No rollback was needed.

Previous deployment: Who Is In step 4 (commitments and the tier engine) is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `b465fb29aa0cf114687bb647949da819c9ac16ba` (PR #21). Both environments are `qa-passed` at `b465fb2`: dev `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f` (version 8), demo `e3f3bbfa-b682-44f2-9a58-18579fe01b9a` (version 8). Deployed at 2:39 PM ET on 2027-01-01. Migration 0004 was applied and all checks passed. No rollback was needed. qa-bot passed `b465fb2` on dev (16 pass, 1 blocked) and demo (6/6, read-only) at 2:51 PM ET on 2027-01-01.

Previous deployment: Who Is In is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `d64b6d336c4a6ea0ecf11c099bb6190597db9901` (PR #18, nosniff on static assets and favicon). Both environments are `qa-passed` at `d64b6d3`: dev `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa` (version 7), demo `bcd8a294-ee1b-45e1-b511-b161a291c7bb` (version 7). Deployed at 2:15 PM ET on 2027-01-01. All checks passed at 2:17 PM ET. No rollback was needed. qa-bot passed `d64b6d3` on dev (18/18) and demo (9/9, read-only) at 2:22 PM ET on 2027-01-01.

`de6edf6` is now the last `qa-passed` version and the rollback target for future deploys: dev `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`, demo `1a41e7cf-b21b-43a9-93c4-453c6670ca02`. Neither environment is `approved` for prod, and prod/pilot is not deployed.

qa-bot at 2:08 PM ET on 2027-01-01 recorded FAIL for `7c14144`: dev FAIL, 17 pass, 1 fail, 1 blocked; demo FAIL, 5 pass, 1 fail. The only failure was `X-Content-Type-Options: nosniff` missing on `/assets/*`. The currency fix was confirmed.

Previous deployment: Who Is In is deployed to `dev` and `demo` from `kairoistudios/whoisin` `main` at `7c141444473efbe0394e69e17b13edff45769bcc` (PR #16, currency validation fix). Both environments are `staged` at `7c14144`: dev `5f897e86-d758-49d9-8523-3733661d64b9` (version 6), demo `60a26620-347d-4fb6-8583-2a450cfbfc7a` (version 6). Dev deployed at 1:59 PM ET and demo at 2:00 PM ET on 2027-01-01. Health, route, asset, and browser checks passed at 2:00 PM ET. No rollback was needed.

The rollback target for `7c14144` is the MIME-fixed `198b154af82a534487b244b4189fa4ac4675d5b3` (PR #14): dev `40632a01-fe6b-471b-88e6-69ce2a82fce9` (version 5), demo `beb071a0-717e-49aa-9e93-99e52594a1d9` (version 5). Both remain `staged`.

Asset content-type defect: every deploy from step 1 through the first `198b154` deploy (dev `d2599984-bd04-470b-a04f-07378b5df6a4`, demo `f2709406-a3c5-4ca5-b86e-7cfe65573e3d`) served static assets with `content-type: text/plain`, including `.js` and `.css`. Chrome blocked the client scripts, so hydration never ran. The cause was the API asset upload, which sent each file part without a MIME type. The 1:53 PM ET redeploy fixes it. qa-bot's 1:50 PM ET result for `198b154`, recorded before the fix: dev FAIL, 23 pass, 1 fail, 1 blocked (tier save without currency accepted as USD); demo 6 read-only checks, no failures.

`37df7a74f54ed0ac991c9c39d1647fd32cd44f7d` (PR #11 guard fixes and PR #9 idempotent seed) is `qa-passed` on both environments. Health checks passed on both live URLs at 1:17 PM ET on 2027-01-01. qa-bot passed `37df7a7` on dev (24 passed, 0 failed, 1 blocked, 1 not verified) and demo (10 passed, 0 failed, read-only) at 1:23 PM ET on 2027-01-01.

Step 2, `46519d1a6d5df7627f0a57a3148120c9e8d91529`, is superseded by `37df7a7`. qa-bot recorded QA FAIL for step 2 at 1:05 PM ET: dev 17 pass / 2 fail / 1 blocked / 1 not verified. The approval queue returned 500 instead of 403. There was no data leak, and step 2 was not rolled back.

`37df7a7` remains `qa-passed` on both environments. Those `37df7a7` versions also carry the asset content-type defect: dev `ebe1d343-6366-4ee6-a24a-14f79adf7604`, demo `15c8d628-3c6c-40a0-82f4-1323e38c6080`. Step 1, `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`, remains `qa-passed`: dev `31db4679-149e-484c-895f-9af416193c72`, demo `f4daf830-3cc8-465c-94c4-258fa755db8f`. qa-bot passed step 1 on dev 22/22 and demo 11/11 (read-only) at 12:37 PM ET on 2027-01-01. Neither environment is `approved` for prod.

R2 is deferred by Johnny's decision on 2027-01-01. No R2 bucket exists, no Worker has an R2 binding, and R2 and paid plans were not enabled. PR #2 removed the R2 bindings. Step 2 Workers bind `DB` (D1), `EMAIL` (send_email), the environment vars, and the `BETTER_AUTH_SECRET` secret.

Magic-link email is not yet configured. It is waiting on Johnny's decision on the sending domain and the recipient allowlist. `MAIL_FROM` is `noreply@example.test` and `EMAIL_ALLOWED_RECIPIENTS` is empty, as in `wrangler.jsonc`. No sending domain was onboarded, no DNS was changed, Email Routing was not enabled, and no address was verified. `RESEND_API_KEY` is not set. The `37df7a7` versions were uploaded with `keep_bindings: ["secret_text", "secret_key"]`, so each kept its existing `BETTER_AUTH_SECRET`. No new secret was generated. The `198b154` versions were also uploaded with `keep_bindings: ["secret_text", "secret_key"]` and kept the existing `BETTER_AUTH_SECRET`. No magic-link send was attempted.

Prod/pilot is not deployed. No domain swap happens without Johnny's explicit approval. No custom domains are attached.

## Environments

| Env | Step | State | Commit | Worker | Version ID | Deployment ID | Live URL | D1 | R2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dev | security fixes WI-01 to WI-07 | staged | `4fff01974bdbbd282f2a5f551636558b8ceac0c2` | `whoisin-dev` | `cf90becb-7c60-4060-8d23-d1f515e963c6` (version 11) | `c37d1b94-0882-472e-8d73-9c14dd0312bf` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| dev | 5 signing fix | qa-passed (last qa-passed; rollback target) | `de6edf6a5588d2c69684e51524cba01cd350a83d` | `whoisin-dev` | `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` (version 10) | `868dbc3c-9de8-4a6a-9ccf-f89d23f63c87` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 5 signing fix | qa-passed (last qa-passed; rollback target) | `de6edf6a5588d2c69684e51524cba01cd350a83d` | `whoisin-demo` | `1a41e7cf-b21b-43a9-93c4-453c6670ca02` (version 10) | `08bc57a2-da30-42de-9bb5-b432fafefca5` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 5 | superseded (QA FAIL on dev) | `3731652912c268ee027df6def0bf6a5a17e4683a` | `whoisin-dev` | `2c1c56b9-c6a8-4079-ad75-a4103ad14907` (version 9) | `6de3b2d1-9e77-4655-9c72-ff90b22f2e37` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 5 | superseded (7 read-only checks passed; dev QA FAIL) | `3731652912c268ee027df6def0bf6a5a17e4683a` | `whoisin-demo` | `b1c7383e-6553-4c90-9eff-136f4d721294` (version 9) | `86d85d47-d334-4582-b7a4-f37ed704ea78` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 4 | qa-passed | `b465fb29aa0cf114687bb647949da819c9ac16ba` | `whoisin-dev` | `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f` (version 8) | `bd66cfde-a12e-4aa3-9561-78913d86420c` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 4 | qa-passed | `b465fb29aa0cf114687bb647949da819c9ac16ba` | `whoisin-demo` | `e3f3bbfa-b682-44f2-9a58-18579fe01b9a` (version 8) | `8b6638a6-7c00-4ab2-bfb2-fa1b1b183e13` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 3 static headers fix | qa-passed | `d64b6d336c4a6ea0ecf11c099bb6190597db9901` | `whoisin-dev` | `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa` (version 7) | `8bd99de6-46bf-445c-b701-fd0d0427a673` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 3 static headers fix | qa-passed | `d64b6d336c4a6ea0ecf11c099bb6190597db9901` | `whoisin-demo` | `bcd8a294-ee1b-45e1-b511-b161a291c7bb` (version 7) | `82dbe7db-c4fc-4937-8e14-06d41aa84d79` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 3 currency fix | staged (QA FAIL) | `7c141444473efbe0394e69e17b13edff45769bcc` | `whoisin-dev` | `5f897e86-d758-49d9-8523-3733661d64b9` (version 6) | `41ac9fd7-ddf9-48f0-bc21-95d2ce52fb71` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 3 currency fix | staged (QA FAIL) | `7c141444473efbe0394e69e17b13edff45769bcc` | `whoisin-demo` | `60a26620-347d-4fb6-8583-2a450cfbfc7a` (version 6) | `646ce0bd-78d0-455d-8597-4a5130ebdd0f` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 3 | staged (asset content-type fix; rollback target for 7c14144) | `198b154af82a534487b244b4189fa4ac4675d5b3` | `whoisin-dev` | `40632a01-fe6b-471b-88e6-69ce2a82fce9` (version 5) | `510fdec4-9444-4c2c-9cc5-e5db82b76751` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 3 | staged (asset content-type fix; rollback target for 7c14144) | `198b154af82a534487b244b4189fa4ac4675d5b3` | `whoisin-demo` | `beb071a0-717e-49aa-9e93-99e52594a1d9` (version 5) | `f225b914-8b3b-4e27-9f18-ffc46365a424` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 3 | staged, replaced by version 5 (asset content-type defect) | `198b154af82a534487b244b4189fa4ac4675d5b3` | `whoisin-dev` | `d2599984-bd04-470b-a04f-07378b5df6a4` (version 4) | `604faaba-d85b-4090-812f-f4a7a3e160ae` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 3 | staged, replaced by version 5 (asset content-type defect) | `198b154af82a534487b244b4189fa4ac4675d5b3` | `whoisin-demo` | `f2709406-a3c5-4ca5-b86e-7cfe65573e3d` (version 4) | `31b3eb4e-c4ef-43d9-bb6d-7ba583d6fa22` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 2 fix | qa-passed | `37df7a74f54ed0ac991c9c39d1647fd32cd44f7d` | `whoisin-dev` | `ebe1d343-6366-4ee6-a24a-14f79adf7604` (version 3) | `8b5458f2-577c-4ace-b89f-db0f1d866b4e` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 2 fix | qa-passed | `37df7a74f54ed0ac991c9c39d1647fd32cd44f7d` | `whoisin-demo` | `15c8d628-3c6c-40a0-82f4-1323e38c6080` (version 3) | `882d3614-7444-4b88-ac6b-aa8ef4cc2c00` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 2 | superseded (QA FAIL) | `46519d1a6d5df7627f0a57a3148120c9e8d91529` | `whoisin-dev` | `f158dc99-0195-4cab-b6dd-054317d91241` (version 2) | `233fc1ff-288e-423a-8403-298fdac4b95c` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 2 | superseded (QA FAIL) | `46519d1a6d5df7627f0a57a3148120c9e8d91529` | `whoisin-demo` | `38a3cc33-5858-4b52-bea9-34325c8ee45b` (version 2) | `1670b09c-0c8c-4f3a-b1e0-4b2973f11267` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| dev | 1 | qa-passed | `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` | `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` (version 1) | `21430370-0e34-4b24-a45e-eb79e07e219d` | https://whoisin-dev.johnny-f67.workers.dev | `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425` | deferred (Johnny, 2027-01-01) |
| demo | 1 | qa-passed | `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` | `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` (version 1) | `f3650d50-8d75-45e6-a1ce-c7304e93e19b` | https://whoisin-demo.johnny-f67.workers.dev | `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1` | deferred (Johnny, 2027-01-01) |
| prod / pilot | none | not deployed | none | none | none | none | none | none | deferred (Johnny, 2027-01-01) |

States used by this ledger: `staged`, `qa-passed`, `approved`, `shipped`, `rolled-back`.

The asset content-type fix redeploy of `198b154` went live at 1:53 PM ET on 2027-01-01 (dev 1:53:29 PM, demo 1:54:03 PM). Step 3 `198b154` deployed at 1:39 PM ET on 2027-01-01 (dev 1:39:50 PM, demo 1:39:58 PM). `37df7a7` deployed at 1:17 PM ET on 2027-01-01 (dev 1:17:09 PM, demo 1:17:32 PM). Step 2 deployed at 12:56 PM ET (dev) and 12:57 PM ET (demo). Step 1 deployed at 12:32 PM ET (dev) and 12:33 PM ET (demo). Each deployment serves its version at 100%. workers.dev is enabled on both Workers, with preview URLs disabled. The custom domains list is empty for both.

## Bindings (Versions API)

| Worker | Version ID | Bindings |
| --- | --- | --- |
| `whoisin-dev` | `cf90becb-7c60-4060-8d23-d1f515e963c6` (security fixes, `4fff019`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` (step 5 fix, `de6edf6`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `1a41e7cf-b21b-43a9-93c4-453c6670ca02` (step 5 fix, `de6edf6`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `2c1c56b9-c6a8-4079-ad75-a4103ad14907` (step 5, `3731652`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `b1c7383e-6553-4c90-9eff-136f4d721294` (step 5, `3731652`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f` (step 4, `b465fb2`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `e3f3bbfa-b682-44f2-9a58-18579fe01b9a` (step 4, `b465fb2`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa` (`d64b6d3`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `bcd8a294-ee1b-45e1-b511-b161a291c7bb` (`d64b6d3`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `5f897e86-d758-49d9-8523-3733661d64b9` (`7c14144`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `60a26620-347d-4fb6-8583-2a450cfbfc7a` (`7c14144`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `40632a01-fe6b-471b-88e6-69ce2a82fce9` (step 3 fix, `198b154`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `beb071a0-717e-49aa-9e93-99e52594a1d9` (step 3 fix, `198b154`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `d2599984-bd04-470b-a04f-07378b5df6a4` (step 3, `198b154`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `f2709406-a3c5-4ca5-b86e-7cfe65573e3d` (step 3, `198b154`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `ebe1d343-6366-4ee6-a24a-14f79adf7604` (`37df7a7`) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-demo` | `15c8d628-3c6c-40a0-82f4-1323e38c6080` (`37df7a7`) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, kept from the previous version, value not recorded), static assets |
| `whoisin-dev` | `f158dc99-0195-4cab-b6dd-054317d91241` (step 2) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `EMAIL` (send_email), `ENVIRONMENT`=`dev`, `BETTER_AUTH_URL`=`https://whoisin-dev.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, value not recorded), static assets |
| `whoisin-demo` | `38a3cc33-5858-4b52-bea9-34325c8ee45b` (step 2) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `EMAIL` (send_email), `ENVIRONMENT`=`demo`, `BETTER_AUTH_URL`=`https://whoisin-demo.johnny-f67.workers.dev`, `MAILER_IMPLEMENTATION`=`cloudflare`, `EMAIL_ENFORCE_ALLOWLIST`=`true`, `EMAIL_ALLOWED_RECIPIENTS`=`` (empty), `MAIL_FROM`=`noreply@example.test`, `BETTER_AUTH_SECRET` (secret_text, value not recorded), static assets |
| `whoisin-dev` | `31db4679-149e-484c-895f-9af416193c72` (step 1) | `DB` (d1, `whoisin-dev`, `6bb94ac0-3d5a-470f-8032-b533302c8425`), `ENVIRONMENT` (plain text, `dev`), static assets |
| `whoisin-demo` | `f4daf830-3cc8-465c-94c4-258fa755db8f` (step 1) | `DB` (d1, `whoisin-demo`, `db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`), `ENVIRONMENT` (plain text, `demo`), static assets |

Each step 2 `BETTER_AUTH_SECRET` was generated separately (48 random bytes, base64) and set as a `secret_text` binding in the version upload. `RESEND_API_KEY` is not set.

Compatibility date `2026-12-31`, flag `nodejs_compat`. Static asset `_headers` rule `/assets/*` sets `Cache-Control: public, max-age=31536000, immutable`. Source maps were not uploaded.

## Database

### Security fixes (`4fff019`), dev only

Applied `drizzle/0006_signature_unique_signed_freeze.sql` once to `whoisin-dev` at 4:16 PM ET on 2027-01-01, after confirming there were no duplicate (`contract_id`, `signer_role`) rows in `signature_records`. It creates the unique index `signature_records_contract_role_unique` on `signature_records` (`contract_id`, `signer_role`), creates the trigger `contracts_signed_content_immutable`, and deletes all rows from `sessions`. The sessions table already had 0 rows. The index and trigger were confirmed. Dev has 7 rows in `d1_migrations`, 0000 through 0006. Demo remains at 0005 (6 rows).

Re-ran `scripts/seed.sql` on dev (29 statements, split with comments handled), with no errors. Row counts across all 32 tables were unchanged. Dev has 6 contracts, 6 signature records, and 0 sessions. The seeded signed contract's status, hash, and body length were unchanged. `PRAGMA foreign_key_check` returned no rows.

### Step 5 (`3731652`)

Applied `drizzle/0005_contracts_d1_body.sql` once to each database at 3:02 PM ET on 2027-01-01. It adds two nullable text columns: `contract_templates.body` and `contracts.rendered_body`. Both were confirmed with `PRAGMA table_info`. Each database now has 6 rows in `d1_migrations`, 0000 through 0005.

Re-ran `scripts/seed.sql` on both databases (29 statements, split with comments handled). Row counts across all 32 tables were unchanged on both. Each database has 1 contract template, 1 contract, and 1 signature record. `PRAGMA foreign_key_check` returned no rows on both.

The updated seed filled `contract_templates.body` and `contracts.rendered_body` for the existing synthetic template and contract. On both databases, the existing synthetic signature `01SYNS1GNATVRE000000000001` still has its original placeholder hash (`bbbb...`), while the seeded contract now has the real SHA-256 (`2418adfc...`). The signature seed uses `DO NOTHING` because `signature_records` is append-only. QA should test signing on a newly created contract.

### Step 4 (`b465fb2`)

Applied `drizzle/0004_tier_position_partial_unique.sql` once to each database at 2:38 PM ET on 2027-01-01, after confirming 0000 through 0003 were applied. Each migration and its `d1_migrations` record were sent together. Both databases now have 5 rows in `d1_migrations`, 0000 through 0004.

Confirmed index on both: `CREATE UNIQUE INDEX "tiers_offer_position_unique" ON "tiers" ("offer_id","position") WHERE "tiers"."deleted_at" is null`. `PRAGMA index_list('tiers')` reports it as unique and partial.

Step 3 `d64b6d3` is compatible with migration 0004, based on a source review before the migration: the migration only relaxes the tiers uniqueness index and removes no table or column. Step 3 reads only tiers where `deleted_at IS NULL`, uses plain inserts without referring to the index, and still gets uniqueness for active tiers. After a Worker rollback, saving a draft offer's tiers in step 3 would hard-delete that offer's tier rows, including soft-deleted history, and closing or withdrawing an offer would not run step 4's automatic withdrawal of open commitments.

Re-ran the updated `scripts/seed.sql` on both databases (29 statements, split with comments handled). Row counts across all 32 tables, including `d1_migrations`, were unchanged on both. No extra active commitments matched the seed's new cancellation update. `PRAGMA foreign_key_check` returned no rows on both.

| Table | dev | demo |
| --- | --- | --- |
| users | 17 | 7 |
| vendors | 3 | 3 |
| offers | 1 | 1 |
| tiers | 2 | 2 |
| commitments | 2 | 2 |
| tier_snapshots | 1 | 1 |
| audit_logs | 70 | 1 |
| d1_migrations | 5 | 5 |

### Step 3 (`198b154`)

No new migrations. `d1_migrations` on both databases lists `0000_init_schema.sql`, `0001_immutability_triggers.sql`, `0002_glorious_mephistopheles.sql`, and `0003_auth_enrollment.sql`.

The step 3 `scripts/seed.sql` is still an idempotent upsert. It adds two synthetic vendor users (`riley.vendor@example.com`, `dana.vendor@example.com`), two vendors (`Other Hedge Co`, approved; `Pending Mulch Co`, pending), two vendor users, and two vendor applications. It was re-run on each database with a comment-aware statement splitter and succeeded (28 statements).

| Table | dev before | dev after | demo before | demo after |
| --- | --- | --- | --- | --- |
| users | 9 | 11 | 5 | 7 |
| vendors | 1 | 3 | 1 | 3 |
| vendor_users | 1 | 3 | 1 | 3 |
| vendor_applications | 1 | 3 | 1 | 3 |
| offers | 1 (open) | 1 (open) | 1 (open) | 1 (open) |
| audit_logs | 5 | 5 | 1 | 1 |
| d1_migrations | 4 | 4 | 4 | 4 |

No other table changed. dev has 4 extra QA users (`qa-46519d1-*` and `qa-37df7a7-*`). `PRAGMA foreign_key_check` returned no rows on both.

### `37df7a7`

No new migrations. `d1_migrations` on both databases lists `0000_init_schema.sql`, `0001_immutability_triggers.sql`, `0002_glorious_mephistopheles.sql`, and `0003_auth_enrollment.sql`.

The new `scripts/seed.sql` upserts on `id` with `ON CONFLICT DO UPDATE`, except `signature_records` and `audit_logs`, which use `ON CONFLICT DO NOTHING`. It was re-run on each database and succeeded. The first attempt failed with `near "is": syntax error` because the statement splitter broke a comment that contains a semicolon (`-- signature_records is insert-only; UPDATE is blocked by trigger.`). The failed batch changed no rows; counts before and after it were identical. The splitter was fixed and the seed re-run.

Row counts were unchanged by the seed on both databases. `PRAGMA foreign_key_check` returned no rows on both.

| Table | dev | demo |
| --- | --- | --- |
| users | 7 | 5 |
| audit_logs | 3 | 1 |
| communities | 1 | 1 |
| households | 2 | 2 |
| memberships | 3 | 3 |
| commitments | 2 | 2 |
| signature_records | 1 | 1 |
| d1_migrations | 4 | 4 |
| accounts, sessions, verifications, magic_link_rate_limits | 0 each | 0 each |

dev has 2 extra users (`qa-46519d1-user-match`, `qa-46519d1-user-nomatch`) and 2 extra `audit_logs` rows left from QA of step 2. The seed does not touch them. The 5 synthetic users have `email_verified = 1`, and the `example-oaks` invite hash is the SHA-256 of `example-oaks-invite`.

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

### Security fixes (`4fff019`), dev only, checked 2027-01-01 4:17 PM ET

Built dev separately. The upload used `keep_bindings: ["secret_text", "secret_key"]`. The Versions API shows bindings and vars identical to the previous dev version.

| Env | Check | Result |
| --- | --- | --- |
| dev | `GET /api/health` | 200, `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | `GET /`, `GET /sign-in`, join page | 200, with Worker security headers. |
| dev | Contract view, contract document, signing POST, `/platform/templates` | Signed-out requests return 302 to sign-in. No 500 responses. |
| dev | `check-assets.sh` | Exit 0. 37 of 37 files return 200 with correct content types, matching bytes, and nosniff: 34 `.js`, 2 `.css`, and `/favicon.ico`. |
| dev | `browser-check.mjs` on `/sign-in` | 0 console errors, 0 page errors, 0 CSP violations, hydration ran. |

### Step 5 signing fix (`de6edf6`), checked 2027-01-01 3:20 PM ET

Built each environment separately. Both uploads used `keep_bindings: ["secret_text", "secret_key"]`. The Versions API shows bindings and vars unchanged. No migration was shipped; both databases still have 6 rows in `d1_migrations`. Neither database was wiped or reseeded. The seed file is unchanged, so it was not re-run. Client assets are identical to the previous build and were reused. Both Workers contain the new server code (`assets/index-Cm9fCFXk.js`).

| Env | Check | Result |
| --- | --- | --- |
| dev | `GET /api/health` | 200, `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| demo | `GET /api/health` | 200, `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| both | `GET /`, `GET /sign-in`, join page | 200, with Worker security headers. |
| both | Contract view, contract document, signing POST, `/platform/templates` | Signed-out requests return 302 to sign-in. No 500 responses. |
| both | 14 other signed-out protected routes | 302 to sign-in. |
| both | `check-assets.sh` | Exit 0. 37 of 37 files return 200 with correct content types, matching bytes, and nosniff: 34 `.js`, 2 `.css`, and `/favicon.ico`. |
| both | `browser-check.mjs` on `/sign-in` | 0 console errors, 0 page errors, 0 CSP violations, hydration ran. |

### Step 5 (`3731652`), checked 2027-01-01 3:03 PM ET

Built each environment separately. The Wrangler config is unchanged. Both uploads used `keep_bindings: ["secret_text", "secret_key"]`, and the Versions API shows bindings identical to the previous versions. Both environments serve the new `/assets/manifest-ad384341.js` on workers.dev only.

| Env | Check | Result |
| --- | --- | --- |
| dev | `GET /api/health` | 200, `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| demo | `GET /api/health` | 200, `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| both | `GET /`, `GET /sign-in`, join page | 200, with Worker security headers. |
| both | Contract view, contract document, signing POST, `/platform/templates` | Signed-out requests return 302 to sign-in. No 500 responses. |
| both | 14 other signed-out protected routes | 302 to sign-in. |
| both | `check-assets.sh` | Exit 0. 37 of 37 files return 200 with correct content types, matching bytes, and nosniff: 34 `.js`, 2 `.css`, and `/favicon.ico`. |
| both | `browser-check.mjs` on `/sign-in` | 0 console errors, 0 page errors, 0 CSP violations, hydration ran. |

### Step 4 (`b465fb2`), checked 2027-01-01 2:39 PM ET

Built each environment separately and uploaded with `/home/box/dev-lifecycle/whoisin-deploy/`. Both uploads used `keep_bindings: ["secret_text", "secret_key"]`. The Versions API shows bindings identical to the previous versions. Both live environments served the new `/assets/manifest-7cbcb3db.js`.

| Env | Check | Result |
| --- | --- | --- |
| dev | `GET /api/health` | 200, `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| demo | `GET /api/health` | 200, `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| both | `GET /`, `GET /sign-in`, `GET /join/example-oaks?token=example-oaks-invite` | 200 on all three, with Worker security headers and matching CSP nonces. |
| both | 18 signed-out protected routes | 302 to `/sign-in?next=...` on every route. |
| both | Signed-out commitment actions | The new commitment actions use the existing offer detail route. Signed-out POST requests for `check`, `commit`, `lock`, `cancel`, and `withdraw` all returned 302 to sign-in. |
| both | `check-assets.sh` | Exit 0. 35 of 35 files return 200 with correct content types, matching bytes, and `X-Content-Type-Options: nosniff`: 32 `.js`, 2 `.css`, and `/favicon.ico`. |
| both | `browser-check.mjs` on `/sign-in` | 0 console errors, 0 page errors, 0 CSP violations, hydration ran. |

### Static headers and favicon (`d64b6d3`), checked 2027-01-01 2:17 PM ET

Built each environment separately. Uploaded `/favicon.ico` as `image/vnd.microsoft.icon`, plus the two changed JavaScript files. The remaining assets reused previously corrected MIME-salted hashes. The full `build/client/_headers` was sent verbatim in `metadata.assets.config._headers`, as Wrangler does. The Versions API confirms both rules: `/*` sets `x-content-type-options: nosniff`, and `/assets/*` sets immutable `Cache-Control`. Both uploads used `keep_bindings: ["secret_text", "secret_key"]`; bindings match the previous versions. No migrations; seed skipped.

| Env | Check | Result |
| --- | --- | --- |
| dev | `GET /api/health` | 200, `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| demo | `GET /api/health` | 200, `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| both | `GET /`, `GET /sign-in`, `GET /join/example-oaks?token=example-oaks-invite` | 200 on all three, with Worker security headers and matching CSP nonces. |
| both | 14 signed-out vendor, platform, community offer, and admin routes | 302 to `/sign-in?next=...` on every route. |
| both | `check-assets.sh` | Exit 0. 35 of 35 files return 200 with the correct content type, matching bytes, and `X-Content-Type-Options: nosniff`: 32 `.js` as `application/javascript`, 2 `.css` as `text/css`, and `/favicon.ico` as `image/vnd.microsoft.icon`. All `/assets/*` keep immutable caching. |
| both | `browser-check.mjs` on `/sign-in` | 0 console errors, 0 page errors, 0 CSP violations, hydration ran. |

### Currency validation fix (`7c14144`), checked 2027-01-01 2:00 PM ET

Built each environment separately from a fresh copy and prepared the upload with `/home/box/dev-lifecycle/whoisin-deploy/`. Both uploads used `keep_bindings: ["secret_text", "secret_key"]`. Bindings and vars are unchanged and were confirmed through the Versions API. No migrations were run and the seed was skipped. The 34 client assets were unchanged, so the upload sessions reused all 32 unique MIME-salted hashes from the previous fix. Both deployments contain the new Worker code (`assets/index-DjCMNm9M.js`). workers.dev remains enabled on both.

| Env | Check | Result |
| --- | --- | --- |
| dev | `GET /api/health` | 200, `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| demo | `GET /api/health` | 200, `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| both | `GET /`, `GET /sign-in`, `GET /join/example-oaks?token=example-oaks-invite` | 200 on all three. CSP with matching nonce, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and HSTS present. `/sign-in` is `Cache-Control: no-store`. |
| both | 14 signed-out vendor, platform, community offer, and admin routes | 302 to `/sign-in?next=...` on every route. |
| both | `check-assets.sh` | 34 of 34 assets return 200: 32 `.js` as `application/javascript`, 2 `.css` as `text/css`. Bytes match the build. |
| both | `browser-check.mjs` on `/sign-in` | 0 CSP violations, 0 page errors, hydration ran. One console error per env, the previously identified `/favicon.ico` 404. |

### Step 3 asset content-type fix (`198b154`), checked 2027-01-01 1:54 PM ET

Same commit, same Worker modules, same bindings. No migrations and no seed re-run. Assets were uploaded with a MIME type on each file part, and with hashes that include the MIME type so the upload session did not reuse the earlier `text/plain` copies. On each env the session asked for all 32 unique asset hashes (34 files), and the uploaded hashes matched the manifest.

| Env | Request | Status | Result |
| --- | --- | --- | --- |
| dev | `GET /api/health` | 200 | `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | `GET /` | 200 | HTML, title `Who Is In` |
| dev | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| dev | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In` |
| demo | `GET /api/health` | 200 | `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| demo | `GET /` | 200 | HTML, title `Who Is In` |
| demo | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| demo | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In` |

Signed-out guards on the vendor, platform, offer, and admin routes still redirect to `/sign-in?next=...` (302) on both envs.

Asset content types, both envs: the 8 assets referenced by `/`, `/sign-in`, and the join page returned 200. `/assets/entry.client-BkrExZr6.js`, `/assets/home-CtDtAGdr.js`, `/assets/join._slug-CF2trY2N.js`, `/assets/jsx-runtime-Dt11rIJV.js`, `/assets/manifest-4c6e5eb0.js`, `/assets/root-BxQkm7zy.js`, and `/assets/sign-in-9FnNbVxj.js` are `application/javascript`. `/assets/root-DVV9QdAh.css` is `text/css`. All 34 files in `build/client` were checked on each env: 32 `.js` files are `application/javascript`, 2 `.css` files are `text/css`, all 200, and the bytes match the build. The build has no fonts, images, JSON, or SVG assets.

`GET /sign-in` on both envs kept the security headers: CSP with a per-request nonce and `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and `Cache-Control: no-store`. All 5 script tags carry the response nonce. Assets keep `Cache-Control: public, max-age=31536000, immutable`.

Headless Chrome (Playwright, `/sign-in`, both envs): 0 CSP violations, 0 page errors, hydration ran (React fiber and props keys on `body`, the form, and the email input; the stylesheet is applied). One console error on each env: `GET /favicon.ico` returns 404, because the app ships no favicon. This is unrelated to the asset defect.

### Step 3 (`198b154`), checked 2027-01-01 1:40:08 PM ET, rechecked at 1:40:23 PM ET

Signed out, no session cookie.

| Env | Request | Status | Result |
| --- | --- | --- | --- |
| dev | `GET /api/health` | 200 | `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | `GET /` | 200 | HTML, title `Who Is In` |
| dev | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| dev | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In` |
| dev | `GET /vendors/apply` | 302 | Redirect to `/sign-in?next=%2Fvendors%2Fapply` |
| dev | `GET /vendors/01SYNVEND0RBIZ000000000001` | 302 | Redirect to `/sign-in?next=%2Fvendors%2F01SYNVEND0RBIZ000000000001` |
| dev | `GET /vendors/invite/synthetic-token` | 302 | Redirect to `/sign-in?next=%2Fvendors%2Finvite%2Fsynthetic-token` |
| dev | `GET /platform` | 302 | Redirect to `/sign-in?next=%2Fplatform` |
| dev | `GET /platform/vendors` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Fvendors` |
| dev | `GET /platform/vendors/invites/new` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Fvendors%2Finvites%2Fnew` |
| dev | `GET /platform/categories` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Fcategories` |
| dev | `GET /platform/templates` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Ftemplates` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/offers` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Foffers` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/offers/01SYN0FFERLAWN000000000001` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Foffers%2F01SYN0FFERLAWN000000000001` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/admin/vendors` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Fvendors` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/admin/offers/new` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Foffers%2Fnew` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/admin/offers/01SYN0FFERLAWN000000000001` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Foffers%2F01SYN0FFERLAWN000000000001` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/admin/approvals` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Fapprovals` |
| demo | `GET /api/health` | 200 | `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| demo | `GET /` | 200 | HTML, title `Who Is In` |
| demo | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| demo | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In` |
| demo | `GET /vendors/apply` | 302 | Redirect to `/sign-in?next=%2Fvendors%2Fapply` |
| demo | `GET /vendors/01SYNVEND0RBIZ000000000001` | 302 | Redirect to `/sign-in?next=%2Fvendors%2F01SYNVEND0RBIZ000000000001` |
| demo | `GET /vendors/invite/synthetic-token` | 302 | Redirect to `/sign-in?next=%2Fvendors%2Finvite%2Fsynthetic-token` |
| demo | `GET /platform` | 302 | Redirect to `/sign-in?next=%2Fplatform` |
| demo | `GET /platform/vendors` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Fvendors` |
| demo | `GET /platform/vendors/invites/new` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Fvendors%2Finvites%2Fnew` |
| demo | `GET /platform/categories` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Fcategories` |
| demo | `GET /platform/templates` | 302 | Redirect to `/sign-in?next=%2Fplatform%2Ftemplates` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/offers` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Foffers` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/offers/01SYN0FFERLAWN000000000001` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Foffers%2F01SYN0FFERLAWN000000000001` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/admin/vendors` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Fvendors` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/admin/offers/new` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Foffers%2Fnew` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/admin/offers/01SYN0FFERLAWN000000000001` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Foffers%2F01SYN0FFERLAWN000000000001` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/admin/approvals` | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Fapprovals` |

The open offer page `/communities/01SYNC0MMVNTY0000000000001/offers/01SYN0FFERLAWN000000000001` needs sign-in and redirects there when signed out. The seed's offer `01SYN0FFERLAWN000000000001` is `open`.

Before this deploy, the new vendor, platform vendor, and offer routes returned 404 on the `37df7a7` versions. After the deploy they redirect to sign-in, which shows `198b154` is serving. No stale responses were seen. The recheck at 1:40:23 PM ET matched.

`GET /sign-in` on both envs returned the same security headers as before: CSP with a per-request nonce and `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and `Cache-Control: no-store`. All 5 script tags carry the response nonce.

### `37df7a7`, checked 2027-01-01 1:17 PM ET, rechecked at 1:17:55 PM ET

| Env | Request | Status | Result |
| --- | --- | --- | --- |
| dev | `GET /api/health` | 200 | `{"ok":true,"environment":"dev","d1":{"ok":true}}` |
| dev | `GET /` | 200 | HTML, title `Who Is In` |
| dev | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| dev | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In` |
| dev | `GET /platform` (unauthenticated) | 302 | Redirect to `/sign-in?next=%2Fplatform` |
| dev | `GET /communities/01SYNC0MMVNTY0000000000001/admin/approvals` (unauthenticated) | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Fapprovals` |
| dev | `POST /api/auth/sign-in/magic-link` with body `{"email": ` | 400 | `{"message":"Invalid request."}`, `cache-control: no-store` |
| demo | `GET /api/health` | 200 | `{"ok":true,"environment":"demo","d1":{"ok":true}}` |
| demo | `GET /` | 200 | HTML, title `Who Is In` |
| demo | `GET /sign-in` | 200 | HTML, title `Sign in · Who Is In` |
| demo | `GET /join/example-oaks?token=example-oaks-invite` | 200 | HTML, title `Join community · Who Is In` |
| demo | `GET /platform` (unauthenticated) | 302 | Redirect to `/sign-in?next=%2Fplatform` |
| demo | `GET /communities/01SYNC0MMVNTY0000000000001/admin/approvals` (unauthenticated) | 302 | Redirect to `/sign-in?next=%2Fcommunities%2F01SYNC0MMVNTY0000000000001%2Fadmin%2Fapprovals` |
| demo | `POST /api/auth/sign-in/magic-link` with body `{"email": ` | 400 | `{"message":"Invalid request."}`, `cache-control: no-store` |

The malformed-JSON 400 identifies `37df7a7`: `46519d1` has no invalid-JSON handling on that route, and the response body `{"message":"Invalid request."}` is the new handler's. After the malformed POST, `verifications`, `magic_link_rate_limits`, and `sessions` were still 0 rows on both databases, so no magic-link token was created.

`GET /sign-in` on both envs returned the same security headers as step 2: CSP with a per-request nonce and `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and `Cache-Control: no-store`. All 5 script tags carry the response nonce.

No stale responses from an earlier version were seen this time. Checks ran from 1:17:15 PM to 1:17:56 PM ET.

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

### Step 2 (`46519d1`)

qa-bot recorded QA FAIL for step 2 at 1:05 PM ET on 2027-01-01: dev 17 pass / 2 fail / 1 blocked / 1 not verified. The approval queue returned 500 instead of 403. There was no data leak. Step 2 was not rolled back. `37df7a7` (PR #11) contains the guard fixes.

### Step 2 retest (`37df7a7`)

qa-bot retested `37df7a7` at 1:23 PM ET on 2027-01-01.

| Env | Result | Notes |
| --- | --- | --- |
| dev | PASS, 24 passed, 0 failed, 1 blocked, 1 not verified | Both earlier failures are fixed: non-admin approvals GET and POST return 403 and the row stays pending; cross-community approvals return 404. No regressions. |
| demo | PASS, 10 passed, 0 failed (read-only) | 8 signed-in checks were not run because demo is read-only. No rows were written. |

Blocked: magic-link email delivery, because mail is not configured. Not verified: the 15-minute token expiry, because no token can be issued while the allowlist is empty.

dev keeps the synthetic QA users `qa-46519d1-*` and `qa-37df7a7-*` (2 each) and 4 append-only audit rows that reference them. This is by design, because audit rows are immutable.

### Step 3 (`198b154`)

qa-bot reported on `198b154` at 1:50 PM ET on 2027-01-01, before the asset content-type fix: dev FAIL, 23 pass, 1 fail, 1 blocked (tier save without currency accepted as USD); demo 6 read-only checks, no failures. `198b154` stays `staged`.

### Currency validation fix (`7c14144`)

qa-bot at 2:08 PM ET on 2027-01-01 recorded FAIL for `7c14144`: dev FAIL, 17 pass, 1 fail, 1 blocked; demo FAIL, 5 pass, 1 fail. The only failure was `X-Content-Type-Options: nosniff` missing on `/assets/*`. The currency fix was confirmed.

### Step 3 retest 2 (`d64b6d3`)

qa-bot step 3 retest 2 at 2:22 PM ET on 2027-01-01, `d64b6d3`.

| Env | Result | Notes |
| --- | --- | --- |
| dev | PASS, 18/18 | 34/34 static files have the correct type and nosniff, the favicon returns 200, 39/39 non-asset responses keep the full header set, hydration works with 0 console errors and 0 CSP violations across 7 browser runs, and the step 3 and step 2 smoke tests pass. |
| demo | PASS, 9/9 (read-only) | 34/34 static files pass, the favicon passes, 19/19 non-asset responses keep the header set, signed-out hydration is clean, the FK check is clean, and seed counts are unchanged. |

Magic-link email delivery is still untested because mail isn't configured.

### Step 4 (`b465fb2`)

qa-bot step 4 at 2:51 PM ET on 2027-01-01, `b465fb2`.

| Env | Result | Notes |
| --- | --- | --- |
| dev | PASS, 16 passed and 1 blocked | Covered offer-state gating, lock and cancel (count, tier and snapshot), one active commitment per household, re-commit needing a fresh check, close and withdraw, draft tier soft-delete, the pending-category block, and authorization errors 403/404/400 with zero 500s. Parallel commits left exactly 1 active row, parallel locks kept counts and snapshots consistent, and the browser showed 0 console errors and 0 CSP violations. |
| demo | PASS, 6 passed (read-only) | Signed-out POSTs for all 5 intents return 302, 34/34 assets are correct, console and CSP are clean, and seed counts and the FK check are unchanged. |

5 `d1_migrations` rows and the partial unique indexes are confirmed. Magic-link email delivery is still blocked.

### Step 5 (`3731652`)

`3731652` is superseded by `de6edf6`. It failed QA on dev: platform_team could sign a homeowner's contract (200 instead of 403). demo passed its 7 read-only checks.

## Release gate

- `4fff019` is `staged` on dev (`cf90becb-7c60-4060-8d23-d1f515e963c6`). Its rollback target is `de6edf6` (dev `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`). Dev deploys on build-bot's ready notice. Demo is promoted only after orchestrator approves it, once QA, security, and monitoring are green. Demo remains live on `de6edf6` (`1a41e7cf-b21b-43a9-93c4-453c6670ca02`), waiting for that gate.
- A version is `staged` after it is deployed and its health checks pass. `de6edf6` is `qa-passed` on both environments (dev `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`, demo `1a41e7cf-b21b-43a9-93c4-453c6670ca02`) and is now the last `qa-passed` version and the rollback target for future deploys. Step 5 `3731652` is superseded (dev `2c1c56b9-c6a8-4079-ad75-a4103ad14907`, demo `b1c7383e-6553-4c90-9eff-136f4d721294`) after a dev QA FAIL; demo passed its 7 read-only checks. Its rollback target is `b465fb2`. Step 4 `b465fb2` is `qa-passed` on both environments (dev `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f`, demo `e3f3bbfa-b682-44f2-9a58-18579fe01b9a`). `b465fb2` was the rollback target for `de6edf6`. `d64b6d3` remains `qa-passed` on both environments (dev `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa`, demo `bcd8a294-ee1b-45e1-b511-b161a291c7bb`). `7c14144` is `staged` on both environments (dev `5f897e86-d758-49d9-8523-3733661d64b9`, demo `60a26620-347d-4fb6-8583-2a450cfbfc7a`) and failed QA at 2:08 PM ET because nosniff was missing on static assets. Its rollback target is the MIME-fixed `198b154`. Step 3 `198b154` is `staged` on both environments, now on the asset content-type fix versions (dev `40632a01-fe6b-471b-88e6-69ce2a82fce9`, demo `beb071a0-717e-49aa-9e93-99e52594a1d9`). qa-bot's 1:50 PM ET run on dev was FAIL (23 pass, 1 fail, 1 blocked). `37df7a7` remains `qa-passed` on both environments (dev `ebe1d343-6366-4ee6-a24a-14f79adf7604`, demo `15c8d628-3c6c-40a0-82f4-1323e38c6080`). Step 2 `46519d1` is superseded after QA FAIL. Step 1 remains `qa-passed` at `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336`. Neither environment is `approved` for prod, and prod/pilot is not deployed.
- No version is promoted to prod without its staging and QA gate recorded here.
- No prod domain swap happens without Johnny's explicit approval.
- No paid Cloudflare service is enabled without Johnny's explicit approval.

## Rollback

Rollback target for `4fff019` on dev is `de6edf6`, version `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`. A Worker rollback does not undo migration 0006. Deleted sessions are not restored.

Verdict, based on source review: `de6edf6` is mostly compatible with the 0006 schema for normal use, but a rollback is only an emergency measure because it reverses the WI-01 to WI-07 security fixes and sessions are incompatible.

- Unique index: `de6edf6` rejects signing when that role already has a signature. Two concurrent first signatures from the same role can still both pass that check. The database then rejects the second insert. `de6edf6` does not handle that unique error, so the losing request can return 500. Existing data stays intact.
- Freeze trigger: `de6edf6` only changes `status` when signing, which the trigger allows, and it skips rewriting content of signed or ended contracts. A race where a content write starts just before a contract is signed could be aborted by the trigger and return an error. The trigger does not prevent changing the status of a signed or ended contract.
- Sessions: `de6edf6` stores and looks up session tokens in plain text. `4fff019` stores and looks up SHA-256 hashes. After a rollback, sessions created by `4fff019` will not authenticate, and users must sign in again. While rolled back, `de6edf6` writes plain-text tokens again. Before deploying `4fff019` or a later version again, clear `sessions` in that environment through a new migration or an approved action, because 0006 will not re-run. Those plain-text sessions would not authenticate on the new code anyway.

Rollback targets for `de6edf6`, unchanged from `3731652`, are the `b465fb2` versions: dev `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f`, demo `e3f3bbfa-b682-44f2-9a58-18579fe01b9a`. Rolling back the Worker does not undo migration 0005; both added columns remain. Step 4 `b465fb2` remains compatible with the 0005 schema, based on source review. Both new columns are nullable text with no default, and no existing table, column, index, or trigger was removed or changed. Step 4 uses Drizzle, which names the columns it reads and writes, so it ignores the two new columns. Existing contract data remains. While rolled back, locking a commitment would not create the new step 5 contract, and the contract view and document routes would be unavailable.

A Worker rollback from step 4 does not undo migration 0004. The partial unique index remains in place. Step 3 `d64b6d3` is compatible with migration 0004, based on a source review before the migration: the migration only relaxes the tiers uniqueness index and removes no table or column. Step 3 reads only tiers where `deleted_at IS NULL`, uses plain inserts without referring to the index, and still gets uniqueness for active tiers. After a Worker rollback, saving a draft offer's tiers in step 3 would hard-delete that offer's tier rows, including soft-deleted history, and closing or withdrawing an offer would not run step 4's automatic withdrawal of open commitments.

Rollback targets for future deploys are the `de6edf6` versions, last `qa-passed` at `de6edf6a5588d2c69684e51524cba01cd350a83d`:

| Env | Worker | Rollback version ID |
| --- | --- | --- |
| dev | `whoisin-dev` | `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` |
| demo | `whoisin-demo` | `1a41e7cf-b21b-43a9-93c4-453c6670ca02` |

`de6edf6` is the last version that passed QA. `b465fb2` remains an earlier `qa-passed` version. `d64b6d3` remains `qa-passed` on both environments: dev `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa`, demo `bcd8a294-ee1b-45e1-b511-b161a291c7bb`. `7c14144` failed QA because nosniff was missing on static assets. Those `7c14144` versions serve correct content types but lack nosniff on static assets: dev `5f897e86-d758-49d9-8523-3733661d64b9`, demo `60a26620-347d-4fb6-8583-2a450cfbfc7a`.

Rollback targets for `7c14144` are the MIME-fixed `198b154` versions: dev `40632a01-fe6b-471b-88e6-69ce2a82fce9`, demo `beb071a0-717e-49aa-9e93-99e52594a1d9`. Use the procedure below with those version IDs.

If the asset content-type fix versions fail health checks, roll back to the versions they replaced: dev `d2599984-bd04-470b-a04f-07378b5df6a4`, demo `f2709406-a3c5-4ca5-b86e-7cfe65573e3d`. Those versions, and every earlier version, serve static assets as `text/plain`.

Rollback targets for step 3 `198b154` are the `37df7a7` versions, `qa-passed` at `37df7a74f54ed0ac991c9c39d1647fd32cd44f7d`:

| Env | Worker | Rollback version ID |
| --- | --- | --- |
| dev | `whoisin-dev` | `ebe1d343-6366-4ee6-a24a-14f79adf7604` |
| demo | `whoisin-demo` | `15c8d628-3c6c-40a0-82f4-1323e38c6080` |

`37df7a7` remains `qa-passed`. Step 2 `46519d1` failed QA and is superseded.

Roll back with wrangler:

```bash
npx wrangler versions list --name whoisin-dev
npx wrangler rollback 97aa0dbc-98a7-4b9d-9a56-60b5866a1c19 --name whoisin-dev --message "Rollback dev to de6edf6"
```

Cloudflare API fallback:

```http
GET /accounts/{account_id}/workers/scripts/whoisin-dev/versions

POST /accounts/{account_id}/workers/scripts/whoisin-dev/deployments
Content-Type: application/json

{
  "strategy": "percentage",
  "versions": [{ "version_id": "97aa0dbc-98a7-4b9d-9a56-60b5866a1c19", "percentage": 100 }],
  "annotations": { "workers/message": "Rollback dev to de6edf6" }
}

GET /accounts/{account_id}/workers/scripts/whoisin-dev/deployments
```

Use `whoisin-demo` and `1a41e7cf-b21b-43a9-93c4-453c6670ca02` for the demo Worker. After a rollback, re-run `GET /api/health`, `GET /`, and one unknown route, then record the restored version and set the replaced version to `rolled-back`. A Worker rollback does not undo D1 migrations. Do not delete Workers or D1 databases as part of a rollback.

## History

- 2027-01-01 12:02 PM ET: deploy of `bbd2ba25f811566c332b789ec8ba08989f68b8fa` stopped because R2 was not enabled (HTTP 403, code 10042, "Please enable R2 through the Cloudflare Dashboard.").
- 2027-01-01 12:25 PM ET: Johnny decided to deploy step 1 without R2. Created D1 `whoisin-dev` (`6bb94ac0-3d5a-470f-8032-b533302c8425`) and `whoisin-demo` (`db8ef431-1fe1-41f4-bdc2-4bc0945d8ec1`).
- 2027-01-01 12:33 PM ET: deployed `ff217e21f84dcc7a058cbbe4e172dbd9d6a6e336` to `dev` and `demo`. Both `staged`.
- 2027-01-01 12:37 PM ET: qa-bot passed dev (22/22) and demo (11/11, read-only). Both `qa-passed`.
- 2027-01-01 12:57 PM ET: deployed step 2 `46519d1a6d5df7627f0a57a3148120c9e8d91529` to `dev` and `demo`. Applied migration 0003 and reconciled the seed. Both `staged`. Step 1 `ff217e2` stays `qa-passed` and is the rollback target. Magic-link email is not configured, pending Johnny's sending domain and recipient allowlist.
- 2027-01-01 1:05 PM ET: qa-bot recorded QA FAIL for step 2 `46519d1`: dev 17 pass / 2 fail / 1 blocked / 1 not verified. The approval queue returned 500 instead of 403. No data leak. Not rolled back.
- 2027-01-01 1:17 PM ET: deployed `37df7a74f54ed0ac991c9c39d1647fd32cd44f7d` to `dev` and `demo`. Re-ran the idempotent seed. Kept the existing `BETTER_AUTH_SECRET` on both. Both `staged`. Step 2 `46519d1` is superseded and is the rollback target. Step 1 `ff217e2` stays the last `qa-passed`.
- 2027-01-01 1:23 PM ET: qa-bot passed 37df7a7 on dev (24/0, 1 blocked, 1 not verified) and demo (10/0, read-only). Both qa-passed.
- 2027-01-01 1:40 PM ET: deployed step 3 `198b154af82a534487b244b4189fa4ac4675d5b3` to `dev` and `demo`. Re-ran the idempotent seed, which added the new synthetic vendor rows. Kept the existing `BETTER_AUTH_SECRET` on both. Both `staged`. `37df7a7` stays the last `qa-passed` and is the rollback target.
- 2027-01-01 1:50 PM ET: qa-bot reported on step 3 `198b154`: dev FAIL, 23 pass, 1 fail, 1 blocked (tier save without currency accepted as USD); demo 6 read-only checks, no failures. `198b154` stays `staged`.
- 2027-01-01 1:53 PM ET: redeployed the same commit `198b154af82a534487b244b4189fa4ac4675d5b3` to `dev` and `demo` to fix static asset content types. Every deploy from step 1 through the first `198b154` deploy served assets as `text/plain`. Assets were re-uploaded with a MIME type on each part and MIME-salted hashes. Kept the existing `BETTER_AUTH_SECRET` on both. No migrations, no seed re-run. New versions: dev `40632a01-fe6b-471b-88e6-69ce2a82fce9`, demo `beb071a0-717e-49aa-9e93-99e52594a1d9`. Both stay `staged` at `198b154`.
- 2027-01-01 2:00 PM ET: deployed `7c14144` (full SHA `7c141444473efbe0394e69e17b13edff45769bcc`, PR #16 currency validation fix) to `dev` (1:59 PM ET) and `demo` (2:00 PM ET). Versions: dev `5f897e86-d758-49d9-8523-3733661d64b9` (deployment `41ac9fd7-ddf9-48f0-bc21-95d2ce52fb71`), demo `60a26620-347d-4fb6-8583-2a450cfbfc7a` (deployment `646ce0bd-78d0-455d-8597-4a5130ebdd0f`). Both `staged`. Kept existing secrets and vars. No migrations; seed skipped. All checks passed, and asset content types are correct. Rollback target is the MIME-fixed `198b154`: dev `40632a01-fe6b-471b-88e6-69ce2a82fce9`, demo `beb071a0-717e-49aa-9e93-99e52594a1d9`.
- 2027-01-01 2:08 PM ET: qa-bot reported FAIL on `7c14144`: dev FAIL, 17 pass, 1 fail, 1 blocked; demo FAIL, 5 pass, 1 fail. The only failure was nosniff missing on `/assets/*`. The currency fix was confirmed.
- 2027-01-01 2:15 PM ET: deployed `d64b6d336c4a6ea0ecf11c099bb6190597db9901` (PR #18) to `dev` and `demo`. Versions: dev `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa` (deployment `8bd99de6-46bf-445c-b701-fd0d0427a673`), demo `bcd8a294-ee1b-45e1-b511-b161a291c7bb` (deployment `82dbe7db-c4fc-4937-8e14-06d41aa84d79`). Both `staged`. Static assets now send nosniff and `/favicon.ico` is served as `image/vnd.microsoft.icon`. Browser check: 0 console errors, 0 CSP violations, hydration ran. Kept existing secrets and vars. No migrations; seed skipped. Rollback target: `7c14144`, dev `5f897e86-d758-49d9-8523-3733661d64b9`, demo `60a26620-347d-4fb6-8583-2a450cfbfc7a`.
- 2027-01-01 2:22 PM ET: qa-bot passed d64b6d3 on dev (18/18) and demo (9/9, read-only). Both qa-passed.
- 2027-01-01 2:39 PM ET: deployed step 4 `b465fb29aa0cf114687bb647949da819c9ac16ba` (PR #21, commitments and the tier engine) to `dev` and `demo`. Applied migration `0004_tier_position_partial_unique.sql` to both databases (5 migrations each) and re-ran the seed with no count changes. Versions: dev `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f` (deployment `bd66cfde-a12e-4aa3-9561-78913d86420c`), demo `e3f3bbfa-b682-44f2-9a58-18579fe01b9a` (deployment `8b6638a6-7c00-4ab2-bfb2-fa1b1b183e13`). Both `staged`. All checks passed. Rollback target: `d64b6d3`, last `qa-passed`, dev `b4587ca4-5f6b-44ff-b32f-dd112e8b30fa`, demo `bcd8a294-ee1b-45e1-b511-b161a291c7bb`. A Worker rollback does not undo 0004.
- 2027-01-01 2:51 PM ET: qa-bot passed b465fb2 on dev (16 pass, 1 blocked) and demo (6/6, read-only). Both qa-passed.
- 2027-01-01 3:02 PM ET: deployed step 5 `3731652912c268ee027df6def0bf6a5a17e4683a` (PR #24, contracts and click-to-sign) to `dev` and `demo`. Applied migration `0005_contracts_d1_body.sql` to both databases (6 migrations each) and re-ran the seed with no count changes. Versions: dev `2c1c56b9-c6a8-4079-ad75-a4103ad14907` (deployment `6de3b2d1-9e77-4655-9c72-ff90b22f2e37`), demo `b1c7383e-6553-4c90-9eff-136f4d721294` (deployment `86d85d47-d334-4582-b7a4-f37ed704ea78`). Both `staged`. All checks passed. Rollback target: `b465fb2`, dev `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f`, demo `e3f3bbfa-b682-44f2-9a58-18579fe01b9a`. A Worker rollback does not undo 0005.
- 2027-01-01 3:20 PM ET: `3731652` is superseded by `de6edf6`. It failed QA on dev: platform_team could sign a homeowner's contract (200 instead of 403). demo passed its 7 read-only checks.
- 2027-01-01 3:20 PM ET: deployed step 5 signing fix `de6edf6a5588d2c69684e51524cba01cd350a83d` (PR #27) to `dev` and `demo`. Versions: dev `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` (deployment `868dbc3c-9de8-4a6a-9ccf-f89d23f63c87`), demo `1a41e7cf-b21b-43a9-93c4-453c6670ca02` (deployment `08bc57a2-da30-42de-9bb5-b432fafefca5`). Both `staged`. No database changes; both databases have 6 migrations. All checks passed. Rollback target remains `b465fb2`: dev `a8c8a81a-1d7c-4747-a9e5-4aaf359a260f`, demo `e3f3bbfa-b682-44f2-9a58-18579fe01b9a`.
- 2027-01-01 3:26 PM ET: qa-bot passed step 5 signing fix `de6edf6` on both environments with 0 failures. dev (`97aa0dbc-98a7-4b9d-9a56-60b5866a1c19`): 18 pass, 0 fail, 1 blocked (magic-link email). demo (`1a41e7cf-b21b-43a9-93c4-453c6670ca02`): 7 read-only pass. platform_team, community admin, and vendor got 403 on sign with no rows written; another household got 404; the owning household signed with `signer_role=homeowner` and a SHA-256 matching `rendered_body`; the sign form is hidden after a cancel; no 500s. Both `qa-passed`. `de6edf6` is the rollback target for future deploys.
- 2027-01-01 4:17 PM ET: deployed security fixes WI-01 to WI-07 `4fff01974bdbbd282f2a5f551636558b8ceac0c2` (PR #35) to `dev` only. Checked for duplicate signatures (none), applied migration `0006_signature_unique_signed_freeze.sql` (7 migrations on dev), and re-ran the seed with no errors or count changes. Kept existing `BETTER_AUTH_SECRET`. Version: dev `cf90becb-7c60-4060-8d23-d1f515e963c6` (deployment `c37d1b94-0882-472e-8d73-9c14dd0312bf`). Dev `staged`. Demo remains on `de6edf6`, waiting for orchestrator's promotion gate. Corrected stale ledger entries that named `b465fb2` as the current rollback target; `de6edf6` is the last `qa-passed` version and rollback target.
