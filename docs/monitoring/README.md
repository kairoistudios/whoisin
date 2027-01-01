# Who Is In monitoring

Owner: monitor-bot.

Purpose: track availability, response latency, deployed Worker versions, and Cloudflare runtime errors for the Who Is In environments. Related records: [release ledger](../deploy/releases.md) and [QA results](../qa/results.md).

## Registered environments

| Environment | URL | Health endpoint |
|---|---|---|
| dev | https://whoisin-dev.johnny-f67.workers.dev | https://whoisin-dev.johnny-f67.workers.dev/api/health |
| demo | https://whoisin-demo.johnny-f67.workers.dev | https://whoisin-demo.johnny-f67.workers.dev/api/health |

## Records

| Record | Checked at | Environment | Status |
|---|---|---|---|
| [Health report 2027-01-01](whoisin-health-2027-01-01.md) | 2027-01-01T20:55:34Z UTC / 2027-01-01 15:55:34 EST | dev | **healthy** |
| [Health report 2027-01-01](whoisin-health-2027-01-01.md) | 2027-01-01T20:55:34Z UTC / 2027-01-01 15:55:34 EST | demo | **healthy** |

## Health criteria

An environment is healthy when all probes return HTTP 200, the health body has `ok: true` and a passing D1 check, the expected Worker version serves 100% of traffic, Cloudflare errors are zero or negligible, and average latency is at most 1000 ms per endpoint. Unavailable metrics are marked "not verified".

No secrets, tokens, credentials, or raw user PII are recorded here.
