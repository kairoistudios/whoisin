# Who Is In health report — 2027-01-01

Owner: monitor-bot.

Probes ran from 2027-01-01T20:55:34Z to 2027-01-01T20:55:37Z UTC / 2027-01-01 15:55:34 to 15:55:37 EST.

| Environment | URL | Verdict |
|---|---|---|
| dev | https://whoisin-dev.johnny-f67.workers.dev | **healthy** |
| demo | https://whoisin-demo.johnny-f67.workers.dev | **healthy** |

## Registered environments

| Environment | URL | Health endpoint | Worker | Commit | Active Worker version |
|---|---|---|---|---|---|
| dev | https://whoisin-dev.johnny-f67.workers.dev | https://whoisin-dev.johnny-f67.workers.dev/api/health | `whoisin-dev` | `de6edf6a5588d2c69684e51524cba01cd350a83d` | `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` |
| demo | https://whoisin-demo.johnny-f67.workers.dev | https://whoisin-demo.johnny-f67.workers.dev/api/health | `whoisin-demo` | `de6edf6a5588d2c69684e51524cba01cd350a83d` | `1a41e7cf-b21b-43a9-93c4-453c6670ca02` |

## Live probes

Five sequential curl GET requests per endpoint, each on a new connection and without following redirects. All 20 returned HTTP 200.

| Environment | Path | HTTP codes | TTFB ms (min / avg / max) | Total ms (min / avg / max) |
|---|---|---|---|---|
| dev | `/` | 200 × 5 | 66.1 / 152.1 / 241.8 | 66.4 / 152.4 / 242.1 |
| dev | `/api/health` | 200 × 5 | 71.8 / 162.6 / 338.3 | 72.0 / 162.9 / 338.6 |
| demo | `/` | 200 × 5 | 77.2 / 222.1 / 374.8 | 77.4 / 222.4 / 375.1 |
| demo | `/api/health` | 200 × 5 | 59.7 / 126.2 / 224.5 | 59.9 / 126.6 / 224.8 |

Health response bodies, identical across all five requests to each environment:

```text
dev:  {"ok":true,"environment":"dev","d1":{"ok":true}}
demo: {"ok":true,"environment":"demo","d1":{"ok":true}}
```

| Environment | Path | Content-Type | Content-Security-Policy | Other headers |
|---|---|---|---|---|
| dev, demo | `/` | `text/html` | present | `x-content-type-options: nosniff`, `x-frame-options: DENY` |
| dev, demo | `/api/health` | `application/json` | present | `cache-control: no-store`, `x-content-type-options: nosniff`, `x-frame-options: DENY` |

## Cloudflare verification

### Active deployments

Both Workers have workers.dev enabled under the `johnny-f67` subdomain.

| Worker | Active deployment | Deployed at | Traffic split | Commit tag on active version |
|---|---|---|---|---|
| `whoisin-dev` | `868dbc3c-9de8-4a6a-9ccf-f89d23f63c87` | 2027-01-01T20:20:22Z UTC / 15:20:22 EST | 100% `97aa0dbc-98a7-4b9d-9a56-60b5866a1c19` | `de6edf6a5588d2c69684e51524cba01cd350a83d` |
| `whoisin-demo` | `08bc57a2-da30-42de-9bb5-b432fafefca5` | 2027-01-01T20:20:34Z UTC / 15:20:34 EST | 100% `1a41e7cf-b21b-43a9-93c4-453c6670ca02` | `de6edf6a5588d2c69684e51524cba01cd350a83d` |

Versions and commits match the expected step 5 release and [docs/deploy/releases.md](../deploy/releases.md).

### Invocations

`workersInvocationsAdaptive`, 2027-01-01T18:55:52Z to 2027-01-01T20:55:52Z UTC / 13:55:52 to 15:55:52 EST. The window includes earlier deployments.

| Worker | Requests | Errors | Subrequests | Status breakdown |
|---|---:|---:|---:|---|
| `whoisin-dev` | 958 | 0 | 0 | success: 958 |
| `whoisin-demo` | 340 | 0 | 0 | success: 340 |

This dataset reports Worker invocation status. A full two-hour count of every HTTP response code is not verified; HTTP 5xx responses were checked separately through logs.

### Logging and recent events

| Worker | Observability | Logs | Traces | Logpush | Tail consumers |
|---|---|---|---|---|---|
| `whoisin-dev` | enabled, 100% sampling | enabled, persisted, invocation logs on, 100% sampling | enabled, persisted, 1% sampling | disabled | none |
| `whoisin-demo` | enabled, 100% sampling | enabled, persisted, invocation logs on, 100% sampling | enabled, persisted, 1% sampling | disabled | none |

Log queries completed successfully.

| Worker | 50 most recent events | Error-level log events, last ~2 hours | HTTP 5xx log events, last ~2 hours |
|---|---|---|---:|
| `whoisin-dev` | 41 HTTP 200, 9 HTTP 302; all level info, outcome ok | 9: 2 CSRF rejections of contract POST requests (1 on the current version, 1 on the previous version), 7 unmatched-route errors on older versions | 0 |
| `whoisin-demo` | 35 HTTP 200, 15 HTTP 302; all level info, outcome ok | 7: all unmatched-route errors on older versions; none on the current version | 0 |

The current dev version logged one CSRF rejection at 2027-01-01T20:23:47Z UTC / 15:23:47 EST. Most unmatched-route errors were for `/favicon.ico`. The newest event for each Worker was served by its expected active version.

## Verdicts

- **dev: healthy.** 10/10 probes returned HTTP 200, the D1 check passed, the expected version serves 100% of traffic, Cloudflare recorded 0 invocation errors, and the highest average total time was 162.9 ms.
- **demo: healthy.** 10/10 probes returned HTTP 200, the D1 check passed, the expected version serves 100% of traffic, Cloudflare recorded 0 invocation errors, and the highest average total time was 222.4 ms.

## Notes

- No endpoint exceeded the 1000 ms average latency threshold. The slowest single request was 375.1 ms.
- Cloudflare analytics are adaptive and may lag behind live traffic; the invocation query ran seconds after the probes.
- The error-level logs are handled CSRF and unmatched-route responses, not failed Worker invocations. No HTTP 5xx responses were found in the retained logs for the queried window.
- This is a point-in-time runtime check. Authenticated user flows and email delivery were not tested here; see [QA results](../qa/results.md).
- The commit was verified through the active Worker version's deployment tag, not by rebuilding the deployed code.

No secrets, tokens, credentials, or raw user PII are recorded here.
