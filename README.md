# Who Is In

Group buying for homeowner communities. This repository is the v1 app: TypeScript, React Router v7 (SSR) on Cloudflare Workers, Drizzle ORM, Zod, and one Cloudflare D1 database per environment. Private R2 buckets are deferred until R2 is enabled on the account.

Architecture: [`docs/architecture/who-is-in-architecture.md`](docs/architecture/who-is-in-architecture.md)  
Scope: [`docs/scope/who-is-in-scope.md`](docs/scope/who-is-in-scope.md)

Step 1 lands the scaffold, the full §1 schema, migrations, synthetic seed data, and `dev` / `demo` environment bindings. Step 2 adds Better Auth magic-link sessions, community enrollment, resident-record matching, admin approval, and the financial-implications agreement. Step 3 adds vendor applications, platform review, community vendor approval, categories, draft offers, tier schedules, and contract template records. Step 4 adds existing-contract checks, soft and hard commitments, and the tier engine with atomic recounts and `TierSnapshot` rows. Step 5 adds contracts, in-house click-to-sign behind `SignatureProvider`, signed-content SHA-256 records, and authorized contract document access. Cancellation previews, notifications, payments, and posts come in later steps. Private R2 remains deferred; canonical contract text lives in D1.

## Setup

```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

On a machine without `make` or other native build tools, install with `npm ci --ignore-scripts`. `better-sqlite3` is a test-only devDependency whose native build needs those tools. The Worker does not use it. Tests that use `better-sqlite3` need a normal `npm ci`.

The local Worker uses the top-level Wrangler config (`ENVIRONMENT=local`) and a local D1 emulation. It does not talk to remote `dev` or `demo` resources. Local mail uses the in-memory `Mailer`, so magic links are recorded instead of sent. Copy `.dev.vars.example` to `.dev.vars` and set `BETTER_AUTH_SECRET` before signing in.

Synthetic invite for the seeded Example Oaks community: `/join/example-oaks?token=example-oaks-invite`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Local SSR dev server |
| `npm run build` | Production build for the top-level (local) config |
| `npm run build:dev` | Build flattened for the `dev` environment (`CLOUDFLARE_ENV=dev`) |
| `npm run build:demo` | Build flattened for the `demo` environment (`CLOUDFLARE_ENV=demo`) |
| `npm run typecheck` | Generate Worker and route types, then typecheck |
| `npm test` | Vitest: schema constraints, seed, health helper, health route |
| `npm run db:generate` | Generate Drizzle SQL migrations from `app/db/schema.ts` |
| `npm run db:migrate:local` | Apply migrations to local D1 (top-level / `whoisin-dev`) |
| `npm run db:migrate:local:dev` | Apply migrations to local D1 for `--env dev` |
| `npm run db:migrate:local:demo` | Apply migrations to local D1 for `--env demo` |
| `npm run db:migrate:dev` | Apply migrations to remote `dev` D1 |
| `npm run db:migrate:demo` | Apply migrations to remote `demo` D1 |
| `npm run db:seed:local` | Load synthetic seed data into local D1 |
| `npm run db:seed:dev` | Load synthetic seed data into remote `dev` D1 |
| `npm run db:seed:demo` | Load synthetic seed data into remote `demo` D1 |
| `npm run deploy:dev` | Build and deploy the `dev` Worker |
| `npm run deploy:demo` | Build and deploy the `demo` Worker |

Health check: `GET /api/health` returns the environment name and a D1 `SELECT 1` result.

## Environment layout

Demo and pilot/`prod` data never share a database or bucket. Step 1 configures `dev` and `demo`. `prod` is reserved for the later pilot and is not bound yet.

| Env | Worker | D1 | Private R2 | Data |
| --- | --- | --- | --- | --- |
| local | top-level `whoisin` | local emulation of `whoisin-dev` | deferred (`whoisin-dev-files`) | synthetic seed |
| `dev` | `whoisin-dev` | `whoisin-dev` | deferred (`whoisin-dev-files`) | synthetic seed |
| `demo` | `whoisin-demo` | `whoisin-demo` | deferred (`whoisin-demo-files`) | synthetic seed |

Bindings are declared separately on each Wrangler environment because D1 and vars are not inherited. R2 (`FILES`) is deferred until R2 is enabled on the account.

`wrangler.jsonc` uses placeholders instead of real D1 IDs:

- `PLACEHOLDER_DEV_D1_DATABASE_ID`
- `PLACEHOLDER_DEMO_D1_DATABASE_ID`

Do not commit account IDs, API tokens, `.dev.vars`, or `.env*` files.

### Secrets

Secrets are stored only as Wrangler secrets, per environment. Values never belong in the repo.

Step 2:

- `BETTER_AUTH_SECRET` (required)
- `RESEND_API_KEY` (optional fallback when Cloudflare Email Sending fails)

Later steps:

- `STRIPE_SECRET_KEY` (unused while `PAYMENTS_STRIPE_ENABLED` is off)
- `STRIPE_WEBHOOK_SECRET`

Set a secret with `npx wrangler secret put <NAME> --env dev` or `--env demo`. Local placeholders live only in gitignored `.dev.vars`.

### Auth and mail vars (plain vars, not secrets)

| Var | Purpose |
| --- | --- |
| `BETTER_AUTH_URL` | Public base URL for magic links and cookies |
| `MAILER_IMPLEMENTATION` | `memory` locally; `cloudflare` on `dev` / `demo` |
| `EMAIL_ENFORCE_ALLOWLIST` | `true` on `dev` / `demo` so unverified recipients fail with a clear error |
| `EMAIL_ALLOWED_RECIPIENTS` | Comma-separated verified destination addresses |
| `MAIL_FROM` | Sender on an onboarded Email Sending domain |

Mail fallback: try the `EMAIL` `send_email` binding first; if that fails and `RESEND_API_KEY` is set, send through Resend.

## Deploy-bot checklist (step 1)

Create separate D1 databases. Do not reuse a database across environments.

```bash
npx wrangler d1 create whoisin-dev
npx wrangler d1 create whoisin-demo
```

R2 bucket creation is **DEFERRED** until Johnny enables R2 on the Cloudflare account. Keep these commands for later; do not run them until then. When R2 is enabled, create the private buckets and re-add the `FILES` `r2_buckets` binding to `wrangler.jsonc` for both `dev` and `demo` (and the top-level local config):

```bash
# DEFERRED until Johnny enables R2
npx wrangler r2 bucket create whoisin-dev-files
npx wrangler r2 bucket create whoisin-demo-files
```

Then edit `wrangler.jsonc`:

1. Put the `whoisin-dev` database id in **both** the top-level `d1_databases[0].database_id` and `env.dev.d1_databases[0].database_id` (replace `PLACEHOLDER_DEV_D1_DATABASE_ID`).
2. Put the `whoisin-demo` database id in `env.demo.d1_databases[0].database_id` (replace `PLACEHOLDER_DEMO_D1_DATABASE_ID`).
3. **DEFERRED:** after R2 is enabled, re-add `r2_buckets` with binding `FILES` for `whoisin-dev-files` and `whoisin-demo-files` unless the create commands had to use different names. Keep the buckets private: no public access and no `r2.dev` URL.

Apply schema and synthetic seed, then deploy. The Cloudflare Vite plugin flattens Wrangler environments at **build** time, so build with `CLOUDFLARE_ENV` before deploy:

```bash
npm run db:migrate:dev
npm run db:seed:dev
npm run deploy:dev

npm run db:migrate:demo
npm run db:seed:demo
npm run deploy:demo
```

Dry-run packaging (after the matching env build):

```bash
npm run build:dev
npx wrangler deploy --dry-run --env dev

npm run build:demo
npx wrangler deploy --dry-run --env demo
```

Confirm `GET /api/health` on each `workers.dev` URL reports the environment name and `"d1": { "ok": true }`.

### Deploy-bot checklist (step 2)

Do not change the D1 `database_id` values from the step 1 ledger.

For each of `--env dev` and `--env demo`:

1. `npx wrangler secret put BETTER_AUTH_SECRET --env <env>`
2. Optional: `npx wrangler secret put RESEND_API_KEY --env <env>`
3. Set `BETTER_AUTH_URL` to that Worker's real `workers.dev` URL
4. Set `MAIL_FROM` to an address on an onboarded Cloudflare Email Sending domain
5. Put every verified destination address that should receive magic links in `EMAIL_ALLOWED_RECIPIENTS`
6. Apply migration `0003_auth_enrollment` (`npm run db:migrate:dev` / `npm run db:migrate:demo`)

Cloudflare Email Sending setup:

- Onboard a sending domain under Email Service > Email Sending
- Add and verify destination addresses under Email Routing > Destination Addresses
- On Workers Free, only those verified destinations can receive mail
- `dev` and `demo` refuse any recipient not listed in `EMAIL_ALLOWED_RECIPIENTS`

## Seed data

`scripts/seed.sql` uses synthetic rows only: names such as Avery Homeowner, emails at `example.com` / `example.test`, and addresses such as `100 example street`. The seed script refuses to run if the target environment name contains `prod`.

The seed is idempotent and converges on re-run: seeded rows are upserted by `id`, so changed synthetic values are restored. If a seeded household re-committed on the synthetic lawn offer, the extra active row is marked `canceled` so the seeded commitment can be restored without breaking the partial unique index. Data changes that must reach real (non-seed) rows belong in a migration, not the seed.
