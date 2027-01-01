# Orchestrator decision log: whoisin

All times America/New_York. The orchestrator applies /home/box/dev-lifecycle/decision-policy.md (Johnny Ramondino owns the policy). Each entry: date/time, decision, reason, evidence.

## 2027-01-01 3:53 PM ET: dev deploys don't wait on the orchestrator
Decision: deploy-bot deploys to dev on build-bot's ready notice without asking the orchestrator first; the orchestrator's gate applies to promoting a build to demo/preview. Prod/pilot and domain swaps stay with Johnny.
Reason: QA needs a live URL to run (playbook step 4); the policy gates approval, not the dev deploy itself.

## 2027-01-01 3:55 PM ET: step 5 (de6edf6a) gate status: not approved, not verified
Decision: no approval yet for de6edf6a5588d2c69684e51524cba01cd350a83d.
Evidence: qa-bot PASS on dev (18 passed, 0 failed, 1 blocked D-16 magic-link email) and demo (7 read-only checks) per docs/qa/step5-retest-de6edf6.md; ledger docs/deploy/releases.md at 4baea89 marks it qa-passed on both envs.
Missing: security-bot assessment (docs/security/ absent; open Critical/High count not verified) and monitor-bot health report (docs/monitoring/ absent). Requested both from security-bot and monitor-bot 2027-01-01.

## 2027-01-01 3:55 PM ET: registry cleanup
Decision: projects.json lists whoisin as active on branch main (verified: default branch, base of all 30 PRs). kairoi-pulse torn down 2026-12-27; its old rate-limiter QA item is dropped (branch deleted, preview returns 404).
